import { randomUUID } from "node:crypto";
import { z } from "zod";
import { extractZhihuQuestionUrl } from "../domain/general";
import {
  latestThoughtText,
  publicExploration,
  sanitizeAnswerComparisons,
  sanitizeAnswerableCandidates,
  sanitizeZhihuAngles,
  verifyVerbatimQuotes,
  type InlineTryRecord,
  type LeverExploration,
  type LeverQuestionSource,
} from "../domain/lever";
import { friendlyProviderFailure } from "./ai-errors";
import {
  createOpenAILeverGateway,
  type LeverModelGateway,
} from "./lever-model";
import { LeverStore } from "./lever-store";
import {
  discoverAnswerablePool,
  fetchQuestionContext,
  fetchZhihuAnswerPage,
  fetchZhihuHotList,
  findStarterByUrl,
  LEVER_STARTERS,
  searchZhihuForLever,
  warmQuestionContext,
} from "./lever-zhihu";
import { accountModels, compatibility } from "./learning-model";
import { configureModel, modelConfig, type Env } from "./model-config";
import { isPreviewMode, isSettingsLocked } from "./preview-auth";
import { Store } from "./store";
import type { ZhihuRunner } from "./zhihu/questions";

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("search_zhihu"), query: z.string().max(200) }).strict(),
  z.object({ type: z.literal("fetch_hot") }).strict(),
  z
    .object({
      type: z.literal("start_question"),
      questionTitle: z.string().min(1).max(300),
      questionUrl: z.string().max(500).optional().nullable(),
      questionSource: z
        .enum([
          "zhihu_starter",
          "zhihu_search",
          "zhihu_hot",
          "zhihu_url",
          "user_question",
          "followup",
        ])
        .optional(),
      domainHint: z.string().max(40).optional().nullable(),
      parentId: z.string().max(80).optional().nullable(),
    })
    .strict(),
  z
    .object({
      type: z.literal("fetch_answers"),
      id: z.string().min(1),
      loadMore: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("save_thought"),
      id: z.string().min(1),
      thoughtText: z.string().min(2).max(2000),
    })
    .strict(),
  z
    .object({
      type: z.literal("prepare_inline_try"),
      id: z.string().min(1),
      answerUrl: z.string().min(1).max(500),
    })
    .strict(),
  z
    .object({
      type: z.literal("submit_inline_try"),
      id: z.string().min(1),
      answerUrl: z.string().min(1).max(500),
      selectedId: z.string().max(40).optional(),
      rewriteText: z.string().max(1000).optional(),
    })
    .strict(),
  /* Preserved D-042 actions for backward compatibility */
  z
    .object({
      type: z.literal("submit_before"),
      id: z.string().min(1),
      beforeText: z.string().max(1500),
      beforeUnsure: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("save_action_progress"),
      id: z.string().min(1),
      actionSelectedId: z.string().max(40).nullable().optional(),
      actionExploredIds: z.array(z.string().max(40)).max(8).optional(),
      actionNote: z.string().max(2000).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("submit_after"),
      id: z.string().min(1),
      actionSelectedId: z.string().max(40).nullable().optional(),
      actionExploredIds: z.array(z.string().max(40)).max(8).optional(),
      actionNote: z.string().max(2000).optional(),
      afterText: z.string().min(1).max(3000),
    })
    .strict(),
  z.object({ type: z.literal("load_answerable"), id: z.string().min(1) }).strict(),
  z
    .object({
      type: z.literal("submit_independent_answer"),
      id: z.string().min(1),
      questionUrl: z.string().min(1).max(500),
      questionTitle: z.string().min(1).max(300),
      recommendationReason: z.string().max(300).optional(),
      userAnswer: z.string().min(1).max(4000),
    })
    .strict(),
  z.object({ type: z.literal("delete_exploration"), id: z.string().min(1) }).strict(),
  z.object({ type: z.literal("models") }).strict(),
  z
    .object({
      type: z.literal("settings"),
      apiKey: z.string().max(600).optional(),
      model: z.string().min(1).max(120),
      effort: z.enum(["auto", "none", "low", "medium", "high", "xhigh"]),
    })
    .strict(),
]);

export type LeverStatePayload = {
  explorations: LeverExploration[];
  starters: typeof LEVER_STARTERS;
  zhihuConfigured: boolean;
  previewMode: boolean;
  settingsLocked: boolean;
  model: ReturnType<typeof modelConfig>;
  usage: { today: number; limit: number };
};

export function leverState(
  store: LeverStore,
  usageStore: Store,
  env: Env = process.env,
  owner = "local",
): LeverStatePayload {
  const cfg = modelConfig(env);
  const locked = isSettingsLocked(env);
  return {
    explorations: store.list(owner).map(publicExploration),
    starters: LEVER_STARTERS,
    zhihuConfigured: Boolean(env.ZHIHU_ACCESS_SECRET?.trim()),
    previewMode: isPreviewMode(env),
    settingsLocked: locked,
    model: locked
      ? {
          configured: cfg.configured,
          model: "",
          effort: "auto",
          dailyLimit: cfg.dailyLimit,
          maxOutputTokens: cfg.maxOutputTokens,
          timeoutMs: cfg.timeoutMs,
        }
      : cfg,
    usage: {
      today: usageStore.usageCount("local"),
      limit: cfg.dailyLimit,
    },
  };
}

function reserveQuota(usageStore: Store, env: Env) {
  const cfg = modelConfig(env);
  if (!cfg.configured) {
    throw Error("请先在设置中配置 OpenAI API Key 后再使用 AI 辅助功能。");
  }
  usageStore.reserveCall("local", cfg.dailyLimit);
}

/**
 * Collects every Zhihu question URL this owner has already seen or attempted
 * across their entire history (P0-3 cross-history deduplication).
 */
function collectAllBlockedUrls(store: LeverStore, owner: string): string[] {
  const all = store.list(owner);
  const urls: string[] = [];
  for (const item of all) {
    if (item.questionUrl) urls.push(item.questionUrl);
    if (item.relatedQuestionUrl) urls.push(item.relatedQuestionUrl);
    for (const att of item.independentAttempts) {
      if (att.questionUrl) urls.push(att.questionUrl);
    }
  }
  return urls;
}

export async function leverAction(
  body: unknown,
  store: LeverStore,
  usageStore: Store,
  env: Env = process.env,
  deps?: {
    gateway?: LeverModelGateway;
    zhihuRunner?: ZhihuRunner;
    signal?: AbortSignal;
    now?: () => number;
  },
  owner = "local",
) {
  const act = actionSchema.parse(body);
  const now = deps?.now ?? Date.now;
  const gateway = deps?.gateway ?? createOpenAILeverGateway(env);
  const signal = deps?.signal;
  const zhihuRunner = deps?.zhihuRunner;

  if (act.type === "search_zhihu") {
    const result = await searchZhihuForLever({
      query: act.query,
      env,
      runner: zhihuRunner,
    });
    return {
      search: result,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "fetch_hot") {
    const hot = await fetchZhihuHotList({
      limit: 12,
      env,
      runner: zhihuRunner,
      now: now(),
    });
    return {
      hot,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "models") {
    if (isSettingsLocked(env)) {
      throw Error("当前为远程试玩模式，设置已锁定。");
    }
    return {
      models: await accountModels(env),
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "settings") {
    if (isSettingsLocked(env)) {
      throw Error("当前为远程试玩模式，设置已锁定。");
    }
    const cfg = modelConfig(env);
    await configureModel(
      {
        key: act.apiKey?.trim() || "",
        model: act.model.trim(),
        effort: act.effort,
      },
      env,
      undefined,
      async (candidate) => {
        usageStore.reserveCall("local", cfg.dailyLimit);
        await compatibility(candidate, signal);
      },
    );
    return {
      saved: true,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "start_question") {
    const rawTitle = act.questionTitle.trim();
    const pastedUrl =
      extractZhihuQuestionUrl(act.questionUrl || "") ||
      extractZhihuQuestionUrl(rawTitle);
    const starter = findStarterByUrl(pastedUrl);
    const questionSource: LeverQuestionSource =
      act.questionSource ||
      (act.parentId
        ? "followup"
        : starter
          ? "zhihu_starter"
          : pastedUrl
            ? "zhihu_url"
            : "user_question");

    // Reuse an existing exploration for the exact same Zhihu question URL so the user's
    // single evolving thought stays attached to that question (object constancy!)
    if (pastedUrl && !act.parentId) {
      const existing = store
        .list(owner)
        .find((e) => e.questionUrl === pastedUrl && !e.parentId);
      if (existing) {
        if (!zhihuRunner && existing.zhihuAnswersMode === "pending") {
          warmQuestionContext({
            questionTitle: existing.questionTitle,
            questionUrl: existing.questionUrl,
            env,
          });
        }
        return {
          exploration: publicExploration(existing),
          state: leverState(store, usageStore, env, owner),
        };
      }
    }

    let cleanTitle = rawTitle;
    if (pastedUrl && cleanTitle === pastedUrl && starter) {
      cleanTitle = starter.title;
    }

    const ts = now();
    const exploration: LeverExploration = {
      id: randomUUID(),
      owner,
      createdAt: ts,
      updatedAt: ts,
      parentId: act.parentId || null,
      questionTitle: cleanTitle,
      questionUrl: pastedUrl,
      relatedQuestionUrl: null,
      relatedQuestionTitle: null,
      questionSource,
      domainHint: act.domainHint || starter?.domain || null,
      zhihuAnswers: [],
      zhihuAnswersNote: "正在拉取知乎公开回答摘要……",
      zhihuAnswersMode: "pending",
      answersNextOffset: null,
      answersIsEnd: true,
      thoughtRevisions: [],
      answerComparisons: [],
      inlineTries: [],
      activeInsight: null,
      beforeText: "",
      beforeUnsure: false,
      beforeSubmittedAt: null,
      prepared: null,
      actionSelectedId: null,
      actionExploredIds: [],
      actionNote: "",
      afterText: "",
      afterSubmittedAt: null,
      review: null,
      answerableStatus: "idle",
      answerableNote: "",
      answerableCandidates: [],
      independentAttempts: [],
      stage: "before",
    };

    store.save(exploration);

    if (!zhihuRunner) {
      warmQuestionContext({
        questionTitle: exploration.questionTitle,
        questionUrl: exploration.questionUrl,
        env,
      });
    }

    return {
      exploration: publicExploration(exploration),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-043: Fast progressive answer stream loading & pagination --- */
  if (act.type === "fetch_answers") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");

    if (act.loadMore) {
      const targetUrl = exp.questionUrl || exp.relatedQuestionUrl;
      if (!targetUrl || exp.answersIsEnd || exp.answersNextOffset == null) {
        return {
          exploration: publicExploration(exp),
          state: leverState(store, usageStore, env, owner),
        };
      }
      const page = await fetchZhihuAnswerPage({
        questionUrl: targetUrl,
        offset: exp.answersNextOffset,
        limit: 6,
        env,
        runner: zhihuRunner,
        now: now(),
      });
      const seen = new Set(exp.zhihuAnswers.map((a) => a.url));
      const merged = [...exp.zhihuAnswers];
      for (const item of page.items) {
        if (!seen.has(item.url)) {
          seen.add(item.url);
          merged.push(item);
        }
      }
      const saved = store.save({
        ...exp,
        zhihuAnswers: merged,
        answersNextOffset: page.nextOffset,
        answersIsEnd: page.isEnd,
        updatedAt: now(),
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    }

    if (exp.zhihuAnswersMode === "live_api" && exp.zhihuAnswers.length > 0) {
      return {
        exploration: publicExploration(exp),
        state: leverState(store, usageStore, env, owner),
      };
    }

    const ctx = await fetchQuestionContext({
      questionTitle: exp.questionTitle,
      questionUrl: exp.questionUrl,
      env,
      runner: zhihuRunner,
    });
    const effectiveTitle =
      exp.questionTitle.startsWith("http") && ctx.questionTitle
        ? ctx.questionTitle
        : exp.questionTitle;

    const saved = store.save({
      ...exp,
      questionTitle: effectiveTitle,
      questionUrl: exp.questionUrl, // P0-2: never overwrite with a related thread!
      relatedQuestionUrl: ctx.relatedQuestionUrl,
      relatedQuestionTitle: ctx.relatedQuestionTitle,
      zhihuAnswers: ctx.answers,
      zhihuAnswersMode: ctx.mode,
      zhihuAnswersNote: ctx.note,
      answersNextOffset: ctx.nextOffset,
      answersIsEnd: ctx.isEnd,
      updatedAt: now(),
    });
    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-043: Save/update ONE evolving personal thought & generate 1-line comparisons --- */
  if (act.type === "save_thought") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const text = act.thoughtText.trim();
    if (text.length < 2) throw Error("请至少写下几个字的想法。");

    let current = exp;
    if (current.zhihuAnswersMode === "pending") {
      const ctx = await fetchQuestionContext({
        questionTitle: current.questionTitle,
        questionUrl: current.questionUrl,
        env,
        runner: zhihuRunner,
      });
      current = {
        ...current,
        questionTitle:
          current.questionTitle.startsWith("http") && ctx.questionTitle
            ? ctx.questionTitle
            : current.questionTitle,
        relatedQuestionUrl: ctx.relatedQuestionUrl,
        relatedQuestionTitle: ctx.relatedQuestionTitle,
        zhihuAnswers: ctx.answers,
        zhihuAnswersMode: ctx.mode,
        zhihuAnswersNote: ctx.note,
        answersNextOffset: ctx.nextOffset,
        answersIsEnd: ctx.isEnd,
      };
    }

    const prevRevs = current.thoughtRevisions || [];
    const lastRev = prevRevs[prevRevs.length - 1];
    const nextRevs =
      lastRev?.text === text
        ? prevRevs
        : [...prevRevs, { text, at: now() }];

    // Persist thought immediately so it is never lost even if AI comparison fails
    const persistedThought = store.save({
      ...current,
      thoughtRevisions: nextRevs,
      beforeText: prevRevs[0]?.text || text,
      beforeSubmittedAt: current.beforeSubmittedAt || now(),
      afterText: nextRevs.length >= 2 ? text : current.afterText,
      afterSubmittedAt: nextRevs.length >= 2 ? now() : current.afterSubmittedAt,
      stage: nextRevs.length >= 2 ? "reviewed" : "action",
      updatedAt: now(),
    });

    if (persistedThought.zhihuAnswers.length === 0) {
      return {
        exploration: publicExploration(persistedThought),
        state: leverState(store, usageStore, env, owner),
      };
    }

    let safeComparisons = persistedThought.answerComparisons || [];
    const cfg = modelConfig(env);
    if (cfg.configured) {
      try {
        reserveQuota(usageStore, env);
        const rawComparisons = await gateway.compareThought(
          {
            questionTitle: persistedThought.questionTitle,
            userThought: text,
            answers: persistedThought.zhihuAnswers.slice(0, 8),
          },
          signal,
        );
        // P0-2 strict exact-URL sanitization
        safeComparisons = sanitizeAnswerComparisons(
          rawComparisons,
          persistedThought.zhihuAnswers,
        );
      } catch {
        // Graceful degradation: thought is already saved cleanly even if AI comparison times out
      }
    }

    const saved = store.save({
      ...persistedThought,
      answerComparisons: safeComparisons,
      updatedAt: now(),
    });
    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-043: Prepare 15-second inline "进山试一下" for ONE specific real answer (P0-1) --- */
  if (act.type === "prepare_inline_try") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const targetAnswer = exp.zhihuAnswers.find((a) => a.url === act.answerUrl);
    if (!targetAnswer) {
      throw Error("该回答不在当前已加载的知乎讨论中。");
    }

    const existingTries = exp.inlineTries || [];
    const already = existingTries.find((t) => t.answerUrl === targetAnswer.url);
    if (already) {
      return {
        exploration: publicExploration(exp),
        state: leverState(store, usageStore, env, owner),
      };
    }

    reserveQuota(usageStore, env);
    let design;
    try {
      design = await gateway.designInlineTry(
        {
          questionTitle: exp.questionTitle,
          userThought: latestThoughtText(exp),
          answerUrl: targetAnswer.url,
          answerSummary: targetAnswer.summary,
        },
        signal,
      );
    } catch (err) {
      throw Error(friendlyProviderFailure(err));
    }

    const record: InlineTryRecord =
      design.mode === "predict_verify"
        ? {
            answerUrl: targetAnswer.url,
            mode: "predict_verify",
            prompt: design.prompt,
            options: design.options.map((o) => ({ id: o.id, label: o.label })),
            privateReveals: Object.fromEntries(
              design.options.map((o) => [
                o.id,
                { outcome: o.outcome, explanation: o.explanation },
              ]),
            ),
            boundaryNote: design.boundaryNote,
            userSelectedId: null,
            completedAt: null,
            revealedOutcome: null,
            revealedExplanation: null,
          }
        : {
            answerUrl: targetAnswer.url,
            mode: "quick_rewrite",
            prompt: design.prompt,
            originalSnippet: design.originalSnippet,
            placeholder: design.placeholder,
            boundaryNote: design.boundaryNote,
            userRewrite: "",
            completedAt: null,
            revealedOutcome: null,
            revealedExplanation: null,
            quotedUserText: [],
          };

    const saved = store.save({
      ...exp,
      inlineTries: [...existingTries, record],
      updatedAt: now(),
    });
    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-043: Commit inline prediction or rewrite & reveal outcome (P0-1) --- */
  if (act.type === "submit_inline_try") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const tries = exp.inlineTries || [];
    const idx = tries.findIndex((t) => t.answerUrl === act.answerUrl);
    if (idx < 0) throw Error("请先展开该回答下的试一下卡片。");
    const target = tries[idx];

    let updated: InlineTryRecord;
    if (target.mode === "predict_verify") {
      const selectedId = act.selectedId?.trim();
      if (!selectedId || !target.options?.some((o) => o.id === selectedId)) {
        throw Error("请先选出你的判断，再查看结果。");
      }
      const reveal = target.privateReveals?.[selectedId] || {
        outcome: "已记录你的判断。",
        explanation: "结合这条回答的前提再回头对照一次，看看条件变化带来了什么不同。",
      };
      updated = {
        ...target,
        userSelectedId: selectedId,
        completedAt: now(),
        revealedOutcome: reveal.outcome,
        revealedExplanation: reveal.explanation,
      };
    } else {
      const rewrite = (act.rewriteText || "").trim();
      if (rewrite.length < 4) {
        throw Error("请先动手改写一句（至少 4 个字）再对照。");
      }
      const sourceAnswer = exp.zhihuAnswers.find((a) => a.url === target.answerUrl);
      reserveQuota(usageStore, env);
      let feedback;
      try {
        feedback = await gateway.reviewQuickRewrite(
          {
            questionTitle: exp.questionTitle,
            originalSnippet: target.originalSnippet || "",
            answerSummary: sourceAnswer?.summary || "",
            userRewrite: rewrite,
          },
          signal,
        );
      } catch (err) {
        throw Error(friendlyProviderFailure(err));
      }
      updated = {
        ...target,
        userRewrite: rewrite,
        completedAt: now(),
        revealedOutcome: feedback.outcome,
        revealedExplanation: feedback.explanation,
        quotedUserText: verifyVerbatimQuotes(feedback.quotedUserText, rewrite),
      };
    }

    const nextTries = [...tries];
    nextTries[idx] = updated;
    const saved = store.save({
      ...exp,
      inlineTries: nextTries,
      updatedAt: now(),
    });
    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- Preserved D-042 actions (backward compatibility) --- */
  if (act.type === "submit_before") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    const beforeText = act.beforeText.trim();
    const beforeUnsure = Boolean(act.beforeUnsure) || beforeText.length === 0;

    const ctx = await fetchQuestionContext({
      questionTitle: exp.questionTitle,
      questionUrl: exp.questionUrl,
      env,
      runner: zhihuRunner,
    });

    const effectiveTitle =
      exp.questionTitle.startsWith("http") && ctx.questionTitle
        ? ctx.questionTitle
        : exp.questionTitle;

    const parent = exp.parentId ? store.get(exp.parentId, owner) : null;
    const parentContext = parent
      ? {
          parentQuestion: parent.questionTitle,
          parentAfter: latestThoughtText(parent),
          parentInsight: parent.review?.demonstratedInsight || parent.activeInsight || undefined,
        }
      : null;

    const updatedBefore: LeverExploration = {
      ...exp,
      questionTitle: effectiveTitle,
      questionUrl: exp.questionUrl, // P0-2: never overwrite with related thread
      relatedQuestionUrl: ctx.relatedQuestionUrl,
      relatedQuestionTitle: ctx.relatedQuestionTitle,
      zhihuAnswers: ctx.answers,
      zhihuAnswersMode: ctx.mode,
      zhihuAnswersNote: ctx.note,
      answersNextOffset: ctx.nextOffset,
      answersIsEnd: ctx.isEnd,
      beforeText: beforeText || "暂时不确定，想先动手试着理清思路。",
      beforeUnsure,
      beforeSubmittedAt: now(),
      updatedAt: now(),
    };
    store.save(updatedBefore);

    reserveQuota(usageStore, env);
    let rawPrepared;
    try {
      rawPrepared = await gateway.prepare(
        {
          questionTitle: updatedBefore.questionTitle,
          questionUrl: updatedBefore.questionUrl,
          zhihuAnswers: updatedBefore.zhihuAnswers,
          userBefore: updatedBefore.beforeText,
          beforeUnsure: updatedBefore.beforeUnsure,
          parentContext,
        },
        signal,
      );
    } catch (err) {
      throw Error(friendlyProviderFailure(err));
    }

    const safeAngles = sanitizeZhihuAngles(
      rawPrepared.zhihuAngles,
      updatedBefore.zhihuAnswers,
    );
    const kind =
      rawPrepared.kind === "direct_fact" && rawPrepared.directAnswer
        ? "direct_fact"
        : rawPrepared.practice
          ? "micro_practice"
          : "direct_fact";

    const prepared = {
      ...rawPrepared,
      kind,
      zhihuAngles: safeAngles,
      directAnswer:
        kind === "direct_fact"
          ? rawPrepared.directAnswer || "这是一个直接事实类问题，可结合下方知乎讨论直接查阅。"
          : null,
      practice: kind === "micro_practice" ? rawPrepared.practice : null,
    } as const;

    const defaultSelectedId =
      prepared.practice?.mode === "condition_compare"
        ? prepared.practice.conditions[0]?.id || null
        : null;

    const saved = store.save({
      ...updatedBefore,
      prepared,
      actionSelectedId: updatedBefore.actionSelectedId || defaultSelectedId,
      actionExploredIds:
        defaultSelectedId && updatedBefore.actionExploredIds.length === 0
          ? [defaultSelectedId]
          : updatedBefore.actionExploredIds,
      stage: kind === "direct_fact" ? "direct_fact" : "action",
      updatedAt: now(),
    });

    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "save_action_progress") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    const saved = store.save({
      ...exp,
      actionSelectedId:
        act.actionSelectedId !== undefined
          ? act.actionSelectedId
          : exp.actionSelectedId,
      actionExploredIds:
        act.actionExploredIds !== undefined
          ? act.actionExploredIds
          : exp.actionExploredIds,
      actionNote: act.actionNote !== undefined ? act.actionNote : exp.actionNote,
      updatedAt: now(),
    });
    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "submit_after") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    if (!exp.prepared?.practice) {
      throw Error("请先完成初始判断并进入微实践。");
    }
    const afterText = act.afterText.trim();
    if (afterText.length < 4) {
      throw Error("请用你自己的话写几句现在的理解（至少 4 个字）。");
    }

    const withDraft = store.save({
      ...exp,
      actionSelectedId:
        act.actionSelectedId !== undefined
          ? act.actionSelectedId
          : exp.actionSelectedId,
      actionExploredIds:
        act.actionExploredIds !== undefined
          ? act.actionExploredIds
          : exp.actionExploredIds,
      actionNote: act.actionNote !== undefined ? act.actionNote.trim() : exp.actionNote,
      afterText,
      afterSubmittedAt: now(),
      updatedAt: now(),
    });

    reserveQuota(usageStore, env);
    let rawReview;
    try {
      rawReview = await gateway.review(
        {
          questionTitle: withDraft.questionTitle,
          zhihuAngles: withDraft.prepared!.zhihuAngles,
          userBefore: withDraft.beforeText,
          beforeUnsure: withDraft.beforeUnsure,
          practice: withDraft.prepared!.practice!,
          actionSelectedId: withDraft.actionSelectedId,
          actionExploredIds: withDraft.actionExploredIds,
          actionNote: withDraft.actionNote,
          userAfter: withDraft.afterText,
        },
        signal,
      );
    } catch (err) {
      throw Error(friendlyProviderFailure(err));
    }

    const verifiedQuotes = verifyVerbatimQuotes(
      rawReview.quotedUserText,
      withDraft.afterText,
      withDraft.actionNote,
    );

    const saved = store.save({
      ...withDraft,
      review: {
        ...rawReview,
        quotedUserText: verifiedQuotes,
      },
      activeInsight: rawReview.demonstratedInsight,
      stage: "reviewed",
      answerableStatus: "idle",
      updatedAt: now(),
    });

    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- P0-3 Upgraded "出山 · 轮到你回答了": Cross-History Deduped & Works Directly from Active Reading --- */
  if (act.type === "load_answerable") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");

    const completedTries = (exp.inlineTries || []).filter((t) => Boolean(t.completedAt));
    const revs = exp.thoughtRevisions || [];
    const hasActiveProgress = revs.length > 0 || completedTries.length > 0;

    if (!exp.review && !hasActiveProgress) {
      throw Error("先写下一点你的想法，或对一条回答试一下，再来看适合你回答的新问题。");
    }

    let demonstratedInsight = exp.review?.demonstratedInsight || exp.activeInsight || "";
    let searchQueries = exp.review?.answerableQueries || [];

    if (!demonstratedInsight || searchQueries.length === 0) {
      reserveQuota(usageStore, env);
      try {
        const distilled = await gateway.distillChushanInsight(
          {
            questionTitle: exp.questionTitle,
            thoughtRevisions: revs.map((r) => r.text),
            completedTries: completedTries.map((t) => ({
              prompt: t.prompt,
              outcome: t.revealedOutcome || "",
              userInput:
                t.userRewrite ||
                t.options?.find((o) => o.id === t.userSelectedId)?.label ||
                "",
            })),
          },
          signal,
        );
        demonstratedInsight = distilled.demonstratedInsight;
        searchQueries = distilled.answerableQueries;
      } catch (err) {
        const saved = store.save({
          ...exp,
          answerableStatus: "error",
          answerableNote: friendlyProviderFailure(err),
          updatedAt: now(),
        });
        return {
          exploration: publicExploration(saved),
          state: leverState(store, usageStore, env, owner),
        };
      }
    }

    // P0-3: Exclude EVERY Zhihu URL the owner has already visited or attempted across ALL explorations
    const blockedUrls = collectAllBlockedUrls(store, owner);

    const pool = await discoverAnswerablePool({
      queries: searchQueries,
      blockedUrls,
      env,
      runner: zhihuRunner,
    });

    if (pool.mode !== "live_api" || pool.candidates.length === 0) {
      const saved = store.save({
        ...exp,
        activeInsight: demonstratedInsight,
        answerableStatus: "empty",
        answerableCandidates: [],
        answerableNote:
          "这次没有从知乎实时找到高度契合的新问题；你也可以回首页搜一个关心的话题试试自己。",
        updatedAt: now(),
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    }

    reserveQuota(usageStore, env);
    let rawPicks;
    try {
      rawPicks = await gateway.matchAnswerable(
        {
          originQuestion: exp.questionTitle,
          demonstratedInsight,
          userAfter: latestThoughtText(exp),
          candidates: pool.candidates,
        },
        signal,
      );
    } catch (err) {
      const saved = store.save({
        ...exp,
        activeInsight: demonstratedInsight,
        answerableStatus: "error",
        answerableNote: friendlyProviderFailure(err),
        updatedAt: now(),
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    }

    const safeCandidates = sanitizeAnswerableCandidates(
      rawPicks,
      pool.candidates,
      blockedUrls,
    );

    const saved = store.save({
      ...exp,
      activeInsight: demonstratedInsight,
      answerableStatus: safeCandidates.length > 0 ? "ready" : "empty",
      answerableCandidates: safeCandidates,
      answerableNote:
        safeCandidates.length > 0
          ? "这些真实知乎问题在本应用内尚未展示过他人回答，试着用你现在的理解独立答一次。"
          : "实时召回的候选问题迁移度不够高，本轮宁缺毋滥，不强行推荐。",
      updatedAt: now(),
    });

    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "submit_independent_answer") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    const insight = exp.review?.demonstratedInsight || exp.activeInsight;
    if (!insight) throw Error("请先完成原问题的探索。");

    const userAnswer = act.userAnswer.trim();
    if (userAnswer.length < 6) {
      throw Error("请试着用自己的话写完整一点（至少 6 个字）。");
    }

    const canonicalTarget = extractZhihuQuestionUrl(act.questionUrl);
    if (!canonicalTarget) {
      throw Error("目标知乎问题链接格式无效。");
    }
    const knownCandidate = exp.answerableCandidates.find(
      (c) => c.url === canonicalTarget,
    );
    if (!knownCandidate) {
      throw Error("该问题不在本轮已核验的推荐列表中。");
    }

    reserveQuota(usageStore, env);
    let rawReview;
    try {
      rawReview = await gateway.reviewAttempt(
        {
          targetQuestion: knownCandidate.title,
          originQuestion: exp.questionTitle,
          demonstratedInsight: insight,
          userAnswer,
        },
        signal,
      );
    } catch (err) {
      throw Error(friendlyProviderFailure(err));
    }

    const verifiedQuotes = verifyVerbatimQuotes(
      rawReview.quotedUserText,
      userAnswer,
    );

    const attempt = {
      id: randomUUID(),
      questionTitle: knownCandidate.title,
      questionUrl: knownCandidate.url,
      recommendationReason: act.recommendationReason || knownCandidate.reason,
      userAnswer,
      submittedAt: now(),
      verdict: rawReview.verdict,
      quotedUserText: verifiedQuotes,
      feedbackHeadline: rawReview.feedbackHeadline,
      whatWorked: rawReview.whatWorked,
      nextRefinement: rawReview.nextRefinement,
    };

    const saved = store.save({
      ...exp,
      independentAttempts: [attempt, ...exp.independentAttempts],
      updatedAt: now(),
    });

    return {
      attempt,
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "delete_exploration") {
    store.remove(act.id, owner);
    return {
      deleted: true,
      state: leverState(store, usageStore, env, owner),
    };
  }

  throw Error("不支持的操作。");
}

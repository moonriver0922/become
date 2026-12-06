import { randomUUID } from "node:crypto";
import { z } from "zod";
import { extractZhihuQuestionUrl } from "../domain/general";
import {
  sanitizeAnswerableCandidates,
  sanitizeZhihuAngles,
  verifyVerbatimQuotes,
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
  z
    .object({
      type: z.literal("start_question"),
      questionTitle: z.string().min(1).max(300),
      questionUrl: z.string().max(500).optional().nullable(),
      questionSource: z
        .enum(["zhihu_starter", "zhihu_search", "zhihu_url", "user_question", "followup"])
        .optional(),
      domainHint: z.string().max(40).optional().nullable(),
      parentId: z.string().max(80).optional().nullable(),
    })
    .strict(),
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
    explorations: store.list(owner),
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
    throw Error("请先在设置中配置 OpenAI API Key 后再开始体验。");
  }
  usageStore.reserveCall("local", cfg.dailyLimit);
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
      questionSource,
      domainHint: act.domainHint || starter?.domain || null,
      zhihuAnswers: [],
      zhihuAnswersNote: "正在关联知乎讨论摘要……",
      zhihuAnswersMode: "pending",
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

    // Warm real Zhihu answer retrieval immediately while the user writes their Before hunch (0ms entry!)
    if (!zhihuRunner) {
      warmQuestionContext({
        questionTitle: exploration.questionTitle,
        questionUrl: exploration.questionUrl,
        env,
      });
    }

    return {
      exploration,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "submit_before") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    const beforeText = act.beforeText.trim();
    const beforeUnsure = Boolean(act.beforeUnsure) || beforeText.length === 0;

    // Fetch (or join in-flight warm) real Zhihu context first so practice is genuinely grounded in real Zhihu thinking
    const ctx = await fetchQuestionContext({
      questionTitle: exp.questionTitle,
      questionUrl: exp.questionUrl,
      env,
      runner: zhihuRunner,
    });

    // Preserve the user's exact question title unless they only pasted a raw URL
    const effectiveTitle =
      exp.questionTitle.startsWith("http") && ctx.questionTitle
        ? ctx.questionTitle
        : exp.questionTitle;

    const parent = exp.parentId ? store.get(exp.parentId, owner) : null;
    const parentContext = parent
      ? {
          parentQuestion: parent.questionTitle,
          parentAfter: parent.afterText || parent.beforeText,
          parentInsight: parent.review?.demonstratedInsight,
        }
      : null;

    // Persist user's Before + fetched Zhihu context before calling LLM so nothing is lost on timeout
    const updatedBefore: LeverExploration = {
      ...exp,
      questionTitle: effectiveTitle,
      questionUrl: exp.questionUrl || ctx.questionUrl,
      zhihuAnswers: ctx.answers,
      zhihuAnswersMode: ctx.mode,
      zhihuAnswersNote: ctx.note,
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

    // Programmatically enforce AC-2: every cited Zhihu viewpoint URL must come from real retrieved answers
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
      exploration: saved,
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
      exploration: saved,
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

    // Programmatically enforce AC-3: only exact verbatim substrings from the learner's own text survive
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
      stage: "reviewed",
      answerableStatus: "idle",
      updatedAt: now(),
    });

    return {
      exploration: saved,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "load_answerable") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    if (!exp.review) {
      throw Error("完成本轮理解整理后，再寻找适合你尝试回答的新问题。");
    }

    const blockedUrls = [
      exp.questionUrl || "",
      ...exp.independentAttempts.map((a) => a.questionUrl),
    ].filter(Boolean);

    const pool = await discoverAnswerablePool({
      queries: exp.review.answerableQueries,
      blockedUrls,
      env,
      runner: zhihuRunner,
    });

    if (pool.mode !== "live_api" || pool.candidates.length === 0) {
      const saved = store.save({
        ...exp,
        answerableStatus: "empty",
        answerableCandidates: [],
        answerableNote:
          "这次没有从知乎实时检索到高度契合的新问题；你可以直接用首页搜一个你关心的问题来检验自己。",
        updatedAt: now(),
      });
      return {
        exploration: saved,
        state: leverState(store, usageStore, env, owner),
      };
    }

    reserveQuota(usageStore, env);
    let rawPicks;
    try {
      rawPicks = await gateway.matchAnswerable(
        {
          originQuestion: exp.questionTitle,
          demonstratedInsight: exp.review.demonstratedInsight,
          userAfter: exp.afterText,
          candidates: pool.candidates,
        },
        signal,
      );
    } catch (err) {
      const saved = store.save({
        ...exp,
        answerableStatus: "error",
        answerableNote: friendlyProviderFailure(err),
        updatedAt: now(),
      });
      return {
        exploration: saved,
        state: leverState(store, usageStore, env, owner),
      };
    }

    // Programmatically enforce AC-4: only real live Zhihu URLs from pool survive
    const safeCandidates = sanitizeAnswerableCandidates(
      rawPicks,
      pool.candidates,
      blockedUrls,
    );

    const saved = store.save({
      ...exp,
      answerableStatus: safeCandidates.length > 0 ? "ready" : "empty",
      answerableCandidates: safeCandidates,
      answerableNote:
        safeCandidates.length > 0
          ? "以下真实知乎问题在 Become 内尚未展示过他人回答，试着用你刚才形成的理解先独立答一次。"
          : "实时召回的知乎候选问题与刚才的理解迁移度不够高，本轮宁缺毋滥，不强行推荐。",
      updatedAt: now(),
    });

    return {
      exploration: saved,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "submit_independent_answer") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    if (!exp.review) throw Error("请先完成原问题的理解整理。");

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
          demonstratedInsight: exp.review.demonstratedInsight,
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
      exploration: saved,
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

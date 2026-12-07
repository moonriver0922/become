import { randomUUID } from "node:crypto";
import { z } from "zod";
import { extractZhihuQuestionUrl } from "../domain/general";
import {
  latestThoughtText,
  MAX_FOLLOWUPS_PER_ANSWER,
  publicExploration,
  sanitizeAiProse,
  sanitizeAnswerComparisons,
  sanitizeAnswerableCandidates,
  sanitizeZhihuAngles,
  verifyVerbatimQuotes,
  type AnswerComparison,
  type ChushanRevealedEntry,
  type DiscrepancyFollowupTurn,
  type InlineTryRecord,
  type LeverExploration,
  type LeverQuestionSource,
} from "../domain/lever";
import {
  describeProviderFailure,
  friendlyProviderFailure,
} from "./ai-errors";
import {
  createOpenAILeverGateway,
  DEFAULT_OPENROUTER_MODEL,
  hasLeverModelConfigured,
  isOpenRouterEnabled,
  type LeverModelGateway,
} from "./lever-model";
import { LeverStore } from "./lever-store";
import {
  DISCOVER_BATCH_THEMES,
  discoverAnswerablePool,
  fetchQuestionContext,
  fetchZhihuAnswerPage,
  fetchZhihuDiscoverList,
  fetchZhihuHotList,
  fetchZhihuQuota,
  findStarterByUrl,
  getZhihuConnectionStatus,
  LEVER_STARTERS,
  searchZhihuForLever,
  warmQuestionContext,
  type ZhihuConnectionStatus,
  type ZhihuQuotaResponse,
} from "./lever-zhihu";
import { accountModels, compatibility } from "./learning-model";
import { configureModel, modelConfig, type Env } from "./model-config";
import { isPreviewMode, isSettingsLocked } from "./preview-auth";
import { Store } from "./store";
import type { ZhihuRunner } from "./zhihu/questions";

const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("search_zhihu"), query: z.string().max(800) }).strict(),
  z
    .object({
      type: z.literal("fetch_hot"),
      refresh: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("fetch_discover"),
      batch: z.number().int().min(0).max(100).optional(),
      refresh: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("start_question"),
      questionTitle: z.string().min(1).max(500),
      questionDetail: z.string().max(2400).optional().nullable(),
      questionUrl: z.string().max(800).optional().nullable(),
      questionSource: z
        .enum([
          "zhihu_starter",
          "zhihu_discover",
          "zhihu_search",
          "zhihu_hot",
          "zhihu_url",
          "user_question",
          "followup",
        ])
        .optional(),
      domainHint: z.string().max(40).optional().nullable(),
      parentId: z.string().max(80).optional().nullable(),
      initialThought: z.string().max(4000).optional().nullable(),
    })
    .strict(),
  z
    .object({
      type: z.literal("fetch_answers"),
      id: z.string().min(1),
      loadMore: z.boolean().optional(),
      skipAutoCompare: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("save_thought"),
      id: z.string().min(1),
      thoughtText: z.string().min(2).max(4000),
    })
    .strict(),
  z.object({ type: z.literal("retry_comparisons"), id: z.string().min(1) }).strict(),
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
  z
    .object({
      type: z.literal("load_answerable"),
      id: z.string().min(1),
      refresh: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("mark_hint_opened"),
      id: z.string().min(1),
      questionUrl: z.string().min(1).max(500),
    })
    .strict(),
  z
    .object({
      type: z.literal("submit_independent_answer"),
      id: z.string().min(1),
      questionUrl: z.string().min(1).max(500),
      questionTitle: z.string().min(1).max(300),
      recommendationReason: z.string().max(300).optional(),
      userAnswer: z.string().min(1).max(4000),
      assistedByHint: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal("ask_discrepancy_followup"),
      id: z.string().min(1),
      answerUrl: z.string().min(1).max(500),
      userQuestion: z.string().min(2).max(240),
    })
    .strict(),
  z
    .object({
      type: z.literal("reveal_chushan_answers"),
      id: z.string().min(1),
      questionUrl: z.string().min(1).max(500),
    })
    .strict(),
  z.object({ type: z.literal("fetch_zhihu_quota") }).strict(),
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
  discoverThemes: string[];
  zhihuConfigured: boolean;
  zhihuStatus: ZhihuConnectionStatus;
  voiceAvailable: boolean;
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
  const configured = hasLeverModelConfigured(env);
  const activeModel = isOpenRouterEnabled(env)
    ? env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL
    : cfg.model;
  const locked = isSettingsLocked(env);
  const zhihuStatus = getZhihuConnectionStatus(env);
  return {
    explorations: store.list(owner).map(publicExploration),
    starters: LEVER_STARTERS,
    discoverThemes: DISCOVER_BATCH_THEMES.map((t) => t.tag),
    zhihuConfigured: zhihuStatus !== "unconfigured",
    zhihuStatus,
    voiceAvailable: Boolean(env.OPENAI_API_KEY?.trim()),
    previewMode: isPreviewMode(env),
    settingsLocked: locked,
    model: locked
      ? {
          configured,
          model: "",
          effort: "auto",
          dailyLimit: cfg.dailyLimit,
          maxOutputTokens: cfg.maxOutputTokens,
          timeoutMs: cfg.timeoutMs,
        }
      : { ...cfg, configured, model: activeModel },
    usage: {
      today: usageStore.usageCount("local"),
      limit: cfg.dailyLimit,
    },
  };
}

function reserveQuota(usageStore: Store, env: Env) {
  const cfg = modelConfig(env);
  if (!hasLeverModelConfigured(env)) {
    throw Error("请先配置模型 API Key 后再使用 AI 辅助功能。");
  }
  usageStore.reserveCall("local", cfg.dailyLimit);
}

export class ActionInputError extends Error {
  constructor(message = "输入尚未完整，请检查后重试。") {
    super(message);
    this.name = "ActionInputError";
  }
}

const inFlightByStore = new WeakMap<LeverStore, Map<string, Promise<unknown>>>();

function coalesceByStore<T>(
  store: LeverStore,
  key: string,
  work: () => Promise<T>,
): Promise<T> {
  let map = inFlightByStore.get(store);
  if (!map) {
    map = new Map<string, Promise<unknown>>();
    inFlightByStore.set(store, map);
  }
  const existing = map.get(key) as Promise<T> | undefined;
  if (existing) return existing;
  const promise = work().finally(() => {
    const current = inFlightByStore.get(store);
    if (current?.get(key) === promise) current.delete(key);
  });
  map.set(key, promise);
  return promise;
}

/**
 * D-053 Zero-Trade-Off Smart Context: preserves FULL text verbatim whenever it
 * fits within `maxLen`. When longer, keeps BOTH the opening (~64% at a clean
 * sentence boundary) AND the closing conclusion/reversal (~36% at a clean
 * sentence boundary) so an author's ending twist is never truncated away.
 */
export function smartHeadTailExcerpt(
  text: string | null | undefined,
  maxLen: number,
): string {
  const clean = String(text || "").trim();
  if (clean.length <= maxLen) return clean;
  const sep = "\n……（中段略）……\n";
  if (maxLen <= sep.length + 40) {
    return `${clean.slice(0, Math.max(1, maxLen - 1))}…`;
  }
  const bodyBudget = maxLen - sep.length;
  const headBudget = Math.floor(bodyBudget * 0.64);
  const tailBudget = bodyBudget - headBudget;

  const rawHead = clean.slice(0, headBudget);
  const headStop = Math.max(
    rawHead.lastIndexOf("。"),
    rawHead.lastIndexOf("？"),
    rawHead.lastIndexOf("！"),
    rawHead.lastIndexOf("\n"),
    rawHead.lastIndexOf("；"),
  );
  const head =
    headStop >= Math.floor(headBudget * 0.6)
      ? rawHead.slice(0, headStop + 1).trimEnd()
      : rawHead.trimEnd();

  const rawTail = clean.slice(clean.length - tailBudget);
  let tail = rawTail.trimStart();
  const tailBoundaryCandidates = [
    rawTail.indexOf("。"),
    rawTail.indexOf("？"),
    rawTail.indexOf("！"),
    rawTail.indexOf("\n"),
    rawTail.indexOf("；"),
  ].filter((idx) => idx >= 0 && idx <= Math.floor(tailBudget * 0.38));
  if (tailBoundaryCandidates.length > 0) {
    const earliest = Math.min(...tailBoundaryCandidates);
    const sliced = rawTail.slice(earliest + 1).trimStart();
    if (sliced.length >= Math.floor(tailBudget * 0.5)) {
      tail = sliced;
    }
  }

  return `${head}${sep}${tail}`;
}

/**
 * D-052 / D-053: Produces an instant 0ms factual brief for long Zhihu question
 * descriptions (>260 chars), preserving BOTH opening context AND any closing
 * core question/constraint instead of blindly chopping only the beginning.
 */
export function distillQuestionDetailFast(raw: string | null | undefined): string | null {
  const clean = String(raw || "")
    .replace(/\s*\[(?:图片|视频|音频|语音)\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (clean.length <= 260) return null;

  const sentences = clean
    .split(/(?<=[。！？；])/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lastSentence = sentences[sentences.length - 1] || "";
  const hasClosingQuestion =
    sentences.length >= 2 &&
    lastSentence.length >= 10 &&
    lastSentence.length <= 86 &&
    /[？?]$/.test(lastSentence);

  if (hasClosingQuestion) {
    const joiner = "\n";
    const headMax = Math.max(100, 240 - joiner.length - lastSentence.length);
    const slice = clean.slice(0, headMax);
    const lastStop = Math.max(
      slice.lastIndexOf("。"),
      slice.lastIndexOf("！"),
      slice.lastIndexOf("？"),
      slice.lastIndexOf("；"),
    );
    const headPart =
      lastStop >= 60
        ? slice.slice(0, lastStop + 1)
        : slice.trimEnd();
    if (!headPart.includes(lastSentence)) {
      return `${headPart}${joiner}${lastSentence}`;
    }
  }

  const maxLen = 240;
  const slice = clean.slice(0, maxLen);
  const lastStop = Math.max(
    slice.lastIndexOf("。"),
    slice.lastIndexOf("！"),
    slice.lastIndexOf("？"),
    slice.lastIndexOf("；"),
  );
  if (lastStop >= 90) {
    return slice.slice(0, lastStop + 1);
  }
  const lastComma = slice.lastIndexOf("，");
  if (lastComma >= 120) {
    return `${slice.slice(0, lastComma)}。`;
  }
  return `${slice.trimEnd()}。`;
}

/**
 * D-053 Zero-Trade-Off Answer Packaging: covers ALL fetched initial answers
 * (up to 7, eliminating the orphan 7th answer) with generous head+tail smart
 * excerpts (preserving opening setup AND closing conclusion/reversal) and up to
 * 2 rich comments, while keeping full 4,000-char Zhihu excerpts untouched in
 * SQLite and browser UI.
 */
function compactAnswersForCompare<
  T extends { summary: string; commentSnippets?: string[] },
>(answers: T[], limit = 7, maxSummaryChars = 1100): T[] {
  return answers.slice(0, limit).map((a) => ({
    ...a,
    summary: smartHeadTailExcerpt(a.summary, maxSummaryChars),
    ...(a.commentSnippets && a.commentSnippets.length > 0
      ? { commentSnippets: a.commentSnippets.slice(0, 2) }
      : {}),
  }));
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
  const parsedAct = actionSchema.safeParse(body);
  if (!parsedAct.success) {
    throw new ActionInputError("输入尚未完整，请检查后重试。");
  }
  const act = parsedAct.data;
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
      refresh: act.refresh,
      env,
      runner: zhihuRunner,
      now: now(),
    });
    return {
      hot,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "fetch_discover") {
    const discover = await fetchZhihuDiscoverList({
      batch: act.batch ?? 0,
      refresh: act.refresh,
      limit: 10,
      env,
      runner: zhihuRunner,
      now: now(),
    });
    return {
      discover,
      state: leverState(store, usageStore, env, owner),
    };
  }

  if (act.type === "fetch_zhihu_quota") {
    const quota: ZhihuQuotaResponse = await fetchZhihuQuota({
      env,
      runner: zhihuRunner,
      now: now(),
    });
    return {
      quota,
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

    const cleanDetail = act.questionDetail?.trim() || null;
    const parentExp = act.parentId ? store.get(act.parentId, owner) : null;
    const parentRevealed =
      parentExp && pastedUrl
        ? parentExp.chushanRevealedAnswers?.[pastedUrl] ?? null
        : null;
    const parentAttemptText =
      parentExp && pastedUrl
        ? parentExp.independentAttempts
            .find((a) => a.questionUrl === pastedUrl)
            ?.userAnswer?.trim() || ""
        : "";
    const explicitInitialThought = act.initialThought?.trim() || "";
    const seededThought =
      explicitInitialThought.length >= 2
        ? explicitInitialThought
        : parentAttemptText.length >= 2
          ? parentAttemptText
          : "";
    const targetParentId = act.parentId || null;

    // Reuse an existing exploration for the exact same Zhihu question URL (per lineage) so
    // the user's single evolving thought stays attached to that question (object constancy!)
    // and repeated Chushan "继续进山" clicks never create duplicate child mountains.
    if (pastedUrl) {
      const existing = store
        .list(owner)
        .find(
          (e) =>
            e.questionUrl === pastedUrl &&
            (e.parentId || null) === targetParentId,
        );
      if (existing) {
        const needsDetail = Boolean(cleanDetail && !existing.questionDetail);
        const needsSeedThought =
          seededThought.length >= 2 &&
          (existing.thoughtRevisions || []).length === 0 &&
          !existing.beforeText?.trim();
        const needsRevealedAnswers =
          Boolean(parentRevealed && parentRevealed.answers.length > 0) &&
          existing.zhihuAnswers.length === 0;
        const refreshed =
          needsDetail || needsSeedThought || needsRevealedAnswers
            ? store.update(existing.id, owner, (latest) => {
                const tsNow = now();
                const shouldSeed =
                  seededThought.length >= 2 &&
                  (latest.thoughtRevisions || []).length === 0 &&
                  !latest.beforeText?.trim();
                const shouldAttachAnswers =
                  Boolean(parentRevealed && parentRevealed.answers.length > 0) &&
                  latest.zhihuAnswers.length === 0;
                return {
                  ...latest,
                  questionDetail:
                    cleanDetail && !latest.questionDetail
                      ? cleanDetail
                      : latest.questionDetail,
                  zhihuAnswers: shouldAttachAnswers
                    ? parentRevealed!.answers
                    : latest.zhihuAnswers,
                  zhihuAnswersMode: shouldAttachAnswers
                    ? "live_api"
                    : latest.zhihuAnswersMode,
                  zhihuAnswersNote: shouldAttachAnswers
                    ? parentRevealed!.note || "已同步出山时展开的知乎公开回答摘要。"
                    : latest.zhihuAnswersNote,
                  answersNextOffset: shouldAttachAnswers
                    ? parentRevealed!.answers.length
                    : latest.answersNextOffset,
                  answersIsEnd: shouldAttachAnswers ? false : latest.answersIsEnd,
                  thoughtRevisions: shouldSeed
                    ? [{ text: seededThought, at: tsNow }]
                    : latest.thoughtRevisions,
                  beforeText: shouldSeed ? seededThought : latest.beforeText,
                  beforeSubmittedAt: shouldSeed
                    ? tsNow
                    : latest.beforeSubmittedAt,
                  stage: shouldSeed ? "action" : latest.stage,
                  updatedAt: tsNow,
                };
              })
            : existing;
        if (!zhihuRunner && refreshed.zhihuAnswersMode === "pending") {
          warmQuestionContext({
            questionTitle: refreshed.questionTitle,
            questionUrl: refreshed.questionUrl,
            env,
          });
        }
        return {
          exploration: publicExploration(refreshed),
          state: leverState(store, usageStore, env, owner),
        };
      }
    }

    let cleanTitle = rawTitle;
    if (pastedUrl) {
      if (starter && (cleanTitle === pastedUrl || cleanTitle.includes("zhihu.com"))) {
        cleanTitle = starter.title;
      } else if (cleanTitle.includes("zhihu.com")) {
        const stripped = cleanTitle
          .replace(/https?:\/\/\S+/gi, "")
          .replace(/(?:www\.|m\.)?zhihu\.com\/\S+/gi, "")
          .replace(/^[【「『《\s]+|[】」』》\s]+$/g, "")
          .replace(/\s*[-—–]\s*知乎\s*$/, "")
          .trim();
        cleanTitle = stripped.length >= 4 ? stripped : pastedUrl;
      }
    }

    const ts = now();
    const hasSeededThought = seededThought.length >= 2;
    const hasParentRevealedAnswers = Boolean(
      parentRevealed && parentRevealed.answers.length > 0,
    );
    const exploration: LeverExploration = {
      id: randomUUID(),
      owner,
      createdAt: ts,
      updatedAt: ts,
      parentId: targetParentId,
      questionTitle: cleanTitle,
      questionDetail: cleanDetail,
      questionUrl: pastedUrl,
      relatedQuestionUrl: null,
      relatedQuestionTitle: null,
      questionSource,
      domainHint: act.domainHint || starter?.domain || null,
      zhihuAnswers: hasParentRevealedAnswers ? parentRevealed!.answers : [],
      zhihuAnswersNote: hasParentRevealedAnswers
        ? parentRevealed!.note || "已同步出山时展开的知乎公开回答摘要。"
        : "正在拉取知乎公开回答摘要……",
      zhihuAnswersMode: hasParentRevealedAnswers ? "live_api" : "pending",
      answersNextOffset: hasParentRevealedAnswers
        ? parentRevealed!.answers.length
        : null,
      answersIsEnd: hasParentRevealedAnswers ? false : true,
      thoughtRevisions: hasSeededThought
        ? [{ text: seededThought, at: ts }]
        : [],
      answerComparisons: [],
      thoughtSynthesis: null,
      comparisonsError: null,
      inlineTries: [],
      activeInsight: null,
      beforeText: hasSeededThought ? seededThought : "",
      beforeUnsure: false,
      beforeSubmittedAt: hasSeededThought ? ts : null,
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
      stage: hasSeededThought ? "action" : "before",
    };

    store.save(exploration);

    if (!zhihuRunner && exploration.zhihuAnswersMode === "pending") {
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

  /* --- D-043 / D-045: Progressive answer loading, loadMore auto-compare & atomic merging --- */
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

      const newlyAddedUrls: string[] = [];
      let saved = store.update(act.id, owner, (latest) => {
        const seen = new Set(latest.zhihuAnswers.map((a) => a.url));
        const merged = [...latest.zhihuAnswers];
        for (const item of page.items) {
          if (!seen.has(item.url)) {
            seen.add(item.url);
            merged.push(item);
            newlyAddedUrls.push(item.url);
          }
        }
        return {
          ...latest,
          zhihuAnswers: merged,
          answersNextOffset: page.nextOffset,
          answersIsEnd: page.isEnd,
          updatedAt: now(),
        };
      });

      // D-045 / D-051 consistency fix: auto-compare newly loaded answers on both OpenAI & OpenRouter
      const thoughtNow = latestThoughtText(saved);
      const newlyAdded = saved.zhihuAnswers.filter((a) =>
        newlyAddedUrls.includes(a.url),
      );
      if (thoughtNow && newlyAdded.length > 0 && hasLeverModelConfigured(env)) {
        const existingSpotlights = (saved.answerComparisons || []).filter(
          (c) => c.spotlight,
        ).length;
        const remainingSpotlights = Math.max(0, 2 - existingSpotlights);
        try {
          reserveQuota(usageStore, env);
          const rawResult = await gateway.compareThought(
            {
              questionTitle: saved.questionTitle,
              questionDetail: saved.questionDetail
                ? smartHeadTailExcerpt(saved.questionDetail, 700)
                : null,
              userThought: thoughtNow,
              answers: compactAnswersForCompare(newlyAdded, 6, 1100),
              maxSpotlights: remainingSpotlights,
            },
            signal,
          );
          const safeNew = sanitizeAnswerComparisons(
            rawResult.comparisons,
            newlyAdded,
            remainingSpotlights,
          );
          saved = store.update(act.id, owner, (latest) => {
            // Only merge if the user hasn't concurrently edited their thought
            if (latestThoughtText(latest) !== thoughtNow) return latest;
            const prev = latest.answerComparisons || [];
            const seenCmp = new Set(prev.map((c) => c.answerUrl));
            const mergedCmp = [...prev];
            for (const c of safeNew) {
              if (!seenCmp.has(c.answerUrl)) {
                seenCmp.add(c.answerUrl);
                mergedCmp.push(c);
              }
            }
            return {
              ...latest,
              answerComparisons: mergedCmp,
              comparisonsError: null,
              updatedAt: now(),
            };
          });
        } catch {
          // Non-fatal: newly loaded answers stay visible even if incremental comparison fails
        }
      }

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
    const distilledSummary = exp.questionDetailSummary
      ? null
      : distillQuestionDetailFast(exp.questionDetail);

    // Atomic merge: never clobber concurrent thoughtRevisions or inlineTries
    let saved = store.update(act.id, owner, (latest) => {
      const isPlaceholderTitle =
        latest.questionTitle.startsWith("http") ||
        /^知乎问题 #\d+$/.test(latest.questionTitle);
      const effectiveTitle =
        isPlaceholderTitle && ctx.questionTitle
          ? ctx.questionTitle
          : latest.questionTitle;
      const seen = new Set(ctx.answers.map((a) => a.url));
      const preservedExtra = latest.zhihuAnswers.filter((a) => !seen.has(a.url));
      return {
        ...latest,
        questionTitle: effectiveTitle,
        questionDetailSummary:
          distilledSummary ?? latest.questionDetailSummary ?? null,
        questionUrl: latest.questionUrl, // P0-2: never overwrite with a related thread!
        relatedQuestionUrl: ctx.relatedQuestionUrl ?? latest.relatedQuestionUrl,
        relatedQuestionTitle: ctx.relatedQuestionTitle ?? latest.relatedQuestionTitle,
        zhihuAnswers: [...ctx.answers, ...preservedExtra],
        zhihuAnswersMode: ctx.mode,
        zhihuAnswersNote: ctx.note,
        answersNextOffset: ctx.nextOffset,
        answersIsEnd: ctx.isEnd,
        updatedAt: now(),
      };
    });

    // If user already saved a thought while answers were loading, run comparison now (unless client will stream via SSE)
    const thoughtAfterLoad = latestThoughtText(saved);
    if (
      !act.skipAutoCompare &&
      thoughtAfterLoad &&
      saved.zhihuAnswers.length > 0 &&
      (saved.answerComparisons || []).length === 0 &&
      hasLeverModelConfigured(env)
    ) {
      try {
        reserveQuota(usageStore, env);
        const rawResult = await gateway.compareThought(
          {
            questionTitle: saved.questionTitle,
            questionDetail: saved.questionDetail
              ? smartHeadTailExcerpt(saved.questionDetail, 700)
              : null,
            userThought: thoughtAfterLoad,
            answers: compactAnswersForCompare(saved.zhihuAnswers, 7, 1100),
            maxSpotlights: 2,
          },
          signal,
        );
        const safeComparisons = sanitizeAnswerComparisons(
          rawResult.comparisons,
          saved.zhihuAnswers,
          2,
        );
        saved = store.update(act.id, owner, (latest) => {
          if (latestThoughtText(latest) !== thoughtAfterLoad) return latest;
          return {
            ...latest,
            answerComparisons: safeComparisons,
            thoughtSynthesis: rawResult.synthesis,
            comparisonsError: null,
            updatedAt: now(),
          };
        });
      } catch {
        saved = store.update(act.id, owner, (latest) => {
          if (latestThoughtText(latest) !== thoughtAfterLoad) return latest;
          return {
            ...latest,
            comparisonsError: "回答已加载，暂时未能生成观点对照，可点击重试。",
            updatedAt: now(),
          };
        });
      }
    }

    return {
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-043 / D-045: Save/update ONE evolving personal thought, clear stale comparisons & synthesize --- */
  if (act.type === "save_thought") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const text = act.thoughtText.trim();
    if (text.length < 2) throw Error("请至少写下几个字的想法。");

    let fetchedCtx: Awaited<ReturnType<typeof fetchQuestionContext>> | null = null;
    if (exp.zhihuAnswersMode === "pending") {
      fetchedCtx = await fetchQuestionContext({
        questionTitle: exp.questionTitle,
        questionUrl: exp.questionUrl,
        env,
        runner: zhihuRunner,
      });
    }

    // Atomic merge: persist thought immediately and clear stale comparisons if text changed
    const persistedThought = store.update(act.id, owner, (latest) => {
      const prevRevs = latest.thoughtRevisions || [];
      const lastRev = prevRevs[prevRevs.length - 1];
      const changed = lastRev?.text !== text;
      const nextRevs = changed ? [...prevRevs, { text, at: now() }] : prevRevs;

      const mergedAnswers =
        fetchedCtx && latest.zhihuAnswers.length === 0
          ? fetchedCtx.answers
          : latest.zhihuAnswers;
      const isPlaceholderTitle =
        latest.questionTitle.startsWith("http") ||
        /^知乎问题 #\d+$/.test(latest.questionTitle);
      const effectiveTitle =
        fetchedCtx && isPlaceholderTitle && fetchedCtx.questionTitle
          ? fetchedCtx.questionTitle
          : latest.questionTitle;

      const distilledSummary = latest.questionDetailSummary
        ? latest.questionDetailSummary
        : distillQuestionDetailFast(latest.questionDetail);

      return {
        ...latest,
        questionTitle: effectiveTitle,
        questionDetailSummary: distilledSummary,
        relatedQuestionUrl:
          fetchedCtx?.relatedQuestionUrl ?? latest.relatedQuestionUrl,
        relatedQuestionTitle:
          fetchedCtx?.relatedQuestionTitle ?? latest.relatedQuestionTitle,
        zhihuAnswers: mergedAnswers,
        zhihuAnswersMode:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.mode
            : latest.zhihuAnswersMode,
        zhihuAnswersNote:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.note
            : latest.zhihuAnswersNote,
        answersNextOffset:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.nextOffset
            : latest.answersNextOffset,
        answersIsEnd:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.isEnd
            : latest.answersIsEnd,
        thoughtRevisions: nextRevs,
        // D-045 / D-053 consistency fix: clear stale comparisons, synthesis & Chushan candidates when thought changes
        answerComparisons: changed ? [] : latest.answerComparisons || [],
        thoughtSynthesis: changed ? null : latest.thoughtSynthesis ?? null,
        comparisonsError: null,
        activeInsight: changed ? null : latest.activeInsight ?? null,
        activeAnswerableQueries: changed
          ? []
          : latest.activeAnswerableQueries || [],
        answerableStatus: changed ? "idle" : latest.answerableStatus,
        answerableCandidates: changed ? [] : latest.answerableCandidates,
        answerableNote: changed ? "" : latest.answerableNote,
        beforeText: prevRevs[0]?.text || text,
        beforeSubmittedAt: latest.beforeSubmittedAt || now(),
        afterText: nextRevs.length >= 2 ? text : latest.afterText,
        afterSubmittedAt: nextRevs.length >= 2 ? now() : latest.afterSubmittedAt,
        stage: nextRevs.length >= 2 ? "reviewed" : "action",
        updatedAt: now(),
      };
    });

    if (persistedThought.zhihuAnswers.length === 0) {
      return {
        exploration: publicExploration(persistedThought),
        state: leverState(store, usageStore, env, owner),
      };
    }

    if (!hasLeverModelConfigured(env)) {
      return {
        exploration: publicExploration(persistedThought),
        state: leverState(store, usageStore, env, owner),
      };
    }

    try {
      reserveQuota(usageStore, env);
      const rawResult = await gateway.compareThought(
        {
          questionTitle: persistedThought.questionTitle,
          questionDetail: persistedThought.questionDetail
            ? smartHeadTailExcerpt(persistedThought.questionDetail, 700)
            : null,
          userThought: text,
          answers: compactAnswersForCompare(persistedThought.zhihuAnswers, 7, 1100),
          maxSpotlights: 2,
        },
        signal,
      );
      const safeComparisons = sanitizeAnswerComparisons(
        rawResult.comparisons,
        persistedThought.zhihuAnswers,
        2,
      );
      const saved = store.update(act.id, owner, (latest) => {
        // Guard against race: discard if user saved a newer thought while this call was in flight
        if (latestThoughtText(latest) !== text) return latest;
        return {
          ...latest,
          answerComparisons: safeComparisons,
          thoughtSynthesis: rawResult.synthesis,
          comparisonsError: null,
          updatedAt: now(),
        };
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    } catch (err) {
      // D-045 / D-053 consistency fix: NEVER keep stale comparisons on failure; surface actionable reason
      console.warn(
        "[jinshan:save_thought] provider failure:",
        describeProviderFailure(err),
      );
      const rawReason = friendlyProviderFailure(err).replace(
        /回答已保存/g,
        "想法已保存",
      );
      const saved = store.update(act.id, owner, (latest) => {
        if (latestThoughtText(latest) !== text) return latest;
        return {
          ...latest,
          answerComparisons: [],
          thoughtSynthesis: null,
          comparisonsError: rawReason.includes("已保存")
            ? rawReason
            : `想法已保存，${rawReason}`,
          updatedAt: now(),
        };
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    }
  }

  /* --- D-045: Explicit retry for failed viewpoint comparison --- */
  if (act.type === "retry_comparisons") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const text = latestThoughtText(exp);
    if (!text) throw Error("请先写下你的想法。");
    if (exp.zhihuAnswers.length === 0) {
      return {
        exploration: publicExploration(exp),
        state: leverState(store, usageStore, env, owner),
      };
    }
    reserveQuota(usageStore, env);
    try {
      const rawResult = await gateway.compareThought(
        {
          questionTitle: exp.questionTitle,
          questionDetail: exp.questionDetail
            ? smartHeadTailExcerpt(exp.questionDetail, 700)
            : null,
          userThought: text,
          answers: compactAnswersForCompare(exp.zhihuAnswers, 7, 1100),
          maxSpotlights: 2,
        },
        signal,
      );
      const safeComparisons = sanitizeAnswerComparisons(
        rawResult.comparisons,
        exp.zhihuAnswers,
        2,
      );
      const saved = store.update(act.id, owner, (latest) => {
        if (latestThoughtText(latest) !== text) return latest;
        return {
          ...latest,
          answerComparisons: safeComparisons,
          thoughtSynthesis: rawResult.synthesis,
          comparisonsError: null,
          updatedAt: now(),
        };
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    } catch (err) {
      const saved = store.update(act.id, owner, (latest) => ({
        ...latest,
        comparisonsError: friendlyProviderFailure(err),
        updatedAt: now(),
      }));
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    }
  }

  /* --- D-043 / D-045: Prepare 15-second inline "进山试一下" causally tied to discovered comparison (P0) --- */
  if (act.type === "prepare_inline_try") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const targetAnswer = exp.zhihuAnswers.find((a) => a.url === act.answerUrl);
    if (!targetAnswer) {
      throw Error("该回答不在当前已加载的知乎讨论中。");
    }

    const thoughtVersion = (exp.thoughtRevisions || []).length;
    const existingTries = exp.inlineTries || [];
    const already = existingTries.find(
      (t) =>
        t.answerUrl === targetAnswer.url &&
        (t.thoughtVersion ?? 0) === thoughtVersion,
    );
    if (already) {
      return {
        exploration: publicExploration(exp),
        state: leverState(store, usageStore, env, owner),
      };
    }

    // D-045 / D-049 / D-053: forward exact comparison/tension + full head+tail answer context,
    // coalescing concurrent server requests so prefetch + click never fires 2× M4 calls!
    const matchedCmp =
      (exp.answerComparisons || []).find((c) => c.answerUrl === targetAnswer.url) ||
      null;
    const coalesceKey = `prepare_try:${owner}:${act.id}:${targetAnswer.url}:${thoughtVersion}`;

    return coalesceByStore(store, coalesceKey, async () => {
      // Re-check persisted state in case an earlier coalesced run already finished
      const latestBefore = store.get(act.id, owner);
      if (!latestBefore) throw Error("找不到这条问题记录。");
      const alreadyNow = (latestBefore.inlineTries || []).find(
        (t) =>
          t.answerUrl === targetAnswer.url &&
          (t.thoughtVersion ?? 0) === thoughtVersion,
      );
      if (alreadyNow) {
        return {
          exploration: publicExploration(latestBefore),
          state: leverState(store, usageStore, env, owner),
        };
      }

      reserveQuota(usageStore, env);
      let design;
      try {
        design = await gateway.designInlineTry(
          {
            questionTitle: exp.questionTitle,
            questionDetail: exp.questionDetail
              ? smartHeadTailExcerpt(exp.questionDetail, 600)
              : null,
            userThought: latestThoughtText(exp),
            answerUrl: targetAnswer.url,
            answerSummary: smartHeadTailExcerpt(targetAnswer.summary, 1800),
            comparison: matchedCmp
              ? {
                  relation: matchedCmp.relation,
                  angleTag: matchedCmp.angleTag,
                  line: matchedCmp.line,
                  tensionQuestion: matchedCmp.tensionQuestion,
                }
              : null,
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
              thoughtVersion,
              mode: "predict_verify",
              userPremise: design.userPremise,
              shiftCondition: design.shiftCondition,
              sourceAngleTag: matchedCmp?.angleTag,
              sourceComparisonLine: matchedCmp?.line,
              prompt: design.prompt,
              options: design.options.map((o) => ({
                id: o.id,
                label: o.label,
                stance: o.stance,
              })),
              privateReveals: Object.fromEntries(
                design.options.map((o) => [
                  o.id,
                  {
                    outcome: o.outcome,
                    explanation: o.explanation,
                    reflectionPrompt: o.reflectionPrompt,
                  },
                ]),
              ),
              boundaryNote: design.boundaryNote,
              userSelectedId: null,
              completedAt: null,
              revealedOutcome: null,
              revealedExplanation: null,
              revealedReflectionPrompt: null,
            }
          : {
              answerUrl: targetAnswer.url,
              thoughtVersion,
              mode: "quick_rewrite",
              focusGap: design.focusGap,
              sourceAngleTag: matchedCmp?.angleTag,
              sourceComparisonLine: matchedCmp?.line,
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

      // Atomic merge: preserve completed tries from earlier thoughtVersions cleanly
      // by keying on (answerUrl, thoughtVersion) instead of overwriting prior history!
      const saved = store.update(act.id, owner, (latest) => {
        if ((latest.thoughtRevisions || []).length !== thoughtVersion) {
          return latest;
        }
        const currentTries = latest.inlineTries || [];
        const exactIdx = currentTries.findIndex(
          (t) =>
            t.answerUrl === record.answerUrl &&
            (t.thoughtVersion ?? 0) === thoughtVersion,
        );
        if (exactIdx >= 0) {
          return latest;
        }
        // Drop only uncompleted stale drafts for the same answerUrl; NEVER erase completed history
        const preserved = currentTries.filter(
          (t) => t.answerUrl !== record.answerUrl || Boolean(t.completedAt),
        );
        return {
          ...latest,
          inlineTries: [...preserved, record],
          updatedAt: now(),
        };
      });
      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    });
  }

  /* --- D-043 / D-045 / D-051: Commit inline prediction or rewrite & reveal outcome (P0-1, atomic) --- */
  if (act.type === "submit_inline_try") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const tries = exp.inlineTries || [];
    const currentVersion = (exp.thoughtRevisions || []).length;
    const target =
      tries.find(
        (t) =>
          t.answerUrl === act.answerUrl &&
          (t.thoughtVersion ?? 0) === currentVersion,
      ) ||
      [...tries].reverse().find((t) => t.answerUrl === act.answerUrl);
    if (!target) throw Error("请先展开该回答下的试一下卡片。");

    let updated: InlineTryRecord;
    if (target.mode === "predict_verify") {
      const selectedId = act.selectedId?.trim();
      if (!selectedId || !target.options?.some((o) => o.id === selectedId)) {
        throw Error("请先选出你的判断，再查看结果。");
      }
      const reveal = target.privateReveals?.[selectedId] || {
        outcome: "已记录你的判断。",
        explanation: "结合这条回答的前提再回头对照一次，看看条件变化带来了什么不同。",
        reflectionPrompt: "如果现在重看你刚才的想法，你会怎么用自己的话重新界定前提？",
      };
      updated = {
        ...target,
        userSelectedId: selectedId,
        completedAt: now(),
        revealedOutcome: reveal.outcome,
        revealedExplanation: reveal.explanation,
        revealedReflectionPrompt: reveal.reflectionPrompt ?? null,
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

    const saved = store.update(act.id, owner, (latest) => {
      const currentTries = [...(latest.inlineTries || [])];
      const idx = currentTries.findIndex(
        (t) =>
          t.answerUrl === updated.answerUrl &&
          (t.thoughtVersion ?? 0) === (updated.thoughtVersion ?? 0),
      );
      if (idx >= 0) currentTries[idx] = updated;
      else currentTries.push(updated);
      return {
        ...latest,
        inlineTries: currentTries,
        updatedAt: now(),
      };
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

  /* --- P0-3 / D-045 / D-049 / D-053 "出山 · 轮到你回答了": Coalesced, Cached-Query Refresh & Calibrated Recall --- */
  if (act.type === "load_answerable") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");

    const thoughtSnapshot = latestThoughtText(exp);
    const completedTries = (exp.inlineTries || []).filter((t) => Boolean(t.completedAt));
    const revs = exp.thoughtRevisions || [];
    const hasActiveProgress = revs.length > 0 || completedTries.length > 0;

    if (!exp.review && !hasActiveProgress) {
      throw Error("先写下一点你的想法，或对分歧点进山试一下，再来看适合你回答的新问题。");
    }

    const isRefresh = Boolean(act.refresh);
    const coalesceKey = `load_answerable:${owner}:${act.id}:${thoughtSnapshot}:${isRefresh ? "refresh" : "init"}`;

    return coalesceByStore(store, coalesceKey, async () => {
      const freshExp = store.get(act.id, owner);
      if (!freshExp) throw Error("找不到这次探索记录。");

      let demonstratedInsight =
        freshExp.review?.demonstratedInsight || freshExp.activeInsight || "";
      let searchQueries =
        (freshExp.review?.answerableQueries &&
        freshExp.review.answerableQueries.length > 0
          ? freshExp.review.answerableQueries
          : freshExp.activeAnswerableQueries) || [];

      if (!demonstratedInsight || searchQueries.length === 0) {
        reserveQuota(usageStore, env);
        try {
          const userRewrites = completedTries
            .filter(
              (t) => t.mode === "quick_rewrite" && Boolean(t.userRewrite?.trim()),
            )
            .map((t) => ({
              prompt: t.prompt,
              userRewrite: t.userRewrite!.trim(),
            }));
          const readTryMaterials = completedTries
            .filter((t) => t.mode === "predict_verify")
            .map((t) => ({
              prompt: t.prompt,
              userChoice:
                t.options?.find((o) => o.id === t.userSelectedId)?.label || "",
              aiExplanationShown: [t.revealedOutcome, t.revealedExplanation]
                .filter(Boolean)
                .join(" "),
            }));
          const distilled = await gateway.distillChushanInsight(
            {
              questionTitle: freshExp.questionTitle,
              userWrittenEvidence: {
                thoughtRevisions: revs.map((r) => r.text),
                userRewrites,
              },
              readTryMaterials,
            },
            signal,
          );
          // D-045 P1 fix: honest evidence-insufficiency gate — never fabricate understanding
          if (
            !distilled.evidenceSufficient ||
            !distilled.demonstratedInsight.trim() ||
            distilled.answerableQueries.length === 0
          ) {
            const saved = store.update(act.id, owner, (latest) => {
              if (latestThoughtText(latest) !== thoughtSnapshot) return latest;
              return {
                ...latest,
                activeInsight: null,
                activeAnswerableQueries: [],
                answerableStatus: "insufficient",
                answerableCandidates: [],
                answerableNote:
                  distilled.insufficientReason?.trim() ||
                  "目前还只有初步想法，先挑山路上标出的分歧点试一下，或补充你的判断依据，再出山匹配会更准。",
                updatedAt: now(),
              };
            });
            return {
              exploration: publicExploration(saved),
              state: leverState(store, usageStore, env, owner),
            };
          }
          demonstratedInsight = distilled.demonstratedInsight.trim();
          searchQueries = distilled.answerableQueries;
        } catch (err) {
          const saved = store.update(act.id, owner, (latest) => {
            if (latestThoughtText(latest) !== thoughtSnapshot) return latest;
            return {
              ...latest,
              answerableStatus: "error",
              answerableNote: friendlyProviderFailure(err),
              updatedAt: now(),
            };
          });
          return {
            exploration: publicExploration(saved),
            state: leverState(store, usageStore, env, owner),
          };
        }
      }

      // P0-3: Exclude EVERY Zhihu URL the owner has already visited or attempted across ALL explorations.
      // D-053: On explicit "换一批" refresh, also exclude currently shown candidates first so the user
      // gets genuinely fresh Zhihu questions instead of repeating the exact same 2 questions!
      const baseBlockedUrls = collectAllBlockedUrls(store, owner);
      const shownUrls = isRefresh
        ? freshExp.answerableCandidates.map((c) => c.url)
        : [];
      const primaryBlockedUrls =
        shownUrls.length > 0
          ? [...baseBlockedUrls, ...shownUrls]
          : baseBlockedUrls;

      let effectiveBlocked = primaryBlockedUrls;
      let pool = await discoverAnswerablePool({
        queries: searchQueries,
        blockedUrls: primaryBlockedUrls,
        env,
        runner: zhihuRunner,
      });

      if (
        (pool.mode !== "live_api" || pool.candidates.length === 0) &&
        shownUrls.length > 0
      ) {
        effectiveBlocked = baseBlockedUrls;
        pool = await discoverAnswerablePool({
          queries: searchQueries,
          blockedUrls: baseBlockedUrls,
          env,
          runner: zhihuRunner,
        });
      }

      if (pool.mode !== "live_api" || pool.candidates.length === 0) {
        const saved = store.update(act.id, owner, (latest) => {
          if (latestThoughtText(latest) !== thoughtSnapshot) return latest;
          return {
            ...latest,
            activeInsight: demonstratedInsight,
            activeAnswerableQueries: searchQueries,
            answerableStatus: "empty",
            answerableCandidates: [],
            answerableNote:
              "这次暂时没搜到刚好顺手迁移的新问题，可以换个角度或点一下重新找找。",
            updatedAt: now(),
          };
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
            originQuestion: freshExp.questionTitle,
            demonstratedInsight,
            userAfter: smartHeadTailExcerpt(thoughtSnapshot, 600),
            candidates: pool.candidates.slice(0, 10).map((c) => ({
              ...c,
              excerpt: smartHeadTailExcerpt(c.excerpt, 220),
            })),
          },
          signal,
        );
      } catch (err) {
        const saved = store.update(act.id, owner, (latest) => {
          if (latestThoughtText(latest) !== thoughtSnapshot) return latest;
          return {
            ...latest,
            activeInsight: demonstratedInsight,
            activeAnswerableQueries: searchQueries,
            answerableStatus: "error",
            answerableNote: friendlyProviderFailure(err),
            updatedAt: now(),
          };
        });
        return {
          exploration: publicExploration(saved),
          state: leverState(store, usageStore, env, owner),
        };
      }

      const safeCandidates = sanitizeAnswerableCandidates(
        rawPicks,
        pool.candidates,
        effectiveBlocked,
      );

      const saved = store.update(act.id, owner, (latest) => {
        if (latestThoughtText(latest) !== thoughtSnapshot) return latest;
        return {
          ...latest,
          activeInsight: demonstratedInsight,
          activeAnswerableQueries: searchQueries,
          answerableStatus: safeCandidates.length > 0 ? "ready" : "empty",
          answerableCandidates: safeCandidates,
          answerableNote:
            safeCandidates.length > 0
              ? "这些知乎新问题可以用你刚才的思路切入，且未在本应用展示过他人回答。"
              : "这次暂时没搜到刚好顺手迁移的新问题，可以换个角度或点一下重新找找。",
          updatedAt: now(),
        };
      });

      return {
        exploration: publicExploration(saved),
        state: leverState(store, usageStore, env, owner),
      };
    });
  }

  if (act.type === "mark_hint_opened") {
    const canonicalTarget = extractZhihuQuestionUrl(act.questionUrl);
    if (!canonicalTarget) {
      throw Error("目标知乎问题链接格式无效。");
    }
    const saved = store.update(act.id, owner, (latest) => {
      const prev = latest.openedHintUrls || [];
      if (prev.includes(canonicalTarget)) return latest;
      return {
        ...latest,
        openedHintUrls: [...prev, canonicalTarget],
        updatedAt: now(),
      };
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

    const assistedByHint = Boolean(
      act.assistedByHint || (exp.openedHintUrls || []).includes(canonicalTarget),
    );
    reserveQuota(usageStore, env);
    let rawReview;
    try {
      rawReview = await gateway.reviewAttempt(
        {
          targetQuestion: knownCandidate.title,
          originQuestion: exp.questionTitle,
          demonstratedInsight: insight,
          userAnswer,
          assistedByHint,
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
      assistedByHint,
      verdict: rawReview.verdict,
      quotedUserText: verifiedQuotes,
      feedbackHeadline: rawReview.feedbackHeadline,
      whatWorked: rawReview.whatWorked,
      nextRefinement: rawReview.nextRefinement,
    };

    const saved = store.update(act.id, owner, (latest) => ({
      ...latest,
      independentAttempts: [attempt, ...latest.independentAttempts],
      updatedAt: now(),
    }));

    return {
      attempt,
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-051: Bounded Socratic Counter-Questioning on a Specific Answer Discrepancy --- */
  if (act.type === "ask_discrepancy_followup") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const targetAnswer = exp.zhihuAnswers.find((a) => a.url === act.answerUrl);
    if (!targetAnswer) {
      throw Error("该回答不在当前已加载的知乎讨论中。");
    }
    const userQuestion = act.userQuestion.trim();
    if (userQuestion.length < 2) {
      throw Error("请写下你想追问的问题（至少 2 个字）。");
    }
    const prevTurns = exp.discrepancyFollowups?.[targetAnswer.url] || [];
    if (prevTurns.length >= MAX_FOLLOWUPS_PER_ANSWER) {
      throw Error(
        `这条分歧的追问已达到 ${MAX_FOLLOWUPS_PER_ANSWER} 轮上限，不妨在「我的想法」里用自己的话修订想法。`,
      );
    }
    if (!gateway.answerDiscrepancyFollowup) {
      throw Error("当前模型通道暂不支持分歧追问。");
    }
    const matchedCmp =
      (exp.answerComparisons || []).find((c) => c.answerUrl === targetAnswer.url) ||
      null;

    reserveQuota(usageStore, env);
    let reply;
    try {
      reply = await gateway.answerDiscrepancyFollowup(
        {
          questionTitle: exp.questionTitle,
          questionDetail: exp.questionDetail
            ? smartHeadTailExcerpt(exp.questionDetail, 500)
            : null,
          userThought: latestThoughtText(exp),
          answerSummary: smartHeadTailExcerpt(targetAnswer.summary, 2000),
          authorName: targetAnswer.authorName,
          authorBadgeText: targetAnswer.authorBadgeText,
          comparison: matchedCmp
            ? {
                relation: matchedCmp.relation,
                angleTag: matchedCmp.angleTag,
                line: matchedCmp.line,
                tensionQuestion: matchedCmp.tensionQuestion,
              }
            : null,
          previousTurns: prevTurns.map((t) => ({
            userQuestion: t.userQuestion,
            aiReply: t.aiReply,
          })),
          userQuestion,
        },
        signal,
      );
    } catch (err) {
      throw Error(friendlyProviderFailure(err));
    }

    const verifiedExcerpt =
      reply.groundedExcerpt &&
      verifyVerbatimQuotes([reply.groundedExcerpt], targetAnswer.summary).length > 0
        ? reply.groundedExcerpt.trim()
        : null;

    const turn: DiscrepancyFollowupTurn = {
      id: randomUUID(),
      userQuestion,
      aiReply: sanitizeAiProse(reply.reply),
      reflectionQuestion: reply.reflectionQuestion
        ? sanitizeAiProse(reply.reflectionQuestion)
        : null,
      groundedExcerpt: verifiedExcerpt,
      at: now(),
    };

    const saved = store.update(act.id, owner, (latest) => {
      const map = { ...(latest.discrepancyFollowups || {}) };
      const existing = map[targetAnswer.url] || [];
      if (existing.length >= MAX_FOLLOWUPS_PER_ANSWER) return latest;
      map[targetAnswer.url] = [...existing, turn];
      return {
        ...latest,
        discrepancyFollowups: map,
        updatedAt: now(),
      };
    });

    return {
      turn,
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    };
  }

  /* --- D-051: Spoiler-Gated Post-Submission Community Answer Reveal on Chushan Target --- */
  if (act.type === "reveal_chushan_answers") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这次探索记录。");
    const canonicalTarget = extractZhihuQuestionUrl(act.questionUrl);
    if (!canonicalTarget) {
      throw Error("目标知乎问题链接格式无效。");
    }

    // STRICT SPOILER-FREE GATE: refuse to fetch or reveal community answers BEFORE user submits!
    const submittedAttempt = exp.independentAttempts.find(
      (a) => a.questionUrl === canonicalTarget,
    );
    if (!submittedAttempt) {
      throw Error(
        "请先不看答案提交你的试答，交卷后再查看知乎原帖里的真实回答。",
      );
    }

    const cached = exp.chushanRevealedAnswers?.[canonicalTarget];
    if (cached && cached.answers.length > 0) {
      return {
        revealed: cached,
        exploration: publicExploration(exp),
        state: leverState(store, usageStore, env, owner),
      };
    }

    const ctx = await fetchQuestionContext({
      questionTitle: submittedAttempt.questionTitle,
      questionUrl: canonicalTarget,
      env,
      runner: zhihuRunner,
    });

    const entry: ChushanRevealedEntry = {
      questionUrl: canonicalTarget,
      fetchedAt: now(),
      mode: ctx.mode,
      note: ctx.note,
      answers: ctx.answers.slice(0, 5),
    };

    const saved = store.update(act.id, owner, (latest) => ({
      ...latest,
      chushanRevealedAnswers: {
        ...(latest.chushanRevealedAnswers || {}),
        [canonicalTarget]: entry,
      },
      updatedAt: now(),
    }));

    return {
      revealed: entry,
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

const compareStreamActionSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("save_thought"),
      id: z.string().min(1),
      thoughtText: z.string().min(2).max(4000),
    })
    .strict(),
  z
    .object({
      type: z.literal("retry_comparisons"),
      id: z.string().min(1),
    })
    .strict(),
]);

export type LeverCompareStreamEvent =
  | {
      type: "thought_saved";
      exploration: LeverExploration;
      state: ReturnType<typeof leverState>;
    }
  | {
      type: "phase";
      phase: "thinking" | "comparing";
      receivedChars: number;
    }
  | {
      type: "comparison";
      comparison: AnswerComparison;
    }
  | {
      type: "done";
      exploration: LeverExploration;
      state: ReturnType<typeof leverState>;
    }
  | {
      type: "cancelled";
      exploration: LeverExploration;
      state: ReturnType<typeof leverState>;
    }
  | {
      type: "error";
      error: string;
    };

/**
 * D-053 Leap 1: Real-time SSE progressive streaming handler for `save_thought`
 * and `retry_comparisons`. Atomically persists the user's thought FIRST,
 * streams each validated AnswerComparison live as `minimax/minimax-m4` emits
 * it, honors AbortSignal cleanly on user cancel, and atomically commits the
 * full schema-validated result at completion.
 */
export async function leverCompareThoughtStream(
  body: unknown,
  store: LeverStore,
  usageStore: Store,
  env: Env = process.env,
  onEvent: (event: LeverCompareStreamEvent) => void,
  deps?: {
    gateway?: LeverModelGateway;
    zhihuRunner?: ZhihuRunner;
    signal?: AbortSignal;
    now?: () => number;
  },
  owner = "local",
): Promise<void> {
  const parsed = compareStreamActionSchema.safeParse(body);
  if (!parsed.success) {
    throw new ActionInputError("输入尚未完整，请检查后重试。");
  }
  const act = parsed.data;
  const now = deps?.now ?? Date.now;
  const gateway = deps?.gateway ?? createOpenAILeverGateway(env);
  const signal = deps?.signal;
  const zhihuRunner = deps?.zhihuRunner;

  let targetExp: LeverExploration;
  let thoughtText: string;

  if (act.type === "save_thought") {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const text = act.thoughtText.trim();
    if (text.length < 2) throw new ActionInputError("请至少写下几个字的想法。");
    thoughtText = text;

    let fetchedCtx: Awaited<ReturnType<typeof fetchQuestionContext>> | null = null;
    if (exp.zhihuAnswersMode === "pending") {
      fetchedCtx = await fetchQuestionContext({
        questionTitle: exp.questionTitle,
        questionUrl: exp.questionUrl,
        env,
        runner: zhihuRunner,
      });
    }

    targetExp = store.update(act.id, owner, (latest) => {
      const prevRevs = latest.thoughtRevisions || [];
      const lastRev = prevRevs[prevRevs.length - 1];
      const changed = lastRev?.text !== text;
      const nextRevs = changed ? [...prevRevs, { text, at: now() }] : prevRevs;

      const mergedAnswers =
        fetchedCtx && latest.zhihuAnswers.length === 0
          ? fetchedCtx.answers
          : latest.zhihuAnswers;
      const isPlaceholderTitle =
        latest.questionTitle.startsWith("http") ||
        /^知乎问题 #\d+$/.test(latest.questionTitle);
      const effectiveTitle =
        fetchedCtx && isPlaceholderTitle && fetchedCtx.questionTitle
          ? fetchedCtx.questionTitle
          : latest.questionTitle;
      const distilledSummary = latest.questionDetailSummary
        ? latest.questionDetailSummary
        : distillQuestionDetailFast(latest.questionDetail);

      return {
        ...latest,
        questionTitle: effectiveTitle,
        questionDetailSummary: distilledSummary,
        relatedQuestionUrl:
          fetchedCtx?.relatedQuestionUrl ?? latest.relatedQuestionUrl,
        relatedQuestionTitle:
          fetchedCtx?.relatedQuestionTitle ?? latest.relatedQuestionTitle,
        zhihuAnswers: mergedAnswers,
        zhihuAnswersMode:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.mode
            : latest.zhihuAnswersMode,
        zhihuAnswersNote:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.note
            : latest.zhihuAnswersNote,
        answersNextOffset:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.nextOffset
            : latest.answersNextOffset,
        answersIsEnd:
          fetchedCtx && latest.zhihuAnswersMode === "pending"
            ? fetchedCtx.isEnd
            : latest.answersIsEnd,
        thoughtRevisions: nextRevs,
        answerComparisons: changed ? [] : latest.answerComparisons || [],
        thoughtSynthesis: changed ? null : latest.thoughtSynthesis ?? null,
        comparisonsError: null,
        activeInsight: changed ? null : latest.activeInsight ?? null,
        activeAnswerableQueries: changed
          ? []
          : latest.activeAnswerableQueries || [],
        answerableStatus: changed ? "idle" : latest.answerableStatus,
        answerableCandidates: changed ? [] : latest.answerableCandidates,
        answerableNote: changed ? "" : latest.answerableNote,
        beforeText: prevRevs[0]?.text || text,
        beforeSubmittedAt: latest.beforeSubmittedAt || now(),
        afterText: nextRevs.length >= 2 ? text : latest.afterText,
        afterSubmittedAt: nextRevs.length >= 2 ? now() : latest.afterSubmittedAt,
        stage: nextRevs.length >= 2 ? "reviewed" : "action",
        updatedAt: now(),
      };
    });

    onEvent({
      type: "thought_saved",
      exploration: publicExploration(targetExp),
      state: leverState(store, usageStore, env, owner),
    });

    if (targetExp.zhihuAnswers.length === 0 || !hasLeverModelConfigured(env)) {
      onEvent({
        type: "done",
        exploration: publicExploration(targetExp),
        state: leverState(store, usageStore, env, owner),
      });
      return;
    }
  } else {
    const exp = store.get(act.id, owner);
    if (!exp) throw Error("找不到这条问题记录。");
    const text = latestThoughtText(exp);
    if (!text) throw new ActionInputError("请先写下你的想法。");
    thoughtText = text;
    targetExp = exp;

    if (targetExp.zhihuAnswers.length === 0 || !hasLeverModelConfigured(env)) {
      onEvent({
        type: "done",
        exploration: publicExploration(targetExp),
        state: leverState(store, usageStore, env, owner),
      });
      return;
    }
  }

  try {
    reserveQuota(usageStore, env);
    const compareInput = {
      questionTitle: targetExp.questionTitle,
      questionDetail: targetExp.questionDetail
        ? smartHeadTailExcerpt(targetExp.questionDetail, 700)
        : null,
      userThought: thoughtText,
      answers: compactAnswersForCompare(targetExp.zhihuAnswers, 7, 1100),
      maxSpotlights: 2,
    };

    const rawResult = gateway.compareThoughtStream
      ? await gateway.compareThoughtStream(
          compareInput,
          {
            onPhase(phase, receivedChars) {
              if (!signal?.aborted) {
                onEvent({ type: "phase", phase, receivedChars });
              }
            },
            onComparison(comparison) {
              if (!signal?.aborted) {
                onEvent({ type: "comparison", comparison });
              }
            },
          },
          signal,
        )
      : await gateway.compareThought(compareInput, signal);

    if (signal?.aborted) {
      const latest = store.get(act.id, owner) ?? targetExp;
      onEvent({
        type: "cancelled",
        exploration: publicExploration(latest),
        state: leverState(store, usageStore, env, owner),
      });
      return;
    }

    const safeComparisons = sanitizeAnswerComparisons(
      rawResult.comparisons,
      targetExp.zhihuAnswers,
      2,
    );
    const saved = store.update(act.id, owner, (latest) => {
      if (latestThoughtText(latest) !== thoughtText) return latest;
      return {
        ...latest,
        answerComparisons: safeComparisons,
        thoughtSynthesis: rawResult.synthesis,
        comparisonsError: null,
        updatedAt: now(),
      };
    });
    onEvent({
      type: "done",
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    });
  } catch (err) {
    if (signal?.aborted) {
      const latest = store.get(act.id, owner) ?? targetExp;
      onEvent({
        type: "cancelled",
        exploration: publicExploration(latest),
        state: leverState(store, usageStore, env, owner),
      });
      return;
    }
    console.warn(
      `[jinshan:stream:${act.type}] provider failure:`,
      describeProviderFailure(err),
    );
    const reason = friendlyProviderFailure(err).replace(
      /回答已保存/g,
      "想法已保存",
    );
    const saved = store.update(act.id, owner, (latest) => {
      if (latestThoughtText(latest) !== thoughtText) return latest;
      return {
        ...latest,
        answerComparisons: [],
        thoughtSynthesis: null,
        comparisonsError:
          act.type === "save_thought" && !reason.includes("已保存")
            ? `想法已保存，${reason}`
            : reason,
        updatedAt: now(),
      };
    });
    onEvent({
      type: "done",
      exploration: publicExploration(saved),
      state: leverState(store, usageStore, env, owner),
    });
  }
}

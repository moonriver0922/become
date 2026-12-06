import { z } from "zod";
import { extractZhihuQuestionUrl } from "./general";

export const zhihuAnswerSnippetSchema = z
  .object({
    url: z.string().min(1),
    summary: z.string().min(1),
    contentType: z.string().optional(),
  })
  .strict();

export type ZhihuAnswerSnippet = z.infer<typeof zhihuAnswerSnippetSchema>;

export const zhihuCitedAngleSchema = z
  .object({
    angleTitle: z.string().min(1).max(60),
    coreClaim: z.string().min(1).max(260),
    hiddenPremise: z.string().min(1).max(200),
    sourceUrl: z.string().min(1),
  })
  .strict();

export type ZhihuCitedAngle = z.infer<typeof zhihuCitedAngleSchema>;

export const conditionComparePracticeSchema = z
  .object({
    mode: z.literal("condition_compare"),
    title: z.string().min(1).max(80),
    setup: z.string().min(1).max(320),
    connectionToZhihu: z.string().min(1).max(260),
    conditions: z
      .array(
        z
          .object({
            id: z.string().min(1).max(32),
            label: z.string().min(1).max(60),
            condition: z.string().min(1).max(220),
            result: z.string().min(1).max(240),
            takeaway: z.string().min(1).max(180),
          })
          .strict(),
      )
      .min(2)
      .max(3),
    actionPrompt: z.string().min(1).max(200),
    actionPlaceholder: z.string().min(1).max(140),
  })
  .strict();

export const textRewritePracticeSchema = z
  .object({
    mode: z.literal("text_rewrite"),
    title: z.string().min(1).max(80),
    setup: z.string().min(1).max(320),
    connectionToZhihu: z.string().min(1).max(260),
    originalText: z.string().min(10).max(520),
    focusHint: z.string().min(1).max(200),
    actionPrompt: z.string().min(1).max(200),
    actionPlaceholder: z.string().min(1).max(140),
  })
  .strict();

export const scenarioJudgePracticeSchema = z
  .object({
    mode: z.literal("scenario_judge"),
    title: z.string().min(1).max(80),
    setup: z.string().min(1).max(320),
    connectionToZhihu: z.string().min(1).max(260),
    scenario: z.string().min(10).max(420),
    options: z
      .array(
        z
          .object({
            id: z.string().min(1).max(32),
            label: z.string().min(1).max(120),
          })
          .strict(),
      )
      .min(2)
      .max(3),
    actionPrompt: z.string().min(1).max(200),
    actionPlaceholder: z.string().min(1).max(140),
  })
  .strict();

export const leverPracticeSchema = z.discriminatedUnion("mode", [
  conditionComparePracticeSchema,
  textRewritePracticeSchema,
  scenarioJudgePracticeSchema,
]);

export type LeverPractice = z.infer<typeof leverPracticeSchema>;

export const beforeReadingSchema = z
  .object({
    posture: z.enum(["misconception", "partial", "accurate", "unsure"]),
    acknowledgment: z.string().min(1).max(240),
  })
  .strict();

export type BeforeReading = z.infer<typeof beforeReadingSchema>;

export const prepareResultSchema = z
  .object({
    kind: z.enum(["direct_fact", "micro_practice"]),
    directAnswer: z.string().nullable(),
    beforeReading: beforeReadingSchema,
    zhihuAngles: z.array(zhihuCitedAngleSchema).max(3),
    practice: leverPracticeSchema.nullable(),
    factBoundaryNote: z.string().nullable(),
  })
  .strict();

export type PrepareResult = z.infer<typeof prepareResultSchema>;

export const afterReviewSchema = z
  .object({
    growthKind: z.enum(["revised", "deepened", "verified", "exploring"]),
    growthHeadline: z.string().min(1).max(120),
    quotedUserText: z.array(z.string().min(2).max(140)).max(3),
    whatHoldsUp: z.string().min(1).max(320),
    boundaryToWatch: z.string().min(1).max(280),
    demonstratedInsight: z.string().min(4).max(160),
    followUpSuggestions: z.array(z.string().min(2).max(100)).max(2),
    answerableQueries: z.array(z.string().min(2).max(60)).min(1).max(2),
  })
  .strict();

export type AfterReview = z.infer<typeof afterReviewSchema>;

export const answerablePickSchema = z
  .object({
    picks: z
      .array(
        z
          .object({
            candidateUrl: z.string().min(1),
            reason: z.string().min(6).max(180),
          })
          .strict(),
      )
      .max(2),
  })
  .strict();

export const attemptReviewSchema = z
  .object({
    verdict: z.enum(["applied", "partial", "needs_more_thought"]),
    quotedUserText: z.array(z.string().min(2).max(140)).max(2),
    feedbackHeadline: z.string().min(1).max(120),
    whatWorked: z.string().min(1).max(300),
    nextRefinement: z.string().min(1).max(260),
  })
  .strict();

export type AttemptReview = z.infer<typeof attemptReviewSchema>;

export type AnswerableCandidate = {
  url: string;
  title: string;
  reason: string;
  source: "live_api";
};

export type IndependentAttempt = {
  id: string;
  questionTitle: string;
  questionUrl: string;
  recommendationReason: string;
  userAnswer: string;
  submittedAt: number;
  verdict: "applied" | "partial" | "needs_more_thought";
  quotedUserText: string[];
  feedbackHeadline: string;
  whatWorked: string;
  nextRefinement: string;
};

export type LeverQuestionSource =
  | "zhihu_starter"
  | "zhihu_search"
  | "zhihu_url"
  | "user_question"
  | "followup";

export type LeverExploration = {
  id: string;
  owner: string;
  createdAt: number;
  updatedAt: number;
  parentId: string | null;
  questionTitle: string;
  questionUrl: string | null;
  questionSource: LeverQuestionSource;
  domainHint: string | null;
  zhihuAnswers: ZhihuAnswerSnippet[];
  zhihuAnswersNote: string;
  zhihuAnswersMode: "live_api" | "unavailable" | "pending";
  beforeText: string;
  beforeUnsure: boolean;
  beforeSubmittedAt: number | null;
  prepared: PrepareResult | null;
  actionSelectedId: string | null;
  actionExploredIds: string[];
  actionNote: string;
  afterText: string;
  afterSubmittedAt: number | null;
  review: AfterReview | null;
  answerableStatus: "idle" | "ready" | "empty" | "error";
  answerableNote: string;
  answerableCandidates: AnswerableCandidate[];
  independentAttempts: IndependentAttempt[];
  stage: "before" | "direct_fact" | "action" | "reviewed";
};

export type LeverStarter = {
  id: string;
  domain: string;
  actionCue: string;
  title: string;
  url: string;
  verifiedAt: string;
  beforeHints: string[];
};

function normalizeForQuoteCheck(text: string): string {
  return text
    .replace(/[“”"'「」『』《》]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Verifies every model-claimed quote is an exact verbatim substring of the
 * user's actual written prose (ignoring surrounding quotation marks/extra spaces).
 */
export function verifyVerbatimQuotes(
  quotes: string[],
  ...userSources: (string | null | undefined)[]
): string[] {
  const joined = userSources
    .map((s) => normalizeForQuoteCheck(String(s || "")))
    .filter(Boolean)
    .join("\n");
  if (!joined) return [];
  const compactJoined = joined.replace(/\s+/g, "");
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of quotes) {
    const cleaned = normalizeForQuoteCheck(raw);
    if (cleaned.length < 3) continue;
    const compact = cleaned.replace(/\s+/g, "");
    if (!joined.includes(cleaned) && !compactJoined.includes(compact)) continue;
    if (seen.has(compact)) continue;
    seen.add(compact);
    out.push(cleaned);
  }
  return out;
}

/**
 * Enforces AC-2: every Zhihu viewpoint cited in practice must point to an
 * actually retrieved Zhihu answer URL from this session.
 */
export function sanitizeZhihuAngles(
  angles: ZhihuCitedAngle[],
  realAnswers: ZhihuAnswerSnippet[],
): ZhihuCitedAngle[] {
  if (realAnswers.length === 0) return [];
  const allowedUrls = new Set(realAnswers.map((a) => a.url));
  const byQuestion = new Map<string, string>();
  for (const a of realAnswers) {
    const q = extractZhihuQuestionUrl(a.url);
    if (q && !byQuestion.has(q)) byQuestion.set(q, a.url);
  }
  const out: ZhihuCitedAngle[] = [];
  for (const angle of angles) {
    const rawUrl = angle.sourceUrl.trim();
    let matched: string | null = null;
    if (allowedUrls.has(rawUrl)) {
      matched = rawUrl;
    } else {
      const q = extractZhihuQuestionUrl(rawUrl);
      if (q && byQuestion.has(q)) matched = byQuestion.get(q)!;
    }
    if (!matched) continue;
    out.push({
      ...angle,
      sourceUrl: matched,
    });
  }
  return out.slice(0, 3);
}

/**
 * Enforces AC-4: capability-based "现在，轮到你回答了" picks may ONLY reference
 * real Zhihu question URLs from the live candidate pool, never origin or invented URLs.
 */
export function sanitizeAnswerableCandidates(
  picks: Array<{ candidateUrl: string; reason: string }>,
  realPool: Array<{ title: string; url: string }>,
  blockedUrls: string[],
): AnswerableCandidate[] {
  const blocked = new Set(
    blockedUrls
      .filter(Boolean)
      .map((u) => extractZhihuQuestionUrl(u) || u.trim()),
  );
  const poolByCanonical = new Map<string, { title: string; url: string }>();
  for (const item of realPool) {
    const canonical = extractZhihuQuestionUrl(item.url);
    if (!canonical || blocked.has(canonical)) continue;
    if (!poolByCanonical.has(canonical)) {
      poolByCanonical.set(canonical, { title: item.title, url: canonical });
    }
  }
  const out: AnswerableCandidate[] = [];
  const seen = new Set<string>();
  for (const pick of picks) {
    const canonical = extractZhihuQuestionUrl(pick.candidateUrl);
    if (!canonical || seen.has(canonical)) continue;
    const real = poolByCanonical.get(canonical);
    if (!real) continue;
    seen.add(canonical);
    out.push({
      url: real.url,
      title: real.title,
      reason: pick.reason.trim(),
      source: "live_api",
    });
    if (out.length >= 2) break;
  }
  return out;
}

export function growthKindLabel(
  kind: AfterReview["growthKind"],
): string {
  switch (kind) {
    case "revised":
      return "修正了原有直觉";
    case "deepened":
      return "看清了更深一层边界";
    case "verified":
      return "验证并深化了原有理解";
    default:
      return "迈出了主动思考的一步";
  }
}

export function attemptVerdictLabel(
  verdict: IndependentAttempt["verdict"],
): string {
  switch (verdict) {
    case "applied":
      return "已将刚才的理解独立运用到新问题";
    case "partial":
      return "已抓住核心方向，还可以再补一步";
    default:
      return "这是一次有价值的试答，值得再拆一层";
  }
}

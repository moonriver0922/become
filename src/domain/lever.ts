import { z } from "zod";
import { extractZhihuQuestionUrl } from "./general";

export const zhihuAnswerSnippetSchema = z
  .object({
    url: z.string().min(1),
    summary: z.string().min(1),
    contentType: z.string().optional(),
    authorName: z.string().optional(),
    authorBadgeText: z.string().optional(),
    voteUpCount: z.number().optional(),
    commentCount: z.number().optional(),
    editTime: z.number().optional(),
    authorityLevel: z.string().optional(),
    commentSnippets: z.array(z.string()).optional(),
    enrichedFromSearch: z.boolean().optional(),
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

/* --- D-043 / D-045 / D-046 Active Reading Layer & Honest Mountain Trail Contracts (进山 · Become) --- */

export const answerComparisonItemSchema = z
  .object({
    answerUrl: z.string().min(1),
    relation: z.enum(["adds_premise", "contrasts", "supports", "deepens"]),
    angleTag: z.string().min(2).max(18),
    answerDigest: z.string().min(10).max(110),
    line: z.string().min(4).max(80),
    spotlight: z.boolean(),
    tensionQuestion: z.string().max(76).nullable(),
    trailCue: z.string().min(4).max(52),
  })
  .strict();

export const thoughtSynthesisSchema = z
  .object({
    coveredAngles: z.array(z.string().min(2).max(20)).max(3),
    missingAngles: z.array(z.string().min(2).max(20)).max(3),
    synthesisLine: z.string().min(6).max(120),
  })
  .strict();

export const answerComparisonsOutputSchema = z
  .object({
    comparisons: z.array(answerComparisonItemSchema).max(10),
    synthesis: thoughtSynthesisSchema,
  })
  .strict();

export type AnswerComparison = z.infer<typeof answerComparisonItemSchema>;
export type ThoughtSynthesis = z.infer<typeof thoughtSynthesisSchema>;
export type CompareThoughtResult = z.infer<typeof answerComparisonsOutputSchema>;

export const inlineTryDesignSchema = z.discriminatedUnion("mode", [
  z
    .object({
      mode: z.literal("predict_verify"),
      userPremise: z.string().min(4).max(52),
      shiftCondition: z.string().min(6).max(68),
      prompt: z.string().min(6).max(180),
      options: z
        .array(
          z
            .object({
              id: z.string().min(1).max(24),
              label: z.string().min(1).max(64),
              stance: z.enum(["hold", "qualify", "flip", "unsure"]),
              outcome: z.string().min(4).max(120),
              explanation: z.string().min(8).max(220),
              reflectionPrompt: z.string().min(8).max(88),
            })
            .strict(),
        )
        .min(2)
        .max(3),
      boundaryNote: z.string().max(120).nullable(),
    })
    .strict(),
  z
    .object({
      mode: z.literal("quick_rewrite"),
      focusGap: z.string().min(4).max(52),
      prompt: z.string().min(6).max(180),
      originalSnippet: z.string().min(8).max(260),
      placeholder: z.string().min(4).max(100),
      boundaryNote: z.string().max(120).nullable(),
    })
    .strict(),
]);

export type InlineTryDesign = z.infer<typeof inlineTryDesignSchema>;

export const quickRewriteReviewSchema = z
  .object({
    outcome: z.string().min(4).max(120),
    explanation: z.string().min(8).max(240),
    quotedUserText: z.array(z.string().min(2).max(120)).max(2),
  })
  .strict();

export type QuickRewriteReview = z.infer<typeof quickRewriteReviewSchema>;

export const chushanInsightSchema = z
  .object({
    evidenceSufficient: z.boolean(),
    insufficientReason: z.string().max(140).nullable(),
    demonstratedInsight: z.string().max(140),
    answerableQueries: z.array(z.string().min(2).max(50)).max(3),
  })
  .strict();

export type ChushanInsight = z.infer<typeof chushanInsightSchema>;

export const discrepancyFollowupAnswerSchema = z
  .object({
    reply: z.string().min(8).max(320),
    reflectionQuestion: z.string().min(6).max(96).nullable(),
    groundedExcerpt: z.string().max(140).nullable(),
  })
  .strict();

export type DiscrepancyFollowupAnswer = z.infer<
  typeof discrepancyFollowupAnswerSchema
>;

export type DiscrepancyFollowupTurn = {
  id: string;
  userQuestion: string;
  aiReply: string;
  reflectionQuestion: string | null;
  groundedExcerpt: string | null;
  at: number;
};

export type ChushanRevealedEntry = {
  questionUrl: string;
  fetchedAt: number;
  mode: "live_api" | "unavailable";
  note: string;
  answers: ZhihuAnswerSnippet[];
};

export type ZhihuQuotaItem = {
  apiId: string;
  apiName: string;
  totalQuota: number;
  totalUsed: number;
  remainingQuota: number;
};

export const MAX_FOLLOWUPS_PER_ANSWER = 3;

export type ThoughtRevision = {
  text: string;
  at: number;
};

export type InlineTryRecord = {
  answerUrl: string;
  /** D-049: Revision count of user's thought when this try was generated */
  thoughtVersion?: number;
  mode: "predict_verify" | "quick_rewrite";
  prompt: string;
  userPremise?: string;
  shiftCondition?: string;
  focusGap?: string;
  sourceAngleTag?: string;
  sourceComparisonLine?: string;
  options?: Array<{
    id: string;
    label: string;
    stance?: "hold" | "qualify" | "flip" | "unsure";
  }>;
  /** Server-only hidden reveals stripped by publicExploration() until user commits prediction (P0-1) */
  privateReveals?: Record<
    string,
    { outcome: string; explanation: string; reflectionPrompt?: string | null }
  >;
  /**
   * D-053 Leap 2 (P0-1 safe): populated ONLY by publicExploration() AFTER
   * `completedAt` is set so users can inspect counterfactual outcomes for the
   * other options at zero extra M4 cost without ever leaking before commit.
   */
  postCommitReveals?: Record<
    string,
    { outcome: string; explanation: string; reflectionPrompt?: string | null }
  >;
  originalSnippet?: string;
  placeholder?: string;
  boundaryNote?: string | null;
  userSelectedId?: string | null;
  userRewrite?: string;
  completedAt?: number | null;
  revealedOutcome?: string | null;
  revealedExplanation?: string | null;
  revealedReflectionPrompt?: string | null;
  quotedUserText?: string[];
};

export type ZhihuHotItem = {
  rank: number;
  title: string;
  url: string;
  questionUrl: string | null;
  summary: string;
  thumbnailUrl: string;
};

export type ZhihuDiscoverItem = {
  title: string;
  url: string;
  topicTag: string;
};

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
  assistedByHint?: boolean;
  verdict: "applied" | "partial" | "needs_more_thought";
  quotedUserText: string[];
  feedbackHeadline: string;
  whatWorked: string;
  nextRefinement: string;
};

export type LeverQuestionSource =
  | "zhihu_starter"
  | "zhihu_discover"
  | "zhihu_search"
  | "zhihu_hot"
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
  /** D-049: Optional official Zhihu question background/summary when supplied by API (e.g. Hot List) */
  questionDetail?: string | null;
  /** Optional 200-300 char AI-distilled background summary when raw questionDetail is long (>260 chars) */
  questionDetailSummary?: string | null;
  /** Exact Zhihu question URL ONLY when user opened/pasted a real Zhihu question (P0-2) */
  questionUrl: string | null;
  /** Separately tracked related Zhihu discussion found for a free user question (P0-2) */
  relatedQuestionUrl?: string | null;
  relatedQuestionTitle?: string | null;
  questionSource: LeverQuestionSource;
  domainHint: string | null;
  zhihuAnswers: ZhihuAnswerSnippet[];
  zhihuAnswersNote: string;
  zhihuAnswersMode: "live_api" | "unavailable" | "pending";
  answersNextOffset?: number | null;
  answersIsEnd?: boolean;
  /** D-043 / D-045: Single continuously evolving personal thought & mountain trail synthesis */
  thoughtRevisions?: ThoughtRevision[];
  answerComparisons?: AnswerComparison[];
  thoughtSynthesis?: ThoughtSynthesis | null;
  comparisonsError?: string | null;
  inlineTries?: InlineTryRecord[];
  activeInsight?: string | null;
  /** D-053: Persisted Chushan search queries tied to activeInsight so "换一批" skips redundant M4 distillation */
  activeAnswerableQueries?: string[];
  /** Preserved D-042 fields for backward compatibility */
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
  answerableStatus: "idle" | "ready" | "empty" | "insufficient" | "error";
  answerableNote: string;
  answerableCandidates: AnswerableCandidate[];
  /** D-048: Server-persisted canonical Zhihu URLs where the user opened Chushan hints */
  openedHintUrls?: string[];
  /** D-051: Bounded Socratic follow-up turns keyed by answerUrl (read-only, max 3/answer) */
  discrepancyFollowups?: Record<string, DiscrepancyFollowupTurn[]>;
  /** D-051: Community answers revealed ONLY AFTER user submits an independent Chushan attempt */
  chushanRevealedAnswers?: Record<string, ChushanRevealedEntry>;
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
 * Enforces P0-2 strictly: every cited Zhihu viewpoint URL must match an EXACT
 * retrieved answer URL from this exploration — ZERO cross-answer URL remapping.
 */
export function sanitizeZhihuAngles(
  angles: ZhihuCitedAngle[],
  realAnswers: ZhihuAnswerSnippet[],
): ZhihuCitedAngle[] {
  if (realAnswers.length === 0) return [];
  const allowedUrls = new Set(realAnswers.map((a) => a.url));
  const out: ZhihuCitedAngle[] = [];
  for (const angle of angles) {
    const rawUrl = angle.sourceUrl.trim();
    if (!allowedUrls.has(rawUrl)) continue;
    out.push({ ...angle, sourceUrl: rawUrl });
  }
  return out.slice(0, 3);
}

const SPOTLIGHT_PRIORITY: Record<AnswerComparison["relation"], number> = {
  contrasts: 4,
  adds_premise: 3,
  deepens: 2,
  supports: 1,
};

/**
 * Enforces P0-2 strictly for per-answer comparisons AND deterministically caps
 * spotlight moments at <= maxSpotlights (default 2) per D-045 so only the
 * highest-leverage cognitive discrepancies invite a micro-practice.
 */
export function sanitizeAnswerComparisons(
  comparisons: AnswerComparison[],
  realAnswers: ZhihuAnswerSnippet[],
  maxSpotlights = 2,
): AnswerComparison[] {
  if (realAnswers.length === 0) return [];
  const allowed = new Set(realAnswers.map((a) => a.url));
  const seen = new Set<string>();
  const out: AnswerComparison[] = [];
  for (const c of comparisons) {
    const url = c.answerUrl.trim();
    if (!allowed.has(url) || seen.has(url)) continue;
    seen.add(url);
    const cleanTension = c.tensionQuestion?.trim() || null;
    out.push({
      answerUrl: url,
      relation: c.relation,
      angleTag: (c.angleTag || relationLabel(c.relation)).trim(),
      answerDigest: (c.answerDigest || c.line).trim(),
      line: c.line.trim(),
      spotlight: Boolean(c.spotlight),
      tensionQuestion: cleanTension,
      trailCue: (c.trailCue || c.line).trim(),
    });
  }

  const cap = Math.max(0, Math.floor(maxSpotlights));
  const spotlightCandidates = out
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => item.spotlight)
    .sort(
      (a, b) =>
        SPOTLIGHT_PRIORITY[b.item.relation] - SPOTLIGHT_PRIORITY[a.item.relation] ||
        a.index - b.index,
    );
  const keepSpotlight = new Set(
    spotlightCandidates.slice(0, cap).map((entry) => entry.item.answerUrl),
  );

  return out.map((item) => {
    const isSpot = keepSpotlight.has(item.answerUrl);
    return {
      ...item,
      spotlight: isSpot,
      tensionQuestion: isSpot ? item.tensionQuestion : null,
    };
  });
}

/**
 * Enforces P0-3 strictly: recommended new questions may ONLY reference real
 * live Zhihu question URLs from the candidate pool and never any URL already
 * visited or attempted across the user's history.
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

/**
 * Strips server-only unrevealed inline prediction outcomes (P0-1) before
 * sending explorations to the client. Only AFTER `completedAt` is set does it
 * surface `postCommitReveals` for zero-cost counterfactual inspection.
 */
export function publicExploration(exp: LeverExploration): LeverExploration {
  if (!exp.inlineTries || exp.inlineTries.length === 0) return exp;
  return {
    ...exp,
    inlineTries: exp.inlineTries.map((item) => {
      const {
        privateReveals,
        postCommitReveals: _ignored,
        ...rest
      } = item;
      if (
        item.completedAt &&
        privateReveals &&
        Object.keys(privateReveals).length > 0
      ) {
        return {
          ...rest,
          postCommitReveals: privateReveals,
        };
      }
      return rest;
    }),
  };
}

export function latestThoughtText(exp: LeverExploration): string {
  const revs = exp.thoughtRevisions;
  if (revs && revs.length > 0) return revs[revs.length - 1].text;
  return exp.afterText || exp.beforeText || "";
}

/**
 * Deterministic AI-copy hygiene (D-051): removes stray exclamation marks from
 * model-generated Chinese copy while NEVER touching user-authored strings.
 */
export function sanitizeAiProse(raw: string): string {
  return String(raw || "")
    .replace(/！+/g, "。")
    .replace(/!+/g, "。")
    .replace(/。{2,}/g, "。")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Resolves the InlineTryRecord matching the current thoughtVersion first,
 * falling back to any completed legacy try for the same answerUrl only when
 * checking historical completion.
 */
export function findCurrentInlineTry(
  tries: InlineTryRecord[] | undefined,
  answerUrl: string,
  thoughtVersion: number,
): InlineTryRecord | null {
  if (!tries || tries.length === 0) return null;
  const exact = tries.find(
    (t) =>
      t.answerUrl === answerUrl && (t.thoughtVersion ?? 0) === thoughtVersion,
  );
  if (exact) return exact;
  return tries.find((t) => t.answerUrl === answerUrl) || null;
}

export function relationLabel(relation: AnswerComparison["relation"]): string {
  switch (relation) {
    case "adds_premise":
      return "补上前提";
    case "contrasts":
      return "角度不同";
    case "supports":
      return "印证了你";
    default:
      return "更进一步";
  }
}

export function growthKindLabel(kind: AfterReview["growthKind"]): string {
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

export type TrailHonestySummary = {
  visitedAnswerCount: number;
  totalAnswerCount: number;
  /** Highest index along [start, ...answerStops, summit] reached contiguously without skipping */
  contiguousVisitedEnd: number;
  /** True ONLY when the user completed >=1 spotlight verification OR revised their own thought */
  hasGenuineCognitiveShift: boolean;
};

/**
 * D-046 Causal Trail Honesty: jumping straight to Summit must never fabricate
 * skipped views, solid unwalked paths, or a false sunrise celebration.
 */
export function evaluateTrailHonesty(input: {
  answerStopIds: string[];
  visitedIds: string[];
  completedSpotlightCount: number;
  thoughtRevisionCount: number;
}): TrailHonestySummary {
  const visited = new Set(input.visitedIds);
  let visitedAnswerCount = 0;
  for (const id of input.answerStopIds) {
    if (visited.has(id)) visitedAnswerCount++;
  }
  let contiguousVisitedEnd = 0;
  for (let i = 0; i < input.answerStopIds.length; i++) {
    if (visited.has(input.answerStopIds[i])) {
      contiguousVisitedEnd = i + 1;
    } else {
      break;
    }
  }
  const hasGenuineCognitiveShift =
    input.completedSpotlightCount > 0 || input.thoughtRevisionCount >= 2;
  if (
    contiguousVisitedEnd === input.answerStopIds.length &&
    visited.has("summit") &&
    hasGenuineCognitiveShift
  ) {
    contiguousVisitedEnd = input.answerStopIds.length + 1;
  }
  return {
    visitedAnswerCount,
    totalAnswerCount: input.answerStopIds.length,
    contiguousVisitedEnd,
    hasGenuineCognitiveShift,
  };
}

export const MAX_TRAIL_ANSWERS = 6;

export type SelectedTrailAnswer = {
  answer: ZhihuAnswerSnippet;
  comparison: AnswerComparison;
  answerIndex: number;
};

/**
 * D-053 Single Source of Truth: deterministically selects and orders the
 * compared answers placed onto the Mountain Trail (placing spotlight forks in
 * mid-climb) so both MountainTrailStage and QuestionStreamPage's "步道定位"
 * agree 100% on which answers sit on the trail.
 */
export function selectTrailAnswers(
  answers: ZhihuAnswerSnippet[],
  comparisons: AnswerComparison[],
  maxAnswers = MAX_TRAIL_ANSWERS,
): SelectedTrailAnswer[] {
  const matched: SelectedTrailAnswer[] = [];
  const cmpByUrl = new Map(comparisons.map((c) => [c.answerUrl, c]));
  answers.forEach((answer, answerIndex) => {
    const comparison = cmpByUrl.get(answer.url);
    if (comparison) {
      matched.push({ answer, comparison, answerIndex });
    }
  });

  const spotlights = matched.filter((m) => m.comparison.spotlight);
  const ordinary = matched.filter((m) => !m.comparison.spotlight);
  const ordinaryCap = Math.max(0, maxAnswers - spotlights.length);
  const pickedOrdinary = ordinary.slice(0, ordinaryCap);
  const firstHalfOrd = pickedOrdinary.slice(
    0,
    Math.ceil(pickedOrdinary.length / 2),
  );
  const secondHalfOrd = pickedOrdinary.slice(
    Math.ceil(pickedOrdinary.length / 2),
  );

  const chosen: SelectedTrailAnswer[] = [...firstHalfOrd];
  if (spotlights[0]) chosen.push(spotlights[0]);
  chosen.push(...secondHalfOrd);
  for (const extraSpot of spotlights.slice(1)) {
    if (chosen.length < maxAnswers) chosen.push(extraSpot);
  }
  return chosen;
}

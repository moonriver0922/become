import type { Grounding } from "./curriculum";
import { financeResourceNote, publicGrounding } from "./provenance";
import {
  tableSchema,
  answerFieldSchema,
  validatePresentation,
  safePresentation,
  type AnswerDraft,
} from "./task-presentation";
import { z } from "zod";
export const PROMPT_VERSION =
  "general-learning-policy-v2/story-cards-visual-v2";
export const RUBRIC_VERSION = "general-evidence-v1";
export const RECALL_INTERVAL = 86400000;
const text = (max: number) => z.string().trim().min(1).max(max);
export const diagnosticChoiceSchema = z
  .object({
    scenario: text(600),
    prompt: text(300),
    optionA: text(140),
    optionB: text(140),
  })
  .strict();
export const highlightMetricSchema = z
  .object({
    label: text(40),
    value: text(60),
    tone: z.enum(["positive", "negative", "neutral"]),
  })
  .strict();
export const caseStepSchema = z
  .object({
    tag: text(30),
    headline: text(80),
    detail: text(240),
  })
  .strict();
export const caseWalkthroughSchema = z
  .object({
    title: text(100),
    context: text(260),
    steps: z.array(caseStepSchema).min(2).max(3),
    verdict: text(220),
  })
  .strict();
export const storyContrastRowSchema = z
  .object({
    label: text(60),
    surface: text(180),
    reality: text(200),
  })
  .strict();
export const binaryCheckSchema = z
  .object({
    id: text(40),
    scenario: text(450),
    prompt: text(260),
    optionA: text(140),
    optionB: text(140),
    recommended: z.enum(["A", "B"]),
    feedbackA: text(300),
    feedbackB: text(300),
    takeaway: text(220),
  })
  .strict();
export const mentalLensSchema = z
  .object({
    title: text(80),
    corePrinciple: text(240),
    trap: text(220),
    truth: text(220),
    checkpoints: z.array(text(160)).min(2).max(3),
  })
  .strict();
export const storyGuideSchema = z
  .object({
    analogyTitle: text(100),
    analogyBody: text(650),
    analogyHighlights: z.array(highlightMetricSchema).min(2).max(3).nullable().optional(),
    mechanismTitle: text(100),
    mechanismSummary: text(500),
    mechanismPoints: z.array(text(200)).min(2).max(3).nullable().optional(),
    contrastRows: z.array(storyContrastRowSchema).min(2).max(4),
    keyRule: text(240),
    caseWalkthrough: caseWalkthroughSchema.nullable().optional(),
    checks: z.array(binaryCheckSchema).min(1).max(2),
    lens: mentalLensSchema,
  })
  .strict();
export const generatedStoryGuideSchema = storyGuideSchema.extend({
  analogyHighlights: z.array(highlightMetricSchema).min(2).max(3).nullable().default(null),
  mechanismPoints: z.array(text(200)).min(2).max(3).nullable().default(null),
  caseWalkthrough: caseWalkthroughSchema.nullable().default(null),
});
export const zhihuLinkSchema = z
  .object({
    id: text(80),
    title: text(200),
    url: z.url().startsWith("https://www.zhihu.com/question/"),
    source: z.enum(["verified_seed", "live_api", "user_pasted"]),
    verifiedAt: text(32),
    reason: text(200).optional(),
  })
  .strict();
export type DiagnosticChoice = z.infer<typeof diagnosticChoiceSchema>;
export type BinaryCheck = z.infer<typeof binaryCheckSchema>;
export type MentalLens = z.infer<typeof mentalLensSchema>;
export type StoryGuide = z.infer<typeof storyGuideSchema>;
export type ZhihuLink = z.infer<typeof zhihuLinkSchema>;
export type StoryProgress = {
  step: number;
  checkAnswers: Record<string, "A" | "B">;
  completedAt: number | null;
  lensCollectedAt: number | null;
};
export function extractZhihuQuestionUrl(input: string): string | null {
  const match = input.match(/https:\/\/www\.zhihu\.com\/question\/(\d+)/);
  return match ? `https://www.zhihu.com/question/${match[1]}` : null;
}
export function buildZhihuDraft(input: {
  questionTitle?: string;
  stance?: string | null;
  checkpoints?: string[];
  reasoning: string;
}): string {
  const parts: string[] = [];
  if (input.stance?.trim()) parts.push(`核心判断：${input.stance.trim()}`);
  parts.push(input.reasoning.trim());
  if (input.checkpoints?.length) {
    parts.push(
      `拆解这个问题的关键抓手：\n${input.checkpoints.map((c) => `- ${c}`).join("\n")}`,
    );
  }
  return parts.filter(Boolean).join("\n\n");
}
export const preferencesSchema = z
  .object({
    minutes: z.number().int().min(3).max(60).default(10),
    depth: z.enum(["overview", "practical", "deep"]).default("practical"),
  })
  .strict();
export type Preferences = z.infer<typeof preferencesSchema>;
export const planSchema = z
  .object({
    title: text(120),
    goal: text(500),
    why: text(700),
    minutes: z.number().int().min(3).max(60),
    diagnosticQuestion: text(1200),
    diagnosticChoice: diagnosticChoiceSchema.nullable().optional(),
    assumptions: z.array(text(300)).max(4),
    tags: z.array(text(60)).max(6),
  })
  .strict();
export const generatedPlanSchema = planSchema.extend({
  diagnosticChoice: diagnosticChoiceSchema.nullable().default(null),
});
export const criterionSchema = z
  .object({
    id: text(40),
    description: z.string().trim().min(1).max(500),
    critical: z.boolean(),
  })
  .strict();
export const taskSchema = z
  .object({
    title: text(120),
    context: text(2500),
    material: z.string().max(7000),
    question: text(2500),
    outputForm: z.enum([
      "explain",
      "critique",
      "decide",
      "diagnose",
      "create",
      "compare",
    ]),
    representation: text(150),
    operation: text(200),
    criteria: z.array(criterionSchema).min(2).max(4),
    reference: text(7000),
    resourceNote: text(1000),
    tables: z.array(tableSchema).max(3).optional(),
    answerFields: z.array(answerFieldSchema).max(6).optional(),
    stanceOptions: z.array(text(120)).max(3).nullable().optional(),
  })
  .strict();
export const generatedTaskSchema = taskSchema.extend({
  tables: z.array(tableSchema).max(3),
  answerFields: z.array(answerFieldSchema).max(6),
  stanceOptions: z.array(text(120)).max(3).nullable().default(null),
});
export const guideSchema = z
  .object({
    insight: text(400),
    explanation: text(3500),
    example: text(2500),
    story: storyGuideSchema.nullable().optional(),
    practice: taskSchema,
  })
  .strict();
export const generatedGuideSchema = guideSchema.extend({
  story: generatedStoryGuideSchema.nullable().default(null),
  practice: generatedTaskSchema,
});
export const coachingSchema = z
  .object({
    feedback: text(1800),
    hint: z.string().max(1500),
    ready: z.boolean(),
    verdict: z.enum(["ready", "developing", "rethink"]).optional(),
    headline: z.string().max(100).optional(),
    highlight: z.string().max(400).optional(),
    adaptation: text(500),
  })
  .strict();
export const dimensions = z.enum([
  "operation",
  "representation",
  "constraints",
  "context",
  "purpose",
  "uncertainty",
]);
export const transferSchema = z
  .object({
    task: taskSchema,
    changes: z.array(dimensions).max(6),
    rationale: text(1200),
  })
  .strict();
export const transferReviewSchema = z
  .object({
    selfContained: z.boolean(),
    criteriaAligned: z.boolean(),
    operationMatchesForm: z.boolean(),
    freshContext: z.boolean(),
    noAnswerLeak: z.boolean().optional(),
    isNewApplication: z.boolean(),
    sameSolutionPattern: z.boolean(),
    dimensions: z.array(dimensions).max(6),
    reason: text(1200),
  })
  .strict();
export const generatedTransferReviewSchema = transferReviewSchema.extend({
  noAnswerLeak: z.boolean(),
});
export const assessmentSchema = z
  .object({
    criteria: z
      .array(
        z
          .object({
            id: text(40),
            status: z.enum(["met", "needs_work", "undetermined"]),
            quote: z.string().max(2000),
            feedback: text(2000),
          })
          .strict(),
      )
      .min(2)
      .max(4),
    expression: z.string().max(1000),
    nextAction: text(1000),
  })
  .strict();
export type Plan = z.infer<typeof planSchema>;
export type Task = z.infer<typeof taskSchema>;
export type Guide = z.infer<typeof guideSchema>;
export type Coaching = z.infer<typeof coachingSchema>;
export type Transfer = z.infer<typeof transferSchema>;
export type TransferReview = z.infer<typeof transferReviewSchema>;
export type ModelStamp = {
  model: string;
  effort: string;
  promptVersion: string;
  at: number;
};
export type Assessment = {
  verdict: "pass" | "needs_work" | "undetermined";
  eligible: boolean;
  summary: string;
  criteria: {
    id: string;
    description: string;
    critical: boolean;
    status: string;
    quote: string;
    feedback: string;
  }[];
  expression: string;
  nextAction: string;
};
export type FrozenTask = {
  integrityHash?: string;
  grounding?: Grounding;
  id: string;
  data: Task;
  model: ModelStamp;
  review: TransferReview | null;
};
export type Attempt = {
  id: string;
  text: string;
  stance?: string | null;
  selectedCheckpoints?: string[];
  learnerProse?: string | null;
  task: FrozenTask;
  assisted: boolean;
  createdAt: number;
  rubricVersion: string;
  assessment: Assessment | null;
  evaluatedBy: ModelStamp | null;
  revision: string;
  contribution: { text: string; copiedAt: number | null };
  error: string | null;
};
export type Evidence = {
  id: string;
  attemptId: string;
  kind: "Independent" | "Retained";
  at: number;
  goal: string;
};
export type Recall = {
  id: string;
  sourceAttemptId: string;
  dueAt: number;
  completedAt: number | null;
  activeSessionId: string | null;
};
export type Stage =
  | "planning"
  | "diagnostic"
  | "preparing"
  | "practice"
  | "independent"
  | "submitted"
  | "complete";
export type Generation = "plan" | "guide" | "coach" | "transfer" | "evaluate";
export type PracticeTurn = {
  id: string;
  text: string;
  response: Coaching | null;
  at: number;
};
export type Session = {
  grounding?: Grounding;
  guideSourceIds?: string[];
  originQuestion?: ZhihuLink | null;
  targetQuestion?: ZhihuLink | null;
  storyProgress?: StoryProgress | null;
  id: string;
  topic: string;
  preferences: Preferences;
  createdAt: number;
  version: number;
  stage: Stage;
  plan: Plan | null;
  diagnosis: string;
  guide: Guide | null;
  practiceId: string | null;
  practiceHistory: { guide: Guide; turns: PracticeTurn[] }[];
  turns: { id: string; text: string; response: Coaching | null; at: number }[];
  task: FrozenTask | null;
  attempts: Attempt[];
  evidence: Evidence[];
  recalls: Recall[];
  draft: string;
  draftState: AnswerDraft | null;
  revisionDrafts: Record<string, string>;
  exposures: FrozenTask[];
  pending: {
    token: string;
    requestId: string;
    input: Record<string, unknown>;
    operation: Generation;
    until: number;
  } | null;
  error: string | null;
  mode: "practice" | "recall";
  parentId: string | null;
  parentRecallId: string | null;
  recallAssisted: boolean;
  needsConsolidation: boolean;
  runs: ModelStamp[];
};
export function publicTask(task: Task, sourceBacked = false) {
  return {
    title: task.title,
    context: task.context,
    material: task.material,
    question: task.question,
    outputForm: task.outputForm,
    resourceNote: sourceBacked ? financeResourceNote : task.resourceNote,
    stanceOptions: task.stanceOptions || [],
    ...safePresentation(task),
  };
}
export function canStartTransfer(s: Session) {
  return s.turns.length > 0 || !!s.storyProgress?.completedAt;
}
const normalized = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\p{N}\p{P}\p{Z}\s]/gu, "");
export function transferForm(form: Task["outputForm"]): Task["outputForm"] {
  return (
    {
      explain: "critique",
      create: "critique",
      critique: "create",
      decide: "critique",
      diagnose: "decide",
      compare: "create",
    } as const
  )[form];
}
export class LearningRuleError extends Error {}
export function validateTransfer(
  practice: Task,
  candidate: unknown,
  review: unknown,
) {
  const task = transferSchema.parse(candidate).task;
  validatePresentation(task);
  const decision = transferReviewSchema.parse(review);
  const cosmetic = task.outputForm === practice.outputForm;
  if (
    cosmetic ||
    task.outputForm !== transferForm(practice.outputForm) ||
    !decision.selfContained ||
    !decision.criteriaAligned ||
    !decision.operationMatchesForm ||
    !decision.freshContext ||
    decision.noAnswerLeak === false ||
    normalized(task.question) === normalized(practice.question) ||
    !decision.isNewApplication ||
    decision.sameSolutionPattern ||
    new Set(decision.dimensions).size < 2 ||
    !decision.dimensions.some(
      (d) => d === "operation" || d === "representation",
    )
  )
    throw new LearningRuleError(
      "这道题的迁移不足，正在保留进度；请重试生成新的应用任务。",
    );
  if (new Set(task.criteria.map((c) => c.id)).size !== task.criteria.length)
    throw new LearningRuleError("任务标准无效，请重新生成。");
  return task;
}
export function assertFreshTask(task: Task, exposures: FrozenTask[]) {
  const question = normalized(task.question);
  for (const old of exposures) {
    const previous = normalized(old.data.question);
    if (
      question === previous ||
      (previous.length >= 18 &&
        (question.includes(previous) || previous.includes(question))) ||
      (task.outputForm === old.data.outputForm &&
        normalized(task.operation) === normalized(old.data.operation) &&
        normalized(task.representation) === normalized(old.data.representation))
    )
      throw new LearningRuleError(
        "这道题与见过的任务过于相似，请重新生成迁移任务。",
      );
  }
}
export function evaluateEvidence(
  task: Task,
  original: string,
  raw: unknown,
  assisted: boolean,
  quoteSource?: string | null,
): Assessment {
  const result = assessmentSchema.parse(raw);
  const ids = task.criteria.map((c) => c.id);
  if (
    new Set(ids).size !== ids.length ||
    result.criteria.length !== ids.length ||
    new Set(result.criteria.map((c) => c.id)).size !== ids.length ||
    result.criteria.some((c) => !ids.includes(c.id))
  )
    throw Error("评估标准未完整对应题目，请重试。");
  const haystack =
    typeof quoteSource === "string" && quoteSource.trim().length > 0
      ? quoteSource
      : original;
  const criteria = task.criteria.map((c) => {
    const r = result.criteria.find((r) => r.id === c.id)!;
    const support = r.quote.trim().length > 0 && haystack.includes(r.quote);
    return {
      ...c,
      status: support ? r.status : "undetermined",
      quote: support ? r.quote : "",
      feedback: r.feedback,
    };
  });
  const verdict = criteria.some((c) => c.status === "needs_work" && c.critical)
    ? "needs_work"
    : criteria.some((c) => c.status !== "met")
      ? "undetermined"
      : "pass";
  return {
    verdict,
    eligible: verdict === "pass" && !assisted,
    summary:
      verdict === "pass"
        ? assisted
          ? "这次练习达到了标准，可以换个新任务独立验证。"
          : "这次独立应用得到了支持。"
        : verdict === "needs_work"
          ? "有一处关键理解值得再练。"
          : "还需要更多依据，暂不能确认达成。",
    criteria,
    expression: result.expression,
    nextAction: result.nextAction,
  };
}
export function publicSession(s: Session) {
  const currentGrounding = ["submitted", "complete"].includes(s.stage)
    ? s.attempts.at(-1)?.task.grounding
    : s.stage === "independent"
      ? s.task?.grounding
      : s.grounding
        ? { ...s.grounding, declaredSourceIds: s.guideSourceIds }
        : undefined;
  return {
    sources: publicGrounding(currentGrounding),
    nodeId: s.grounding?.node.id || null,
    originQuestion: s.originQuestion || null,
    targetQuestion: s.targetQuestion || null,
    storyProgress: s.storyProgress || null,
    mentalLens: s.guide?.story?.lens || null,
    id: s.id,
    topic: s.topic,
    preferences: s.preferences,
    createdAt: s.createdAt,
    version: s.version,
    stage: s.stage,
    plan: s.plan,
    diagnosis: s.diagnosis,
    guide:
      s.guide && ["practice", "complete"].includes(s.stage)
        ? {
            insight: s.guide.insight,
            explanation: s.guide.explanation,
            example: s.guide.example,
            story: s.guide.story || null,
            practice: publicTask(s.guide.practice, !!s.grounding),
          }
        : null,
    practiceId: s.practiceId,
    turns: s.stage === "independent" ? [] : s.turns,
    task: s.task
      ? {
          id: s.task.id,
          ...publicTask(s.task.data, !!s.grounding || !!s.task.grounding),
        }
      : null,
    attempts: s.attempts.map((a) => ({
      id: a.id,
      text: a.text,
      stance: a.stance || null,
      selectedCheckpoints: a.selectedCheckpoints || [],
      learnerProse: a.learnerProse || null,
      task: {
        id: a.task.id,
        ...publicTask(a.task.data, !!s.grounding || !!a.task.grounding),
      },
      assisted: a.assisted,
      createdAt: a.createdAt,
      rubricVersion: a.rubricVersion,
      assessment: a.assessment,
      evaluatedBy: a.evaluatedBy,
      revision: a.revision,
      contribution: a.contribution,
      error: a.error,
    })),
    evidence: s.evidence,
    recalls: s.recalls,
    draft: s.draft,
    draftState: s.draftState || null,
    pending:
      s.pending && s.pending.until > Date.now()
        ? {
            operation: s.pending.operation,
            requestId: s.pending.requestId,
            until: s.pending.until,
          }
        : null,
    error:
      s.error ||
      (s.pending && s.pending.until <= Date.now()
        ? "上次请求已过期，进度已保留，请重试。"
        : null),
    mode: s.mode,
    parentId: s.parentId,
    recallAssisted: s.recallAssisted,
    needsConsolidation: s.needsConsolidation,
  };
}
export type PublicSession = ReturnType<typeof publicSession>;

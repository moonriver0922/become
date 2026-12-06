import "./network-tuning";
import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import {
  afterReviewSchema,
  answerComparisonsOutputSchema,
  answerablePickSchema,
  attemptReviewSchema,
  chushanInsightSchema,
  inlineTryDesignSchema,
  prepareResultSchema,
  quickRewriteReviewSchema,
  type AfterReview,
  type AnswerComparison,
  type AttemptReview,
  type ChushanInsight,
  type InlineTryDesign,
  type LeverPractice,
  type PrepareResult,
  type QuickRewriteReview,
  type ZhihuAnswerSnippet,
  type ZhihuCitedAngle,
} from "../domain/lever";
import { modelClient } from "./learning-model";
import { modelConfig, type Env } from "./model-config";
import { ProviderOutputError } from "./ai-errors";

const LEVER_SYSTEM_POLICY = `You power 「进山 · Become」, a quiet, restrained Chinese cognitive layer embedded inside Zhihu Q&A reading ("看山无数，不如亲自进山一次").

Core discipline (strictly binding):
1. Step into the background: The real Zhihu question, the real community answers, and the user's own thinking are the stars — NEVER lecture, NEVER turn browsing into an exam or multi-step classroom.
2. Brevity & zero AI-ese: Natural, peer-level Chinese. Short crisp sentences. Zero exclamation marks (! or ！). Zero cheerleading ("太棒了", "非常好", "恭喜", "核心痛点"). Zero exam jargon ("知识点", "考核", "学习目标", "本课小结").
3. Traceable truth: Only reference exact supplied Zhihu answer URLs and summaries. Never pretend a short summary is full text; never invent quotes.
4. Respect the user: Never assume the user's initial thought is wrong. Never ghostwrite a Zhihu answer for them.`;

const COMPARE_INSTRUCTION = `Task: Given a Zhihu question, the user's own short thought ("我的想法"), and a list of real Zhihu answer summaries, produce ONE ultra-concise comparison line per answer showing how THAT specific answer relates to the user's thought.

Strict rules:
- Copy answerUrl verbatim from answers[].url. Never invent or swap URLs.
- relation must be honestly chosen:
  - "adds_premise": this answer adds a crucial condition or factor the user didn't mention yet;
  - "contrasts": this answer leans in a different direction or challenges an assumption in the user's thought;
  - "supports": this answer aligns with or gives concrete backing to the user's thought;
  - "deepens": this answer shares a similar direction and pushes one layer deeper.
- line: ONE sharp, natural Chinese sentence of 14–36 characters (NEVER long prose!). Speak directly to the concrete difference/connection without fluff (e.g. "补上了你没提到的背面散热与耗电发热", "他把成长归因于岗位自主权，而非是否稳定").
- If an answer summary is too vague or off-topic to meaningfully compare, simply omit it.`;

const INLINE_TRY_INSTRUCTION = `Task: Design ONE tiny, 15-second inline verification ("进山试一下") directly testing or applying the specific reasoning inside THIS ONE real Zhihu answer summary.

Strict rules:
- Ground directly in answerSummary (and userThought if provided). Never invent a generic textbook quiz.
- Choose ONE of 2 modes:
  1) "predict_verify" (default for causal, physical, financial, career, decision, or premise claims):
     - prompt: ONE crisp concrete condition-shift question (15–55 chars) testing the premise of this answer (e.g., "如果把冰箱背面的散热端放到窗外，其他条件不变，房间会怎样？").
     - options: 3 short crisp choices (each 4–24 chars), ALWAYS including an honest uncertain option like "还不确定".
     - For EACH option, provide:
       - outcome: 1 crisp sentence directly addressing that choice (e.g. "这个判断抓住了关键边界" or "再把散热端的位置算进来，结果会反过来" or "正好，我们沿着热量去向看一眼").
       - explanation: 1–2 concise sentences (<= 95 chars) revealing what actually happens and why, anchored in the specific condition shift.
  2) "quick_rewrite" (best ONLY for writing, expression, communication, or rhetoric answers):
     - prompt: 1 crisp 1-line invite (e.g. "下面这句话漏掉了听众不知道的前提，试着补上一句让新同事能听懂").
     - originalSnippet: 1–2 short realistic sentences illustrating the issue.
     - placeholder: short starting cue.
- boundaryNote: optional <= 45-char honest caveat (or null).`;

const REWRITE_REVIEW_INSTRUCTION = `Task: Give crisp, honest 2-sentence feedback on the user's 1-sentence rewrite in "进山试一下".

Rules:
- outcome: 1 concise sentence summarizing what changed in clarity/reasoning.
- explanation: 1–2 concise sentences pointing out what worked and one optional sharper angle. Never write a full replacement answer.
- quotedUserText: 1–2 exact verbatim substrings directly copied from userRewrite.`;

const CHUSHAN_INSIGHT_INSTRUCTION = `Task: Based ONLY on what the user actually wrote in their own thought revisions and completed inline verifications, distill:
1. demonstratedInsight: 1 concise sentence (15–60 chars) stating the transferable understanding or judgment lens the user genuinely expressed.
2. answerableQueries: 2 short plain Chinese Zhihu search queries (4–12 chars each, no punctuation) aimed at finding OTHER real Zhihu questions with a different surface scenario that the user could now try answering using this exact understanding.`;

const PREPARE_INSTRUCTION = `Task: Analyze the user's question, the real retrieved Zhihu answer summaries (if any), and the user's initial judgment (Before), then produce ONE focused micro-practice (or a direct_fact answer if pure factual lookup).

Rules for kind="micro_practice":
- beforeReading: honestly classify posture ("misconception" | "partial" | "accurate" | "unsure") and write 1 calm sentence acknowledging what the user already noticed or where the genuine question lies.
- zhihuAngles: extract 1-3 distinct perspectives ONLY from the supplied zhihuAnswers. Every angle MUST copy its exact sourceUrl verbatim from zhihuAnswers[].url. If zhihuAnswers is empty, return [].
- practice: choose the ONE standardized mode ("condition_compare" | "text_rewrite" | "scenario_judge") that naturally fits THIS question.
- practice.connectionToZhihu: 1 concise sentence linking this practice to the real Zhihu perspective(s).
- factBoundaryNote: optional 1-sentence caveat (or null).`;

const REVIEW_INSTRUCTION = `Task: Review the user's completed Before -> Action -> After cycle on this question.
- quotedUserText: copy 1-2 SHORT EXACT VERBATIM substrings directly from userAfter (or actionNote).
- Never ghostwrite a Zhihu answer.
- answerableQueries: 2 short Chinese Zhihu search queries (4-14 chars) targeting OTHER real Zhihu questions answerable with demonstratedInsight.`;

const MATCH_ANSWERABLE_INSTRUCTION = `Task: Select 0, 1, or 2 real Zhihu questions from candidates that the user is now genuinely equipped to try answering using their demonstratedInsight ("出山试试 · 现在，轮到你回答了").

Strict rules:
- ONLY pick candidateUrl values verbatim from the supplied candidates list. Never invent URLs.
- Reject off-topic posts, spam, gossip, or near-duplicates of originQuestion.
- A good pick has a DIFFERENT surface scenario from originQuestion, yet demonstratedInsight genuinely helps answer it.
- If NO candidate is a strong match, return {"picks": []} honestly.
- reason: 1 concise sentence explaining why the user's recent insight connects to this new question (kept concise and calm).`;

const REVIEW_ATTEMPT_INSTRUCTION = `Task: Give restrained, honest feedback on the user's unassisted independent answer to a newly recommended real Zhihu question.

Rules:
- The user answered WITHOUT seeing other people's answers and WITHOUT hints.
- verdict: "applied" | "partial" | "needs_more_thought".
- quotedUserText: 1–2 SHORT EXACT VERBATIM substrings directly copied from userAnswer.
- feedbackHeadline: 1 calm sentence.
- whatWorked: 1–2 concise sentences grounded in their actual words.
- nextRefinement: 1–2 concise sentences noting one angle to sharpen before deciding whether to share on Zhihu. Never ghostwrite a Zhihu answer.`;

export interface LeverModelGateway {
  compareThought(
    input: {
      questionTitle: string;
      userThought: string;
      answers: ZhihuAnswerSnippet[];
    },
    signal?: AbortSignal,
  ): Promise<AnswerComparison[]>;

  designInlineTry(
    input: {
      questionTitle: string;
      userThought: string;
      answerUrl: string;
      answerSummary: string;
    },
    signal?: AbortSignal,
  ): Promise<InlineTryDesign>;

  reviewQuickRewrite(
    input: {
      questionTitle: string;
      originalSnippet: string;
      answerSummary: string;
      userRewrite: string;
    },
    signal?: AbortSignal,
  ): Promise<QuickRewriteReview>;

  distillChushanInsight(
    input: {
      questionTitle: string;
      thoughtRevisions: string[];
      completedTries: Array<{ prompt: string; outcome: string; userInput: string }>;
    },
    signal?: AbortSignal,
  ): Promise<ChushanInsight>;

  prepare(
    input: {
      questionTitle: string;
      questionUrl: string | null;
      zhihuAnswers: ZhihuAnswerSnippet[];
      userBefore: string;
      beforeUnsure: boolean;
      parentContext?: {
        parentQuestion: string;
        parentAfter: string;
        parentInsight?: string;
      } | null;
    },
    signal?: AbortSignal,
  ): Promise<PrepareResult>;

  review(
    input: {
      questionTitle: string;
      zhihuAngles: ZhihuCitedAngle[];
      userBefore: string;
      beforeUnsure: boolean;
      practice: LeverPractice;
      actionSelectedId: string | null;
      actionExploredIds: string[];
      actionNote: string;
      userAfter: string;
    },
    signal?: AbortSignal,
  ): Promise<AfterReview>;

  matchAnswerable(
    input: {
      originQuestion: string;
      demonstratedInsight: string;
      userAfter: string;
      candidates: Array<{ title: string; url: string; excerpt: string }>;
    },
    signal?: AbortSignal,
  ): Promise<Array<{ candidateUrl: string; reason: string }>>;

  reviewAttempt(
    input: {
      targetQuestion: string;
      originQuestion: string;
      demonstratedInsight: string;
      userAnswer: string;
    },
    signal?: AbortSignal,
  ): Promise<AttemptReview>;
}

async function runLeverStructured<T extends z.ZodType>(
  stage: string,
  schema: T,
  instruction: string,
  envelope: unknown,
  env: Env,
  signal?: AbortSignal,
  fetcher?: typeof fetch,
): Promise<z.infer<T>> {
  const c = modelConfig(env);
  const effort =
    c.effort === "auto" || c.effort === "none" || c.effort === "low"
      ? c.effort
      : "low";
  const deadline = AbortSignal.timeout(c.timeoutMs);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;

  const stream = modelClient(env, fetcher).responses.stream(
    {
      model: c.model,
      ...(effort === "auto"
        ? {}
        : {
            reasoning: {
              effort: effort as "none" | "low" | "medium" | "high" | "xhigh",
            },
          }),
      store: false,
      max_output_tokens: c.maxOutputTokens,
      input: [
        {
          role: "system",
          content: `${LEVER_SYSTEM_POLICY}\n\nSTAGE: ${stage}\n${instruction}`,
        },
        {
          role: "user",
          content: JSON.stringify(envelope),
        },
      ],
      text: { format: zodTextFormat(schema, `jinshan_${stage}`) },
    },
    { signal: combined },
  );

  const response = await stream.finalResponse().catch((error: unknown) => {
    if (deadline.aborted && !signal?.aborted) {
      throw new OpenAI.APIConnectionTimeoutError();
    }
    throw error;
  });

  if (response.status !== "completed" || !response.output_parsed) {
    throw new ProviderOutputError();
  }
  return schema.parse(response.output_parsed);
}

export function createOpenAILeverGateway(
  env: Env = process.env,
  fetcher?: typeof fetch,
): LeverModelGateway {
  return {
    async compareThought(input, signal) {
      const res = await runLeverStructured(
        "compare_thought",
        answerComparisonsOutputSchema,
        COMPARE_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return res.comparisons;
    },
    async designInlineTry(input, signal) {
      const wrapped = z.object({ item: inlineTryDesignSchema }).strict();
      const res = await runLeverStructured(
        "inline_try",
        wrapped,
        INLINE_TRY_INSTRUCTION + "\nReturn the design inside the `item` field.",
        input,
        env,
        signal,
        fetcher,
      );
      return res.item;
    },
    reviewQuickRewrite(input, signal) {
      return runLeverStructured(
        "review_rewrite",
        quickRewriteReviewSchema,
        REWRITE_REVIEW_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
    },
    distillChushanInsight(input, signal) {
      return runLeverStructured(
        "chushan_insight",
        chushanInsightSchema,
        CHUSHAN_INSIGHT_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
    },
    prepare(input, signal) {
      return runLeverStructured(
        "lever_prepare",
        prepareResultSchema,
        PREPARE_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
    },
    review(input, signal) {
      return runLeverStructured(
        "lever_review",
        afterReviewSchema,
        REVIEW_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
    },
    async matchAnswerable(input, signal) {
      const res = await runLeverStructured(
        "lever_match_answerable",
        answerablePickSchema,
        MATCH_ANSWERABLE_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return res.picks;
    },
    reviewAttempt(input, signal) {
      return runLeverStructured(
        "lever_review_attempt",
        attemptReviewSchema,
        REVIEW_ATTEMPT_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
    },
  };
}

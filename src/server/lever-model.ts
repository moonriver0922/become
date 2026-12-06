import "./network-tuning";
import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import {
  afterReviewSchema,
  answerablePickSchema,
  attemptReviewSchema,
  prepareResultSchema,
  type AfterReview,
  type AttemptReview,
  type LeverPractice,
  type PrepareResult,
  type ZhihuAnswerSnippet,
  type ZhihuCitedAngle,
} from "../domain/lever";
import { modelClient } from "./learning-model";
import { modelConfig, type Env } from "./model-config";
import { ProviderOutputError } from "./ai-errors";

const LEVER_SYSTEM_POLICY = `You power Become ("从一个想问的问题，到一个能回答的问题"), a calm, restrained Chinese cognitive-transformation lever built on top of Zhihu's real Q&A ecosystem.

Core design principles (strictly binding):
1. Question sovereignty: NEVER replace the user's real question with a preset curriculum topic or textbook syllabus. Everything serves the exact question the user brought.
2. Traceable to real Zhihu content: When real Zhihu answer summaries are supplied, weave them directly into the micro-practice so the user tests, applies, or challenges real community reasoning. NEVER invent Zhihu quotes or pretend a short summary is a full answer. If no Zhihu summaries are supplied, say so honestly and return zhihuAngles: [].
3. Respect the user's starting point: NEVER assume the user's initial judgment ("Before") is wrong. Recognize accurate insight, partial intuition, misconception, and honest uncertainty without condescension or manufactured drama.
4. No forced practice for pure facts: If the user asks a simple factual lookup (date, definition with no tension, weather, simple lookup), return kind="direct_fact" with a crisp directAnswer and practice=null.
5. Editorial voice: Calm, peer-level, concise Chinese (The Economist / 晚点 restraint). Zero exclamation marks (! or ！). Zero cheerleading ("太棒了", "恭喜", "非常正确"). Zero exam/textbook jargon ("知识点", "考核要点", "本课小结", "核心痛点").
6. Honest human ownership: NEVER ghostwrite a Zhihu answer for the user. When giving feedback, quote exact verbatim substrings from the user's own text and focus on what holds up and one concrete boundary still worth checking.`;

const PREPARE_INSTRUCTION = `Task: Analyze the user's question, the real retrieved Zhihu answer summaries (if any), and the user's initial judgment (Before), then produce ONE focused micro-practice (or a direct_fact answer if pure factual lookup).

Rules for kind="micro_practice":
- beforeReading: honestly classify posture ("misconception" | "partial" | "accurate" | "unsure") and write 1 calm sentence acknowledging what the user already noticed or where the genuine question lies.
- zhihuAngles: extract 1-3 distinct perspectives ONLY from the supplied zhihuAnswers. Every angle MUST copy its exact sourceUrl verbatim from zhihuAnswers[].url. Do NOT force 3 conflicting views if the supplied summaries only express 1-2 angles. If zhihuAnswers is empty, return [].
- practice: choose the ONE standardized mode that naturally fits THIS question (do not force a single template onto every topic):
  1) "condition_compare": best for causal, physical, economic, financial, or premise-dependent questions where toggling 2-3 concrete conditions reveals how changing ONE condition flips or clarifies the outcome. Keep any numbers simple and transparently verified (never complex unverified formulas).
  2) "text_rewrite": best for writing, expression, communication, or clarity questions where inspecting a short flawed 2-4 sentence snippet and rewriting 1-2 sentences produces immediate firsthand clarity.
  3) "scenario_judge": best for career, decision, boundary, or open analytical questions where judging a realistic concrete scenario/counterexample tests the reasoning from Zhihu.
- practice.connectionToZhihu: 1 concise sentence explaining how this practice directly tests, compares, or applies the real Zhihu perspective(s) above.
- factBoundaryNote: if professional facts or summary limitations matter, add 1 concise caveat (otherwise null).`;

const REVIEW_INSTRUCTION = `Task: Review the user's completed Before -> Action -> After cycle on this question.

Rules:
- Compare userBefore and userAfter honestly. Set growthKind:
  - "revised" if the user genuinely corrected an earlier misconception or assumption;
  - "deepened" if the user kept a valid direction and added a sharper condition, mechanism, or boundary;
  - "verified" if the user started accurate and confirmed/applied it solidly in their own words;
  - "exploring" if the user's response is still brief or tentative.
- quotedUserText: copy 1-2 SHORT EXACT VERBATIM substrings (8-50 Chinese characters each) directly from userAfter (or actionNote if userAfter is very short). Every character must match verbatim — never paraphrase.
- whatHoldsUp: 1-2 crisp sentences grounded in what the user actually wrote.
- boundaryToWatch: 1-2 crisp sentences pointing to one subtle premise, edge case, or angle still worth checking — NEVER write a full replacement answer for the user.
- demonstratedInsight: 1 concise sentence stating the transferable mechanism or judgment principle the user ACTUALLY demonstrated (NOT what they merely saw on screen).
- followUpSuggestions: 2 natural next questions the user might genuinely wonder about next.
- answerableQueries: 2 short Chinese Zhihu search queries (4-14 characters each, plain keywords without punctuation) aimed at finding OTHER real Zhihu questions that can be answered using demonstratedInsight (different surface scenario, same underlying mechanism/lens — do not simply repeat the origin question).`;

const MATCH_ANSWERABLE_INSTRUCTION = `Task: Select 0, 1, or 2 real Zhihu questions from candidates that the user is now genuinely equipped to try answering using their demonstratedInsight ("现在，轮到你回答了").

Strict rules:
- ONLY pick candidateUrl values verbatim from the supplied candidates list. Never invent URLs.
- Reject off-topic posts, spam, pure gossip, or near-duplicates of originQuestion.
- A good pick has a DIFFERENT surface situation from originQuestion, yet demonstratedInsight genuinely helps analyze or answer it.
- If NO candidate is a genuinely strong capability match, return {"picks": []} honestly. Never force a weak match.
- For each pick, write a calm, specific 1-sentence reason connecting what the user just understood to the new question (e.g., "你刚才已经理清了……，这个问题背后的判断逻辑相通，现在或许可以试着自己回答。").`;

const REVIEW_ATTEMPT_INSTRUCTION = `Task: Give restrained, honest feedback on the user's unassisted independent answer to a newly recommended real Zhihu question.

Rules:
- The user answered WITHOUT seeing other people's answers and WITHOUT teaching hints.
- verdict: "applied" if they clearly applied the underlying reasoning to the new question; "partial" if they started well but missed a key link or condition; "needs_more_thought" if the answer stayed off-point or too thin.
- quotedUserText: copy 1-2 SHORT EXACT VERBATIM substrings directly from userAnswer.
- feedbackHeadline: 1 calm concise sentence summarizing how their attempt landed.
- whatWorked: 1-2 sentences grounded in their actual words.
- nextRefinement: 1-2 sentences pointing to one concrete way they could sharpen their own reasoning before deciding whether to share it on Zhihu. NEVER ghostwrite a complete Zhihu answer for them.`;

export interface LeverModelGateway {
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
      text: { format: zodTextFormat(schema, `become_${stage}`) },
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

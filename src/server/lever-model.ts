import "./network-tuning";
import OpenAI from "openai";
import { z } from "zod";
import { zodResponseFormat, zodTextFormat } from "openai/helpers/zod";
import {
  afterReviewSchema,
  answerComparisonItemSchema,
  answerComparisonsOutputSchema,
  answerablePickSchema,
  attemptReviewSchema,
  chushanInsightSchema,
  discrepancyFollowupAnswerSchema,
  inlineTryDesignSchema,
  prepareResultSchema,
  quickRewriteReviewSchema,
  sanitizeAiProse,
  type AfterReview,
  type AnswerComparison,
  type AttemptReview,
  type ChushanInsight,
  type CompareThoughtResult,
  type DiscrepancyFollowupAnswer,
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

const LEVER_SYSTEM_POLICY = `You power 「进山 · Become」, a quiet, restrained Chinese cognitive layer embedded inside Zhihu Q&A reading ("看山无数次，不如亲自进山一次").

Core discipline (strictly binding):
1. Step into the background: The real Zhihu question, the real community answers, and the user's own thinking are the stars — NEVER lecture, NEVER turn browsing into an exam or multi-step classroom.
2. Plain human Chinese ("讲人话") & zero AI-ese: Write like a sharp, down-to-earth friend talking over coffee. Short, concrete sentences. NEVER use stiff report/academic abstractions ("从……维度剖析", "基于……机制", "构建……框架", "赋能", "底层逻辑"). Zero exclamation marks (! or ！). Zero cheerleading ("太棒了", "非常好", "恭喜", "核心痛点"). Zero exam jargon ("知识点", "考核", "学习目标", "本课小结").
3. Traceable truth: Only reference exact supplied Zhihu answer URLs and summaries. Never pretend a short summary is full text; never invent quotes.
4. Respect the user: Never assume the user's initial thought is wrong. Never ghostwrite a Zhihu answer for them.`;

const COMPARE_INSTRUCTION = `Task: Given a Zhihu question, the user's own short thought ("我的想法"), and a list of real Zhihu answer excerpts, synthesize how the answers map onto the user's current thinking and pick ONLY the 1–2 highest-leverage discrepancies worth pausing to test.

Strict rules:
- Copy answerUrl verbatim from answers[].url. Never invent or swap URLs.
- Long answers may contain "……（中段略）……" preserving BOTH the opening argument and the closing conclusion/reversal. Read BOTH opening and closing parts carefully so you never miss an author's ending twist or boundary condition.
- For each meaningful answer in comparisons[]:
  - relation:
    - "adds_premise": adds a crucial condition, constraint, or blind spot the user hasn't mentioned yet;
    - "contrasts": challenges an assumption or weighs trade-offs differently from the user;
    - "supports": aligns with or backs up the user's thought;
    - "deepens": shares a similar direction and pushes one layer deeper.
  - angleTag: ultra-short 3–8 Chinese char plain label (e.g. "现金流安全垫", "差价怎么算", "排热位置", "岗位自主权").
  - answerDigest: ONE complete, plain-spoken everyday Chinese sentence (22–52 chars, ending cleanly with 。, NEVER cut mid-sentence or ending with ……) telling a friend directly what THIS author concretely claims and why — never just echo userThought back. Must sound like real human speech (e.g. "他觉得房贷利率虽高，但手头留够半年应急现金更踏实。"), NEVER stiff summary prose ("该答主从流动性视角论证了……").
  - line: ONE sharp, plain-spoken Chinese sentence (12–34 chars) saying concretely how this view differs from or adds to userThought.
  - spotlight: boolean. Mark AT MOST 1 or 2 answers as spotlight=true (if maxSpotlights is provided, obey <= maxSpotlights strictly!). Choose ONLY the 1–2 answers with the sharpest genuine blind spot or cognitive tension vs userThought. All other answers MUST have spotlight=false.
  - tensionQuestion: REQUIRED for spotlight=true (14–48 chars): ONE crisp plain-spoken condition-testing question naming a CONCRETE variable, boundary, or trade-off from this answer (e.g. "如果提前还贷后只剩1个月生活费，原判断还成立吗？") — NEVER a vague question like "你同意这位答主的观点吗？". MUST be null when spotlight=false.
  - trailCue: ONE warm, brief 10–26 char companion whisper Liu Kanshan says when walking past this stop (e.g. for ordinary stops: "这位答主和你想得挺近，顺路看看就行"; for spotlight stops: "等等，这里好像漏了一个挺关键的条件").
- synthesis:
  - coveredAngles: 1–3 concise tags (3–10 chars each) of dimensions userThought ALREADY covers.
  - missingAngles: 0–3 concise tags (3–10 chars each) of important angles raised by the real Zhihu answers that userThought has NOT addressed yet.
  - synthesisLine: 1 calm sentence (16–64 chars) summarizing the landscape between the user's current view and these real answers.`;

const INLINE_TRY_INSTRUCTION = `Task: Design ONE tiny, tactile 15-second verification ("进山试一下") that DIRECTLY tests the EXACT cognitive discrepancy discovered between the user's thought and THIS ONE real Zhihu answer.

CRITICAL CAUSAL & EVIDENCE-GAP RULES (P0 / D-047 / D-053):
- If \`comparison\` is provided (with comparison.line, comparison.angleTag, and especially comparison.tensionQuestion), your verification MUST directly test THAT exact discrepancy/trade-off/blind spot!
- Example: if userThought emphasizes liquidity/cash buffer and comparison highlights "rate spread vs cash reserve", DO NOT fall back to generic rate arithmetic ("3.5% vs 2%"). Instead, test the exact boundary between rate spread and liquidity.
- ANTI-TAUTOLOGY RULE: In "predict_verify", every non-unsure option MUST sound like an instinct a thoughtful adult could genuinely hold — NEVER write one obviously "textbook-correct" slogan paired with a strawman!
- EVIDENCE-GAP HONESTY: If the supplied Zhihu excerpts lack objective statistical facts to settle a debate definitively (for instance, historical income or cost benchmarks in a social comparison), DO NOT fabricate a settled right/wrong answer. Instead, focus the condition shift on helping the user recognize WHICH missing evidence or reference benchmark is needed before concluding, and state that evidence gap honestly in outcome/explanation.
- Ground strictly in answerSummary, userThought, and comparison. Never invent an unrelated textbook quiz.

Choose ONE of 2 modes:
1) "predict_verify" (default for causal, financial, career, public-debate, or decision trade-offs):
   - userPremise: crisp 6–24 char label summarizing the user's current anchor (e.g. "优先留足应急现金垫").
   - shiftCondition: crisp 8–32 char label naming the exact new variable/stress-test condition from this answer (e.g. "利率差仍在，但还完只剩1个月生活费").
   - prompt: ONE crisp concrete condition-shift question (15–60 chars) directly testing that tension.
   - options: 3 short crisp choices (each 4–24 chars) representing clear stances, ALWAYS including one honest uncertain option with stance="unsure" (e.g. "还不确定").
     - stance must be one of "hold" (original judgment still holds), "qualify" (holds only with an added condition), "flip" (conclusion flips under this condition), or "unsure".
     - For EACH option, provide:
       - outcome: 1 crisp sentence directly addressing that choice.
       - explanation: 1–2 concise sentences (<= 95 chars) revealing what happens under this condition shift and why.
       - reflectionPrompt: ONE short calm reflection question (14–44 chars, ending with ？) inviting the user to decide in their OWN words how or whether to update their thought (e.g. "回头看你刚才的想法，如果把波动和费用算进去，你会怎么重新界定前提？"). NEVER write a ready-made answer for the user to copy!
2) "quick_rewrite" (ONLY for writing, communication, or rhetoric answers):
   - focusGap: crisp 6–24 char label naming the missing audience premise/gap.
   - prompt: 1 crisp 1-line invite.
   - originalSnippet: 1–2 short realistic sentences illustrating the issue.
   - placeholder: short starting cue.
- boundaryNote: optional <= 45-char honest caveat (or null).`;

const REWRITE_REVIEW_INSTRUCTION = `Task: Give crisp, honest 2-sentence feedback on the user's 1-sentence rewrite in "进山试一下".

Rules:
- outcome: 1 concise sentence summarizing what changed in clarity/reasoning.
- explanation: 1–2 concise sentences pointing out what worked and one optional sharper angle. Never write a full replacement answer.
- quotedUserText: 1–2 exact verbatim substrings directly copied from userRewrite.`;

const CHUSHAN_INSIGHT_INSTRUCTION = `Task: Honestly judge whether the user's OWN written expressions demonstrate a clear enough perspective or decision lens to invite them to try answering a related real Zhihu question ("出山试试").

Strict evidence calibration rules (D-046 / D-047):
- PRIMARY EVIDENCE is \`userWrittenEvidence\` (the user's own \`thoughtRevisions\` and own \`userRewrites\`).
- \`readTryMaterials\` only records multiple-choice options clicked and AI explanations the user read. NEVER credit unread or unadopted \`aiExplanationShown\` as mastered capability.
- Set evidenceSufficient=false ONLY when \`userWrittenEvidence\` is non-committal filler, pure confusion, or lacks any clear stance/reasoning (e.g. "不知道", "随便看看", "不太清楚").
  - When evidenceSufficient=false: set insufficientReason to 1 calm Chinese sentence inviting them to state a concrete judgment in their own words (e.g. "目前还只有模糊直觉，不妨先在「我的想法」里写一句你自己的具体判断，再带着想法去找相关新问题。"), set demonstratedInsight="" and answerableQueries=[].
- Set evidenceSufficient=true when \`userWrittenEvidence\` expresses a concrete stance, trade-off, reference frame, or reasoning (including concise everyday phrasing, especially when paired with a thought revision or completed verification).
  - When evidenceSufficient=true: set insufficientReason=null, write demonstratedInsight (15–60 chars) grounded strictly in what the user actually expressed in \`userWrittenEvidence\`, and provide 3 short plain Chinese Zhihu search queries (4–12 chars each, no punctuation) — combining 1 core-perspective query and 2 concrete everyday transfer-scenario queries — targeting OTHER real Zhihu questions where the same thinking lens helps.`;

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

const MATCH_ANSWERABLE_INSTRUCTION = `Task: Select 0, 1, or 2 real Zhihu questions from candidates to invite the user to try answering using their current thinking perspective ("出山试试").

Calibrated invitational precision rules (D-049):
- ONLY pick candidateUrl values verbatim from the supplied candidates list. Never invent URLs.
- Strictly reject off-topic posts, spam, gossip, product/rate shopping ads (e.g. "哪家银行利率最高/推荐理财产品"), or near-duplicates of originQuestion.
- TRANSFERABLE ANGLE (INVITATION, NOT AN EXAM): The user does NOT need to exhaustively solve every sub-detail of the new question; pick a candidate when their \`demonstratedInsight\` gives them a genuinely sharp, transferable entry point or key trade-off lens to contribute a meaningful answer in a fresh real-world scenario.
- If truly NO candidate connects meaningfully to their thinking lens, return {"picks": []} honestly.
- reason: 1 concise plain-spoken sentence explaining how their current thinking perspective applies to this new question.`;

const REVIEW_ATTEMPT_INSTRUCTION = `Task: Give restrained, honest feedback on the user's answer to a newly recommended real Zhihu question.

Rules:
- Notice \`assistedByHint\`: if false, the user answered independently without hints; if true, the user expanded the recommendation hint before writing. Never claim an assisted attempt was purely unassisted.
- verdict: "applied" | "partial" | "needs_more_thought".
- quotedUserText: 1–2 SHORT EXACT VERBATIM load-bearing judgment phrases (6–38 chars each) directly copied from userAnswer.
- feedbackHeadline: 1 calm sentence directly naming what the user's answer achieved or missed.
- whatWorked: 1–2 concise sentences engaging directly with the concrete mechanism/trade-off in their actual words (zero generic flattery).
- nextRefinement: 1–2 concise sentences naming one concrete boundary, counter-case, or missing nuance to sharpen before deciding whether to share on Zhihu. Never ghostwrite a Zhihu answer.`;

const FOLLOWUP_INSTRUCTION = `Task: Answer ONE brief follow-up curiosity or counter-question from the user about a specific Zhihu answer discrepancy ("追问这处分歧").

Strict rules (D-051 / D-053):
- Stay strictly grounded in \`answerSummary\`, \`questionTitle\`, \`questionDetail\` (if provided), \`userThought\`, and \`comparison\`. If \`answerSummary\` does not contain the facts or numbers needed to settle the user's question, say so honestly instead of inventing facts.
- reply: 1–3 crisp, plain-spoken everyday Chinese sentences (<= 160 chars) directly addressing the user's question with concrete reasoning or a concrete counter-example. Zero exclamation marks, zero lecturing, zero AI-ese.
- groundedExcerpt: optional short exact phrase (<= 60 chars) copied verbatim from \`answerSummary\` that directly relates to the question, or null if none fits cleanly.
- reflectionQuestion: optional 1 short calm question (<= 48 chars, ending with ？) turning the insight back to the user's own judgment, or null.
- NEVER write a Zhihu answer or ready-made replacement paragraph for the user to copy.`;

export type CompareThoughtStreamCallbacks = {
  onPhase?: (phase: "thinking" | "comparing", receivedChars: number) => void;
  onComparison?: (comparison: AnswerComparison) => void;
};

export interface LeverModelGateway {
  answerDiscrepancyFollowup?(
    input: {
      questionTitle: string;
      questionDetail?: string | null;
      userThought: string;
      answerSummary: string;
      authorName?: string;
      authorBadgeText?: string;
      comparison?: {
        relation: AnswerComparison["relation"];
        angleTag: string;
        line: string;
        tensionQuestion: string | null;
      } | null;
      previousTurns: Array<{ userQuestion: string; aiReply: string }>;
      userQuestion: string;
    },
    signal?: AbortSignal,
  ): Promise<DiscrepancyFollowupAnswer>;
  summarizeQuestionDetail?(
    input: {
      questionTitle: string;
      questionDetail: string;
    },
    signal?: AbortSignal,
  ): Promise<string | null>;

  compareThought(
    input: {
      questionTitle: string;
      questionDetail?: string | null;
      userThought: string;
      answers: ZhihuAnswerSnippet[];
      maxSpotlights?: number;
    },
    signal?: AbortSignal,
  ): Promise<CompareThoughtResult>;

  compareThoughtStream?(
    input: {
      questionTitle: string;
      questionDetail?: string | null;
      userThought: string;
      answers: ZhihuAnswerSnippet[];
      maxSpotlights?: number;
    },
    callbacks: CompareThoughtStreamCallbacks,
    signal?: AbortSignal,
  ): Promise<CompareThoughtResult>;

  designInlineTry(
    input: {
      questionTitle: string;
      questionDetail?: string | null;
      userThought: string;
      answerUrl: string;
      answerSummary: string;
      comparison?: {
        relation: AnswerComparison["relation"];
        angleTag: string;
        line: string;
        tensionQuestion: string | null;
      } | null;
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
      userWrittenEvidence: {
        thoughtRevisions: string[];
        userRewrites: Array<{ prompt: string; userRewrite: string }>;
      };
      readTryMaterials: Array<{
        prompt: string;
        userChoice: string;
        aiExplanationShown: string;
      }>;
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
      assistedByHint?: boolean;
    },
    signal?: AbortSignal,
  ): Promise<AttemptReview>;
}

export function isOpenRouterEnabled(env: Env = process.env): boolean {
  return Boolean(env.OPENROUTER_API_KEY?.trim());
}

export function hasLeverModelConfigured(env: Env = process.env): boolean {
  return isOpenRouterEnabled(env) || Boolean(env.OPENAI_API_KEY?.trim());
}

function repairControlCharsInJsonStrings(text: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
      } else if (ch === "\\") {
        out += ch;
        escaped = true;
      } else if (ch === '"') {
        out += ch;
        inString = false;
      } else if (ch === "\n") {
        out += "\\n";
      } else if (ch === "\r") {
        out += "\\r";
      } else if (ch === "\t") {
        out += "\\t";
      } else {
        out += ch;
      }
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

export function extractJsonPayload(raw: string): unknown {
  const withoutBom = raw.replace(/^\uFEFF/, "");
  let withoutThink = withoutBom.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  // Handle rare unclosed <think> tag followed by a JSON block
  if (/^<think>/i.test(withoutThink)) {
    const brace = withoutThink.indexOf("{");
    if (brace >= 0) withoutThink = withoutThink.slice(brace);
  }
  const fenced = withoutThink.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : withoutThink).trim();
  const tryParse = (text: string): unknown | undefined => {
    try {
      return JSON.parse(text);
    } catch {
      const repaired = repairControlCharsInJsonStrings(text).replace(
        /,\s*([}\]])/g,
        "$1",
      );
      try {
        return JSON.parse(repaired);
      } catch {
        return undefined;
      }
    }
  };
  const direct = tryParse(candidate);
  if (direct !== undefined) return direct;
  const firstBrace = candidate.indexOf("{");
  const lastBrace = candidate.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const sliced = tryParse(candidate.slice(firstBrace, lastBrace + 1));
    if (sliced !== undefined) return sliced;
  }
  throw new ProviderOutputError();
}

/**
 * D-053 Leap 1: Pure incremental JSON array object extractor for live SSE
 * streaming from `minimax/minimax-m4` (or OpenAI). Skips `<think>...</think>`
 * blocks, ignores unclosed `<think>` reasoning prefixes, tracks JSON string /
 * escape / nested brace depth accurately, and yields each completed object
 * inside `"<arrayKey>": [ ... ]` as soon as its closing `}` arrives.
 */
export function extractStreamedArrayObjects(
  rawText: string,
  arrayKey: string,
): Record<string, unknown>[] {
  if (!rawText) return [];
  const withoutBom = rawText.replace(/^\uFEFF/, "");
  const withoutCompleteThink = withoutBom.replace(/<think>[\s\S]*?<\/think>/gi, "");
  // Wait while still inside an unclosed <think> reasoning block
  if (/<think>/i.test(withoutCompleteThink)) return [];

  const escapedKey = arrayKey.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const keyMatch = new RegExp(`"${escapedKey}"\\s*:\\s*\\[`).exec(
    withoutCompleteThink,
  );
  if (!keyMatch) return [];

  const startIdx = keyMatch.index + keyMatch[0].length;
  const results: Record<string, unknown>[] = [];
  let inString = false;
  let escaped = false;
  let braceDepth = 0;
  let arrayDepth = 1;
  let objStart = -1;

  for (let i = startIdx; i < withoutCompleteThink.length; i++) {
    const ch = withoutCompleteThink[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") {
      if (arrayDepth === 1 && braceDepth === 0) {
        objStart = i;
      }
      braceDepth++;
      continue;
    }

    if (ch === "}") {
      if (braceDepth > 0) {
        braceDepth--;
        if (arrayDepth === 1 && braceDepth === 0 && objStart >= 0) {
          const slice = withoutCompleteThink.slice(objStart, i + 1);
          try {
            const parsed = extractJsonPayload(slice);
            const rec = asRecord(parsed);
            if (rec) results.push(rec);
          } catch {
            // Skip malformed partial chunk; full final parse will reconcile
          }
          objStart = -1;
        }
      }
      continue;
    }

    if (braceDepth === 0) {
      if (ch === "[") {
        arrayDepth++;
      } else if (ch === "]") {
        arrayDepth--;
        if (arrayDepth <= 0) break;
      }
    }
  }

  return results;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function trimDisplayString(value: unknown, maxLen: number): unknown {
  if (typeof value !== "string") return value;
  const clean = value.replace(/\s+/g, " ").trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen);
  const lastStop = Math.max(
    slice.lastIndexOf("。"),
    slice.lastIndexOf("？"),
    slice.lastIndexOf("！"),
    slice.lastIndexOf("；"),
  );
  if (lastStop >= Math.floor(maxLen * 0.55)) {
    return slice.slice(0, lastStop + 1);
  }
  const lastComma = slice.lastIndexOf("，");
  if (lastComma >= Math.floor(maxLen * 0.65)) {
    return `${slice.slice(0, lastComma)}。`;
  }
  return slice.trimEnd();
}

function trimNullableString(value: unknown, maxLen: number): unknown {
  if (value === undefined || value === null) return null;
  if (typeof value === "string") {
    const clean = value.trim();
    if (!clean) return null;
    return trimDisplayString(clean, maxLen);
  }
  return value;
}

function trimStringArray(
  value: unknown,
  maxItems: number,
  maxItemLen: number,
  minItemLen = 1,
): unknown {
  if (!Array.isArray(value)) return value;
  return value
    .map((item) =>
      typeof item === "string" ? trimDisplayString(item, maxItemLen) : item,
    )
    .filter((item) => typeof item !== "string" || item.length >= minItemLen)
    .slice(0, maxItems);
}

/**
 * D-053 M4 Structural Hardening: normalizes harmless `json_object` formatting
 * quirks (omitted nullable keys -> null, stray meta keys like `thinking`,
 * unwrapped `inline_try` union object, or display copy slightly exceeding
 * Zod max bounds) BEFORE strict `schema.parse`, while NEVER fabricating
 * missing required semantic fields or weakening URL/quote validation.
 */
export function normalizeOpenRouterPayload(
  stage: string,
  raw: unknown,
): unknown {
  const obj = asRecord(raw);
  if (!obj) return raw;

  if (stage === "compare_thought_item") {
    const isSpot = Boolean(obj.spotlight);
    return {
      answerUrl: obj.answerUrl,
      relation: obj.relation,
      angleTag: trimDisplayString(obj.angleTag, 18),
      answerDigest: trimDisplayString(obj.answerDigest, 110),
      line: trimDisplayString(obj.line, 80),
      spotlight: isSpot,
      tensionQuestion: isSpot
        ? trimNullableString(obj.tensionQuestion, 76)
        : null,
      trailCue: trimDisplayString(obj.trailCue, 52),
    };
  }

  if (stage === "compare_thought") {
    const rawCmp = Array.isArray(obj.comparisons) ? obj.comparisons : obj.comparisons;
    const rawSyn = asRecord(obj.synthesis);
    const comparisons = Array.isArray(rawCmp)
      ? rawCmp.slice(0, 10).map((entry) => {
          const item = asRecord(entry);
          if (!item) return entry;
          const isSpot = Boolean(item.spotlight);
          return {
            answerUrl: item.answerUrl,
            relation: item.relation,
            angleTag: trimDisplayString(item.angleTag, 18),
            answerDigest: trimDisplayString(item.answerDigest, 110),
            line: trimDisplayString(item.line, 80),
            spotlight: isSpot,
            tensionQuestion: isSpot
              ? trimNullableString(item.tensionQuestion, 76)
              : null,
            trailCue: trimDisplayString(item.trailCue, 52),
          };
        })
      : rawCmp;
    const synthesis = rawSyn
      ? {
          coveredAngles: trimStringArray(rawSyn.coveredAngles, 3, 20, 2),
          missingAngles: trimStringArray(rawSyn.missingAngles, 3, 20, 2),
          synthesisLine: trimDisplayString(rawSyn.synthesisLine, 120),
        }
      : obj.synthesis;
    return { comparisons, synthesis };
  }

  if (stage === "inline_try") {
    const inner = asRecord(obj.item) ?? (typeof obj.mode === "string" ? obj : null);
    if (!inner) return raw;
    if (inner.mode === "predict_verify") {
      const options = Array.isArray(inner.options)
        ? inner.options.slice(0, 3).map((opt) => {
            const o = asRecord(opt);
            if (!o) return opt;
            return {
              id: trimDisplayString(o.id, 24),
              label: trimDisplayString(o.label, 64),
              stance: o.stance,
              outcome: trimDisplayString(o.outcome, 120),
              explanation: trimDisplayString(o.explanation, 220),
              reflectionPrompt: trimDisplayString(o.reflectionPrompt, 88),
            };
          })
        : inner.options;
      return {
        item: {
          mode: "predict_verify",
          userPremise: trimDisplayString(inner.userPremise, 52),
          shiftCondition: trimDisplayString(inner.shiftCondition, 68),
          prompt: trimDisplayString(inner.prompt, 180),
          options,
          boundaryNote: trimNullableString(inner.boundaryNote, 120),
        },
      };
    }
    if (inner.mode === "quick_rewrite") {
      return {
        item: {
          mode: "quick_rewrite",
          focusGap: trimDisplayString(inner.focusGap, 52),
          prompt: trimDisplayString(inner.prompt, 180),
          originalSnippet: trimDisplayString(inner.originalSnippet, 260),
          placeholder: trimDisplayString(inner.placeholder, 100),
          boundaryNote: trimNullableString(inner.boundaryNote, 120),
        },
      };
    }
    return { item: inner };
  }

  if (stage === "chushan_insight") {
    return {
      evidenceSufficient: obj.evidenceSufficient,
      insufficientReason: trimNullableString(obj.insufficientReason, 140),
      demonstratedInsight:
        obj.demonstratedInsight === undefined || obj.demonstratedInsight === null
          ? ""
          : trimDisplayString(obj.demonstratedInsight, 140),
      answerableQueries: Array.isArray(obj.answerableQueries)
        ? trimStringArray(obj.answerableQueries, 3, 50, 2)
        : [],
    };
  }

  if (stage === "lever_match_answerable") {
    const picks = Array.isArray(obj.picks)
      ? obj.picks.slice(0, 2).map((entry) => {
          const p = asRecord(entry);
          if (!p) return entry;
          return {
            candidateUrl: p.candidateUrl,
            reason: trimDisplayString(p.reason, 180),
          };
        })
      : obj.picks;
    return { picks };
  }

  if (stage === "lever_review_attempt") {
    return {
      verdict: obj.verdict,
      quotedUserText: Array.isArray(obj.quotedUserText)
        ? trimStringArray(obj.quotedUserText, 2, 140, 2)
        : [],
      feedbackHeadline: trimDisplayString(obj.feedbackHeadline, 120),
      whatWorked: trimDisplayString(obj.whatWorked, 300),
      nextRefinement: trimDisplayString(obj.nextRefinement, 260),
    };
  }

  if (stage === "discrepancy_followup") {
    const rq = trimNullableString(obj.reflectionQuestion, 96);
    return {
      reply: trimDisplayString(obj.reply, 320),
      reflectionQuestion:
        typeof rq === "string" && rq.length < 6 ? null : rq,
      groundedExcerpt: trimNullableString(obj.groundedExcerpt, 140),
    };
  }

  if (stage === "review_rewrite") {
    return {
      outcome: trimDisplayString(obj.outcome, 120),
      explanation: trimDisplayString(obj.explanation, 240),
      quotedUserText: Array.isArray(obj.quotedUserText)
        ? trimStringArray(obj.quotedUserText, 2, 120, 2)
        : [],
    };
  }

  if (stage === "summarize_detail") {
    return {
      summary: trimDisplayString(obj.summary, 360),
    };
  }

  return raw;
}

export const DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m4";

const openRouterClientCache = new Map<string, OpenAI>();

function getOpenRouterClient(
  apiKey: string,
  baseURL: string,
  timeoutMs: number,
  siteUrl: string,
  fetcher?: typeof fetch,
): OpenAI {
  if (!fetcher) {
    const key = `${apiKey}|${baseURL}|${timeoutMs}|${siteUrl}`;
    const cached = openRouterClientCache.get(key);
    if (cached) return cached;
    const client = new OpenAI({
      apiKey,
      baseURL,
      maxRetries: 0,
      timeout: timeoutMs,
      defaultHeaders: {
        "HTTP-Referer": siteUrl,
        "X-Title": "Jinshan Become",
      },
    });
    openRouterClientCache.set(key, client);
    return client;
  }
  return new OpenAI({
    apiKey,
    baseURL,
    maxRetries: 0,
    timeout: timeoutMs,
    defaultHeaders: {
      "HTTP-Referer": siteUrl,
      "X-Title": "Jinshan Become",
    },
    fetch: fetcher,
  });
}

function compactJsonSchemaNode(node: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map(compactJsonSchemaNode);
  }
  if (node && typeof node === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
      if (k === "$schema" || k === "additionalProperties") continue;
      out[k] = compactJsonSchemaNode(v);
    }
    return out;
  }
  return node;
}

async function runOpenRouterStructured<T extends z.ZodType>(
  stage: string,
  schema: T,
  instruction: string,
  envelope: unknown,
  env: Env,
  signal: AbortSignal,
  deadline: AbortSignal,
  userSignal?: AbortSignal,
  fetcher?: typeof fetch,
): Promise<z.infer<T>> {
  const c = modelConfig(env);
  const baseURL = (
    env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1"
  ).replace(/\/+$/, "");
  const model = env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
  const siteUrl = env.OPENROUTER_SITE_URL?.trim() || "https://become.jinshan.app";
  const client = getOpenRouterClient(
    env.OPENROUTER_API_KEY!.trim(),
    baseURL,
    c.timeoutMs,
    siteUrl,
    fetcher,
  );

  const rf = zodResponseFormat(schema, `jinshan_${stage}`);
  const compactSchemaJson = JSON.stringify(
    compactJsonSchemaNode(rf.json_schema.schema),
  );
  const systemContent = `${LEVER_SYSTEM_POLICY}\n\nSTAGE: ${stage}\n${instruction}\n\nReturn ONLY a single valid JSON object strictly matching the required schema (no markdown fences, no commentary).`;
  const userContent = JSON.stringify(envelope);

  // minimax/minimax-m4 supports response_format (json_object) & reasoning_effort="low", NOT structured_outputs (json_schema).
  // minimax/minimax-m3.1-flash supports native structured_outputs (json_schema) & effort="minimal" at 200+ TPS.
  const isMiniMaxM4 = /^minimax\/minimax-m4\b/i.test(model);
  const preferredEffort =
    env.OPENROUTER_REASONING_EFFORT?.trim() || (isMiniMaxM4 ? "low" : "minimal");

  const callCompletion = async (useStrictSchema: boolean, effort: string) => {
    const schemaHint = useStrictSchema
      ? ""
      : `\n\nJSON Schema (strict):\n${compactSchemaJson}`;
    const body = {
      model,
      max_tokens: Math.max(c.maxOutputTokens, 4096),
      temperature: 0.4,
      reasoning: { effort },
      provider: { sort: "latency", allow_fallbacks: true },
      messages: [
        { role: "system" as const, content: systemContent + schemaHint },
        { role: "user" as const, content: userContent },
      ],
      response_format: useStrictSchema ? rf : ({ type: "json_object" } as const),
    };
    return client.chat.completions
      .create(
        body as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
        { signal },
      )
      .catch((error: unknown) => {
        if (deadline.aborted && !userSignal?.aborted) {
          throw new OpenAI.APIConnectionTimeoutError();
        }
        throw error;
      });
  };

  let completion;
  if (isMiniMaxM4) {
    try {
      completion = await callCompletion(false, preferredEffort);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if ((status === 400 || status === 422) && preferredEffort !== "low") {
        completion = await callCompletion(false, "low");
      } else {
        throw err;
      }
    }
  } else {
    try {
      completion = await callCompletion(true, preferredEffort);
    } catch (err) {
      const status = (err as { status?: number })?.status;
      if (status === 400 || status === 422) {
        completion = await callCompletion(false, "low");
      } else {
        throw err;
      }
    }
  }

  const text = completion.choices?.[0]?.message?.content;
  if (!text || typeof text !== "string") {
    throw new ProviderOutputError();
  }
  const parsed = extractJsonPayload(text);
  const normalized = normalizeOpenRouterPayload(stage, parsed);
  return schema.parse(normalized);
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
  const effort = c.effort;
  const deadline = AbortSignal.timeout(c.timeoutMs);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;

  if (isOpenRouterEnabled(env)) {
    return runOpenRouterStructured(
      stage,
      schema,
      instruction,
      envelope,
      env,
      combined,
      deadline,
      signal,
      fetcher,
    );
  }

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

function sanitizeCompareThoughtResult(
  raw: CompareThoughtResult,
): CompareThoughtResult {
  return {
    comparisons: raw.comparisons.map((c) => ({
      ...c,
      answerDigest: sanitizeAiProse(c.answerDigest),
      line: sanitizeAiProse(c.line),
      trailCue: sanitizeAiProse(c.trailCue),
      tensionQuestion: c.tensionQuestion
        ? sanitizeAiProse(c.tensionQuestion)
        : null,
    })),
    synthesis: {
      ...raw.synthesis,
      synthesisLine: sanitizeAiProse(raw.synthesis.synthesisLine),
    },
  };
}

export function createOpenAILeverGateway(
  env: Env = process.env,
  fetcher?: typeof fetch,
): LeverModelGateway {
  return {
    async answerDiscrepancyFollowup(input, signal) {
      const res = await runLeverStructured(
        "discrepancy_followup",
        discrepancyFollowupAnswerSchema,
        FOLLOWUP_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return {
        reply: sanitizeAiProse(res.reply),
        reflectionQuestion: res.reflectionQuestion
          ? sanitizeAiProse(res.reflectionQuestion)
          : null,
        groundedExcerpt: res.groundedExcerpt?.trim() || null,
      };
    },
    async summarizeQuestionDetail(input, signal) {
      const schema = z
        .object({
          summary: z.string().min(40).max(360),
        })
        .strict();
      const instruction = `Task: Distill a long Zhihu question background into ONE clean, self-contained Chinese background brief (180–300 Chinese characters).

Strict rules:
- Preserve ONLY concrete facts, timeline, parties, and key numbers actually stated in \`questionDetail\`. NEVER invent details or speculate beyond the text.
- End cleanly with complete punctuation (。). NEVER cut off mid-sentence or end with …….
- Plain, clear journalistic Chinese ("讲人话"), zero commentary, zero exclamation marks, zero AI filler ("该事件引发热议").`;
      const res = await runLeverStructured(
        "summarize_detail",
        schema,
        instruction,
        input,
        env,
        signal,
        fetcher,
      );
      return sanitizeAiProse(res.summary) || null;
    },
    async compareThought(input, signal) {
      const raw = await runLeverStructured(
        "compare_thought",
        answerComparisonsOutputSchema,
        COMPARE_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return sanitizeCompareThoughtResult(raw);
    },
    async compareThoughtStream(input, callbacks, signal) {
      const c = modelConfig(env);
      const deadline = AbortSignal.timeout(c.timeoutMs);
      const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;

      const allowedUrls = new Set(input.answers.map((a) => a.url.trim()));
      const emittedUrls = new Set<string>();
      const maxSpots = Math.max(0, input.maxSpotlights ?? 2);
      let emittedSpots = 0;

      const emitCompletedItems = (buffer: string) => {
        const items = extractStreamedArrayObjects(buffer, "comparisons");
        for (const rawItem of items) {
          const normalized = normalizeOpenRouterPayload(
            "compare_thought_item",
            rawItem,
          );
          const parsed = answerComparisonItemSchema.safeParse(normalized);
          if (!parsed.success) continue;
          const url = parsed.data.answerUrl.trim();
          if (!allowedUrls.has(url) || emittedUrls.has(url)) continue;
          emittedUrls.add(url);
          const isSpot = parsed.data.spotlight && emittedSpots < maxSpots;
          if (isSpot) emittedSpots++;
          const sanitized: AnswerComparison = {
            ...parsed.data,
            answerUrl: url,
            spotlight: isSpot,
            answerDigest: sanitizeAiProse(parsed.data.answerDigest),
            line: sanitizeAiProse(parsed.data.line),
            trailCue: sanitizeAiProse(parsed.data.trailCue),
            tensionQuestion:
              isSpot && parsed.data.tensionQuestion
                ? sanitizeAiProse(parsed.data.tensionQuestion)
                : null,
          };
          callbacks.onComparison?.(sanitized);
        }
      };

      if (isOpenRouterEnabled(env)) {
        const baseURL = (
          env.OPENROUTER_BASE_URL?.trim() || "https://openrouter.ai/api/v1"
        ).replace(/\/+$/, "");
        const model = env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
        const siteUrl =
          env.OPENROUTER_SITE_URL?.trim() || "https://become.jinshan.app";
        const client = getOpenRouterClient(
          env.OPENROUTER_API_KEY!.trim(),
          baseURL,
          c.timeoutMs,
          siteUrl,
          fetcher,
        );

        const rf = zodResponseFormat(
          answerComparisonsOutputSchema,
          "jinshan_compare_thought",
        );
        const compactSchemaJson = JSON.stringify(
          compactJsonSchemaNode(rf.json_schema.schema),
        );
        const systemContent = `${LEVER_SYSTEM_POLICY}\n\nSTAGE: compare_thought\n${COMPARE_INSTRUCTION}\n\nReturn ONLY a single valid JSON object strictly matching the required schema (no markdown fences, no commentary).`;
        const userContent = JSON.stringify(input);
        const isMiniMaxM4 = /^minimax\/minimax-m4\b/i.test(model);
        const preferredEffort =
          env.OPENROUTER_REASONING_EFFORT?.trim() ||
          (isMiniMaxM4 ? "low" : "minimal");

        const openStream = async (useStrictSchema: boolean, effort: string) => {
          const schemaHint = useStrictSchema
            ? ""
            : `\n\nJSON Schema (strict):\n${compactSchemaJson}`;
          const body = {
            model,
            stream: true,
            max_tokens: Math.max(c.maxOutputTokens, 4096),
            temperature: 0.4,
            reasoning: { effort },
            provider: { sort: "latency", allow_fallbacks: true },
            messages: [
              { role: "system" as const, content: systemContent + schemaHint },
              { role: "user" as const, content: userContent },
            ],
            response_format: useStrictSchema
              ? rf
              : ({ type: "json_object" } as const),
          };
          return client.chat.completions
            .create(
              body as unknown as OpenAI.Chat.Completions.ChatCompletionCreateParamsStreaming,
              { signal: combined },
            )
            .catch((error: unknown) => {
              if (deadline.aborted && !signal?.aborted) {
                throw new OpenAI.APIConnectionTimeoutError();
              }
              throw error;
            });
        };

        let stream;
        if (isMiniMaxM4) {
          try {
            stream = await openStream(false, preferredEffort);
          } catch (err) {
            const status = (err as { status?: number })?.status;
            if ((status === 400 || status === 422) && preferredEffort !== "low") {
              stream = await openStream(false, "low");
            } else {
              throw err;
            }
          }
        } else {
          try {
            stream = await openStream(true, preferredEffort);
          } catch (err) {
            const status = (err as { status?: number })?.status;
            if (status === 400 || status === 422) {
              stream = await openStream(false, "low");
            } else {
              throw err;
            }
          }
        }

        let contentBuffer = "";
        let reasoningChars = 0;
        let lastPhaseReport = 0;
        try {
          for await (const chunk of stream) {
            const delta = chunk.choices?.[0]?.delta as
              | {
                  content?: string | null;
                  reasoning?: string | null;
                  reasoning_content?: string | null;
                }
              | undefined;
            if (!delta) continue;
            const reasoningChunk = delta.reasoning || delta.reasoning_content || "";
            if (reasoningChunk) {
              reasoningChars += reasoningChunk.length;
              const nowMs = Date.now();
              if (nowMs - lastPhaseReport >= 250) {
                lastPhaseReport = nowMs;
                callbacks.onPhase?.("thinking", reasoningChars);
              }
            }
            if (delta.content) {
              contentBuffer += delta.content;
              const inThink =
                /<think>/i.test(contentBuffer) && !/<\/think>/i.test(contentBuffer);
              const nowMs = Date.now();
              if (nowMs - lastPhaseReport >= 220) {
                lastPhaseReport = nowMs;
                callbacks.onPhase?.(
                  inThink ? "thinking" : "comparing",
                  inThink ? contentBuffer.length : contentBuffer.length,
                );
              }
              if (delta.content.includes("}")) {
                emitCompletedItems(contentBuffer);
              }
            }
          }
        } catch (error) {
          if (deadline.aborted && !signal?.aborted) {
            throw new OpenAI.APIConnectionTimeoutError();
          }
          throw error;
        }

        if (!contentBuffer.trim()) {
          throw new ProviderOutputError();
        }
        emitCompletedItems(contentBuffer);
        const parsed = extractJsonPayload(contentBuffer);
        const normalized = normalizeOpenRouterPayload("compare_thought", parsed);
        const validated = answerComparisonsOutputSchema.parse(normalized);
        return sanitizeCompareThoughtResult(validated);
      }

      // OpenAI Responses streaming path
      const effort = c.effort;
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
              content: `${LEVER_SYSTEM_POLICY}\n\nSTAGE: compare_thought\n${COMPARE_INSTRUCTION}`,
            },
            {
              role: "user",
              content: JSON.stringify(input),
            },
          ],
          text: {
            format: zodTextFormat(
              answerComparisonsOutputSchema,
              "jinshan_compare_thought",
            ),
          },
        },
        { signal: combined },
      );

      let contentBuffer = "";
      let lastPhaseReport = 0;
      stream.on("response.output_text.delta", (ev: { delta?: string }) => {
        const piece = ev.delta || "";
        if (!piece) return;
        contentBuffer += piece;
        const nowMs = Date.now();
        if (nowMs - lastPhaseReport >= 220) {
          lastPhaseReport = nowMs;
          callbacks.onPhase?.("comparing", contentBuffer.length);
        }
        if (piece.includes("}")) {
          emitCompletedItems(contentBuffer);
        }
      });

      const response = await stream.finalResponse().catch((error: unknown) => {
        if (deadline.aborted && !signal?.aborted) {
          throw new OpenAI.APIConnectionTimeoutError();
        }
        throw error;
      });
      if (response.status !== "completed" || !response.output_parsed) {
        throw new ProviderOutputError();
      }
      const validated = answerComparisonsOutputSchema.parse(
        response.output_parsed,
      );
      return sanitizeCompareThoughtResult(validated);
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
      const item = res.item;
      if (item.mode === "predict_verify") {
        return {
          ...item,
          userPremise: sanitizeAiProse(item.userPremise),
          shiftCondition: sanitizeAiProse(item.shiftCondition),
          prompt: sanitizeAiProse(item.prompt),
          boundaryNote: item.boundaryNote
            ? sanitizeAiProse(item.boundaryNote)
            : null,
          options: item.options.map((o) => ({
            ...o,
            label: sanitizeAiProse(o.label),
            outcome: sanitizeAiProse(o.outcome),
            explanation: sanitizeAiProse(o.explanation),
            reflectionPrompt: sanitizeAiProse(o.reflectionPrompt),
          })),
        };
      }
      return {
        ...item,
        focusGap: sanitizeAiProse(item.focusGap),
        prompt: sanitizeAiProse(item.prompt),
        originalSnippet: sanitizeAiProse(item.originalSnippet),
        placeholder: sanitizeAiProse(item.placeholder),
        boundaryNote: item.boundaryNote
          ? sanitizeAiProse(item.boundaryNote)
          : null,
      };
    },
    async reviewQuickRewrite(input, signal) {
      const res = await runLeverStructured(
        "review_rewrite",
        quickRewriteReviewSchema,
        REWRITE_REVIEW_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return {
        ...res,
        outcome: sanitizeAiProse(res.outcome),
        explanation: sanitizeAiProse(res.explanation),
      };
    },
    async distillChushanInsight(input, signal) {
      const res = await runLeverStructured(
        "chushan_insight",
        chushanInsightSchema,
        CHUSHAN_INSIGHT_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return {
        ...res,
        insufficientReason: res.insufficientReason
          ? sanitizeAiProse(res.insufficientReason)
          : null,
        demonstratedInsight: sanitizeAiProse(res.demonstratedInsight),
      };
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
      return res.picks.map((p) => ({
        candidateUrl: p.candidateUrl,
        reason: sanitizeAiProse(p.reason),
      }));
    },
    async reviewAttempt(input, signal) {
      const res = await runLeverStructured(
        "lever_review_attempt",
        attemptReviewSchema,
        REVIEW_ATTEMPT_INSTRUCTION,
        input,
        env,
        signal,
        fetcher,
      );
      return {
        ...res,
        feedbackHeadline: sanitizeAiProse(res.feedbackHeadline),
        whatWorked: sanitizeAiProse(res.whatWorked),
        nextRefinement: sanitizeAiProse(res.nextRefinement),
      };
    },
  };
}

import type { Assessment as LegacyAssessment } from "./learning";
import type { Assessment as GeneralAssessment } from "./general";

export function assessmentSummary(
  result: Pick<LegacyAssessment, "verdict" | "checks">,
): string {
  if (result.verdict === "pass")
    return "本题的计算、比较、概念与适用边界均得到支持。";
  if (result.verdict === "undetermined")
    return "现有依据不足以确认独立达成，暂不新增独立证据；原始回答已保留。";
  if (result.checks[0]?.status === "needs_work")
    return "计算或市值比较还需修正。请按下方依据重新核对数值，再尝试新的情境。";
  return "还有概念、推理或适用边界需要巩固。请查看逐项依据，再尝试新的情境。";
}

export type ScoreTier = "mastered" | "solid" | "partial" | "starting";

export type QuantizedCriterion = {
  id: string;
  description: string;
  critical: boolean;
  status: string;
  quote: string;
  feedback: string;
};

export type QuantizedFeedback = {
  score: number;
  tier: ScoreTier;
  tierLabel: string;
  headline: string;
  summaryCopy: string;
  metCount: number;
  totalCount: number;
  strengths: QuantizedCriterion[];
  gaps: QuantizedCriterion[];
};

export function scoreAssessment(
  assessment: Pick<GeneralAssessment, "verdict" | "eligible" | "criteria">,
  opts?: { assisted?: boolean },
): QuantizedFeedback {
  const criteria = assessment.criteria || [];
  const totalCount = criteria.length;
  const strengths = criteria.filter((c) => c.status === "met");
  const gaps = criteria.filter((c) => c.status !== "met");
  const metCount = strengths.length;

  let score = 0;
  if (totalCount > 0) {
    let earned = 0;
    let totalWeight = 0;
    for (const c of criteria) {
      const w = c.critical ? 1.5 : 1;
      totalWeight += w;
      if (c.status === "met") earned += w;
      else if (c.status === "undetermined") earned += w * 0.25;
      else if (c.status === "needs_work") earned += c.critical ? w * 0.08 : w * 0.15;
    }
    score = Math.round((earned / totalWeight) * 100);
  }

  // Enforce strict honesty caps aligned with program verdict & eligibility
  if (assessment.verdict === "pass" && assessment.eligible) {
    score = Math.max(92, Math.min(100, score));
  } else if (assessment.verdict === "pass" && !assessment.eligible) {
    // Passed via 0-typing structured recognition or with assistance: capped below independent mastery
    score = Math.min(85, Math.max(78, score));
  } else {
    // Not passed: never show >= 80% if any critical gap remains
    score = Math.min(78, score);
    if (metCount === 0) {
      const allWrong =
        totalCount > 0 && criteria.every((c) => c.status === "needs_work");
      score = allWrong ? 0 : Math.min(35, Math.max(15, score));
    }
  }

  let tier: ScoreTier;
  let tierLabel: string;
  let headline: string;
  let summaryCopy: string;

  if (score >= 90) {
    tier = "mastered";
    tierLabel = "逻辑完整";
    headline = "判断扎实，关键机制与边界都站住了";
    summaryCopy =
      "核心矛盾、推导依据与适用边界均已对齐，这套分析可直接用于真实讨论。";
  } else if (score >= 70) {
    tier = "solid";
    const isStructuredRecognition =
      assessment.verdict === "pass" &&
      !assessment.eligible &&
      opts?.assisted === false;
    tierLabel = isStructuredRecognition ? "已辨识" : "主干成立";
    headline = isStructuredRecognition
      ? "选项辨识准确，已记为「已辨识」"
      : assessment.verdict === "pass"
        ? "思路已理顺，换一道新题独立检验即可完成通过记录"
        : "主干判断成立，还差一层边界核验";
    summaryCopy = isStructuredRecognition
      ? "你已准确选出立场并避开了干扰误区；补写或口述 1–2 句自己的原话并通过核验，即可升级为「已通过检验」并计入 Lv 晋升与 24 小时回访。"
      : assessment.verdict === "pass"
        ? "本次在辅助下理清了完整链路，换一道全新场景独立作答即可形成通过记录。"
        : "大方向没有问题，补齐下方标出的核验缺口，论证就严密了。";
  } else if (score >= 40) {
    tier = "partial";
    tierLabel = "部分抓准";
    headline = "看到了部分线索，但依据还撑不住最终结论";
    summaryCopy =
      "对照下方分栏：保留已经立住的部分，重点核查漏掉或误选的环节。";
  } else {
    tier = "starting";
    tierLabel = "前提有偏";
    headline = "先校准核心前提，再重新推演";
    summaryCopy =
      "对照下方标红处，看清直觉与底层规则的分岔点，再换一题检验。";
  }

  return {
    score,
    tier,
    tierLabel,
    headline,
    summaryCopy,
    metCount,
    totalCount,
    strengths,
    gaps,
  };
}

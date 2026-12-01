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
    // Passed with assistance: strong understanding, but capped below independent mastery
    score = Math.min(85, Math.max(78, score));
  } else {
    // Not passed: never show >= 80% if any critical gap remains
    score = Math.min(78, score);
    if (metCount === 0) score = Math.min(35, Math.max(15, score));
  }

  let tier: ScoreTier;
  let tierLabel: string;
  let headline: string;
  let summaryCopy: string;

  if (score >= 90) {
    tier = "mastered";
    tierLabel = "透彻掌握";
    headline = "判断扎实，核心逻辑全踩准了";
    summaryCopy =
      "关键矛盾与核验边界都立住了，这套思路已经可以直接拿去拆解真实讨论。";
  } else if (score >= 70) {
    tier = "solid";
    tierLabel = "接近打通";
    headline = assessment.verdict === "pass"
      ? "思路已通，换道新题独立验证即可收官"
      : "大方向站得住，还差最后一层边界";
    summaryCopy = assessment.verdict === "pass"
      ? "这次在提示辅助下理顺了全部逻辑，再独立过一道新场景就能正式点亮该节点。"
      : "主干推理很稳，补齐下面标出的一处核验盲点，整套论证就滴水不漏了。";
  } else if (score >= 40) {
    tier = "partial";
    tierLabel = "摸到门道";
    headline = "抓住了部分线索，但硬依据还撑不住结论";
    summaryCopy =
      "已经看到了一半真相，对照下面的对错分栏，把缺的那环证据补上就行。";
  } else {
    tier = "starting";
    tierLabel = "先校前提";
    headline = "容易被表面信息带偏，先把核心前提校准";
    summaryCopy =
      "重点看下面标红的偏差点，扭正这一处底层逻辑后再试一次，体感会完全不同。";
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

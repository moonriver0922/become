import type { Session } from "./general";
import type { ChainCase } from "../domains/finance/chain-lesson";
import type { OwnerContinuationHistory } from "./learning-delta";
export type RoundWork = {
  case?: ChainCase;
  choice?: number;
  compared?: boolean;
  checked?: boolean;
  visited?: number[];
};
export type LessonReceipt = {
  at: number;
  question: string;
  judgment: string;
  revisionId: string | null;
  takeaway: string;
  material: string;
  condition: string;
  result: string;
  evidence: "guided" | "independent" | "assisted";
  suggested: string;
};
export function closeReady(s: Session) {
  if (s.stage === "complete") return Boolean(s.attempts.at(-1)?.assessment);
  if (s.stage !== "practice") return false;
  const work = s.roundWork;
  if (work?.case) return work.choice !== undefined && work.compared === true;
  const written = s.judgmentHistory?.some((r) => r.stageLabel !== "第一次尝试");
  if (s.grounding?.node.id === "FIN-PROFIT" && !s.generatedContinuation)
    return Boolean(
      (written || work?.checked) &&
      s.exploredModes?.some(
        (m) =>
          m === "credit_90d_dragged" ||
          m === "default_200" ||
          m === "prepay_500",
      ),
    );
  if (s.guide?.story) {
    const last = s.guide.story.caseWalkthrough?.steps?.length ? 4 : 3;
    return Boolean(
      s.storyProgress?.completedAt &&
      s.storyProgress.step === last &&
      (!s.lessonEdition ||
        Array.from({ length: last }, (_, i) => i).every((i) =>
          work?.visited?.includes(i),
        )),
    );
  }
  if (work?.compared && work.checked && written) return true;
  return Boolean(s.turns.some((t) => t.response));
}
export function receipt(s: Session, now: number): LessonReceipt {
  const r = s.judgmentHistory?.at(-1),
    a = s.stage === "complete" ? s.attempts.at(-1) : undefined;
  const w = s.roundWork,
    c = w?.case,
    story = s.guide?.story;
  const storyAnswers = story?.checks
    .flatMap((ch) => {
      const pick = s.storyProgress?.checkAnswers[ch.id];
      return pick ? [pick === "A" ? ch.optionA : ch.optionB] : [];
    })
    .join("；");
  return {
    at: now,
    question: s.topic,
    revisionId: r?.id || null,
    judgment:
      a?.learnerProse ||
      a?.text ||
      r?.text ||
      s.turns.at(-1)?.text ||
      storyAnswers ||
      (c && w?.choice != null ? c.choices[w.choice] : "") ||
      s.diagnosis,
    takeaway:
      c?.explanation ||
      story?.lens.corePrinciple ||
      s.guide?.explanation ||
      s.plan?.goal ||
      "",
    material: c?.situation || s.guide?.practice.material || "",
    condition:
      c?.change ||
      (s.workingCapitalInputs
        ? "应收净增 " +
          s.workingCapitalInputs.receivables +
          "，存货净增 " +
          s.workingCapitalInputs.inventory
        : s.alternateCondition
          ? "已比较变更条件"
          : ""),
    result: c?.changedResult || "",
    evidence:
      a?.assessment?.verdict === "pass" &&
      a.assessment.eligible &&
      !a.assisted &&
      !a.scaffoldOpened
        ? "independent"
        : a?.assisted || a?.scaffoldOpened
          ? "assisted"
          : "guided",
    suggested: c?.followUp || "",
  };
}
export function handoff(
  s: Session,
  closed: LessonReceipt,
  target: string | null,
  history?: OwnerContinuationHistory,
) {
  const unit = s.grounding?.node.id;
  const w = s.roundWork;
  const quote = closed.judgment;
  const known =
    closed.evidence !== "assisted" &&
    (closed.evidence === "independent" ||
      (w?.case && w.choice === w.case.correct) ||
      (unit === "FIN-PROFIT" &&
        /没到账|未收|应收|时间差|不等于|尚未|没收到|等.{0,5}到账|回款日|收款日/.test(
          quote,
        )) ||
      (unit === "FIN-BALANCE-WC" &&
        /未付|应付|现金流出|占用|已付/.test(quote)));
  const attempt = s.stage === "complete" ? s.attempts.at(-1) : undefined;
  const retained =
    attempt?.assessment?.criteria
      .filter(
        (x) =>
          x.status === "met" &&
          x.quote &&
          attempt.learnerProse?.includes(x.quote),
      )
      .map((x) => x.id) || [];
  return {
    previousQuestion: closed.question,
    priorUnit: unit || null,
    sourceIds: s.guideSourceIds || [],
    observedModes: s.exploredModes || [],
    verifiedCriteria: closed.evidence === "independent" ? retained : [],
    priorOutcome: attempt?.assessment?.verdict || null,
    hintsSeen: Boolean(attempt?.scaffoldOpened || attempt?.assisted),
    skip: known
      ? "跳过已经做过的示例，保留关键假设"
      : "保留学习目标，换一笔交易重新核对",
    seenCase: closed.material,
    condition: closed.condition,
    priorObjectiveIds: s.grounding?.node.objectives.map((o) => o.id) || [],
    evidence: closed.evidence,
    strategy: (!target ? "general" : known ? "extend" : "probe") as
      "general" | "extend" | "probe",
    gap: known
      ? "检验改变条件后的判断"
      : "先用账本核对上一课尚未独立证实的判断",
    miniCheck:
      w?.case && w.choice != null
        ? {
            answer: w.case.choices[w.choice],
            correct: w.choice === w.case.correct,
          }
        : null,
    priorLessons: history?.priorLessons || [],
    seenCaseTitles: history?.seenCaseTitles || [],
    sameNodeDepth: history?.sameNodeDepth ?? 0,
    alreadyStudiedTarget: history?.alreadyStudiedTarget ?? false,
  };
}

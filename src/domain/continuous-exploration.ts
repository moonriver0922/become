export const profitNode = "FIN-PROFIT";
export const workingCapitalNode = "FIN-BALANCE-WC";
export const connectionCriterion = "WC-CASH-LINK";
export type PilotNode = typeof profitNode | typeof workingCapitalNode;
export type Activity = "credit_90d" | "default_200" | "reconcile" | "general" | "objective";
export type Continuation = {
  handoff?:ReturnType<typeof import("./lesson-round").handoff>;
  fromId: string;
  revisionId: string | null;
  judgment: string;
  followUp: string;
  reason: string;
  activity: Activity;
};
export type AnswerClue = {
  questionUrl: string;
  answerUrl: string;
  summary: string;
};
export type IntakeChoice = {
  kind: "resolved" | "choose" | "need_title" | "general";
  title: string;
  url: string | null;
  provenance: "verified_seed" | "user_pasted" | "live_api";
  coverageNote?:string;
  objectiveIds?:string[];
  threadTitle?:string;
  labels?:Record<string,string>;
  timing?:{ms:number;mode:string};
  candidates: string[];
  demand: string;
};
export function isPilotNode(id: string | null | undefined): id is PilotNode {
  return id === profitNode || id === workingCapitalNode;
}
export function nextInvestigation(
  current: PilotNode,
  judgment: string,
  followUp: string,
) {
  const wc =
    /存货|库存|营运资[金本]|调节|净额|现金转换|应付|经营.{0,3}现金流.{0,4}(?:低|弱|差)|按时付/;
  const loss = /坏账|违约|减值|赖账|不还|还不[上了]|收不回|没收回.{0,12}利润/;
  const timing = /发薪|工资|账期|到账|回款|应收/;
  let activity: Activity;
  if (wc.test(followUp)) activity = "reconcile";
  else if (loss.test(followUp)) activity = "default_200";
  else if (timing.test(followUp)) activity = "credit_90d";
  else if (followUp && !/利润|现金|盈利|资金|这笔钱/.test(followUp))
    activity = "general";
  else if (current === workingCapitalNode || loss.test(judgment)) activity = "default_200";
  else if (
    /先看|还要|还得|时间差|尚未|未收|没收|不等于|不能|期初现金/.test(judgment)
  )
    activity = "reconcile";
  else activity = "credit_90d";
  const question = {
    general: followUp,
    reconcile: "如果客户按时付款，库存增加还会怎样影响经营现金流？",
    default_200: "客户最后不还款，这笔钱什么时候才影响利润？",
    credit_90d: "周五前只收回部分货款，能动用的现金会怎样？",
  }[activity];
  return {
    activity,
    node:
      activity === "general"
        ? null
        : activity === "reconcile"
          ? workingCapitalNode
          : profitNode,
    followUp: followUp || question,
    reason: followUp
      ? "沿着你提出的问题"
      : judgment
        ? "承接你刚留下的判断"
        : "从当前问题接着推演",
  };
}
export function operatingCash(
  profit: number,
  receivablesChange: number,
  inventoryChange: number,
) {
  return profit - receivablesChange - inventoryChange;
}

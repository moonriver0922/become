import { assessmentSummary } from "./assessment-feedback";
import { assessments, type Task, type SourceQuestion } from "../content/pilot";
export const RETENTION_MS = 24 * 60 * 60 * 1000;
export type Answer = {
  marketA: number | null;
  marketB: number | null;
  larger: string;
  priceOnly: string;
  explanation: string;
};
export type Criterion = { status: string; quote: string; note: string };
export type Judgment = {
  concept: Criterion;
  reasoning: Criterion;
  limits: Criterion;
  expression: string;
  summary: string;
};
export type Assessment = {
  verdict: "pass" | "needs_work" | "undetermined";
  eligible: boolean;
  checks: { label: string; status: string; note: string; quote?: string }[];
  summary: string;
  expression: string;
};
export function assess(
  task: Task,
  answer: Answer,
  judgment: Judgment,
  assisted: boolean,
): Assessment {
  const checks = [
    {
      label: "计算与比较",
      status:
        answer.marketA === task.solution.marketA &&
        answer.marketB === task.solution.marketB &&
        answer.larger === task.solution.larger
          ? "met"
          : "needs_work",
      note:
        answer.marketA === task.solution.marketA &&
        answer.marketB === task.solution.marketB &&
        answer.larger === task.solution.larger
          ? "按股价 × 总股本计算；填写单位为亿元。"
          : `A 应为 ${task.a.price} × ${task.a.shares} = ${task.solution.marketA} 亿元；B 应为 ${task.b.price} × ${task.b.shares} = ${task.solution.marketB} 亿元。${task.solution.larger === "equal" ? "两家市值相同。" : task.solution.larger + " 公司市值更大。"}`,
    },
    {
      label: "信息不足的判断",
      status: answer.priceOnly === "unknown" ? "met" : "needs_work",
      note: "缺少总股本时，不能仅根据股价比较市值。",
    },
  ];
  for (const [key, label] of [
    ["concept", "概念"],
    ["reasoning", "推理与条件"],
    ["limits", "估值边界"],
  ] as const) {
    const c = judgment[key];
    const supported =
      c.quote.trim().length > 0 && answer.explanation.includes(c.quote);
    checks.push({
      label,
      status: !supported ? "undetermined" : c.status,
      note: c.note,
      ...(supported ? { quote: c.quote } : {}),
    });
  }
  const verdict = checks.some((c) => c.status === "needs_work")
    ? "needs_work"
    : checks.some((c) => c.status !== "met")
      ? "undetermined"
      : "pass";
  return {
    verdict,
    eligible: verdict === "pass" && !assisted,
    checks,
    summary: assessmentSummary({ verdict, checks }),
    expression: judgment.expression,
  };
}
export function freshTask(exposed: string[]): Task | null {
  return assessments.find((t) => !exposed.includes(t.id)) ?? null;
}
export function publicTask(task: Task) {
  return {
    id: task.id,
    title: task.title,
    a: task.a,
    b: task.b,
    missing: task.missing,
  };
}
export function interestPlan(interest: string) {
  return {
    supported: /经济|股票|股价|市值|金融|投资|econom|stock|market/i.test(
      interest,
    ),
    goal: "区分股价与市值，用股价和总股本完成比较，并说明信息与估值的边界。",
  };
}
export function matchSources(pool: SourceQuestion[], independent: boolean) {
  return pool
    .filter(
      (q) =>
        q.availability === "verified" &&
        /^https:\/\/www\.zhihu\.com\/question\/\d+$/.test(q.url) &&
        q.title.trim().length > 0 &&
        /^\d{4}-\d{2}-\d{2}$/.test(q.verifiedAt) &&
        Number.isFinite(Date.parse(q.verifiedAt)) &&
        new Date(q.verifiedAt).toISOString().slice(0, 10) === q.verifiedAt &&
        q.captureMethod.trim().length > 0 &&
        q.usageNote.trim().length > 0 &&
        q.tags.includes("market-cap"),
    )
    .slice(0, 3)
    .map((q) => ({
      ...q,
      ready: independent || !q.prerequisites.includes("independent"),
      reason: independent
        ? "适合巩固：尝试解释其中的股价与市值关系。"
        : "先完成一次独立检查，再将本单元知识迁移到原题；复杂估值仍超出本单元。",
    }));
}

export { cancellationOutcome } from "./cancellation";

export { assessmentSummary };

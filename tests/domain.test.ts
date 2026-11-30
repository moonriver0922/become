import test from "node:test";
import assert from "node:assert/strict";
import {
  assess,
  freshTask,
  publicTask,
  interestPlan,
  matchSources,
  RETENTION_MS,
} from "../src/domain/learning";
import { assessments } from "../src/content/pilot";
const answer = {
  marketA: 120,
  marketB: 200,
  larger: "B",
  priceOnly: "unknown",
  explanation: "市值是股价乘总股本，股价不能单独判断市值，也不能说明是否低估。",
};
const judgment = {
  concept: { status: "met", quote: "市值是股价乘总股本", note: "定义正确" },
  reasoning: { status: "met", quote: "股价不能单独判断市值", note: "条件完整" },
  limits: {
    status: "met",
    quote: "也不能说明是否低估",
    note: "区分价格与估值",
  },
  expression: "说明清楚",
  summary: "达成此题的有限目标",
};
test("numeric contradictions block evidence despite a positive model judgment", () => {
  assert.equal(
    assess(assessments[0], { ...answer, marketB: 20 }, judgment, false).verdict,
    "needs_work",
  );
});
test("a supported original response can pass; assistance cannot grant independent evidence", () => {
  assert.equal(assess(assessments[0], answer, judgment, false).verdict, "pass");
  assert.equal(assess(assessments[0], answer, judgment, true).eligible, false);
});
test("fabricated quotations and undetermined criteria fail closed", () => {
  assert.equal(
    assess(
      assessments[0],
      answer,
      { ...judgment, concept: { ...judgment.concept, quote: "不存在的证据" } },
      false,
    ).verdict,
    "undetermined",
  );
  assert.equal(
    assess(
      assessments[0],
      answer,
      { ...judgment, limits: { ...judgment.limits, status: "undetermined" } },
      false,
    ).eligible,
    false,
  );
});
test("missing share count must remain unknown and expression alone cannot fail a correct answer", () => {
  assert.equal(
    assess(assessments[0], { ...answer, priceOnly: "A" }, judgment, false)
      .verdict,
    "needs_work",
  );
  assert.equal(
    assess(
      assessments[0],
      answer,
      { ...judgment, expression: "表达略生硬" },
      false,
    ).verdict,
    "pass",
  );
});
test("public independent tasks omit solutions and fresh contexts never recycle", () => {
  assert.equal("solution" in publicTask(assessments[0]), false);
  assert.notEqual(freshTask([assessments[0].id])?.id, assessments[0].id);
  assert.equal(freshTask(assessments.map((t) => t.id)), null);
});
test("unsupported interests have an explicit boundary; broad economics gets one offered goal", () => {
  assert.equal(interestPlan("量子物理").supported, false);
  assert.equal(interestPlan("经济学").supported, true);
});
test("invalid sources and prerequisite gaps are never presented as ready matches", () => {
  const source = {
    id: "q",
    title: "真实问题",
    url: "https://www.zhihu.com/question/123",
    verifiedAt: "2026-11-28",
    availability: "verified",
    captureMethod: "manual",
    usageNote: "Link only",
    tags: ["market-cap"],
    prerequisites: ["independent"],
  };
  assert.equal(matchSources([source], false)[0].ready, false);
  assert.equal(
    matchSources(
      [{ ...source, url: "https://evil.example/question/123" }],
      true,
    ).length,
    0,
  );
  assert.equal(
    matchSources([{ ...source, availability: "invalid" }], true).length,
    0,
  );
  assert.equal(matchSources([source], true)[0].ready, true);
});
test("independent DTO omits answer-revealing family metadata", () => {
  const task = publicTask(assessments[1]);
  assert.equal("family" in task, false);
});
test("incomplete or invalidly dated source metadata never becomes a verified recommendation", () => {
  const q = {
    id: "q",
    title: "",
    url: "https://www.zhihu.com/question/123",
    verifiedAt: "yesterday",
    availability: "verified",
    captureMethod: " ",
    usageNote: " ",
    tags: ["market-cap"],
    prerequisites: [],
  };
  assert.equal(matchSources([q], true).length, 0);
  assert.equal(
    matchSources(
      [
        {
          ...q,
          title: "题目",
          verifiedAt: "2026-02-30",
          captureMethod: "browser",
          usageNote: "link only",
        },
      ],
      true,
    ).length,
    0,
  );
});
test("cancellation notice requires a confirmed pending attempt and distinguishes an already committed result", async () => {
  const { cancellationOutcome } = await import("../src/domain/learning");
  assert.equal(cancellationOutcome(undefined, undefined), "unconfirmed");
  assert.equal(cancellationOutcome("completed", "done"), "completed");
  assert.equal(cancellationOutcome("submitted", "pending"), "cancelled");
  assert.equal(cancellationOutcome("submitted", "evaluating"), "unconfirmed");
});
test("final feedback cannot claim all criteria passed when deterministic arithmetic vetoes the model", () => {
  const result = assess(
    assessments[0],
    { ...answer, marketB: 20 },
    { ...judgment, summary: "三项标准均满足" },
    false,
  );
  assert.equal(result.verdict, "needs_work");
  assert.equal(result.summary.includes("三项标准均满足"), false);
  assert.match(result.checks[0].note, /120/);
  assert.match(result.checks[0].note, /200/);
});
test("legacy provider summaries are normalized for display using the final committed verdict", async () => {
  const { assessmentSummary } = await import("../src/domain/learning");
  assert.equal(
    assessmentSummary({
      verdict: "needs_work",
      checks: [{ label: "计算与比较", status: "needs_work", note: "old note" }],
    }).includes("计算"),
    true,
  );
  assert.equal(
    assessmentSummary({ verdict: "undetermined", checks: [] }).includes(
      "暂不新增",
    ),
    true,
  );
});

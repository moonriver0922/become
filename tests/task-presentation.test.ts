import test from "node:test";
import assert from "node:assert/strict";
import {
  validatePresentation,
  composeAnswer,
  parseAnswer,
  restoreDraft,
  calculate,
  materialSegments,
} from "../src/domain/task-presentation";
import { publicTask, taskSchema } from "../src/domain/general";
import { practice } from "./general-fixtures";
const fields = [
  {
    id: "net",
    label: "净结果",
    kind: "number" as const,
    unit: "元",
    options: [],
  },
];
test("public structured facts preserve units and exclude private references; malformed tables/duplicate field IDs fail", () => {
  const t = taskSchema.parse({
    ...practice,
    tables: [
      { caption: "记录", columns: ["事项", "金额"], rows: [["分红", "45元"]] },
    ],
    answerFields: fields,
  });
  validatePresentation(t);
  assert.equal(publicTask(t).tables[0].rows[0][1], "45元");
  assert.equal(
    JSON.stringify(publicTask(t)).includes("PRIVATE_REFERENCE"),
    false,
  );
  assert.throws(() =>
    validatePresentation({
      ...t,
      tables: [{ caption: "x", columns: ["a", "b"], rows: [["missing"]] }],
    }),
  );
  assert.throws(() =>
    validatePresentation({ ...t, answerFields: [...fields, ...fields] }),
  );
});
test("structured values and spoken reasoning compose a stable original and round-trip drafts without loss", () => {
  const original = composeAnswer(
    fields,
    { net: "-3" },
    "我按总收入减总支出计算。",
  );
  assert.equal(original, "净结果：-3 元\n\n我按总收入减总支出计算。");
  assert.deepEqual(
    restoreDraft(
      fields,
      { values: { net: "-3" }, reasoning: "我按总收入减总支出计算。" },
      original,
    ),
    {
      values: { net: "-3" },
      reasoning: "我按总收入减总支出计算。",
    },
  );
  assert.equal(composeAnswer(fields, {}, "口述推理"), "口述推理");
});
test("numeric legacy material is segmented without inventing values or solving; arithmetic tool safely supports signed/decimal/grouped expressions", () => {
  assert.deepEqual(materialSegments("甲10元；乙20元；费用3元"), [
    "甲10元",
    "乙20元",
    "费用3元",
  ]);
  assert.equal(calculate("(1,160 + 45) - (1200 + 8)"), -3);
  assert.equal(calculate("0.1 + 0.2"), 0.3);
  assert.equal(calculate("－3×2"), -6);
  assert.throws(() => calculate("globalThis.secret"));
  assert.throws(() => calculate("1/0"));
  assert.throws(() => calculate("100,2"));
});

test("review: labels spoken inside reasoning stay literal and complete private references cannot enter public tables", () => {
  const raw = "第一行\n净结果：我还不确定";
  assert.deepEqual(parseAnswer(fields, raw), { values: {}, reasoning: raw });
  const leaked = {
    ...practice,
    tables: [
      {
        caption: "材料",
        columns: ["项目", "内容"],
        rows: [["参考", practice.reference]],
      },
    ],
  };
  assert.throws(() => validatePresentation(leaked), /参考|私有/);
  assert.equal(publicTask(leaked).tables.length, 0);
});

test("review: structured cache preserves literal field labels in spoken reasoning and table-only quantities enable arithmetic", async () => {
  const { readDraftCache, hasNumericalMaterial } =
    await import("../src/domain/task-presentation");
  const state = { values: {}, reasoning: "第一行\n净结果：我还不确定" };
  assert.deepEqual(
    readDraftCache(fields, JSON.stringify({ version: 2, ...state }), {
      values: {},
      reasoning: "",
    }),
    state,
  );
  assert.equal(
    hasNumericalMaterial({
      material: "根据表格判断",
      tables: [
        { caption: "数据", columns: ["a", "b"], rows: [["甲", "12元"]] },
      ],
    }),
    true,
  );
});

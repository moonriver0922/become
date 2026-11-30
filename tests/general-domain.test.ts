import test from "node:test";
import assert from "node:assert/strict";
import {
  preferencesSchema,
  planSchema,
  taskSchema,
  publicTask,
  validateTransfer,
  evaluateEvidence,
} from "../src/domain/general";
import {
  plan,
  practice,
  transfer,
  review,
  answer,
  judgment,
} from "./general-fixtures";
test("plans and free-form tasks work for arbitrary subjects without stock-specific fields", () => {
  assert.equal(
    planSchema.parse({ ...plan, title: "学习摄影曝光" }).title,
    "学习摄影曝光",
  );
  assert.equal(
    taskSchema.parse({ ...practice, context: "审阅一封工作邮件" }).context,
    "审阅一封工作邮件",
  );
  assert.deepEqual(preferencesSchema.parse({}), {
    minutes: 10,
    depth: "practical",
  });
});
test("public tasks omit private references and independent criteria but retain the actual question", () => {
  const task = publicTask(practice);
  assert.equal(JSON.stringify(task).includes("PRIVATE_REFERENCE"), false);
  assert.equal("reference" in task, false);
  assert.equal("criteria" in task, false);
  assert.equal(task.question, practice.question);
});
test("transfer vetoes changed names/numbers and reviewer-detected equivalent solutions", () => {
  assert.throws(
    () =>
      validateTransfer(
        practice,
        {
          ...transfer,
          task: { ...practice, context: "另一组数字", title: "新题" },
        },
        review,
      ),
    /迁移/,
  );
  assert.throws(
    () =>
      validateTransfer(practice, transfer, {
        ...review,
        sameSolutionPattern: true,
      }),
    /迁移/,
  );
  assert.throws(
    () =>
      validateTransfer(practice, transfer, {
        ...review,
        dimensions: ["context"],
      }),
    /迁移/,
  );
  assert.doesNotThrow(() => validateTransfer(practice, transfer, review));
});
test("criterion quotes, complete coverage and critical failures control evidence instead of model confidence", () => {
  assert.equal(
    evaluateEvidence(transfer.task, answer, judgment, false).eligible,
    true,
  );
  assert.equal(
    evaluateEvidence(
      transfer.task,
      answer,
      {
        ...judgment,
        criteria: judgment.criteria.map((c, i) =>
          i === 0 ? { ...c, quote: "fabricated" } : c,
        ),
      },
      false,
    ).verdict,
    "undetermined",
  );
  assert.throws(() =>
    evaluateEvidence(
      transfer.task,
      answer,
      { ...judgment, criteria: [judgment.criteria[0], judgment.criteria[0]] },
      false,
    ),
  );
  assert.equal(
    evaluateEvidence(
      transfer.task,
      answer,
      {
        ...judgment,
        criteria: judgment.criteria.map((c, i) =>
          i === 0 ? { ...c, status: "needs_work" } : c,
        ),
      },
      false,
    ).eligible,
    false,
  );
  assert.equal(
    evaluateEvidence(transfer.task, answer, judgment, true).eligible,
    false,
  );
});

test("expired generation is presented as retryable rather than a permanent spinner", async () => {
  const { publicSession } = await import("../src/domain/general");
  const { LearningStore } = await import("../src/server/learning-store");
  const store = new LearningStore(":memory:", () => 1000);
  try {
    const id = store.command("local", "new", "create", null, {
      topic: "摄影",
    }).id;
    store.begin("local", id, "plan", "pending", {});
    const dto = publicSession(store.get("local", id));
    assert.equal(dto.pending, null);
    assert.match(dto.error!, /重试/);
  } finally {
    store.close();
  }
});

test("assisted passes do not describe themselves as independent evidence", () => {
  const result = evaluateEvidence(transfer.task, answer, judgment, true);
  assert.equal(result.eligible, false);
  assert.doesNotMatch(result.summary, /独立应用得到了支持/);
});

test("review fixes: cosmetic context and purpose changes alone cannot validate transfer", () => {
  assert.throws(
    () =>
      validateTransfer(practice, transfer, {
        ...review,
        dimensions: ["context", "purpose"],
      }),
    /迁移/,
  );
});

test("live regression: same create-email task with relabeled reasoning is vetoed even if the semantic reviewer approves", () => {
  assert.throws(
    () =>
      validateTransfer(
        practice,
        {
          ...transfer,
          task: {
            ...practice,
            question: practice.question + "请独立作答。",
            operation: "independently analyze and express",
            representation: "formal artifact",
          },
        },
        review,
      ),
    /迁移/,
  );
});

test("transfer requires a concrete application blueprint and a self-contained aligned task", () => {
  assert.throws(
    () =>
      validateTransfer(
        practice,
        { ...transfer, task: { ...transfer.task, outputForm: "decide" } },
        review,
      ),
    /迁移/,
  );
  assert.throws(
    () =>
      validateTransfer(practice, transfer, { ...review, selfContained: false }),
    /迁移/,
  );
  assert.throws(
    () =>
      validateTransfer(practice, transfer, {
        ...review,
        criteriaAligned: false,
      }),
    /迁移/,
  );
});

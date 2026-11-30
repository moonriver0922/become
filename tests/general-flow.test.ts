import test from "node:test";
import assert from "node:assert/strict";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import {
  learningAction,
  learningState,
  type Generator,
} from "../src/server/learning-app";
import {
  plan,
  guide,
  transfer,
  review,
  judgment,
  answer,
} from "./general-fixtures";
const stamp = {
  model: "configured-test",
  effort: "auto",
  promptVersion: "policy",
  at: 1000,
};
test("actual orchestration uses shared context, private transfer review, free answers and retry-safe evaluation", async () => {
  const db = new LearningStore(":memory:"),
    usage = new Store(":memory:");
  const contexts: unknown[] = [];
  const gen: Generator = async (stage, _schema, _instruction, envelope) => {
    contexts.push(envelope);
    return {
      value: (
        {
          plan,
          guide,
          transfer,
          review_transfer: review,
          coach: {
            feedback: "继续考虑混杂",
            hint: "想想选择偏差",
            verdict: "ready",
            headline: "方向正确",
            highlight: "识别了混杂",
            adaptation: "缩小步骤",
          },
          evaluate: judgment,
        } as Record<string, unknown>
      )[stage],
      stamp,
    };
  };
  const env = {
    OPENAI_API_KEY: "test",
    OPENAI_MODEL: "configured-test",
    OPENAI_REASONING_EFFORT: "auto",
  };
  const call = (
    action: string,
    id: string | null,
    input: Record<string, unknown> = {},
  ) =>
    learningAction(
      { action, id, input, operationId: crypto.randomUUID() },
      db,
      usage,
      env,
      gen,
    );
  try {
    let r = await call("create", null, { topic: "相关与因果" });
    const id = r.result!.id;
    await call("plan", id);
    await call("diagnose", id, { text: "我以为一起变化就有因果" });
    await call("guide", id);
    await call("practice", id, {
      text: "可能是混杂",
      practiceId: db.get("local", id).practiceId,
      turnId: db.get("local", id).turns.at(-1)?.id,
    });
    await call("coach", id, {
      practiceId: db.get("local", id).practiceId,
      turnId: db.get("local", id).turns.at(-1)?.id,
    });
    await call("transfer", id);
    const state = learningState(db, usage, env);
    assert.equal(JSON.stringify(state).includes("PRIVATE_REFERENCE"), false);
    assert.equal(
      JSON.stringify(contexts).includes("我以为一起变化就有因果"),
      true,
    );
    const task = db.get("local", id).task!;
    r = await call("submit", id, { taskId: task.id, text: answer });
    await call("evaluate", id, { attemptId: r.result!.attemptId });
    assert.equal(
      (contexts.at(-1) as { originalOutput: string }).originalOutput,
      answer,
    );
    assert.equal("guide" in (contexts.at(-1) as object), false);
    assert.equal(db.get("local", id).evidence.length, 1);
    assert.equal(learningState(db, usage, env).config.model, "configured-test");
  } finally {
    db.close();
    usage.close();
  }
});
test("provider failure retains original and can retry without exposing raw provider errors", async () => {
  const db = new LearningStore(":memory:"),
    usage = new Store(":memory:");
  try {
    const r = await learningAction(
      {
        action: "create",
        id: null,
        input: { topic: "摄影" },
        operationId: "new",
      },
      db,
      usage,
      {},
    );
    const failed = await learningAction(
      { action: "plan", id: r.result!.id, input: {}, operationId: "p" },
      db,
      usage,
      { OPENAI_API_KEY: "fake" },
      async () => {
        throw Error("RAW_PRIVATE_FAILURE");
      },
    );
    assert.equal(JSON.stringify(failed).includes("RAW_PRIVATE_FAILURE"), false);
    assert.equal(db.get("local", r.result!.id).stage, "planning");
    assert.equal(db.get("local", r.result!.id).pending, null);
  } finally {
    db.close();
    usage.close();
  }
});

test("review fixes: shared usage never returns primary legacy originals to isolated QA", () => {
  const db = new LearningStore(":memory:"),
    usage = new Store(":memory:");
  try {
    usage.command("local", "old", "start", null, {
      interest: "股价 PRIVATE_LEGACY_TOPIC",
    });
    usage.reserveCall("local", 30);
    const state = learningState(db, usage, {
      BECOME_USAGE_DB_PATH: "main.sqlite",
      BECOME_DB_PATH: "qa.sqlite",
    });
    assert.equal(state.usage, 1);
    assert.equal(JSON.stringify(state).includes("PRIVATE_LEGACY_TOPIC"), false);
  } finally {
    db.close();
    usage.close();
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import {
  learningAction,
  learningState,
  type Generator,
} from "../src/server/learning-app";
import { financePack } from "../src/server/finance-pack";
import { plan, guide, transfer, review } from "./general-fixtures";
const stamp = {
  model: "fixture",
  effort: "auto",
  promptVersion: "fixture",
  at: 1000,
};
const env = { OPENAI_API_KEY: "fixture", OPENAI_MODEL: "fixture" };
function harness(badSources?: string[]) {
  const db = new LearningStore(":memory:"),
    usage = new Store(":memory:");
  const contexts: Record<string, any>[] = [];
  const gen: Generator = async (stage, schema, instruction, envelope) => {
    const c = envelope as Record<string, any>;
    contexts.push({ stage, ...c });
    const { criteria: _c, ...p } = {
      ...guide.practice,
      tables: [],
      answerFields: [],
    };
    const { criteria: _t, ...t } = {
      ...transfer.task,
      tables: [],
      answerFields: [],
    };
    const value: unknown = (
      {
        plan,
        guide: {
          ...guide,
          practice: p,
          sourceIds: badSources ?? ["P-PROFIT", "P-CASH"],
        },
        coach: {
          verdict: "ready",
          headline: "答在点上",
          highlight: "区分了收入与现金",
          feedback: "正确",
          hint: "",
          adaptation: "独立应用",
        },
        transfer: {
          ...transfer,
          task: t,
          sourceIds: badSources ?? ["P-PROFIT", "P-CASH"],
        },
        review_transfer: { ...review, noAnswerLeak: true },
        evaluate: {
          criteria: c.frozenTask?.criteria.map((x: any) => ({
            id: x.id,
            status: "met",
            quote: "收入不等于利润，利润不等于现金，需核对报表",
            feedback: "有证据",
          })),
          expression: "清楚",
          nextAction: "继续学习",
        },
      } as Record<string, unknown>
    )[stage];
    return { value: schema.parse(value), stamp };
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
  return {
    db,
    usage,
    contexts,
    call,
    close: () => {
      db.close();
      usage.close();
    },
  };
}
test("explicit Finance selection freezes real resources/rubric, feeds all stages and isolates original assessment", async () => {
  const h = harness();
  try {
    const id = (
      await h.call("create", null, {
        nodeId: "FIN-PROFIT",
        topic: "ignored malicious topic",
        grounding: { resources: ["forged"] },
      })
    ).result!.id;
    const initial = h.db.get("local", id);
    assert.equal(initial.topic, "企业盈利与现金");
    assert.equal(initial.grounding?.node.id, "FIN-PROFIT");
    await h.call("plan", id);
    await h.call("diagnose", id, { text: "收入涨就有现金？" });
    await h.call("guide", id);
    assert.equal(h.db.get("local", id).stage, "practice");
    assert.deepEqual(
      h.db.get("local", id).guide!.practice.criteria,
      initial.grounding!.node.rubric.criteria,
    );
    await h.call("practice", id, {
      practiceId: h.db.get("local", id).practiceId,
      text: "收入不等于利润",
    });
    await h.call("coach", id, {
      practiceId: h.db.get("local", id).practiceId,
      turnId: h.db.get("local", id).turns[0].id,
    });
    await h.call("transfer", id);
    const task = h.db.get("local", id).task!;
    assert.ok(task.grounding?.resources.length);
    const a = (
      await h.call("submit", id, {
        taskId: task.id,
        text: "收入不等于利润，利润不等于现金，需核对报表",
      })
    ).result!.attemptId;
    await h.call("evaluate", id, { attemptId: a });
    assert.equal(h.db.get("local", id).evidence.length, 1);
    for (const stage of [
      "plan",
      "guide",
      "coach",
      "transfer",
      "review_transfer",
      "evaluate",
    ]) {
      const c = h.contexts.find((c) => c.stage === stage)!;
      assert.ok(
        c.availableResources.some(
          (r: any) => r.id === "P-CASH" && r.source.issuer === "U.S. SEC",
        ),
      );
    }
    const evaluation = h.contexts.at(-1)!;
    assert.deepEqual(evaluation.grounding, task.grounding);
    assert.equal("guide" in evaluation, false);
    assert.equal("practiceTurns" in evaluation, false);
    assert.equal(
      evaluation.originalOutput,
      "收入不等于利润，利润不等于现金，需核对报表",
    );
    assert.equal(
      h.db.get("local", id).attempts[0].rubricVersion,
      "R-FIN-PROFIT/2026-11-30-v1",
    );
  } finally {
    h.close();
  }
});
test("invalid node selection spends nothing; a free topic is never silently classified", async () => {
  const h = harness();
  try {
    await assert.rejects(
      h.call("create", null, { nodeId: "FAKE", topic: "市盈率" }),
    );
    assert.equal(h.usage.usageCount("local"), 0);
    const id = (await h.call("create", null, { topic: "市盈率也可以自由提问" }))
      .result!.id;
    assert.equal(h.db.get("local", id).grounding, undefined);
  } finally {
    h.close();
  }
});
for (const sources of [[], ["FAKE"], ["P-PROFIT"]])
  test(
    "incomplete/fabricated generated citation preserves stage and grants no evidence: " +
      sources.join(","),
    async () => {
      const h = harness(sources);
      try {
        const id = (await h.call("create", null, { nodeId: "FIN-PROFIT" }))
          .result!.id;
        await h.call("plan", id);
        await h.call("diagnose", id, { text: "还不了解" });
        await h.call("guide", id);
        assert.equal(h.db.get("local", id).stage, "preparing");
        assert.equal(h.db.get("local", id).guide, null);
        assert.equal(h.db.get("local", id).evidence.length, 0);
      } finally {
        h.close();
      }
    },
  );
test("public curriculum and sources expose metadata only, never canonical passages/rubrics/private references", async () => {
  const h = harness();
  try {
    const id = (await h.call("create", null, { nodeId: "FIN-PROFIT" })).result!
      .id;
    const state = learningState(h.db, h.usage, env);
    assert.equal(state.curriculum.length, 3);
    const pub = state.sessions[0];
    assert.equal(pub.sources?.nodeId, "FIN-PROFIT");
    assert.equal(pub.sources?.mode, "local_canonical");
    const text = JSON.stringify(state);
    assert.equal(text.includes("Primary excerpt:"), false);
    assert.equal(text.includes("P-CASH"), false);
    assert.equal(text.includes("FIN-PROFIT-C1"), false);
    assert.equal(text.includes("PRIVATE_REFERENCE"), false);
  } finally {
    h.close();
  }
});
test("assessment after store restart uses frozen task resources even when session knowledge changes", async () => {
  const { mkdtempSync, rmSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const { DatabaseSync } = await import("node:sqlite");
  const dir = mkdtempSync(join(tmpdir(), "become-grounding-")),
    path = join(dir, "state.sqlite");
  const h = harness();
  try {
    const id = (await h.call("create", null, { nodeId: "FIN-PROFIT" })).result!
      .id;
    await h.call("plan", id);
    await h.call("diagnose", id, { text: "待学习" });
    await h.call("guide", id);
    await h.call("practice", id, {
      text: "一次尝试",
      practiceId: h.db.get("local", id).practiceId,
    });
    await h.call("transfer", id);
    const s = h.db.get("local", id),
      frozen = structuredClone(s.task!.grounding);
    await h.call("submit", id, {
      taskId: s.task!.id,
      text: "收入不等于利润，利润不等于现金，需核对报表",
    });
    const changed = h.db.get("local", id);
    changed.grounding!.resources[0].text = "CURRENT_CORPUS_CHANGED";
    changed.grounding!.node.rubric.criteria[0].description = "CHANGED_STANDARD";
    const initialized = new LearningStore(path);
    initialized.close();
    const sql = new DatabaseSync(path);
    sql
      .prepare("INSERT INTO learning_sessions VALUES(?,?,?)")
      .run(id, "local", JSON.stringify(changed));
    sql.close();
    const resumed = new LearningStore(path);
    try {
      let actual: any;
      const generator: Generator = async (
        _stage,
        _schema,
        _instructions,
        envelope,
      ) => {
        actual = envelope;
        return {
          stamp,
          value: {
            criteria: s.task!.data.criteria.map((c) => ({
              id: c.id,
              status: "met",
              quote: "收入不等于利润，利润不等于现金，需核对报表",
              feedback: "支持",
            })),
            expression: "清楚",
            nextAction: "下一步",
          },
        };
      };
      await learningAction(
        {
          action: "evaluate",
          id,
          input: { attemptId: changed.attempts[0].id },
          operationId: "resume-eval",
        },
        resumed,
        h.usage,
        env,
        generator,
      );
      assert.deepEqual(actual.grounding, frozen);
      assert.equal(
        JSON.stringify(actual).includes("CURRENT_CORPUS_CHANGED"),
        false,
      );
      assert.equal(JSON.stringify(actual).includes("CHANGED_STANDARD"), false);
      assert.equal(resumed.get("local", id).evidence.length, 1);
    } finally {
      resumed.close();
    }
  } finally {
    h.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import { LearningStore } from "../src/server/learning-store";
import {
  plan,
  guide,
  transfer,
  review,
  answer,
  judgment,
  prefs,
} from "./general-fixtures";
const stamp = {
  model: "test-model",
  effort: "auto",
  promptVersion: "test-policy",
  at: 1000,
};
function ready(s: LearningStore, owner = "local") {
  const id = s.command(owner, "start-" + Math.random(), "create", null, {
    topic: "怎么区分相关和因果",
    preferences: prefs,
  }).id;
  let c = s.begin(owner, id, "plan", "plan-" + id, {});
  s.commit(owner, id, c.token!, { plan }, stamp);
  s.command(owner, "diagnose-" + id, "diagnose", id, { text: "不确定" });
  c = s.begin(owner, id, "guide", "guide-" + id, {});
  s.commit(owner, id, c.token!, { guide }, stamp);
  s.command(owner, "p-" + id, "practice", id, {
    text: "我的尝试",
    practiceId: s.get(owner, id).practiceId,
  });
  c = s.begin(owner, id, "transfer", "transfer-" + id, {});
  s.commit(owner, id, c.token!, { transfer, review }, stamp);
  return id;
}
test("generic sessions preserve originals and idempotency without a fixed answer schema", () => {
  const s = new LearningStore(":memory:");
  try {
    const id = ready(s);
    const task = s.get("local", id).task!;
    const a = s.command("local", "submit", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    s.command("local", "submit", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    assert.equal(s.get("local", id).attempts.length, 1);
    assert.throws(() =>
      s.command("local", "different", "submit", id, {
        taskId: "old-task",
        text: "changed",
      }),
    );
    assert.equal(s.get("local", id).attempts[0].text, answer);
    assert.equal(a.attemptId, s.get("local", id).attempts[0].id);
  } finally {
    s.close();
  }
});
test("help and cancellation invalidate active work, fresh exposure is retained and stale submissions are refused", () => {
  const s = new LearningStore(":memory:");
  try {
    const id = ready(s),
      old = s.get("local", id).task!.id;
    s.command("local", "h", "help", id, { taskId: old });
    assert.equal(s.get("local", id).stage, "preparing");
    assert.equal(s.exposures("local").length, 1);
    assert.throws(() =>
      s.command("local", "bad", "submit", id, { taskId: old, text: answer }),
    );
    const c = s.begin("local", id, "guide", "new-guide", {});
    s.command("local", "cancel", "cancel", id, { requestId: "new-guide" });
    assert.throws(() => s.commit("local", id, c.token!, { guide }, stamp));
    assert.equal(s.get("local", id).pending, null);
  } finally {
    s.close();
  }
});
test("assessment/evidence/recall commit once, unknown evidence does not promote and early recall is refused", () => {
  let now = 1000;
  const s = new LearningStore(":memory:", () => now);
  try {
    const id = ready(s);
    const task = s.get("local", id).task!;
    const a = s.command("local", "a", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    const c = s.begin("local", id, "evaluate", "eval", {
      attemptId: a.attemptId,
    });
    s.commit("local", id, c.token!, { judgment }, stamp);
    const state = s.get("local", id);
    assert.equal(state.evidence.length, 1);
    assert.equal(state.recalls[0].dueAt, 86401000);
    assert.equal(
      s.begin("local", id, "evaluate", "eval", { attemptId: a.attemptId }).done,
      true,
    );
    assert.throws(() =>
      s.command("local", "early", "recall", id, {
        recallId: state.recalls[0].id,
      }),
    );
    now = 86401000;
    const r = s.command("local", "due", "recall", id, {
      recallId: state.recalls[0].id,
    });
    assert.equal(s.get("local", r.id).mode, "recall");
    assert.throws(() => s.get("other", id));
  } finally {
    s.close();
  }
});
test("failed atomic persistence cannot partially create evidence and invalid task equivalence cannot advance", () => {
  const s = new LearningStore(":memory:");
  try {
    const id = ready(s),
      task = s.get("local", id).task!;
    const a = s.command("local", "a", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    const c = s.begin("local", id, "evaluate", "eval", {
      attemptId: a.attemptId,
    });
    const db = (s as unknown as { db: { exec: (sql: string) => void } }).db;
    db.exec(
      "CREATE TRIGGER reject_completed BEFORE UPDATE ON learning_sessions WHEN json_extract(NEW.payload,'$.stage')='complete' BEGIN SELECT RAISE(ABORT,'fault'); END",
    );
    assert.throws(
      () => s.commit("local", id, c.token!, { judgment }, stamp),
      /fault/,
    );
    assert.equal(s.get("local", id).attempts[0].assessment, null);
    assert.equal(s.get("local", id).evidence.length, 0);
    db.exec("DROP TRIGGER reject_completed");
    s.commit("local", id, c.token!, { judgment }, stamp);
    assert.equal(s.get("local", id).evidence.length, 1);
  } finally {
    s.close();
  }
});

test("changed operations cannot overwrite an original and expired work exposes an honest retry state", () => {
  let now = 1000;
  const s = new LearningStore(":memory:", () => now);
  try {
    const id = ready(s),
      task = s.get("local", id).task!;
    s.command("local", "submit", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    assert.throws(() =>
      s.command("local", "late-draft", "draft", id, {
        stage: "independent",
        taskId: task.id,
        text: "late",
      }),
    );
    assert.equal(s.get("local", id).attempts[0].text, answer);
    const c = s.begin("local", id, "evaluate", "pending", {
      attemptId: s.get("local", id).attempts[0].id,
    });
    now += 160000;
    assert.throws(() => s.commit("local", id, c.token!, { judgment }, stamp));
    assert.equal(s.get("local", id).evidence.length, 0);
  } finally {
    s.close();
  }
});

test("transfer lease covers two separately bounded provider calls", () => {
  let now = 1000;
  const s = new LearningStore(":memory:", () => now);
  try {
    const id = ready(s);
    s.command("local", "help", "help", id, {
      taskId: s.get("local", id).task!.id,
    });
    let lease = s.begin("local", id, "guide", "g2", {});
    s.commit("local", id, lease.token!, { guide }, stamp);
    s.command("local", "practice2", "practice", id, {
      text: "fresh practice",
      practiceId: s.get("local", id).practiceId,
    });
    lease = s.begin("local", id, "transfer", "t2", {});
    now += 200000;
    assert.doesNotThrow(() =>
      s.commit(
        "local",
        id,
        lease.token!,
        {
          transfer: {
            ...transfer,
            task: {
              ...transfer.task,
              question:
                "面对一份不完整的项目效果记录，你会选择追加哪项比较来决定是否推广？说明能区分的两种解释。",
              operation: "choose distinguishing evidence",
              representation: "evidence comparison",
              outputForm: "critique",
            },
          },
          review,
        },
        stamp,
      ),
    );
  } finally {
    s.close();
  }
});

test("review fixes: fresh recall cannot receive unmarked guidance; helper work requires current practice identity", () => {
  let now = 1000;
  const s = new LearningStore(":memory:", () => now);
  try {
    const id = ready(s),
      task = s.get("local", id).task!;
    const a = s.command("local", "sub", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    let c = s.begin("local", id, "evaluate", "ev", { attemptId: a.attemptId });
    s.commit("local", id, c.token!, { judgment }, stamp);
    now += 86400000;
    const child = s.command("local", "rec", "recall", id, {
      recallId: s.get("local", id).recalls[0].id,
    }).id;
    assert.throws(() =>
      s.begin("local", child, "guide", "unauthorized-guide", {}),
    );
    s.command("local", "retry", "retry", id, {});
    c = s.begin("local", id, "guide", "new-guide", {});
    s.commit("local", id, c.token!, { guide }, stamp);
    const current = s.get("local", id);
    assert.equal(current.turns.length, 0);
    assert.throws(() =>
      s.command("local", "old-practice", "practice", id, {
        text: "stale",
        practiceId: "old",
      }),
    );
  } finally {
    s.close();
  }
});
test("review fixes: an exposed task plus a suffix is not a new independent task", () => {
  const s = new LearningStore(":memory:");
  try {
    const id = ready(s);
    s.command("local", "h", "help", id, {
      taskId: s.get("local", id).task!.id,
    });
    let c = s.begin("local", id, "guide", "g2", {});
    s.commit("local", id, c.token!, { guide }, stamp);
    s.command("local", "p2", "practice", id, {
      text: "again",
      practiceId: s.get("local", id).practiceId,
    });
    c = s.begin("local", id, "transfer", "repeat", {});
    assert.throws(
      () =>
        s.commit(
          "local",
          id,
          c.token!,
          {
            transfer: {
              ...transfer,
              task: {
                ...transfer.task,
                question: transfer.task.question + "并说明取舍。",
              },
            },
            review,
          },
          stamp,
        ),
      /见过|相似|迁移/,
    );
  } finally {
    s.close();
  }
});

test("recall origin binds source attempt and recent exposure history is chronological", () => {
  let now = 1000;
  const s = new LearningStore(":memory:", () => now);
  try {
    const id = ready(s),
      task = s.get("local", id).task!;
    const a = s.command("local", "sub", "submit", id, {
      taskId: task.id,
      text: answer,
    });
    const lease = s.begin("local", id, "evaluate", "ev", {
      attemptId: a.attemptId,
    });
    s.commit("local", id, lease.token!, { judgment }, stamp);
    now += 86400000;
    const child = s.command("local", "rec", "recall", id, {
      recallId: s.get("local", id).recalls[0].id,
    }).id;
    assert.equal(
      s.transferOrigin("local", s.get("local", child))?.question,
      task.data.question,
    );
    const db = (
      s as unknown as {
        db: { prepare: (sql: string) => { run: (...args: unknown[]) => void } };
      }
    ).db;
    for (let i = 0; i < 35; i++) {
      const row = {
        ...s.get("local", id),
        id: "synthetic-" + i,
        exposures: [
          { ...task, id: "exposure-" + i, model: { ...stamp, at: i + 2000 } },
        ],
      };
      db.prepare("INSERT INTO learning_sessions VALUES(?,?,?)").run(
        row.id,
        "local",
        JSON.stringify(row),
      );
    }
    const recent = s.exposures("local");
    assert.equal(recent.length, 30);
    assert.equal(recent.at(-1)!.id, "exposure-34");
    assert.equal(recent[0].id, "exposure-5");
  } finally {
    s.close();
  }
});

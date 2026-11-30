import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/server/store";
const answer = {
  marketA: 120,
  marketB: 200,
  larger: "B",
  priceOnly: "unknown",
  explanation: "市值是股价乘总股本，股价不能单独判断市值，也不能说明是否低估。",
};
const j = {
  concept: { status: "met", quote: "市值是股价乘总股本", note: "正确" },
  reasoning: { status: "met", quote: "股价不能单独判断市值", note: "正确" },
  limits: { status: "met", quote: "也不能说明是否低估", note: "正确" },
  expression: "清楚",
  summary: "通过",
};
function view(
  s: Store,
  owner: string,
  op: string,
  action: string,
  id: string | null,
  input: Record<string, unknown>,
) {
  const session = id
    ? s.snapshot(owner).sessions.find((s) => s.id === id)
    : undefined;
  const data = { ...input };
  if (
    ["help", "submit", "draft"].includes(action) &&
    session?.task &&
    data.taskId === undefined
  )
    data.taskId = session.task?.id;
  if (
    ["cancel", "revise", "export", "contribute"].includes(action) &&
    data.attemptId === undefined
  )
    data.attemptId = session?.attemptId;
  return s.command(owner, op, action, id, data);
}
function prepared(s: Store, owner = "local") {
  const x = view(s, owner, "start-" + Math.random(), "start", null, {
    interest: "股价",
  });
  const id = x.id;
  view(s, owner, "diag-" + id, "diagnose", id, { text: "还不确定" });
  view(s, owner, "guide-" + id, "guided", id, {
    answer: { ...answer, marketA: 80, marketB: 40, larger: "A" },
  });
  view(s, owner, "ind-" + id, "independent", id, {});
  return id;
}
test("duplicate commands have one immutable original, conflicting retry is rejected", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    view(s, "local", "submit", "submit", id, { answer });
    view(s, "local", "submit", "submit", id, { answer });
    assert.equal(s.snapshot("local").attempts.length, 1);
    assert.throws(() =>
      view(s, "local", "submit", "submit", id, {
        answer: { ...answer, marketA: 1 },
      }),
    );
    assert.throws(() => view(s, "local", "second", "submit", id, { answer }));
    assert.equal(s.snapshot("local").attempts[0].answer.marketA, 120);
  } finally {
    s.close();
  }
});
test("help changes eligibility server-side and the next check uses an unseen context", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    view(s, "local", "help", "help", id, {});
    assert.throws(() => view(s, "local", "submit", "submit", id, { answer }));
    view(s, "local", "guide2", "guided", id, { answer });
    view(s, "local", "ind2", "independent", id, {});
    assert.equal(s.snapshot("local").sessions[0].task!.id, "harbor");
  } finally {
    s.close();
  }
});
test("evaluation commits once with evidence and real due time; early recall is refused", () => {
  let now = 1000;
  const s = new Store(":memory:", () => now);
  try {
    const id = prepared(s);
    const a = view(s, "local", "submit", "submit", id, { answer });
    const lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    s.finish("local", a.attemptId!, lease.token, j);
    const state = s.snapshot("local");
    assert.equal(state.evidence.length, 2);
    assert.equal(state.recalls.length, 1);
    assert.equal(state.recalls[0].dueAt, 86401000);
    assert.throws(() =>
      view(s, "local", "early", "recall", null, {
        recallId: state.recalls[0].id,
      }),
    );
    now = 86401000;
    view(s, "local", "due", "recall", null, {
      recallId: state.recalls[0].id,
    });
    assert.equal(s.snapshot("local").sessions.at(-1)!.mode, "recall");
  } finally {
    s.close();
  }
});
test("cancelled or malformed evaluation cannot grant evidence and can be retried", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    const a = view(s, "local", "submit", "submit", id, { answer });
    const lease = s.claim("local", a.attemptId!);
    view(s, "local", "cancel", "cancel", id, {});
    assert.throws(() => s.finish("local", a.attemptId!, lease.token, j));
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Independent")
        .length,
      0,
    );
    const next = s.claim("local", a.attemptId!);
    assert.throws(() =>
      s.finish("local", a.attemptId!, next.token, {
        ...j,
        concept: { status: "met" },
      }),
    );
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Independent")
        .length,
      0,
    );
  } finally {
    s.close();
  }
});
test("owner scope blocks cross-owner mutations and reset cascades without clearing usage", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    assert.equal(s.snapshot("other").sessions.length, 0);
    assert.throws(() => view(s, "other", "steal", "help", id, {}));
    s.reserveCall("local", 1);
    assert.throws(() => s.reserveCall("local", 1));
    view(s, "local", "reset", "reset", null, {});
    assert.equal(s.snapshot("local").sessions.length, 0);
    assert.equal(s.snapshot("local").evidence.length, 0);
    assert.throws(() => s.reserveCall("local", 1));
  } finally {
    s.close();
  }
});
test("saved diagnostic drafts survive refresh and a completed failed response can return to guidance without overwriting the original", () => {
  const s = new Store(":memory:");
  try {
    const x = view(s, "local", "new", "start", null, { interest: "经济学" });
    view(s, "local", "draft", "draft", x.id, { text: "我的初始想法" });
    assert.equal(
      s.snapshot("local").sessions[0].diagnosisDraft,
      "我的初始想法",
    );
    view(s, "local", "diagnose", "diagnose", x.id, { text: "不确定" });
    view(s, "local", "g", "guided", x.id, { answer });
    view(s, "local", "i", "independent", x.id, {});
    const a = view(s, "local", "s", "submit", x.id, {
      answer: { ...answer, marketB: 1 },
    });
    const lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    view(s, "local", "retry", "retry", x.id, {});
    assert.equal(s.snapshot("local").sessions[0].stage, "guided");
    assert.equal(s.snapshot("local").attempts[0].answer.marketB, 1);
  } finally {
    s.close();
  }
});
test("a delayed failed recall preserves historical Independent evidence and marks current consolidation need", () => {
  let now = 1000;
  const s = new Store(":memory:", () => now);
  try {
    const id = prepared(s);
    const original = view(s, "local", "s", "submit", id, { answer });
    let lease = s.claim("local", original.attemptId!);
    s.finish("local", original.attemptId!, lease.token, j);
    const recall = s.snapshot("local").recalls[0];
    now = 86401000;
    const r = view(s, "local", "r", "recall", null, { recallId: recall.id });
    const a = view(s, "local", "rs", "submit", r.id, { answer });
    lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    const state = s.snapshot("local");
    assert.equal(
      state.evidence.filter((e) => e.kind === "Independent").length,
      1,
    );
    assert.equal(state.evidence.filter((e) => e.kind === "Retained").length, 0);
    assert.equal(state.needsConsolidation, true);
  } finally {
    s.close();
  }
});
test("evidence and completed state roll back together when persistence fails after model success", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    const a = view(s, "local", "s", "submit", id, { answer });
    const lease = s.claim("local", a.attemptId!);
    const db = (s as unknown as { db: { exec: (sql: string) => void } }).db;
    db.exec(
      "CREATE TRIGGER reject_evidence BEFORE INSERT ON evidence BEGIN SELECT RAISE(ABORT,'storage fault'); END",
    );
    assert.throws(
      () => s.finish("local", a.attemptId!, lease.token, j),
      /storage fault/,
    );
    const state = s.snapshot("local");
    assert.equal(state.attempts[0].assessment, null);
    assert.equal(state.sessions[0].stage, "submitted");
    assert.equal(state.recalls.length, 0);
    db.exec("DROP TRIGGER reject_evidence");
    s.finish("local", a.attemptId!, lease.token, j);
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Independent")
        .length,
      1,
    );
  } finally {
    s.close();
  }
});
test("AI tutor requests are only possible in guidance and assistance history survives a fresh independent context", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    assert.throws(() => s.beginCoach("local", id, "请给我独立题答案"));
    view(s, "local", "h", "help", id, {});
    const turn = s.beginCoach("local", id, "为什么不能只看股价？");
    s.finishCoach("local", id, turn.id, "还需要知道总股本。");
    view(s, "local", "g2", "guided", id, { answer });
    view(s, "local", "i2", "independent", id, {});
    const session = s.snapshot("local").sessions[0];
    assert.equal(session.coach?.[0].reply, "还需要知道总股本。");
    assert.equal(session.assistance?.[0].taskId, "orchard");
    assert.throws(() => s.finishCoach("local", id, turn.id, "过期回复"));
  } finally {
    s.close();
  }
});
test("a recall taught again before a fresh answer earns new Independent evidence, never Retained", () => {
  let now = 1000;
  const s = new Store(":memory:", () => now);
  try {
    const id = prepared(s);
    const a = view(s, "local", "s", "submit", id, { answer });
    let lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    now = 86401000;
    const recall = s.snapshot("local").recalls[0];
    const r = view(s, "local", "r", "recall", null, { recallId: recall.id });
    view(s, "local", "h", "help", r.id, {});
    view(s, "local", "g", "guided", r.id, { answer });
    view(s, "local", "i", "independent", r.id, {});
    const next = view(s, "local", "s2", "submit", r.id, {
      answer: { ...answer, marketA: 300, marketB: 180, larger: "A" },
    });
    lease = s.claim("local", next.attemptId!);
    s.finish("local", next.attemptId!, lease.token, j);
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Retained").length,
      0,
    );
    assert.equal(
      s.snapshot("local").recalls.filter((r) => r.completedAt === null).length,
      1,
    );
  } finally {
    s.close();
  }
});
test("deleting an originating session cleans dependent recall sessions and evidence references", () => {
  let now = 1000;
  const s = new Store(":memory:", () => now);
  try {
    const id = prepared(s);
    const a = view(s, "local", "s", "submit", id, { answer });
    const lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    now = 86401000;
    view(s, "local", "r", "recall", null, {
      recallId: s.snapshot("local").recalls[0].id,
    });
    view(s, "local", "d", "delete", id, {});
    assert.equal(s.snapshot("local").sessions.length, 0);
    assert.equal(s.snapshot("local").recalls.length, 0);
    assert.equal(s.snapshot("local").evidence.length, 0);
  } finally {
    s.close();
  }
});
test("a settled failed recall cannot be reused for Retained after feedback and retry", () => {
  let now = 1000;
  const s = new Store(":memory:", () => now);
  try {
    const id = prepared(s);
    const a = view(s, "local", "s", "submit", id, { answer });
    let lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    now = 86401000;
    const r = view(s, "local", "r", "recall", null, {
      recallId: s.snapshot("local").recalls[0].id,
    });
    const wrong = view(s, "local", "w", "submit", r.id, { answer });
    lease = s.claim("local", wrong.attemptId!);
    s.finish("local", wrong.attemptId!, lease.token, j);
    const completed = s.snapshot("local").recalls[0].completedAt;
    now += 5000;
    view(s, "local", "retry", "retry", r.id, {});
    view(s, "local", "g", "guided", r.id, { answer });
    view(s, "local", "i", "independent", r.id, {});
    const good = view(s, "local", "good", "submit", r.id, {
      answer: { ...answer, marketA: 300, marketB: 180, larger: "A" },
    });
    lease = s.claim("local", good.attemptId!);
    s.finish("local", good.attemptId!, lease.token, j);
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Retained").length,
      0,
    );
    assert.equal(s.snapshot("local").recalls[0].completedAt, completed);
  } finally {
    s.close();
  }
});
test("a stale task request cannot submit, save or request help for a replacement independent context", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    view(s, "local", "h", "help", id, { taskId: "orchard" });
    view(s, "local", "g", "guided", id, { answer });
    view(s, "local", "i", "independent", id, {});
    for (const action of ["submit", "draft", "help"])
      assert.throws(
        () =>
          view(s, "local", "stale-" + action, action, id, {
            taskId: "orchard",
            answer,
          }),
        /题目/,
      );
    assert.equal(s.snapshot("local").attempts.length, 0);
  } finally {
    s.close();
  }
});
test("revisions/contributions preserve their original attempt and selected source snapshot", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    const a = view(s, "local", "s", "submit", id, { answer });
    let lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    view(s, "local", "v", "revise", id, {
      attemptId: a.attemptId,
      text: "第一份修订",
    });
    view(s, "local", "c", "export", id, {
      attemptId: a.attemptId,
      text: "第一份贡献",
      sourceId: "zhihu-412200071",
    });
    view(s, "local", "retry", "retry", id, {});
    view(s, "local", "g", "guided", id, { answer });
    view(s, "local", "i", "independent", id, {});
    const b = view(s, "local", "s2", "submit", id, { answer });
    lease = s.claim("local", b.attemptId!);
    s.finish("local", b.attemptId!, lease.token, j);
    view(s, "local", "v2", "revise", id, {
      attemptId: b.attemptId,
      text: "第二份修订",
    });
    view(s, "local", "c2", "export", id, {
      attemptId: b.attemptId,
      text: "第二份贡献",
      sourceId: "zhihu-477347222",
    });
    const session = s.snapshot("local").sessions[0];
    assert.equal(session.revisions?.[a.attemptId!], "第一份修订");
    assert.equal(
      session.contributions?.[a.attemptId!].sourceSnapshot?.id,
      "zhihu-412200071",
    );
    assert.equal(session.contributions?.[b.attemptId!].matchReady, false);
    assert.equal(session.contributions?.[a.attemptId!].text, "第一份贡献");
  } finally {
    s.close();
  }
});
test("late cancellation reports a committed result without removing evidence and missing task identity is refused", () => {
  const s = new Store(":memory:");
  try {
    const id = prepared(s);
    assert.throws(
      () => s.command("local", "missing", "submit", id, { answer }),
      /题目/,
    );
    const a = view(s, "local", "s", "submit", id, { answer });
    const lease = s.claim("local", a.attemptId!);
    s.finish("local", a.attemptId!, lease.token, j);
    view(s, "local", "late-cancel", "cancel", id, {});
    assert.equal(s.snapshot("local").sessions[0].stage, "completed");
    assert.equal(s.snapshot("local").attempts[0].status, "done");
    assert.equal(
      s.snapshot("local").evidence.filter((e) => e.kind === "Independent")
        .length,
      1,
    );
  } finally {
    s.close();
  }
});

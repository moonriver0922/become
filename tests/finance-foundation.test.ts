import test from "node:test";
import assert from "node:assert/strict";
import { selectFinanceNode } from "../src/server/finance-pack";
import { LearningStore } from "../src/server/learning-store";
import { publicSession } from "../src/domain/general";

for (const id of ["FIN-LIQUIDITY-DUE", "FIN-DISCOUNT", "FIN-DURATION"]) {
  test(
    id + " opens its reviewed practice and preserves the learner question",
    () => {
      const db = new LearningStore(":memory:");
      try {
        const grounding = selectFinanceNode(id);
        assert.ok(grounding.resources.length);
        const question = "我想把这个判断放进自己的例子里";
        const created = db.command("owner", "start", "create", null, {
          nodeId: id,
          intakeTitle: question,
          instantStart: true,
        });
        const session = publicSession(db.get("owner", created.id));
        assert.equal(session.topic, question);
        assert.equal(session.stage, "practice");
        assert.ok(session.guide?.practice.material);
        db.command("owner","save","record_judgment",created.id,{text:"我核对过改变的条件。",checked:true,compared:true});
        db.command("owner","close","close_round",created.id,{});
        const next = db.command("owner", "next", "continue", created.id, {
          followUp: "如何养护兰花？",
        });
        assert.equal(publicSession(db.get("owner", next.id)).nodeId, null);
      } finally {
        db.close();
      }
    },
  );
}

import { learningState } from "../src/server/learning-app";
import { Store } from "../src/server/store";
import { financeDomains } from "../src/domains/finance/framework";
import { reviewedUnits } from "../src/server/finance-pack";
import {
  cashAtMaturity,
  presentValue,
} from "../src/domains/finance/foundation-practice";
import { previewReply } from "../src/server/reply-draft";
import { resolveQuestion } from "../src/server/question-intake";
import { relatedQuestions } from "../src/server/zhihu/related";
import { questionsForConcept } from "../src/domains/finance/question-registry";

test("the map locates every reviewed unit exactly once; pricing and deadline assumptions change outcomes", () => {
  const units = financeDomains
    .flatMap((d) => d.concepts.flatMap((c) => c.units))
    .sort();
  assert.deepEqual(units, reviewedUnits.map((n) => n.id).sort());
  assert.equal(financeDomains.length, 7);
  assert.equal(cashAtMaturity(false), -30);
  assert.equal(cashAtMaturity(true), 30);
  assert.equal(presentValue(100, 3, 2).toFixed(2), "94.26");
  const pct = (n: number) =>
    (presentValue(100, 4, n) / presentValue(100, 3, n) - 1) * 100;
  assert.ok(pct(5) < pct(1));
  assert.ok(pct(1) < 0);
});
test("free, card and pasted original agree on two paths; a different question attached to the same link retains its wording", async () => {
  const ledger = new Store(":memory:");
  const unavailable = async () => {
    throw Error("offline");
  };
  try {
    for (const id of ["FIN-PROFIT", "FIN-BOND-RATE"]) {
      const thread = questionsForConcept(id)[0];
      for (const [text, cardId] of [
        [thread.title, undefined],
        [thread.url, id],
        [thread.url, undefined],
      ] as const) {
        const route = await resolveQuestion(
          text,
          "guest",
          {},
          ledger,
          unavailable,
          undefined,
          { cardId },
        );
        assert.equal(route.title, thread.title);
        assert.ok(route.candidates.includes(id));
        assert.equal(route.url, thread.url);
      }
    }
    const thread = questionsForConcept("FIN-PROFIT")[0];
    const custom = "我的问题是借款到期之前到底有没有钱还债？";
    const route = await resolveQuestion(
      custom + " " + thread.url,
      "guest",
      {},
      ledger,
      unavailable,
    );
    assert.equal(route.title, custom);
    assert.equal(route.threadTitle, thread.title);
    assert.ok(route.candidates.includes("FIN-LIQUIDITY-DUE"));
  } finally {
    ledger.close();
  }
});
test("three distinct written artifacts, target switches, refresh and guest isolation", async () => {
  const db = new LearningStore(":memory:"),
    ledger = new Store(":memory:");
  const run = (
    action: string,
    id: string | null,
    input: Record<string, unknown>,
  ) => db.command("g", crypto.randomUUID(), action, id, input);
  try {
    const q = questionsForConcept("FIN-PROFIT")[0];
    const id = run("create", null, {
      nodeId: "FIN-LIQUIDITY-DUE",
      intakeTitle: "周五需要还款",
      questionUrl: q.url,
      questionTitle: q.title,
    }).id;
    const before = db.get("g", id);
    assert.equal(before.topic, "周五需要还款");
    assert.equal(before.originQuestion?.title, q.title);
    const linked = await relatedQuestions(before, {});
    const other = linked.items[0];
    assert.ok(other.url !== q.url);
    run("record_judgment", id, { text: "期后回款不能支付期前的债务。" });
    run("select_thread", id, { url: other.url });
    let received = "";
    const reply = await previewReply(
      db.get("g", id),
      other.url,
      { OPENAI_API_KEY: "test-key" },
      ledger,
      async (_stage, _schema, _instruction, envelope) => {
        received = JSON.stringify(envelope);
        return {
          value: { text: "要对照可支配现金和付款日期。" },
          stamp: {} as never,
        };
      },
    );
    assert.equal(reply.targetUrl, other.url);
    assert.ok(received.includes(other.title));
    run("save_reply", id, { targetUrl: other.url, text: reply.text });
    run("select_thread", id, { url: q.url });
    assert.equal(publicSession(db.get("g", id)).replyDraft, null);
    assert.throws(() =>
      run("save_reply", id, { targetUrl: other.url, text: "过期写入" }),
    );
    run("select_thread", id, { url: other.url });
    const current = publicSession(db.get("g", id));
    assert.equal(current.replyDraft?.text, reply.text);
    assert.equal(current.topic, before.topic);
    assert.equal(current.attempts.length, 0);
    assert.equal(current.evidence.length, 0);
    assert.throws(() =>
      run("select_thread", id, {
        url: "https://www.zhihu.com/question/99999999999",
      }),
    );
    assert.equal(
      learningState(db, ledger, {}, undefined, "other").sessions.length,
      0,
    );
    run("fallback_transfer", id, {});
    const independent = publicSession(db.get("g", id));
    assert.equal(independent.stage, "independent");
    assert.throws(() =>
      run("save_reply", id, { targetUrl: other.url, text: "另一篇" }),
    );
  } finally {
    db.close();
    ledger.close();
  }
});
test("every new reviewed practice has a fresh fallback; ungraded work does not certify an objective", () => {
  const db = new LearningStore(":memory:"),
    ledger = new Store(":memory:");
  try {
    for (const nodeId of [
      "FIN-LIQUIDITY-DUE",
      "FIN-DISCOUNT",
      "FIN-DURATION",
    ]) {
      const id = db.command("g", nodeId, "create", null, { nodeId }).id;
      db.command("g", nodeId + "-j", "record_judgment", id, {
        text: "我需要先核对这次条件的变化。",
      });
      db.command("g", nodeId + "-t", "fallback_transfer", id, {});
      const s = db.get("g", id);
      assert.equal(s.stage, "independent");
      assert.notEqual(s.task?.data.title, s.guide?.practice.title);
      db.command("g", nodeId + "-r", "resume_practice", id, {
        taskId: s.task!.id,
      });
      assert.throws(() =>
        db.command("g", nodeId + "-repeat", "fallback_transfer", id, {}),
      );
      const view = learningState(db, ledger, {}, undefined, "g");
      assert.equal(
        view.financeMap.flatMap((d) =>
          d.concepts.flatMap((c) =>
            c.units.flatMap((u) => u.objectives.flatMap((o) => o.proofs)),
          ),
        ).length,
        0,
      );
    }
  } finally {
    db.close();
    ledger.close();
  }
});

import { objectiveProgress } from "../src/server/finance-progress";
test("objective evidence preserves an older dated pass after a failed recheck and never promotes a sibling goal", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("g", "1", "create", null, {
      nodeId: "FIN-LIQUIDITY-DUE",
    }).id;
    const answer = "只有二十七万可用，超过截止日期的现金不能付这笔款。";
    db.command("g", "2", "record_judgment", id, { text: answer });
    db.command("g", "3", "fallback_transfer", id, {});
    const task = db.get("g", id).task!;
    const attemptId = db.command("g", "4", "submit", id, {
      taskId: task.id,
      text: answer,
      learnerProse: answer,
    }).attemptId!;
    const lease = db.begin("g", id, "evaluate", "5", { attemptId });
    db.commit(
      "g",
      id,
      lease.token!,
      {
        judgment: {
          criteria: task.data.criteria.map((c) => ({
            id: c.id,
            status: "met",
            quote: answer,
            feedback: "证据已核对",
          })),
          expression: "清楚",
          nextAction: "换条件。",
        },
      },
      { at: 100, model: "fixture", effort: "none", promptVersion: "fixture" },
    );
    const pass = db.get("g", id);
    const locate = (rows: ReturnType<typeof objectiveProgress>) =>
      rows
        .flatMap((d) => d.concepts.flatMap((c) => c.units))
        .find((u) => u.id === "FIN-LIQUIDITY-DUE")!.objectives;
    assert.equal(locate(objectiveProgress([pass]))[0].proofs[0].quote, answer);
    const unquoted = structuredClone(pass);
    unquoted.attempts[0].assessment!.criteria[1].quote = "unwritten quote";
    assert.equal(locate(objectiveProgress([unquoted]))[1].proofs.length, 0);
    const failed = structuredClone(pass);
    failed.mode = "recall";
    failed.id = "recheck";
    failed.evidence = [];
    failed.attempts[0].createdAt = pass.evidence[0].at + 25 * 3600000;
    failed.attempts[0].assessment!.eligible = false;
    failed.attempts[0].assessment!.criteria[0].status = "needs_work";
    const after = locate(objectiveProgress([pass, failed]));
    assert.ok(after[0].needsReview);
    assert.equal(after[1].needsReview, false);
    assert.equal(after[0].proofs.length, 1);
    assert.equal(locate(objectiveProgress([]))[0].proofs.length, 0);
  } finally {
    db.close();
  }
});

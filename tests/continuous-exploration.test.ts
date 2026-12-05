import test from "node:test";
import assert from "node:assert/strict";
import { LearningStore } from "../src/server/learning-store";
import { selectFinanceNode } from "../src/server/finance-pack";
import { publicSession } from "../src/domain/general";
import { matchZhihuUrlToModule } from "../src/domains/finance/taxonomy";

const cashQuestion = "https://www.zhihu.com/question/1905940826376372372";
test("cash reconciliation opens its own reviewed objective", () => {
  assert.equal(
    matchZhihuUrlToModule(cashQuestion)?.module.id,
    "FIN-BALANCE-WC",
  );
  const g = selectFinanceNode("FIN-BALANCE-WC");
  assert.ok(g.node.rubric.criteria.some((c) => c.id === "WC-CASH-LINK"));
  assert.ok(g.resources.some((p) => p.source.url.includes("eur-lex")));
});

test("two follow-ups create distinct, owner-scoped paths with immutable origin and source", () => {
  const db = new LearningStore(":memory:");
  try {
    const owner = "pilot-A";
    const id = db.command(owner, "first", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command(owner, "start", "diagnose", id, {
      text: "要先看期初现金",
      instantGuide: true,
    });
    const judgment = "支付工资要看回款日与可用现金。";
    db.command(owner, "write", "record_judgment", id, { text: judgment,exploredMode:"credit_90d_dragged" });
    db.command(owner,"close","close_round",id,{});
    const next = { followUp: "为什么库存增加也会占用现金？" };
    const second = db.command(owner, "link", "continue", id, next).id;
    assert.equal(db.command(owner, "link", "continue", id, next).id, second);
    const s = publicSession(db.get(owner, second));
    assert.equal(s.nodeId, "FIN-BALANCE-WC");
    assert.equal(s.stage, "practice");
    assert.equal(s.continuation?.judgment, judgment);
    assert.equal(s.continuation?.followUp, next.followUp);
    assert.equal(s.originQuestion?.url, cashQuestion);
    const third = db.command(owner, "within", "continue", id, {
      followUp: "客户不还钱，利润什么时候受影响？",
    }).id;
    assert.equal(
      publicSession(db.get(owner, third)).continuation?.activity,
      "default_200",
    );
    assert.throws(() => db.command("pilot-B", "cross", "continue", id, next));
    db.command(owner, "delete", "delete", id, {});
    assert.equal(
      db.list(owner).some((x) => x.continuation?.fromId === id),
      false,
    );
  } finally {
    db.close();
  }
});

import { learningAction } from "../src/server/learning-app";
import { Store } from "../src/server/store";
test("intake resolves known angles, requests missing titles, and separates unsupported questions", async () => {
  const db = new LearningStore(":memory:");
  const ledger = new Store(":memory:");
  try {
    for (const [topic, kind] of [
      [cashQuestion, "choose"],
      ["https://www.zhihu.com/question/987654310", "need_title"],
      ["怎样修理自行车刹车？", "general"],
    ]) {
      const result = await learningAction(
        {
          action: "resolve_question",
          id: null,
          input: { topic },
          operationId: topic,
        },
        db,
        ledger,
        {},
      );
      assert.equal("intake" in result ? result.intake?.kind : undefined, kind);
    }
  } finally {
    db.close();
    ledger.close();
  }
});
test("the challenge remembers first help exposure before an answer is submitted", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "1", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("local", "2", "diagnose", id, {
      text: "回款之前无法决定",
      instantGuide: true,
    });
    db.command("local", "3", "fallback_transfer", id, {});
    const taskId = db.get("local", id).task!.id;
    db.command("local", "4", "expose_scaffold", id, { taskId });
    assert.equal(publicSession(db.get("local", id)).scaffoldSeen, true);
    db.command("local", "5", "submit", id, {
      taskId,
      text: "根据新的经营情况核查现金来源与持续性。",
      learnerProse: "根据新的经营情况核查现金来源与持续性。",
    });
    assert.equal(db.get("local", id).attempts[0].scaffoldOpened, true);
  } finally {
    db.close();
  }
});
test("continuing saves a selected source with exactly the revision that the child references", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "A", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("local", "B", "diagnose", id, {
      text: "先看期初现金",
      instantGuide: true,
    });
    const clue = {
      questionUrl: db.get("local", id).originQuestion!.url,
      answerUrl: "https://www.zhihu.com/answer/101",
      summary: "一段独立标记的测试摘要。",
    };
    const payload = {
      judgment: "订单收款还需等到下季。",
      followUp: "存货又会怎样？",
      clue,
    };
    db.command("local","write","record_judgment",id,{text:payload.judgment,clue,exploredMode:"default_200"});
    db.command("local","close","close_round",id,{});
    const child = db.command("local", "C", "continue", id, payload).id;
    const parent = db.get("local", id);
    assert.deepEqual(parent.judgmentHistory?.at(-1)?.clue, clue);
    assert.equal(
      db.get("local", child).continuation?.revisionId,
      parent.judgmentHistory?.at(-1)?.id,
    );
    assert.equal(db.command("local", "D", "continue", id, payload).id, child);
    const general = db.command("local", "E", "continue", id, {
      followUp: "为什么月亮总是同一面朝向地球？",
    }).id;
    assert.equal(db.get("local", general).stage, "planning");
    assert.equal(
      db.get("local", general).topic,
      "为什么月亮总是同一面朝向地球？",
    );
  } finally {
    db.close();
  }
});

test("only an unaided frozen working-capital criterion can substantiate the map connection", () => {
  for (const opened of [false, true]) {
    const db = new LearningStore(":memory:");
    try {
      const id = db.command("local", "start", "create", null, {
        nodeId: "FIN-BALANCE-WC",
      }).id;
      const text =
        "本季应收减少释放现金，不是利润增加。要核查净变动、其他调整和下期回款条件。";
      db.command("local", "save", "record_judgment", id, {
        text,
        workingCapitalInputs: { receivables: 25, inventory: -10 },
      });
      assert.deepEqual(
        publicSession(db.get("local", id)).workingCapitalInputs,
        { receivables: 25, inventory: -10 },
      );
      assert.equal(publicSession(db.get("local", id)).connectionQuote, null);
      db.command("local", "backup", "fallback_transfer", id, {});
      const task = db.get("local", id).task!;
      if (opened)
        db.command("local", "help", "expose_scaffold", id, { taskId: task.id });
      const attemptId = db.command("local", "answer", "submit", id, {
        taskId: task.id,
        text,
        learnerProse: text,
      }).attemptId!;
      const lease = db.begin("local", id, "evaluate", "evaluate", {
        attemptId,
      });
      const judgment = {
        criteria: task.data.criteria.map((c) => ({
          id: c.id,
          status: "met",
          quote: text,
          feedback: "解释了机制与核验条件。",
        })),
        expression: "清晰",
        nextAction: "核对下一期",
      };
      db.commit(
        "local",
        id,
        lease.token!,
        { judgment },
        {
          at: 1000,
          model: "fixture",
          effort: "auto",
          promptVersion: "fixture",
        },
      );
      const session = publicSession(db.get("local", id));
      assert.equal(session.connectionQuote, opened ? null : text);
      assert.equal(session.evidence.length, opened ? 0 : 1);
    } finally {
      db.close();
    }
  }
});

test("an exhausted backup leaves a guided exit and preserves the earlier exposure", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "create", "create", null, {
      nodeId: "FIN-BALANCE-WC",
    }).id;
    db.command("local", "save", "record_judgment", id, {
      text: "要看存货的净变动。",checked:true,compared:true,
    });
    db.command("local", "fresh", "fallback_transfer", id, {});
    const first = db.get("local", id).task!;
    assert.throws(
      () => db.command("local", "repeat", "fallback_transfer", id, {}),
      /相似|曝光/,
    );
    db.command("local", "back", "resume_practice", id, { taskId: first.id });
    const s = db.get("local", id);
    assert.equal(s.stage, "practice");
    assert.equal(s.evidence.length, 0);
    assert.ok(s.exposures.some((t) => t.id === first.id));
    db.command("local","close","close_round",id,{});
    const child = db.command("local", "continue", "continue", id, {
      followUp: "如果客户违约，利润会怎样？",
    }).id;
    assert.equal(db.get("local", child).continuation?.activity, "default_200");
  } finally {
    db.close();
  }
});

test("Growth can still reopen the saved edge while Studio runs a fresh independent task", async () => {
  const db = new LearningStore(":memory:"),
    ledger = new Store(":memory:");
  try {
    const owner = "guest-a";
    const id = db.command(owner, "p", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    const text = "下周才到账，要先查现在的现金。";
    db.command(owner, "d", "diagnose", id, { text, instantGuide: true });
    db.command(owner,"write","record_judgment",id,{text:text+"我会核对回款日期。",exploredMode:"default_200"});
    db.command(owner,"close","close_round",id,{});
    const child = db.command(owner, "c", "continue", id, {
      followUp: "库存怎么影响现金？",
    }).id;
    db.command(owner, "r", "record_judgment", child, {
      text: "存货净变动会占用资金。",
    });
    db.command(owner, "f", "fallback_transfer", child, {});
    const { learningState } = await import("../src/server/learning-app");
    assert.equal(publicSession(db.get(owner, child)).continuation, null);
    assert.equal(
      learningState(db, ledger, {}, undefined, owner).explorationPaths[child]
        ?.judgment,
      text+"我会核对回款日期。",
    );
    assert.deepEqual(
      learningState(db, ledger, {}, undefined, "guest-b").explorationPaths,
      {},
    );
    db.command(owner, "delete", "delete", id, {});
    assert.deepEqual(
      learningState(db, ledger, {}, undefined, owner).explorationPaths,
      {},
    );
  } finally {
    db.close();
    ledger.close();
  }
});

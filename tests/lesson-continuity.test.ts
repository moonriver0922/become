import test from "node:test";
import assert from "node:assert/strict";
import { LearningStore } from "../src/server/learning-store";
import { selectFinanceNode } from "../src/server/finance-pack";
for (const nodeId of ["FIN-TRADE-CREDIT", "FIN-BANK-LOAN", "FIN-BANK-SETTLE"]) {
  test(
    nodeId + " opens a reviewed decision and forbids an early branch",
    () => {
      const db = new LearningStore(":memory:");
      try {
        assert.ok(selectFinanceNode(nodeId).resources.length);
        const id = db.command("tester", "c", "create", null, {
          nodeId,
          instantStart: true,
        }).id;
        assert.equal(db.get("tester", id).stage, "practice");
        assert.throws(
          () =>
            db.command("tester", "n", "continue", id, {
              followUp: "如果改变条件呢？",
            }),
          /收尾/,
        );
      } finally {
        db.close();
      }
    },
  );
}

import { publicSession } from "../src/domain/general";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import Studio from "../app/components/Studio";
import FrozenLesson from "../app/components/FrozenLesson";
const html = (db: LearningStore, id: string) =>
  renderToStaticMarkup(
    createElement(Studio, {
      session: publicSession(db.get("tester", id)),
      run: async () => {},
      busy: false,
    }),
  );
for (const [parent, target, followUp] of [
  [
    "FIN-TRADE-CREDIT",
    "FIN-BALANCE-WC",
    "如果客户按时付款，为什么现金还是紧？",
  ],
  ["FIN-BANK-LOAN", "FIN-BANK-SETTLE", "支付给另一家银行的商户，会发生什么？"],
]) {
  test(
    parent +
      " carries the saved decision into two different cases and retrieves the original",
    () => {
      const db = new LearningStore(":memory:");
      try {
        const cases = [];
        for (const n of [0, 1]) {
          const id = db.command("tester", "p" + n, "create", null, {
            nodeId: parent,
            instantStart: true,
          }).id;
          const s = db.get("tester", id),
            c = s.roundWork!.case!;
          assert.equal(html(db, id).includes("继续深入"), false);
          assert.throws(() =>
            db.command("tester", "bad" + n, "close_round", id, {}),
          );
          db.command("tester", "q" + n, "case_check", id, {
            practiceId: s.practiceId,
            choice: n === 0 ? c.correct : 1 - c.correct,
          });
          assert.equal(publicSession(db.get("tester", id)).closeReady, false);
          db.command("tester", "compare" + n, "case_compare", id, {
            practiceId: s.practiceId,
            text: "我先核对这笔交易 " + n,
          });
          db.command("tester", "close" + n, "close_round", id, {});
          assert.match(html(db, id), /收下结论卡/);
          assert.equal((html(db, id).match(/>继续深入</g) || []).length, 1);
          const args = {
            followUp,
            judgment: "篡改的原话",
            routeConfirmed: true,
            routeNode: target,
          };
          const child = db.command(
            "tester",
            "follow" + n,
            "continue",
            id,
            args,
          ).id;
          assert.equal(
            db.command("tester", "again" + n, "continue", id, args).id,
            child,
          );
          const lesson = db.get("tester", child);
          assert.equal(lesson.continuation?.judgment, "我先核对这笔交易 " + n);
          assert.equal(lesson.topic, followUp);
          assert.equal(lesson.continuation?.handoff?.evidence, "guided");
          assert.equal(lesson.evidence.length, 0);
          cases.push(lesson.roundWork!.case!);
          const archived = renderToStaticMarkup(
            createElement(FrozenLesson, {
              s: publicSession(db.get("tester", id)),
              back() {},
              resume() {},
            }),
          );
          assert.ok(archived.includes("我先核对这笔交易 " + n));
          assert.throws(() => db.get("other", id));
          if (n === 1) {
            assert.throws(
              () =>
                db.command("tester", "fresh" + n, "fallback_transfer", id, {}),
              /相似|曝光/,
            );
            continue;
          }
          db.command("tester", "fresh" + n, "fallback_transfer", id, {});
          const ind = html(db, id);
          assert.equal(ind.includes("继续深入"), false);
          assert.equal(ind.includes("篡改的原话"), false);
          assert.equal(publicSession(db.get("tester", id)).roundWork, null);
        }
        assert.notEqual(cases[0].situation, cases[1].situation);
        assert.notEqual(cases[0].question, cases[1].question);
        assert.notEqual(cases[0].changedResult, cases[1].changedResult);
      } finally {
        db.close();
      }
    },
  );
}

test("story closure uses completed activities, with old editions retaining their card positions", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("tester", "s", "create", null, {
      nodeId: "FIN-LEVERAGE",
      instantStart: true,
    }).id;
    db.command("tester", "d", "diagnose", id, {
      text: "我会先比较每日涨跌。",
      instantGuide: true,
    });
    const s = db.get("tester", id),
      story = s.guide!.story!,
      practiceId = s.practiceId;
    const old = { ...s, lessonEdition: undefined };
    assert.match(
      renderToStaticMarkup(
        createElement(Studio, {
          session: publicSession(old),
          run: async () => {},
          busy: false,
        }),
      ),
      /3. 案例解剖/,
    );
    db.command("tester", "mechanism", "story", id, { practiceId, step: 1 });
    for (const q of story.checks)
      db.command("tester", q.id, "story", id, {
        practiceId,
        checkId: q.id,
        choice: "A",
        step: 2,
      });
    db.command("tester", "skip", "story", id, { practiceId, step: 4 });
    assert.throws(
      () => db.command("tester", "early", "close_round", id, {}),
      /条件对照/,
    );
    db.command("tester", "case", "story", id, { practiceId, step: 3 });
    db.command("tester", "debrief", "story", id, { practiceId, step: 4 });
    db.command("tester", "close", "close_round", id, {});
    assert.equal(db.get("tester", id).storyProgress?.lensCollectedAt, null);
    db.command("tester", "collect", "collect_round", id, {});
    assert.ok(db.get("tester", id).collectedRoundAt);
    assert.equal(db.get("tester", id).evidence.length, 0);
  } finally {
    db.close();
  }
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  practiceSignal,
  normalizeCoaching,
} from "../src/domain/practice-feedback";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import Studio from "../app/components/Studio";
import { LearningStore } from "../src/server/learning-store";
import { publicSession } from "../src/domain/general";
import { plan, guide } from "./general-fixtures";
test("coaching uses one semantic verdict and accepts legacy readiness without forcing another attempt", () => {
  assert.equal(practiceSignal({ ready: true }).verdict, "ready");
  assert.equal(
    normalizeCoaching({
      verdict: "ready",
      headline: "算对了，方法也成立",
      highlight: "收入减支出同样有效",
      feedback: "细节",
      hint: "",
      adaptation: "接受等价方法",
    }).ready,
    true,
  );
  assert.equal(
    normalizeCoaching({
      verdict: "rethink",
      headline: "差额的方向需要调整",
      highlight: "买卖金额算对了",
      feedback: "细节",
      hint: "看进账和出账",
      adaptation: "现金流表示",
    }).ready,
    false,
  );
});
test("a ready practice renders a strong success and the primary next step, not a compulsory retry form", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "c", "create", null, {
      topic: "理解现金流",
    }).id;
    let lease = db.begin("local", id, "plan", "p", {});
    const stamp = {
      model: "test",
      effort: "auto",
      promptVersion: "test",
      at: 1,
    };
    db.commit("local", id, lease.token!, { plan }, stamp);
    db.command("local", "d", "diagnose", id, { text: "不确定" });
    lease = db.begin("local", id, "guide", "g", {});
    db.commit("local", id, lease.token!, { guide }, stamp);
    db.command("local", "a", "practice", id, {
      text: "用收入减支出得到净结果",
      practiceId: db.get("local", id).practiceId,
      turnId: db.get("local", id).turns.at(-1)?.id,
    });
    lease = db.begin("local", id, "coach", "co", {
      practiceId: db.get("local", id).practiceId,
      turnId: db.get("local", id).turns.at(-1)?.id,
    });
    db.commit(
      "local",
      id,
      lease.token!,
      {
        coaching: {
          feedback: "方向正确",
          hint: "",
          ready: true,
          adaptation: "可以继续",
        },
      },
      stamp,
    );
    const html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.match(html, /答在点上了/);
    assert.match(html, /完成本轮，看看我的结论/);
    assert.doesNotMatch(html, /id="answer"/);
    assert.match(html, /我想再练一次/);
    const recovered=publicSession(db.get("local",id));recovered.error="学习服务等待超时";const retryHtml=renderToStaticMarkup(createElement(Studio,{session:recovered,run:async()=>{},busy:false}));assert.match(retryHtml,/练习已经答在点上/);
  } finally {
    db.close();
  }
});

test("review: coach retry binds the requested latest turn and old drafts cannot overwrite a later turn", async () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "c", "create", null, {
      topic: "比较方法",
    }).id;
    const stamp = {
      model: "test",
      effort: "auto",
      promptVersion: "test",
      at: 1,
    };
    let lease = db.begin("local", id, "plan", "p", {});
    db.commit("local", id, lease.token!, { plan }, stamp);
    db.command("local", "d", "diagnose", id, { text: "不确定" });
    lease = db.begin("local", id, "guide", "g", {});
    db.commit("local", id, lease.token!, { guide }, stamp);
    const practiceId = db.get("local", id).practiceId;
    const first = db.command("local", "a", "practice", id, {
      text: "A",
      practiceId,
    });
    assert.ok(first.turnId);
    lease = db.begin("local", id, "coach", "failed", {
      practiceId,
      turnId: first.turnId,
    });
    db.fail("local", id, lease.token!, "failed");
    const second = db.command("local", "b", "practice", id, {
      text: "B",
      practiceId,
    });
    assert.notEqual(first.turnId, second.turnId);
    assert.throws(() =>
      db.begin("local", id, "coach", "stale", {
        practiceId,
        turnId: first.turnId,
      }),
    );
    lease = db.begin("local", id, "coach", "new", {
      practiceId,
      turnId: second.turnId,
    });
    db.commit(
      "local",
      id,
      lease.token!,
      {
        coaching: {
          ready: true,
          feedback: "B正确",
          hint: "",
          adaptation: "可以继续",
        },
      },
      stamp,
    );
    assert.equal(db.get("local", id).turns[0].response, null);
    assert.equal(db.get("local", id).turns[1].response?.ready, true);
    assert.throws(() =>
      db.command("local", "old-draft", "draft", id, {
        text: "OLD",
        stage: "practice",
        practiceId,
        afterTurnId: first.turnId,
      }),
    );
  } finally {
    db.close();
  }
});

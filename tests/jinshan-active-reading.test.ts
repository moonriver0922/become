import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  publicExploration,
  sanitizeAnswerComparisons,
  sanitizeZhihuAngles,
} from "../src/domain/lever";
import { LeverStore } from "../src/server/lever-store";
import { Store } from "../src/server/store";
import { leverAction } from "../src/server/lever-app";
import type { LeverModelGateway } from "../src/server/lever-model";
import type { ZhihuRunner } from "../src/server/zhihu/questions";

const testEnv = {
  OPENAI_API_KEY: "sk-test-key-1234567890",
  OPENAI_MODEL: "gpt-6.2-sol",
  OPENAI_REASONING_EFFORT: "medium",
  ZHIHU_ACCESS_SECRET: "test-zhihu-secret",
};

function makeRunner(): ZhihuRunner {
  return async (args) => {
    const cmd = args.slice(0, 2).join(" ");
    if (args[0] === "hot") {
      return JSON.stringify({
        Code: 0,
        Data: {
          Total: 2,
          Items: [
            {
              Title: "为什么很多人觉得越忙反而越没有成长？",
              Url: "https://www.zhihu.com/question/5500112233",
              Summary: "热榜真实讨论摘要",
              ThumbnailUrl: "",
            },
            {
              Title: "一篇专栏文章应被过滤出问答流",
              Url: "https://zhuanlan.zhihu.com/p/999888",
              Summary: "",
              ThumbnailUrl: "",
            },
          ],
        },
      });
    }
    if (cmd === "question answers") {
      const offsetIdx = args.indexOf("--offset");
      const offset = offsetIdx >= 0 ? Number(args[offsetIdx + 1]) : 0;
      if (offset === 0) {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/1001",
                ContentType: "answer",
                Summary: "冰箱吸热的同时背面在放热，且压缩机耗电最终全留在同一间屋子里。",
              },
              {
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/1002",
                ContentType: "answer",
                Summary: "唯一能让房间降温的前提，是把背面散热排到室外，类似空调室外机。",
              },
            ],
            Paging: { IsEnd: false, NextOffset: 2 },
          },
        });
      }
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Url: "https://www.zhihu.com/question/2089681005284176799/answer/1003",
              ContentType: "answer",
              Summary: "门口局部吹到冷风只是短时体感，整屋平均温度会缓慢上升。",
            },
          ],
          Paging: { IsEnd: true, NextOffset: 3 },
        },
      });
    }
    if (cmd === "search zhihu") {
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "如果把空调室外机装在屋里，房间会变热吗？",
              ContentType: "Answer",
              ContentID: "s-1",
              ContentText: "热量没有排出房间，加上耗电产热，屋子只会越来越热。",
              Url: "https://www.zhihu.com/question/6600112233/answer/2001",
              VoteUpCount: 88,
              AuthorName: "答主甲",
              AuthorBadgeText: "",
            },
            {
              Title: "移动空调的排热管为什么必须伸到窗外？",
              ContentType: "Answer",
              ContentID: "s-2",
              ContentText: "否则热风留在屋里无法实现整体降温。",
              Url: "https://www.zhihu.com/question/7700112233/answer/2002",
              VoteUpCount: 52,
              AuthorName: "答主乙",
              AuthorBadgeText: "",
            },
          ],
        },
      });
    }
    if (cmd === "question recommend") {
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "如果把空调室外机装在屋里，房间会变热吗？",
              Url: "https://www.zhihu.com/question/6600112233",
            },
            {
              Title: "移动空调的排热管为什么必须伸到窗外？",
              Url: "https://www.zhihu.com/question/7700112233",
            },
          ],
        },
      });
    }
    return JSON.stringify({ Code: 0, Data: { Items: [] } });
  };
}

function makeGateway(): LeverModelGateway {
  return {
    async compareThought() {
      return [
        {
          answerUrl: "https://www.zhihu.com/question/2089681005284176799/answer/1001",
          relation: "adds_premise",
          line: "补上了你没算进来的背面散热与压缩机耗电发热。",
        },
        {
          answerUrl: "https://www.zhihu.com/question/2089681005284176799/answer/9999",
          relation: "contrasts",
          line: "伪造的回答链接，必须被严格剔除。",
        },
      ];
    },
    async designInlineTry() {
      return {
        mode: "predict_verify",
        prompt: "如果把冰箱背面散热端放到窗外，其他条件不变，房间会怎样？",
        options: [
          {
            id: "cool",
            label: "房间有可能整体降温",
            outcome: "抓住了散热边界这个关键前提。",
            explanation: "热量不再排回屋内，冰箱就相当于一台简陋的穿墙空调。",
          },
          {
            id: "same",
            label: "还是会升温",
            outcome: "散热移到窗外后，情况其实反过来了。",
            explanation: "此时热端不再加热房间，屋内热量能被持续搬运出去。",
          },
          {
            id: "unsure",
            label: "还不确定",
            outcome: "沿着热量去向看就很清楚。",
            explanation: "热端在室外时，室内只剩吸热端，房间整体温度会下降。",
          },
        ],
        boundaryNote: "不考虑门窗漏风与室外高温倒灌。",
      };
    },
    async reviewQuickRewrite() {
      return {
        outcome: "更清楚了。",
        explanation: "你把缺失的前提直接补进了句子里。",
        quotedUserText: [],
      };
    },
    async distillChushanInsight() {
      return {
        demonstratedInsight: "判断制冷设备能否给整屋降温，要看热量有没有排到房间之外。",
        answerableQueries: ["空调室外机 房间 降温", "移动空调 排热管"],
      };
    },
    async prepare() {
      throw Error("not used in active reading test");
    },
    async review() {
      throw Error("not used in active reading test");
    },
    async matchAnswerable({ candidates }) {
      return candidates.slice(0, 2).map((c) => ({
        candidateUrl: c.url,
        reason: "你刚才已经理清了热量必须排出封闭空间的边界。",
      }));
    },
    async reviewAttempt() {
      return {
        verdict: "applied",
        quotedUserText: ["热量排到窗外"],
        feedbackHeadline: "你把刚才的热量边界思路稳稳用到了移动空调上。",
        whatWorked: "直接点出必须把热量排到窗外。",
        nextRefinement: "可以再补一句压缩机本身也会耗电发热。",
      };
    },
  };
}

describe("Jinshan Active Reading Layer (D-043 & P0-1/2/3)", () => {
  it("supports live Zhihu hot list, paginated answers, single evolving thought, and exact-URL 1-line comparison", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const gateway = makeGateway();

    const hotRes = await leverAction(
      { type: "fetch_hot" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(hotRes.hot!.mode, "live_api");
    assert.equal(hotRes.hot!.items.length, 1);
    assert.equal(hotRes.hot!.items[0].rank, 1);

    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "把冰箱门一直敞开，能不能给整个房间降温？",
        questionUrl: "https://www.zhihu.com/question/2089681005284176799",
        questionSource: "zhihu_starter",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const id = started.exploration!.id;

    // Fetch first page + load more pagination
    const p1 = await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(p1.exploration!.zhihuAnswers.length, 2);
    assert.equal(p1.exploration!.answersIsEnd, false);
    assert.equal(p1.exploration!.answersNextOffset, 2);

    const p2 = await leverAction(
      { type: "fetch_answers", id, loadMore: true },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(p2.exploration!.zhihuAnswers.length, 3);
    assert.equal(p2.exploration!.answersIsEnd, true);

    // Save thought -> optimistic single evolving thought + P0-2 strict exact-URL comparison
    const t1 = await leverAction(
      {
        type: "save_thought",
        id,
        thoughtText: "我觉得能降温，因为冷气一直吹出来。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(t1.exploration!.thoughtRevisions!.length, 1);
    assert.equal(
      t1.exploration!.answerComparisons!.length,
      1,
      "Non-existent answerUrl must be stripped strictly (P0-2)",
    );

    // Revise the SAME single thought -> appends revision cleanly without creating a 2nd form
    const t2 = await leverAction(
      {
        type: "save_thought",
        id,
        thoughtText: "不能降温，因为散热端还在同一间屋里，热量没排出去。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(t2.exploration!.thoughtRevisions!.length, 2);
    assert.equal(t2.exploration!.beforeText, "我觉得能降温，因为冷气一直吹出来。");

    store.close();
    usage.close();
  });

  it("P0-1: hides predict_verify outcome from client payload until user actually submits a prediction", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const gateway = makeGateway();

    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "把冰箱门一直敞开，能不能给整个房间降温？",
        questionUrl: "https://www.zhihu.com/question/2089681005284176799",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const id = started.exploration!.id;
    await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );

    const ansUrl = "https://www.zhihu.com/question/2089681005284176799/answer/1001";
    const prep = await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const pubTry = prep.exploration!.inlineTries![0];
    assert.equal(pubTry.completedAt, null);
    assert.equal(pubTry.revealedOutcome, null);
    assert.equal(
      "privateReveals" in pubTry,
      false,
      "Unrevealed outcomes must never leak to client before user predicts (P0-1)",
    );

    // Committing user prediction reveals tailored outcome immediately
    const done = await leverAction(
      { type: "submit_inline_try", id, answerUrl: ansUrl, selectedId: "cool" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const revealed = done.exploration!.inlineTries![0];
    assert.ok(revealed.completedAt);
    assert.match(revealed.revealedOutcome || "", /散热边界/);

    store.close();
    usage.close();
  });

  it("P0-2 & P0-3: free question keeps questionUrl=null (separating related thread) and Chushan deduplicates across ALL past explorations", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const gateway = makeGateway();

    // Earlier exploration already visited question 6600112233
    await leverAction(
      {
        type: "start_question",
        questionTitle: "如果把空调室外机装在屋里，房间会变热吗？",
        questionUrl: "https://www.zhihu.com/question/6600112233",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );

    // Now user asks a FREE question (no Zhihu URL)
    const free = await leverAction(
      {
        type: "start_question",
        questionTitle: "为什么空调室外机装在屋里不制冷？",
        questionSource: "user_question",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const freeId = free.exploration!.id;
    const fetched = await leverAction(
      { type: "fetch_answers", id: freeId },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    // P0-2: Free question MUST keep questionUrl = null and separate relatedQuestionUrl!
    assert.equal(fetched.exploration!.questionUrl, null);
    assert.equal(
      fetched.exploration!.relatedQuestionUrl,
      "https://www.zhihu.com/question/6600112233",
    );

    await leverAction(
      {
        type: "save_thought",
        id: freeId,
        thoughtText: "因为热量没有排出去，只是在屋子里循环。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );

    // P0-3: Chushan recommendation MUST exclude 6600112233 (visited in earlier exploration!) and pick 7700112233
    const chushan = await leverAction(
      { type: "load_answerable", id: freeId },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(chushan.exploration!.answerableStatus, "ready");
    assert.equal(chushan.exploration!.answerableCandidates.length, 1);
    assert.equal(
      chushan.exploration!.answerableCandidates[0].url,
      "https://www.zhihu.com/question/7700112233",
    );

    // Pure P0-2 check: sanitizeZhihuAngles forbids cross-answer URL remapping even on same question
    const strictAngles = sanitizeZhihuAngles(
      [
        {
          angleTitle: "mismatched answer id on same question",
          coreClaim: "c",
          hiddenPremise: "p",
          sourceUrl: "https://www.zhihu.com/question/100/answer/999",
        },
      ],
      [{ url: "https://www.zhihu.com/question/100/answer/111", summary: "real answer" }],
    );
    assert.equal(strictAngles.length, 0);

    const strictCmp = sanitizeAnswerComparisons(
      [{ answerUrl: "https://www.zhihu.com/question/100/answer/999", relation: "supports", line: "x" }],
      [{ url: "https://www.zhihu.com/question/100/answer/111", summary: "real answer" }],
    );
    assert.equal(strictCmp.length, 0);
    assert.equal(publicExploration(chushan.exploration!).id, freeId);

    store.close();
    usage.close();
  });
});

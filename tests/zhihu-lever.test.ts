import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeAnswerableCandidates,
  sanitizeZhihuAngles,
  verifyVerbatimQuotes,
  type PrepareResult,
  type AfterReview,
  type AttemptReview,
} from "../src/domain/lever";
import { LeverStore } from "../src/server/lever-store";
import { Store } from "../src/server/store";
import { leverAction, leverState } from "../src/server/lever-app";
import type { LeverModelGateway } from "../src/server/lever-model";
import { LEVER_STARTERS, searchZhihuForLever } from "../src/server/lever-zhihu";
import type { ZhihuRunner } from "../src/server/zhihu/questions";

const testEnv = {
  OPENAI_API_KEY: "sk-test-key-1234567890",
  OPENAI_MODEL: "gpt-6.2-sol",
  OPENAI_REASONING_EFFORT: "medium",
  ZHIHU_ACCESS_SECRET: "test-zhihu-secret",
};

function makeFakeZhihuRunner(): ZhihuRunner {
  return async (args) => {
    const cmd = args.slice(0, 2).join(" ");
    if (cmd === "question answers") {
      const url = args[args.indexOf("--question-url") + 1] || "";
      if (url.includes("2089681005284176799")) {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/2092288147484889838",
                ContentType: "answer",
                Summary:
                  "不能，冰箱里冷了但背后和两侧一直在发热，且压缩机耗电最终变成额外热量排进同一间屋子。",
              },
              {
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/2092288147484889999",
                ContentType: "answer",
                Summary:
                  "唯一能让房间降温的条件，是把冰箱背面的散热排风单独放到室外，否则只是在屋里搬运热量。",
              },
            ],
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    }
    if (cmd === "question recommend") {
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "如果把空调室外机也搬进房间里开制冷，屋子会变凉还是变热？",
              Url: "https://www.zhihu.com/question/9900112233",
            },
            {
              Title: "把冰箱门一直敞开，能不能给整个房间降温？",
              Url: "https://www.zhihu.com/question/2089681005284176799",
            },
            {
              Title: "限时折扣加微信免费领制冷神器",
              Url: "https://www.zhihu.com/question/9900112299",
            },
          ],
        },
      });
    }
    if (cmd === "search zhihu") {
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "为什么空调必须分成室内机和室外机两部分？",
              ContentType: "Answer",
              ContentID: "ans-1",
              ContentText:
                "因为制冷不是凭空消灭热量，而是把室内的热量搬运到室外排放，压缩机本身也会产热。",
              Url: "https://www.zhihu.com/question/8800223344/answer/111",
              VoteUpCount: 128,
              AuthorName: "物理答主",
              AuthorBadgeText: "",
            },
          ],
        },
      });
    }
    return JSON.stringify({ Code: 0, Data: { Items: [] } });
  };
}

function makeFakeGateway(overrides?: Partial<LeverModelGateway>): LeverModelGateway {
  return {
    async compareThought() {
      return {
        comparisons: [],
        synthesis: {
          coveredAngles: ["初始视角"],
          missingAngles: [],
          synthesisLine: "已整理下方回答对照。",
        },
      };
    },
    async designInlineTry() {
      return {
        mode: "predict_verify",
        userPremise: "冷气吹出能让屋子变凉",
        shiftCondition: "把冰箱背面散热端移到窗外",
        prompt: "如果散热端放到室外，房间会怎样？",
        options: [
          {
            id: "cool",
            label: "可能降温",
            stance: "flip",
            outcome: "这个判断抓住了关键边界。",
            explanation: "热量真正被排到室外后，屋内净热量开始减少。",
            reflectionPrompt: "如果把散热端位置算进来，你会怎么用自己的话重写开头判断？",
          },
          {
            id: "unsure",
            label: "还不确定",
            stance: "unsure",
            outcome: "沿着热量去向看一眼。",
            explanation: "散热端放室外时，热量不再回流屋内，整体可降温。",
            reflectionPrompt: "现在重看冰箱降温这件事，你觉得最关键的条件是什么？",
          },
        ],
        boundaryNote: null,
      };
    },
    async reviewQuickRewrite() {
      return {
        outcome: "更清晰了。",
        explanation: "你补上了听众缺失的前提。",
        quotedUserText: [],
      };
    },
    async distillChushanInsight() {
      return {
        evidenceSufficient: true,
        insufficientReason: null,
        demonstratedInsight: "热量必须排出封闭空间才能让整屋降温。",
        answerableQueries: ["移动空调排热管"],
      };
    },
    async prepare(input): Promise<PrepareResult> {
      return {
        kind: "micro_practice",
        directAnswer: null,
        beforeReading: {
          posture: input.userBefore.includes("冷气") ? "misconception" : "accurate",
          acknowledgment: "我们先用同一间封闭屋子里的热量流向，检验这个直觉在哪些条件下成立。",
        },
        zhihuAngles: [
          {
            angleTitle: "热量搬运与散热同室",
            coreClaim: "冰箱吸走内部热量的同时，会把更多热量通过背面排到同一个房间。",
            hiddenPremise: "冰箱整体处于同一个封闭房间内，散热端没有通向室外。",
            sourceUrl:
              "https://www.zhihu.com/question/2089681005284176799/answer/2092288147484889838",
          },
          {
            angleTitle: "伪造的不存在链接应被过滤",
            coreClaim: "这条链接不在真实拉取列表中。",
            hiddenPremise: "测试防幻觉过滤。",
            sourceUrl: "https://www.zhihu.com/question/123456/answer/9999999",
          },
        ],
        practice: {
          mode: "condition_compare",
          title: "换一个散热边界，看看房间温度怎么变",
          setup: "把冰箱和房间看成一个整体，切换下面两个边界条件观察热量去向。",
          connectionToZhihu:
            "直接检验知乎回答提到的关键前提：散热端究竟留在屋内还是放到屋外。",
          conditions: [
            {
              id: "inside",
              label: "整台冰箱都在密闭屋内",
              condition: "冰箱门敞开，但背面散热片仍在同一个房间内。",
              result: "门口附近短暂发凉，但整屋总热量因压缩机耗电而持续增加，房间变热。",
              takeaway: "内部吸热与背面排热相互抵消，外加电能转化为热。",
            },
            {
              id: "outside",
              label: "散热端嵌入墙外通向室外",
              condition: "冰箱门朝屋内敞开，背面散热片完全暴露在室外空气中。",
              result: "热量被真正搬出房间，屋内整体温度开始下降。",
              takeaway: "这正是分体式空调把室外机放在屋外的核心原因。",
            },
          ],
          actionPrompt: "对比这两种边界后，决定房间升降温的关键分界线是什么？",
          actionPlaceholder: "用一句话记下你的发现……",
        },
        factBoundaryNote: "这里讨论理想封闭房间的净热量变化，不涉及开窗通风等额外对流。",
      };
    },
    async review(): Promise<AfterReview> {
      return {
        growthKind: "revised",
        growthHeadline: "你把注意力从“冷气吹出来”转到了“整个房间的热量去向”。",
        quotedUserText: [
          "冰箱只是搬运热量",
          "这是一句用户根本没写过的伪造原话",
        ],
        whatHoldsUp: "你明确点出散热留在屋里再加上耗电会让整屋升温。",
        boundaryToWatch: "如果有人追问“为什么站在冰箱门口确实感觉凉快”，可以补充局部体感与整屋平均温度的差别。",
        demonstratedInsight: "封闭空间内制冷设备若未把热量排到系统外，反而会因耗电使总热量上升。",
        followUpSuggestions: ["那电风扇为什么会让人觉得凉快，它降低室温了吗？"],
        answerableQueries: ["空调 室外机 室内 降温", "电风扇 降低 室温"],
      };
    },
    async matchAnswerable() {
      return [
        {
          candidateUrl: "https://www.zhihu.com/question/9900112233",
          reason:
            "你刚才已经理清了制冷设备需要把热量排到封闭空间之外，这个问题背后的判断逻辑相通，现在或许可以试着自己回答。",
        },
        {
          candidateUrl: "https://www.zhihu.com/question/7777777777",
          reason: "伪造的候选链接，应被服务端白名单剔除。",
        },
      ];
    },
    async reviewAttempt(): Promise<AttemptReview> {
      return {
        verdict: "applied",
        quotedUserText: ["室外机也放屋里就排不出去", "伪造引用"],
        feedbackHeadline: "你把刚才的热量边界思路稳稳迁移到了空调问题上。",
        whatWorked: "你一眼指出室外机在屋内导致热量排不出去，且压缩机耗电会额外产热。",
        nextRefinement: "如果想把回答写得更完整，可以补一句：出风口短时吹出冷风，不代表整屋平均温度下降。",
      };
    },
    ...overrides,
  };
}

describe("Zhihu-centric Lever MVP (D-042)", () => {
  it("AC-1 & AC-2: preserves exact user question, grounds Zhihu viewpoints strictly to fetched URLs, and verifies verbatim quotes", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeFakeZhihuRunner();
    const gateway = makeFakeGateway();

    assert.equal(LEVER_STARTERS.length, 4);

    // Start from verified starter (same unified flow as free questions)
    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: LEVER_STARTERS[0].title,
        questionUrl: LEVER_STARTERS[0].url,
        questionSource: "zhihu_starter",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const id = started.exploration!.id;
    assert.equal(started.exploration!.questionTitle, LEVER_STARTERS[0].title);
    assert.equal(started.exploration!.stage, "before");

    // Submit Before -> retrieves real Zhihu answers & strips fabricated angle URL
    const afterBefore = await leverAction(
      {
        type: "submit_before",
        id,
        beforeText: "冰箱一直在释放冷气，应该能让房间凉快一点。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(afterBefore.exploration!.stage, "action");
    assert.equal(afterBefore.exploration!.zhihuAnswers.length, 2);
    assert.equal(
      afterBefore.exploration!.prepared!.zhihuAngles.length,
      1,
      "Fabricated Zhihu URL outside retrieved answers must be stripped",
    );
    assert.equal(
      afterBefore.exploration!.prepared!.zhihuAngles[0].sourceUrl,
      "https://www.zhihu.com/question/2089681005284176799/answer/2092288147484889838",
    );

    // Submit After -> verifies verbatim quotes only
    const reviewed = await leverAction(
      {
        type: "submit_after",
        id,
        actionSelectedId: "outside",
        actionExploredIds: ["inside", "outside"],
        actionNote: "只有把散热排到屋外，房间才会真的降温。",
        afterText: "冰箱只是搬运热量，散热留在屋里再加上压缩机耗电，整个房间反而会变热。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(reviewed.exploration!.stage, "reviewed");
    assert.deepEqual(
      reviewed.exploration!.review!.quotedUserText,
      ["冰箱只是搬运热量"],
      "Hallucinated quotes not present verbatim in user prose must be dropped",
    );

    // AC-4: Load "现在，轮到你回答了" -> excludes origin, promo, and fabricated URLs
    const loaded = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(loaded.exploration!.answerableStatus, "ready");
    assert.equal(loaded.exploration!.answerableCandidates.length, 1);
    assert.equal(
      loaded.exploration!.answerableCandidates[0].url,
      "https://www.zhihu.com/question/9900112233",
    );

    // Submit pure independent attempt on the new real Zhihu question
    const attempted = await leverAction(
      {
        type: "submit_independent_answer",
        id,
        questionUrl: "https://www.zhihu.com/question/9900112233",
        questionTitle: "如果把空调室外机也搬进房间里开制冷，屋子会变凉还是变热？",
        userAnswer: "屋子会变热，因为室外机也放屋里就排不出去，压缩机还要额外耗电产热。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(attempted.exploration!.independentAttempts.length, 1);
    assert.deepEqual(attempted.exploration!.independentAttempts[0].quotedUserText, [
      "室外机也放屋里就排不出去",
    ]);
    assert.equal(attempted.exploration!.independentAttempts[0].verdict, "applied");

    store.close();
    usage.close();
  });

  it("AC-2 bottom line: pure factual query bypasses artificial practice cleanly", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeFakeZhihuRunner();
    const gateway = makeFakeGateway({
      async prepare(): Promise<PrepareResult> {
        return {
          kind: "direct_fact",
          directAnswer: "水的标准大气压沸点是 100 摄氏度。",
          beforeReading: {
            posture: "unsure",
            acknowledgment: "这是一个可以直接查明的标准物理事实，不需要强行设计练习。",
          },
          zhihuAngles: [],
          practice: null,
          factBoundaryNote: "高海拔气压降低时沸点会下降。",
        };
      },
    });

    const started = await leverAction(
      { type: "start_question", questionTitle: "标准大气压下水的沸点是多少度？" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const res = await leverAction(
      { type: "submit_before", id: started.exploration!.id, beforeText: "", beforeUnsure: true },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(res.exploration!.stage, "direct_fact");
    assert.equal(res.exploration!.prepared!.practice, null);
    assert.match(res.exploration!.prepared!.directAnswer || "", /100/);

    store.close();
    usage.close();
  });

  it("AC-4 & AC-5: honest empty state when no capability match exists, plus strict owner isolation and deletion", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeFakeZhihuRunner();
    const gateway = makeFakeGateway({
      async matchAnswerable() {
        return [];
      },
    });

    const a = await leverAction(
      { type: "start_question", questionTitle: "为什么文章道理都对却让人读不下去？" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "guest-aaa111222333",
    );
    await leverAction(
      { type: "submit_before", id: a.exploration!.id, beforeText: "可能太抽象了" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "guest-aaa111222333",
    );
    await leverAction(
      {
        type: "submit_after",
        id: a.exploration!.id,
        afterText: "缺少具体场景和读者视角，冰箱只是搬运热量这种类比更直观。",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "guest-aaa111222333",
    );
    const emptyRes = await leverAction(
      { type: "load_answerable", id: a.exploration!.id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "guest-aaa111222333",
    );
    assert.equal(emptyRes.exploration!.answerableStatus, "empty");
    assert.equal(emptyRes.exploration!.answerableCandidates.length, 0);

    // Owner isolation: guest-bbb cannot see or mutate guest-aaa's record
    const stateB = leverState(store, usage, testEnv, "guest-bbb444555666");
    assert.equal(stateB.explorations.length, 0);
    await assert.rejects(
      () =>
        leverAction(
          { type: "load_answerable", id: a.exploration!.id },
          store,
          usage,
          testEnv,
          { gateway, zhihuRunner: runner },
          "guest-bbb444555666",
        ),
      /找不到这次探索记录/,
    );

    // Deletion removes only owner's record
    await leverAction(
      { type: "delete_exploration", id: a.exploration!.id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "guest-aaa111222333",
    );
    assert.equal(leverState(store, usage, testEnv, "guest-aaa111222333").explorations.length, 0);

    store.close();
    usage.close();
  });

  it("Pure helpers: quote verification, angle allowlist, candidate filtering & cross-domain search", async () => {
    assert.deepEqual(
      verifyVerbatimQuotes(
        ["「压缩机耗电」", "根本不存在的句子"],
        "因为压缩机耗电最终变成了热量",
      ),
      ["压缩机耗电"],
    );

    const angles = sanitizeZhihuAngles(
      [
        {
          angleTitle: "ok",
          coreClaim: "c",
          hiddenPremise: "p",
          sourceUrl: "https://www.zhihu.com/question/100/answer/200",
        },
        {
          angleTitle: "bad",
          coreClaim: "c",
          hiddenPremise: "p",
          sourceUrl: "https://www.zhihu.com/question/999/answer/888",
        },
      ],
      [{ url: "https://www.zhihu.com/question/100/answer/200", summary: "real summary text" }],
    );
    assert.equal(angles.length, 1);

    const picks = sanitizeAnswerableCandidates(
      [
        { candidateUrl: "https://www.zhihu.com/question/100", reason: "same as origin" },
        { candidateUrl: "https://www.zhihu.com/question/200", reason: "valid match" },
      ],
      [
        { title: "Origin", url: "https://www.zhihu.com/question/100" },
        { title: "New Q", url: "https://www.zhihu.com/question/200" },
      ],
      ["https://www.zhihu.com/question/100"],
    );
    assert.equal(picks.length, 1);
    assert.equal(picks[0].url, "https://www.zhihu.com/question/200");

    const search = await searchZhihuForLever({
      query: "空调 室外机",
      env: testEnv,
      runner: makeFakeZhihuRunner(),
    });
    assert.equal(search.mode, "live_api");
    assert.ok(search.items.some((i) => i.url === "https://www.zhihu.com/question/8800223344"));
  });
});

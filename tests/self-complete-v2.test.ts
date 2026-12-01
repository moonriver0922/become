import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import {
  learningAction,
  learningState,
  type Generator,
} from "../src/server/learning-app";
import { getAllFinanceNodes } from "../src/server/finance-pack";
import {
  clearZhihuQuestionCache,
  discoverZhihuQuestions,
  pickTargetZhihuQuestion,
} from "../src/server/zhihu/questions";
import {
  buildZhihuDraft,
  evaluateEvidence,
  publicSession,
  RECALL_INTERVAL,
  type StoryGuide,
} from "../src/domain/general";
import { deriveLearnerProgress } from "../src/domain/learner-model";
import {
  buildJudgeProfileProgress,
  JUDGE_GRADING_PRESETS,
  JUDGE_STORY,
  runJudgeQuoteCheck,
} from "../src/domain/judge-sandbox";
import Explore from "../app/components/Explore";
import Studio from "../app/components/Studio";
import Growth from "../app/components/Growth";
import JudgeTour from "../app/components/JudgeTour";
import { plan, guide, transfer, review } from "./general-fixtures";

const stamp = {
  model: "fixture",
  effort: "auto",
  promptVersion: "fixture",
  at: 1000,
};
const env = { OPENAI_API_KEY: "fixture", OPENAI_MODEL: "fixture" };

const sampleStory: StoryGuide = JUDGE_STORY;

test("SC-01: instant Finance curiosity hook starts at Card 0 with zero model calls and real Zhihu provenance", () => {
  const db = new LearningStore(":memory:");
  try {
    const res = db.command("local", "op-instant", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
      preferences: { minutes: 5, depth: "practical" },
    });
    const s = db.get("local", res.id);
    assert.equal(s.stage, "diagnostic");
    assert.equal(s.runs.length, 0);
    assert.ok(s.plan?.diagnosticChoice?.optionA);
    assert.ok(s.plan?.diagnosticChoice?.optionB);
    assert.equal(
      s.originQuestion?.url,
      "https://www.zhihu.com/question/1920461239680739034",
    );

    const free = db.command("local", "op-free-url", "create", null, {
      topic:
        "怎么理解 https://www.zhihu.com/question/2076955063067620627?utm_source=test 这个问题？",
    });
    const fs = db.get("local", free.id);
    assert.equal(fs.grounding, undefined);
    assert.equal(
      fs.originQuestion?.url,
      "https://www.zhihu.com/question/2076955063067620627",
    );
    assert.equal(fs.originQuestion?.source, "user_pasted");
  } finally {
    db.close();
  }
});

test("SC-02 & SC-03: story cards unlock transfer without essay practice, and scaffolded grading quotes learnerProse only", async () => {
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const captured: Record<string, unknown>[] = [];
  const gen: Generator = async (stage, schema, _instruction, envelope) => {
    captured.push({ stage, ...(envelope as Record<string, unknown>) });
    const { criteria: _pc, ...p } = {
      ...guide.practice,
      tables: [],
      answerFields: [],
      stanceOptions: null,
    };
    const { criteria: _tc, ...t } = {
      ...transfer.task,
      tables: [],
      answerFields: [],
      stanceOptions: [
        "论证不成立：利润与营收增长不能推出现金宽裕",
        "论证成立：利润高代表现金充足",
      ],
    };
    const byStage: Record<string, unknown> = {
      guide: {
        ...guide,
        story: sampleStory,
        practice: p,
        sourceIds: ["P-PROFIT", "P-CASH"],
      },
      transfer: {
        ...transfer,
        task: t,
        sourceIds: ["P-PROFIT", "P-CASH"],
      },
      review_transfer: { ...review, noAnswerLeak: true },
      evaluate: {
        criteria: ((envelope as any).frozenTask?.criteria || []).map(
          (c: any) => ({
          id: c.id,
          status: "met",
          // Deliberately quote a phrase that appears ONLY in learnerProse
          quote: "利润不等于现金流，需要核查现金流量表",
          feedback: "准确指出了利润与现金流区别及核查方式",
        })),
        expression: "清晰直接",
        nextAction: "可以整理为知乎回答草稿",
      },
    };
    return { value: schema.parse(byStage[stage]), stamp };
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
    const id = (
      await call("create", null, {
        nodeId: "FIN-PROFIT",
        instantStart: true,
      })
    ).result!.id;

    // 1-click binary intuition
    await call("diagnose", id, { text: "直觉选择 A：净赚了 4 万" });
    await call("guide", id);
    const afterGuide = db.get("local", id);
    assert.equal(afterGuide.stage, "practice");
    assert.ok(afterGuide.guide?.story?.lens.title);

    // Verify SSR renders story card stepper without leaking PRIVATE_REFERENCE
    const studioHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(afterGuide),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(studioHtml.includes("1. 生活直觉"));
    assert.ok(studioHtml.includes("4. 思维透镜"));
    assert.equal(studioHtml.includes("PRIVATE_REFERENCE"), false);

    // Complete binary check + collect Mental Lens -> unlocks transfer with ZERO essay turns
    await call("story", id, {
      practiceId: afterGuide.practiceId,
      step: 2,
      checkId: "chk-cash-signal",
      choice: "B",
    });
    await call("story", id, {
      practiceId: afterGuide.practiceId,
      step: 3,
      collectLens: true,
    });
    assert.equal(db.get("local", id).turns.length, 0);
    assert.ok(db.get("local", id).storyProgress?.completedAt);

    await call("transfer", id);
    const readyTask = db.get("local", id);
    assert.equal(readyTask.stage, "independent");
    assert.equal(
      readyTask.targetQuestion?.url,
      "https://www.zhihu.com/question/1905940826376372372",
    );

    // Adversarial check: quote coming ONLY from UI stance label must fail closed!
    const stanceOnlyEval = evaluateEvidence(
      readyTask.task!.data,
      "核心判断：论证不成立：利润与营收增长不能推出现金宽裕\n\n我觉得有风险。",
      {
        criteria: readyTask.task!.data.criteria.map((c) => ({
          id: c.id,
          status: "met",
          quote: "利润与营收增长不能推出现金宽裕",
          feedback: "from stance label only",
        })),
        expression: "简略",
        nextAction: "补充理由",
      },
      false,
      "我觉得有风险。",
    );
    assert.equal(stanceOnlyEval.eligible, false);
    assert.equal(stanceOnlyEval.verdict, "undetermined");

    // Genuine short learner prose succeeds
    const learnerProse =
      "收入涨不代表真有钱，利润不等于现金流，需要核查现金流量表和应收账款。";
    const composed = buildZhihuDraft({
      stance: "论证不成立：利润与营收增长不能推出现金宽裕",
      checkpoints: ["区分营收、成本费用后的净利润与经营现金净流入"],
      reasoning: learnerProse,
    });
    const sub = await call("submit", id, {
      taskId: readyTask.task!.id,
      text: composed,
      stance: "论证不成立：利润与营收增长不能推出现金宽裕",
      selectedCheckpoints: ["区分营收、成本费用后的净利润与经营现金净流入"],
      learnerProse,
    });
    await call("evaluate", id, { attemptId: sub.result!.attemptId });

    const done = db.get("local", id);
    assert.equal(done.stage, "complete");
    assert.equal(done.evidence.length, 1);
    assert.equal(done.evidence[0].kind, "Independent");

    // Verify evaluator received learnerProse as originalOutput
    const evalCall = captured.find((c) => c.stage === "evaluate");
    assert.equal(evalCall?.originalOutput, learnerProse);

    // Verify completion UI surfaces prominent Zhihu Echo panel
    const doneHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(done),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(doneHtml.includes("首尾呼应"));
    assert.ok(
      doneHtml.includes("https://www.zhihu.com/question/1905940826376372372"),
    );
  } finally {
    db.close();
    usage.close();
  }
});

test("SC-04: deterministic node progression, returning-user NextBestAction, Mental Lens Deck, and cascade-safe deletion", () => {
  let clock = 1_700_000_000_000;
  const db = new LearningStore(":memory:", () => clock);
  const usage = new Store(":memory:");
  const allNodes = getAllFinanceNodes();

  try {
    // Session 1: FIN-PROFIT reaches Independent
    const s1 = db.command("local", "c1", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("local", "d1", "diagnose", s1, { text: "直觉 A" });
    let lease = db.begin("local", s1, "guide", "g1", {});
    db.commit(
      "local",
      s1,
      lease.token!,
      {
        guide: { ...guide, story: sampleStory },
        sourceIds: ["P-PROFIT", "P-CASH"],
      },
      stamp,
    );
    db.command("local", "st1", "story", s1, {
      practiceId: db.get("local", s1).practiceId,
      step: 3,
      checkId: "chk-cash-signal",
      choice: "B",
      collectLens: true,
    });
    lease = db.begin("local", s1, "transfer", "t1", {});
    db.commit(
      "local",
      s1,
      lease.token!,
      { transfer, review, sourceIds: ["P-PROFIT", "P-CASH"] },
      stamp,
    );
    const att1 = db.command("local", "sub1", "submit", s1, {
      taskId: db.get("local", s1).task!.id,
      text: "利润不等于现金流，需要核对报表",
      learnerProse: "利润不等于现金流，需要核对报表",
    }).attemptId!;
    lease = db.begin("local", s1, "evaluate", "e1", { attemptId: att1 });
    db.commit(
      "local",
      s1,
      lease.token!,
      {
        judgment: {
          criteria: db.get("local", s1).task!.data.criteria.map((c) => ({
            id: c.id,
            status: "met",
            quote: "利润不等于现金流，需要核对报表",
            feedback: "ok",
          })),
          expression: "ok",
          nextAction: "next",
        },
      },
      stamp,
    );

    // Check progress right after session 1: FIN-PROFIT is independent, nextAction recommends FIN-EPS
    const after1 = deriveLearnerProgress(allNodes, db.list("local"), clock);
    assert.equal(
      after1.nodes.find((n) => n.id === "FIN-PROFIT")?.status,
      "independent",
    );
    assert.equal(after1.lensDeck.length, 1);
    assert.equal(after1.nextAction?.kind, "next_node");
    assert.equal(after1.nextAction?.nodeId, "FIN-EPS");

    // Advance 25h: NextBestAction deterministically prioritizes due 24h recall
    clock += RECALL_INTERVAL + 3600_000;
    const dueState = deriveLearnerProgress(allNodes, db.list("local"), clock);
    assert.equal(dueState.nextAction?.kind, "recall");
    assert.equal(dueState.stats.dueRecalls, 1);

    // Render Explore & Growth SSR cleanly
    const stateObj = learningState(db, usage, env);
    const exploreHtml = renderToStaticMarkup(
      createElement(Explore, {
        run: async () => {},
        busy: false,
        configured: true,
        curriculum: stateObj.curriculum,
        progress: dueState,
      }),
    );
    assert.ok(exploreHtml.includes("到期隔天回访"));
    const growthHtml = renderToStaticMarkup(
      createElement(Growth, {
        state: { ...stateObj, progress: dueState },
        run: async () => {},
        open: () => {},
        busy: false,
      }),
    );
    assert.ok(growthHtml.includes("认知能力脉络图"));
    assert.ok(growthHtml.includes("利润现金流照妖镜"));

    // Delete session 1 -> ZERO ghost mastery & lens removed
    db.command("local", "del1", "delete", s1, {});
    const afterDelete = deriveLearnerProgress(
      allNodes,
      db.list("local"),
      clock,
    );
    assert.equal(
      afterDelete.nodes.find((n) => n.id === "FIN-PROFIT")?.status,
      "unseen",
    );
    assert.equal(afterDelete.lensDeck.length, 0);
    assert.equal(afterDelete.nextAction, null);
  } finally {
    db.close();
    usage.close();
  }
});

test("SC-05: official Zhihu CLI discovery filters off-topic noise, caches, excludes exposed URLs, and falls back honestly", async () => {
  clearZhihuQuestionCache();
  // Without credential -> verified seed fallback
  const noKey = await discoverZhihuQuestions({
    query: "净利润 现金流",
    nodeId: "FIN-PROFIT",
    env: {},
  });
  assert.equal(noKey.mode, "verified_seed");
  assert.ok(
    noKey.items.some(
      (i) => i.url === "https://www.zhihu.com/question/1920461239680739034",
    ),
  );

  // With credential -> invokes runner once, filters irrelevant ad question, strips utm params
  let calls = 0;
  const mockRunner = async () => {
    calls++;
    return JSON.stringify({
      Code: 0,
      Data: {
        Items: [
          {
            Title: "看广告赚收益是真的吗？",
            Url: "https://www.zhihu.com/question/1905571718308823619",
          },
          {
            Title: "净利润大涨但经营现金流为负怎么分析？",
            Url: "https://www.zhihu.com/question/999999999?utm_source=noise",
          },
        ],
      },
    });
  };
  const live1 = await discoverZhihuQuestions({
    query: "净利润 现金流",
    nodeId: "FIN-PROFIT",
    env: { ZHIHU_ACCESS_SECRET: "present" },
    runner: mockRunner,
    now: 5000,
  });
  const live2 = await discoverZhihuQuestions({
    query: "净利润 现金流",
    nodeId: "FIN-PROFIT",
    env: { ZHIHU_ACCESS_SECRET: "present" },
    runner: mockRunner,
    now: 6000,
  });
  assert.equal(calls, 1);
  assert.equal(live1.mode, "live_api");
  assert.equal(live2.items[0].url, "https://www.zhihu.com/question/999999999");
  assert.equal(
    live1.items.some((i) => i.title.includes("看广告")),
    false,
  );

  // Exposure filtering avoids returning already-seen originUrl
  const picked = pickTargetZhihuQuestion({
    nodeId: "FIN-PROFIT",
    originUrl: "https://www.zhihu.com/question/1920461239680739034",
    candidates: live1.items,
  });
  assert.equal(picked?.url, "https://www.zhihu.com/question/999999999");
});

test("SC-06: isolated Judge Tour verifies weak vs strong quote grading, multi-profile scheduling, and zero banned server markers", () => {
  const weak = runJudgeQuoteCheck(JUDGE_GRADING_PRESETS.weak.prose);
  assert.equal(weak.eligible, false);
  assert.equal(weak.verdict, "needs_work");

  const strong = runJudgeQuoteCheck(JUDGE_GRADING_PRESETS.strong.prose);
  assert.equal(strong.eligible, true);
  assert.equal(strong.verdict, "pass");
  assert.ok(strong.criteria.every((c) => c.quote.length > 0));

  const allNodes = getAllFinanceNodes();
  const novice = buildJudgeProfileProgress(allNodes, "novice");
  const intermediate = buildJudgeProfileProgress(allNodes, "intermediate");
  const retained = buildJudgeProfileProgress(allNodes, "due24h_pass");
  const consolidate = buildJudgeProfileProgress(allNodes, "due24h_fail");

  assert.equal(novice.summary.nextAction, null);
  assert.equal(intermediate.summary.nextAction?.nodeId, "FIN-PE");
  assert.equal(
    retained.summary.nodes.find((n) => n.id === "FIN-PROFIT")?.status,
    "retained",
  );
  assert.equal(
    consolidate.summary.nodes.find((n) => n.id === "FIN-PROFIT")
      ?.needsConsolidation,
    true,
  );
  assert.notEqual(
    novice.matchedQuestions[0].url,
    intermediate.matchedQuestions[0].url,
  );

  const judgeHtml = renderToStaticMarkup(
    createElement(JudgeTour, {
      nodes: allNodes,
      onLiveZhihuProbe: async () => undefined,
      onExitToExplore: () => {},
    }),
  );
  assert.ok(judgeHtml.includes("评委 3 分钟全链路专门通道"));
  assert.ok(judgeHtml.includes("系统机制透视镜"));
  for (const forbidden of [
    "Primary excerpt:",
    "FIN-PROFIT-C1",
    "OPENAI_API_KEY",
    "transfer-large",
  ]) {
    assert.equal(judgeHtml.includes(forbidden), false);
  }
});

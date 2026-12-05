import test from "node:test";
import assert from "node:assert/strict";
import tls from "node:tls";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import {
  learningAction,
  learningState,
  type Generator,
} from "../src/server/learning-app";
import {
  getAllFinanceNodes,
  getFinanceCatalog,
  selectFinanceNode,
} from "../src/server/finance-pack";
import {
  clearZhihuQuestionCache,
  discoverZhihuQuestions,
  fetchZhihuAnswerSummaries,
  pickTargetZhihuQuestion,
  searchZhihuContent,
} from "../src/server/zhihu/questions";
import {
  buildZhihuDraft,
  evaluateEvidence,
  evaluateStructuredChoices,
  interleaveStanceOptions,
  publicSession,
  publicTask,
  RECALL_INTERVAL,
  transferForm,
  type StoryGuide,
  type Task,
} from "../src/domain/general";
import {
  buildCognitiveDiary,
  deriveLearnerProgress,
} from "../src/domain/learner-model";
import {
  detectProfitIntuitionPosture,
  profitSandboxSummary,
  simulateProfitSandbox,
} from "../src/domain/profit-sandbox";
import {
  FINANCE_PILLARS,
  FINANCE_TAXONOMY_MODULES,
  formatKnowledgeCoordinate,
  getModuleTaxonomy,
  matchZhihuUrlToModule,
} from "../src/domains/finance/taxonomy";
import {
  buildJudgeProfileProgress,
  JUDGE_GRADING_PRESETS,
  JUDGE_LEV_GRADING_PRESETS,
  JUDGE_LEV_STORY,
  JUDGE_LEV_XRAY_SOURCES,
  JUDGE_STORY,
  runJudgeLeverageCheck,
  runJudgeQuoteCheck,
} from "../src/domain/judge-sandbox";
import {
  extractGlossaryTerms,
  GLOSSARY_ENTRIES,
  lookupGlossaryTerm,
} from "../src/domain/glossary";
import {
  getNodeDebateHook,
  NODE_DEBATE_HOOKS,
} from "../src/domain/debate-hooks";
import { instantGuideForNode } from "../src/domains/finance/instant-guides";
import {
  backupTransferForNode,
  hasBackupTransfer,
} from "../src/domains/finance/backup-transfers";
import Explore from "../app/components/Explore";
import Studio from "../app/components/Studio";
import Growth from "../app/components/Growth";
import JudgeTour from "../app/components/JudgeTour";
import ConceptExplorer, {
  HAS_CONCEPT_EXPLORER,
  simulateBondPrice,
  simulateCashTiming,
  simulateEpsDilution,
  simulateFeeDrag,
  simulateFxCarry,
  simulateInstallmentIrr,
  simulateLeveragePath,
  simulatePurchasingPower,
} from "../app/components/ConceptExplorer";
import HighlightedText from "../app/components/HighlightedText";
import AssessmentResult from "../app/components/AssessmentResult";
import TaskMaterial from "../app/components/TaskMaterial";
import { scoreAssessment } from "../src/domain/assessment-feedback";
import { stageEffort } from "../src/server/learning-model";
import { CLASSICAL_ECDH_CURVE } from "../src/server/network-tuning";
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

    // Verify SSR renders 5-step story card stepper on non-vertical-slice nodes without leaking PRIVATE_REFERENCE
    const studioHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: { ...publicSession(afterGuide), nodeId: "FIN-EPS" },
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(studioHtml.includes("1. 现象"));
    assert.ok(studioHtml.includes("4. 案例解剖") && studioHtml.includes("3. 小测辨析"));
    assert.ok(studioHtml.includes("5. 本课结论卡"));
    assert.ok(studioHtml.includes("kw-pill"));
    assert.equal(studioHtml.includes("PRIVATE_REFERENCE"), false);

    // Complete both binary checks + collect Mental Lens -> unlocks transfer with ZERO essay turns
    await call("story", id, {
      practiceId: afterGuide.practiceId,
      step: 3,
      checkId: "chk-cash-signal",
      choice: "B",
    });
    await call("story", id, {
      practiceId: afterGuide.practiceId,
      step: 3,
      checkId: "chk-missing-data",
      choice: "A",
    });
    await call("story", id, {
      practiceId: afterGuide.practiceId,
      step: 4,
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
    assert.ok(doneHtml.includes("整理为回复草稿"));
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
    });
    db.command("local", "st1b", "story", s1, {
      practiceId: db.get("local", s1).practiceId,
      step: 4,
      checkId: "chk-missing-data",
      choice: "A",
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
    assert.ok(exploreHtml.includes("24 小时隔天回访"));
    const growthHtml = renderToStaticMarkup(
      createElement(Growth, {
        state: { ...stateObj, progress: dueState },
        run: async () => {},
        open: () => {},
        busy: false,
      }),
    );
    assert.ok(growthHtml.includes("认知能力脉络图"));
    assert.ok(growthHtml.includes("认知演变档案"));
    assert.ok(growthHtml.includes("利润表与现金的时间差"));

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
  assert.ok(judgeHtml.includes("评委 3 分钟专门通道"));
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

test("SC-08..SC-11: keyword pills render safely, and quantized tiered scoring splits strengths vs gaps honestly", () => {
  const pillHtml = renderToStaticMarkup(
    createElement(HighlightedText, {
      text: "先看【经营现金流】再对【净利润】，忽略<script>x</script>",
    }),
  );
  assert.ok(pillHtml.includes('<mark class="kw-pill">经营现金流</mark>'));
  assert.ok(pillHtml.includes('<mark class="kw-pill">净利润</mark>'));
  assert.equal(pillHtml.includes("<script>x"), false);

  const mastered = scoreAssessment({
    verdict: "pass",
    eligible: true,
    criteria: [
      { id: "1", description: "a", critical: true, status: "met", quote: "q1", feedback: "ok" },
      { id: "2", description: "b", critical: true, status: "met", quote: "q2", feedback: "ok" },
      { id: "3", description: "c", critical: true, status: "met", quote: "q3", feedback: "ok" },
    ],
  });
  assert.equal(mastered.tier, "mastered");
  assert.ok(mastered.score >= 90);
  assert.equal(mastered.strengths.length, 3);
  assert.equal(mastered.gaps.length, 0);

  const assistedPass = scoreAssessment({
    verdict: "pass",
    eligible: false,
    criteria: [
      { id: "1", description: "a", critical: true, status: "met", quote: "q1", feedback: "ok" },
      { id: "2", description: "b", critical: true, status: "met", quote: "q2", feedback: "ok" },
    ],
  });
  assert.equal(assistedPass.tier, "solid");
  assert.ok(assistedPass.score < 90);

  const partial = scoreAssessment({
    verdict: "needs_work",
    eligible: false,
    criteria: [
      { id: "1", description: "a", critical: true, status: "met", quote: "q1", feedback: "ok" },
      { id: "2", description: "b", critical: true, status: "undetermined", quote: "", feedback: "gap" },
      { id: "3", description: "c", critical: true, status: "needs_work", quote: "", feedback: "err" },
    ],
  });
  assert.equal(partial.tier, "partial");
  assert.ok(partial.score >= 40 && partial.score < 70);
  assert.equal(partial.strengths.length, 1);
  assert.equal(partial.gaps.length, 2);

  const starting = scoreAssessment({
    verdict: "needs_work",
    eligible: false,
    criteria: [
      { id: "1", description: "a", critical: true, status: "needs_work", quote: "", feedback: "err" },
      { id: "2", description: "b", critical: true, status: "undetermined", quote: "", feedback: "gap" },
    ],
  });
  assert.equal(starting.tier, "starting");
  assert.ok(starting.score < 40);

  const resultHtml = renderToStaticMarkup(
    createElement(AssessmentResult, {
      quantized: partial,
      eligible: false,
      nextAction: "补齐【现金流量表】核验项",
    }),
  );
  assert.ok(resultHtml.includes("到位的地方（1）"));
  assert.ok(resultHtml.includes("漏掉或偏了的地方（2）"));
  assert.ok(resultHtml.includes("1/3"));
  assert.ok(resultHtml.includes("部分抓准"));
  assert.ok(resultHtml.includes('<mark class="kw-pill">现金流量表</mark>'));
});

test("SC-12..SC-14: stage effort routing, 0ms instant 5-step Finance guides for all 4 nodes, and 28s Zhihu CLI timeout", async () => {
  // SC-12: stageEffort routes fast stages to low while keeping evaluate/compatibility strict
  assert.equal(stageEffort("guide", "medium"), "low");
  assert.equal(stageEffort("transfer", "high"), "low");
  assert.equal(stageEffort("review_transfer", "medium"), "low");
  assert.equal(stageEffort("evaluate", "medium"), "medium");
  assert.equal(stageEffort("evaluate", "high"), "high");
  assert.equal(stageEffort("compatibility", "medium"), "medium");
  assert.equal(stageEffort("guide", "auto"), "auto");
  assert.equal(stageEffort("guide", "none"), "none");

  // SC-13: all 4 Finance nodes open tailored A/B 5-step source-verified guides in 0 model calls
  const db = new LearningStore(":memory:");
  try {
    for (const nodeId of ["FIN-OWNERSHIP", "FIN-PROFIT", "FIN-EPS", "FIN-PE"]) {
      const created = db.command("local", `c-${nodeId}`, "create", null, {
        nodeId,
        instantStart: true,
      });
      db.command("local", `d-${nodeId}`, "diagnose", created.id, {
        text: "直觉选择 B：测试分流",
        instantGuide: true,
      });
      const s = db.get("local", created.id);
      assert.equal(s.stage, "practice");
      assert.equal(s.runs.length, 0);
      assert.ok(s.guide?.story?.caseWalkthrough?.steps.length);
      assert.equal(s.guide?.story?.checks.length, 2);
      assert.deepEqual(
        s.guide?.practice.criteria,
        s.grounding?.node.rubric.criteria,
      );
      assert.ok((s.guideSourceIds || []).length >= 1);

      // Optional dynamic AI refresh works cleanly
      db.command("local", `r-${nodeId}`, "refresh_guide", created.id, {});
      assert.equal(db.get("local", created.id).stage, "preparing");
    }
  } finally {
    db.close();
  }

  // SC-14: zhihu-cli discovery passes widened 28s timeout
  clearZhihuQuestionCache();
  let capturedArgs: string[] = [];
  await discoverZhihuQuestions({
    query: "净利润 现金流",
    nodeId: "FIN-PROFIT",
    env: { ZHIHU_ACCESS_SECRET: "present" },
    runner: async (args) => {
      capturedArgs = args;
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    },
    now: 9000,
  });
  const timeoutIdx = capturedArgs.indexOf("--timeout");
  assert.ok(timeoutIdx >= 0);
  assert.equal(capturedArgs[timeoutIdx + 1], "28s");
});

test("SC-15..SC-18: FIN-LEVERAGE L1 hook, 0ms volatility-drag guide, L1->L4 tiered Explore/Growth, live Zhihu intake, and flagship Judge Tour", () => {
  // SC-15: 12 tiered nodes sorted Lv.1->Lv.4 with FIN-LEVERAGE first, while 3-core catalog stays intact
  const allNodes = getAllFinanceNodes();
  assert.equal(allNodes.length, 12);
  assert.equal(allNodes[0].id, "FIN-LEVERAGE");
  assert.equal(allNodes[0].level, 1);
  assert.equal(allNodes[0].stageLabel, "01 · 直觉反差");
  assert.deepEqual(
    allNodes.slice(0, 4).map((n) => n.level),
    [1, 1, 1, 1],
  );
  assert.equal(getFinanceCatalog().length, 3);

  // MiniSearch retrieval resolves canonical SEC Leveraged ETF passages cleanly
  const levSnap = selectFinanceNode("FIN-LEVERAGE");
  assert.equal(levSnap.node.id, "FIN-LEVERAGE");
  assert.ok(levSnap.resources.some((r) => r.id === "P-LEV-RESET"));
  assert.ok(levSnap.resources.some((r) => r.id === "P-LEV-DRAG"));
  assert.ok(
    levSnap.resources.some(
      (r) =>
        r.source.url ===
        "https://www.investor.gov/introduction-investing/investor-alerts-bulletins/updated-investor-bulletin-leveraged-and-inverse-etfs",
    ),
  );

  // SC-16: FIN-LEVERAGE opens 0ms instant 5-step guide tailored to A/B choice
  const db = new LearningStore(":memory:");
  try {
    const created = db.command("local", "c-lev", "create", null, {
      nodeId: "FIN-LEVERAGE",
      instantStart: true,
    });
    const s0 = db.get("local", created.id);
    // D-033: FIN-LEVERAGE no longer attaches the mismatched 5%-margin-Nasdaq Zhihu question
    assert.equal(s0.originQuestion, undefined);
    db.command("local", "d-lev", "diagnose", created.id, {
      text: "直觉选择 A：差不多还是 100 块",
      instantGuide: true,
    });
    const s1 = db.get("local", created.id);
    assert.equal(s1.stage, "practice");
    assert.equal(s1.runs.length, 0);
    assert.ok(s1.guide?.story?.analogyBody.includes("96 港元"));
    assert.equal(s1.guide?.story?.lens.title, "单日杠杆的复位损耗");
    assert.deepEqual(s1.guideSourceIds, ["P-LEV-RESET", "P-LEV-DRAG"]);
  } finally {
    db.close();
  }

  // SC-17: Minimalist Explore renders clean lived-in scenario cards, spoiler-free leverage title, and Zhihu search without taxonomy clutter
  const progress = deriveLearnerProgress(allNodes, [], Date.now());
  const exploreHtml = renderToStaticMarkup(
    createElement(Explore, {
      run: async () => {},
      busy: false,
      configured: true,
      curriculum: getFinanceCatalog(),
      progress,
      onLiveZhihuProbe: async () => undefined,
    }),
  );
  assert.ok(exploreHtml.includes("先弄清眼前这件事"));
  assert.ok(exploreHtml.includes("两倍做多 ETF 回到原点了吗"));
  assert.equal(exploreHtml.includes("净值只剩 96"), false);
  assert.ok(exploreHtml.includes("搜知乎"));
  assert.equal(exploreHtml.includes("level-strip-compact"), false);
  assert.equal(exploreHtml.includes("热门实战"), false);
  assert.equal(exploreHtml.includes("已掌握"), false);

  // SC-18: Flagship Leveraged ETF Judge Tour grading tiers + X-Ray + zero banned markers
  const levWeak = runJudgeLeverageCheck(JUDGE_LEV_GRADING_PRESETS.weak.prose);
  assert.equal(levWeak.eligible, false);
  assert.equal(levWeak.quantized.tier, "starting");
  const levPartial = runJudgeLeverageCheck(
    JUDGE_LEV_GRADING_PRESETS.partial.prose,
  );
  assert.equal(levPartial.eligible, false);
  assert.equal(levPartial.quantized.tier, "partial");
  const levStrong = runJudgeLeverageCheck(
    JUDGE_LEV_GRADING_PRESETS.strong.prose,
  );
  assert.equal(levStrong.eligible, true);
  assert.equal(levStrong.quantized.tier, "mastered");
  assert.equal(levStrong.quantized.score, 100);

  const judgeHtml = renderToStaticMarkup(
    createElement(JudgeTour, {
      nodes: allNodes,
      onLiveZhihuProbe: async () => undefined,
      onExitToExplore: () => {},
    }),
  );
  assert.ok(judgeHtml.includes("2 倍杠杆产品"));
  assert.ok(judgeHtml.includes("Updated Investor Bulletin: Leveraged and Inverse ETFs"));
  assert.ok(judgeHtml.includes("c5041eec2887ee57"));
  for (const forbidden of [
    "Primary excerpt:",
    "FIN-PROFIT-C1",
    "OPENAI_API_KEY",
    "transfer-large",
  ]) {
    assert.equal(judgeHtml.includes(forbidden), false);
  }
});

test("SC-19..SC-20: classical TLS curve tuning prevents OpenSSL ML-KEM TUN hangs, transfer envelopes compact exposureHistory, and Studio surfaces sanitized errors", () => {
  // SC-19: network-tuning forces classical TLS 1.3 ECDHE curves (no MLKEM / auto fragmentation)
  assert.equal(tls.DEFAULT_ECDH_CURVE, CLASSICAL_ECDH_CURVE);
  assert.equal(/mlkem|auto/i.test(tls.DEFAULT_ECDH_CURVE), false);

  // SC-20: Studio renders sanitized transfer error directly on lens card
  const db = new LearningStore(":memory:");
  try {
    const created = db.command("local", "c-err", "create", null, {
      nodeId: "FIN-LEVERAGE",
      instantStart: true,
    });
    db.command("local", "d-err", "diagnose", created.id, {
      text: "直觉选择 A：差不多还是 100 块",
      instantGuide: true,
    });
    const s = db.get("local", created.id);
    db.command("local", "s1", "story", created.id, {
      practiceId: s.practiceId,
      step: 3,
      checkId: "chk-lev-flat",
      choice: "B",
    });
    db.command("local", "s2", "story", created.id, {
      practiceId: s.practiceId,
      step: 4,
      checkId: "chk-lev-long",
      choice: "A",
      collectLens: true,
    });
    const lease = db.begin("local", created.id, "transfer", "tr-fail", {});
    db.fail("local", created.id, lease.token!, "学习服务等待超时，进度已保存，请重试。");
    const errored = db.get("local", created.id);
    const html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(errored),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(html.includes("学习服务等待超时，进度已保存，请重试。"));
    assert.ok(html.includes("回看小测"));
    assert.equal(html.includes("继续深入"),false);
  } finally {
    db.close();
  }
});

test("SC-21..SC-23: material renders before table, publicTask strips private trap keys, blind select-all fails, and 0-typing structured submission evaluates deterministically in 0ms", async () => {
  // SC-21: TaskMaterial renders material quote BEFORE supporting table
  const matHtml = renderToStaticMarkup(
    createElement(TaskMaterial, {
      material: "高赞评论：「选对行业拿五年，2 倍杠杆稳赚双倍。」",
      tables: [
        {
          caption: "四日震荡路径对比",
          columns: ["交易日", "震荡路径"],
          rows: [
            ["第 1 天", "+25%"],
            ["第 2 天", "-20%"],
          ],
        },
      ],
    }),
  );
  assert.ok(matHtml.indexOf("选对行业拿五年") >= 0);
  assert.ok(matHtml.indexOf("四日震荡路径对比") >= 0);
  assert.ok(
    matHtml.indexOf("选对行业拿五年") < matHtml.indexOf("四日震荡路径对比"),
  );

  // SC-22: publicTask strips recommendedStance & isTrap/why; blind select-all fails honestly
  const discriminatingTask: Task = {
    title: "2 倍杠杆真能拿五年当底仓吗？",
    context: "知乎讨论区一条高赞回复这样说：",
    material: "「只要选对低估行业拿五年，买单日 2 倍做多 ETF 就能稳拿双倍涨幅。」",
    question: "这条说法站得住脚吗？挑出真正拆穿它的依据。",
    outputForm: "critique",
    representation: "forum claim + 4-day path",
    operation: "critique daily-reset leverage hold claim",
    criteria: [
      { id: "FIN-LEV-C1", description: "解释每日复位机制", critical: true },
      { id: "FIN-LEV-C2", description: "说明波动率损耗", critical: true },
      { id: "FIN-LEV-C3", description: "说明不适合长期底仓边界", critical: true },
    ],
    reference: "单日杠杆每日复位，震荡会产生波动率损耗，不适合作为长期底仓。",
    resourceNote: "说明性情境，基于 SEC 杠杆 ETF 公告整理。",
    tables: [],
    answerFields: [],
    stanceOptions: [
      "站得住：选对大方向拿五年稳赚双倍",
      "站不住：每日复位加震荡会磨亏本金，不能当底仓",
      "看情况：只要管理费够低就能长期拿",
    ],
    recommendedStance: "站不住：每日复位加震荡会磨亏本金，不能当底仓",
    diagnosticOptions: [
      {
        id: "opt-1",
        text: "它只跟踪单日 2 倍，收盘复位不保多年累计 2 倍",
        isTrap: false,
        why: "单日复位决定了多日累计收益会偏离固定倍数。",
      },
      {
        id: "opt-2",
        text: "震荡市里大跌缩小基数，标的回原点账户仍会亏",
        isTrap: false,
        why: "复利衰减（波动率损耗）会在震荡中持续侵蚀本金。",
      },
      {
        id: "opt-3",
        text: "只要第 4 天指数涨回起点，2 倍杠杆一定同步回本",
        isTrap: true,
        why: "正股回到原点时，2 倍杠杆往往已因中途波动出现亏损。",
      },
      {
        id: "opt-4",
        text: "拿满五年时间够长，单日误差会自动互相抵消",
        isTrap: true,
        why: "持有越久经历震荡越多，波动损耗反而更容易放大而非抵消。",
      },
    ],
  };

  const pub = publicTask(discriminatingTask, true);
  assert.equal("recommendedStance" in pub, false);
  assert.equal("diagnosticOptions" in pub, false);
  assert.equal(pub.diagnosticChoices.length, 4);
  assert.equal("isTrap" in pub.diagnosticChoices[0], false);
  assert.equal("why" in pub.diagnosticChoices[0], false);

  // Blind select-all MUST fail honestly with low score!
  const blindAll = evaluateStructuredChoices(
    discriminatingTask,
    "站不住：每日复位加震荡会磨亏本金，不能当底仓",
    ["opt-1", "opt-2", "opt-3", "opt-4"],
    false,
  );
  assert.equal(blindAll.verdict, "needs_work");
  assert.equal(blindAll.eligible, false);
  const blindScore = scoreAssessment(blindAll);
  assert.ok(blindScore.score < 50, `Expected blind select-all score <50, got ${blindScore.score}`);

  // Sound stance + true reasons + zero traps -> D-032 Option A: verdict="pass", eligible=false (已辨识, does NOT grant Independent mastery without learnerProse)
  const cleanPass = evaluateStructuredChoices(
    discriminatingTask,
    "站不住：每日复位加震荡会磨亏本金，不能当底仓",
    ["opt-1", "opt-2"],
    false,
  );
  assert.equal(cleanPass.verdict, "pass");
  assert.equal(cleanPass.eligible, false);
  const recognizedScore = scoreAssessment(cleanPass, { assisted: false });
  assert.equal(recognizedScore.score, 85);
  assert.equal(recognizedScore.tierLabel, "已辨识");

  // SC-23: End-to-end 0-typing submit + 0ms deterministic evaluate via learningAction spends 0 evaluate LLM calls
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  let llmCalls = 0;
  const mockGen: Generator = async () => {
    llmCalls++;
    throw Error("LLM should not be called for deterministic structured evaluation");
  };
  try {
    const created = db.command("local", "c23", "create", null, {
      nodeId: "FIN-LEVERAGE",
      instantStart: true,
    });
    db.command("local", "d23", "diagnose", created.id, {
      text: "直觉选择 A",
      instantGuide: true,
    });
    const s = db.get("local", created.id);
    db.command("local", "st23-1", "story", created.id, {
      practiceId: s.practiceId,
      step: 3,
      checkId: "chk-lev-flat",
      choice: "B",
    });
    db.command("local", "st23-2", "story", created.id, {
      practiceId: s.practiceId,
      step: 4,
      checkId: "chk-lev-long",
      choice: "A",
      collectLens: true,
    });
    const lease = db.begin("local", created.id, "transfer", "tr23", {});
    db.commit(
      "local",
      created.id,
      lease.token!,
      {
        transfer: {
          task: discriminatingTask,
          changes: ["operation", "representation"],
          rationale: "critique community claim",
        },
        review: {
          selfContained: true,
          criteriaAligned: true,
          operationMatchesForm: true,
          freshContext: true,
          noAnswerLeak: true,
          isNewApplication: true,
          sameSolutionPattern: false,
          dimensions: ["operation", "representation"],
          reason: "distinct critique",
        },
        sourceIds: ["P-LEV-RESET", "P-LEV-DRAG"],
      },
      stamp,
    );

    // Verify independent Studio SSR shows collapsed lens, mixed trap hint, and optional prose box
    const indHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", created.id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.equal(indHtml.includes("支撑依据"),false);
    assert.ok(indHtml.includes("用你自己的话写出判断"));
    assert.equal(indHtml.includes("留空仅交选项 → 记为「已辨识」"), false);
    assert.equal(indHtml.includes('class="pinned-lens" open'), false);
    assert.equal(indHtml.includes("isTrap"), false);

    // Submit with ZERO learnerProse (only stance + selectedOptionIds)
    const sub = await learningAction(
      {
        action: "submit",
        id: created.id,
        operationId: crypto.randomUUID(),
        input: {
          taskId: db.get("local", created.id).task!.id,
          text: "核心判断：站不住：每日复位加震荡会磨亏本金，不能当底仓",
          stance: "站不住：每日复位加震荡会磨亏本金，不能当底仓",
          selectedOptionIds: ["opt-1", "opt-2"],
        },
      },
      db,
      usage,
      env,
      mockGen,
    );
    await learningAction(
      {
        action: "evaluate",
        id: created.id,
        operationId: crypto.randomUUID(),
        input: { attemptId: sub.result!.attemptId },
      },
      db,
      usage,
      env,
      mockGen,
    );
    assert.equal(llmCalls, 0);
    const done = db.get("local", created.id);
    assert.equal(done.stage, "complete");
    assert.equal(done.attempts.at(-1)?.assessment?.verdict, "pass");
    assert.equal(done.attempts.at(-1)?.assessment?.eligible, false);
    // D-032 Option A: 0-typing pass is recorded as "recognized" (已辨识), NOT Independent evidence or 24h recall
    assert.equal(done.evidence.length, 0);
    assert.equal(done.recalls.length, 0);
    const prog = deriveLearnerProgress(getAllFinanceNodes(), db.list("local"), Date.now());
    assert.equal(
      prog.nodes.find((n) => n.id === "FIN-LEVERAGE")?.status,
      "recognized",
    );
    assert.equal(prog.levelProfile.verifiedTotal, 0);
    assert.equal(prog.levelProfile.current, 1);
  } finally {
    db.close();
    usage.close();
  }
});

test("AE-01..AE-05: editorial anti-slop lint, deterministic SVG micro-simulators, and 3-layer Cognitive Revision Archive", () => {
  // AE-01: zero tabloid/juvenile tropes & zero exclamation marks across Finance nodes, instant guides, judge sandbox & UI
  const banned = [
    "照妖镜",
    "排雷",
    "暴雷",
    "躺赢",
    "热门实战",
    "包子铺",
    "披萨",
    "老手劝别抄底",
    "直觉非常老道",
    "散户最容易踩的坑",
    "！",
  ];
  const allNodes = getAllFinanceNodes();
  const corpus: Array<[string, string]> = [];
  for (const n of allNodes) {
    corpus.push([`node:${n.id}:stageLabel`, n.stageLabel || ""]);
    corpus.push([`node:${n.id}:hookHeadline`, n.hookHeadline || ""]);
    corpus.push([`node:${n.id}:hookSubtitle`, n.hookSubtitle || ""]);
    corpus.push([`node:${n.id}:lensPreview`, n.lensPreview || ""]);
    for (const branch of ["直觉选择 A", "直觉选择 B"]) {
      const entry = instantGuideForNode(n.id, branch);
      assert.ok(entry, `Missing instant guide for ${n.id}`);
      corpus.push([`guide:${n.id}:${branch}`, JSON.stringify(entry.guide)]);
    }
  }
  corpus.push(["judge:JUDGE_STORY", JSON.stringify(JUDGE_STORY)]);
  corpus.push(["judge:JUDGE_LEV_STORY", JSON.stringify(JUDGE_LEV_STORY)]);

  const exploreHtml = renderToStaticMarkup(
    createElement(Explore, {
      run: async () => {},
      busy: false,
      configured: true,
      curriculum: getFinanceCatalog(),
      progress: deriveLearnerProgress(allNodes, [], Date.now()),
      onLiveZhihuProbe: async () => undefined,
    }),
  );
  const judgeHtml = renderToStaticMarkup(
    createElement(JudgeTour, {
      nodes: allNodes,
      onLiveZhihuProbe: async () => undefined,
      onExitToExplore: () => {},
    }),
  );
  corpus.push(["ssr:Explore", exploreHtml]);
  corpus.push(["ssr:JudgeTour", judgeHtml]);

  for (const [label, text] of corpus) {
    for (const word of banned) {
      assert.equal(
        text.includes(word),
        false,
        `Editorial lint failed: "${word}" found in ${label}`,
      );
    }
  }

  // AE-03: deterministic SVG micro-simulator math & SSR rendering in ConceptExplorer and Studio
  const lev1 = simulateLeveragePath(10, 1, false, 2);
  assert.deepEqual(lev1, [
    { day: 0, underlying: 100, leveraged: 100 },
    { day: 1, underlying: 90, leveraged: 80 },
    { day: 2, underlying: 99, leveraged: 96 },
  ]);
  const levPar = simulateLeveragePath(20, 4, true, 2);
  const lastPar = levPar[levPar.length - 1];
  assert.equal(lastPar.underlying, 100);
  // Each exact-par -20% / +25% round multiplies 2x NAV by 0.6 * 1.5 = 0.9; 100 * 0.9^4 = 65.61 -> 65.6
  assert.equal(lastPar.leveraged, 65.6);

  assert.equal(simulateCashTiming("cash").operatingCash, 400);
  assert.equal(simulateCashTiming("credit90").netProfit, 400);
  assert.equal(simulateCashTiming("credit90").operatingCash, -600);
  assert.equal(simulateCashTiming("overdue").netProfit, -400);

  const levSvgHtml = renderToStaticMarkup(
    createElement(ConceptExplorer, { nodeId: "FIN-LEVERAGE" }),
  );
  const cashSvgHtml = renderToStaticMarkup(
    createElement(ConceptExplorer, { nodeId: "FIN-PROFIT" }),
  );
  const noneSvgHtml = renderToStaticMarkup(
    createElement(ConceptExplorer, { nodeId: "FIN-DIVIDEND-TRAP" }),
  );
  assert.ok(levSvgHtml.includes("<svg"));
  assert.ok(levSvgHtml.includes("交互推演"));
  assert.ok(cashSvgHtml.includes("<svg"));
  assert.ok(cashSvgHtml.includes("90 天账期"));
  assert.equal(noneSvgHtml, "");

  // AE-04: Studio renders SVG micro-simulator on Step 1 & Growth renders 3-layer Cognitive Revision Archive cleanly
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  try {
    const created = db.command("local", "ae-c1", "create", null, {
      nodeId: "FIN-LEVERAGE",
      instantStart: true,
    });
    db.command("local", "ae-d1", "diagnose", created.id, {
      text: "直觉选择 A：差不多还是 100 港元",
      instantGuide: true,
    });
    const sPractice = db.get("local", created.id);
    const studioStep1Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(sPractice),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(studioStep1Html.includes("<svg"));
    assert.ok(studioStep1Html.includes("交互推演"));

    const prog1 = deriveLearnerProgress(allNodes, db.list("local"), Date.now());
    assert.equal(prog1.cognitiveTrails.length, 1);
    assert.equal(
      prog1.cognitiveTrails[0].initialIntuition,
      "直觉选择 A：差不多还是 100 港元",
    );
    assert.equal(
      prog1.cognitiveTrails[0].calibratedPrinciple?.title,
      "单日杠杆的复位损耗",
    );
    assert.equal(
      prog1.cognitiveTrails[0].sourceAnchor?.title,
      "杠杆产品与波动损耗",
    );

    const stateObj = learningState(db, usage, env);
    const growthHtml = renderToStaticMarkup(
      createElement(Growth, {
        state: { ...stateObj, progress: prog1 },
        run: async () => {},
        open: () => {},
        busy: false,
      }),
    );
    assert.ok(growthHtml.includes("认知演变档案"));
    assert.ok(growthHtml.includes("01 问题与信源"));
    assert.ok(growthHtml.includes("02 最初直觉"));
    assert.ok(growthHtml.includes("03 校准理解与检验"));
    assert.ok(growthHtml.includes("直觉选择 A：差不多还是 100 港元"));

    // Cascade-safe deletion removes cognitive trail with zero ghost records
    db.command("local", "ae-del1", "delete", created.id, {});
    const progAfterDelete = deriveLearnerProgress(
      allNodes,
      db.list("local"),
      Date.now(),
    );
    assert.equal(progAfterDelete.cognitiveTrails.length, 0);
  } finally {
    db.close();
    usage.close();
  }
});

test("TG-01..TG-06: 12-node library, Lv.1->Lv.4 soft mastery ladder, adaptive terminology prompt, expanded SVG simulators, and Zhihu search/answer synergy", async () => {
  // TG-03 & TG-04: all 12 nodes have readingBrief, domainTag, verified Zhihu hook, valid MiniSearch retrieval, and 0ms A/B instant guides
  const allNodes = getAllFinanceNodes();
  assert.equal(allNodes.length, 12);
  assert.equal(getFinanceCatalog().length, 3);
  for (const n of allNodes) {
    assert.ok(n.domainTag, `Missing domainTag on ${n.id}`);
    assert.ok(n.readingBrief?.title, `Missing readingBrief on ${n.id}`);
    if (n.zhihuHook) {
      assert.ok(n.zhihuHook.url.startsWith("https://www.zhihu.com/question/"));
    }
    const snap = selectFinanceNode(n.id);
    assert.ok(snap.resources.length >= 1, `No canonical resources for ${n.id}`);
    const gA = instantGuideForNode(n.id, "直觉选择 A");
    const gB = instantGuideForNode(n.id, "直觉选择 B");
    assert.ok(gA?.guide.story?.lens.title, `Missing A guide on ${n.id}`);
    assert.ok(gB?.guide.story?.lens.title, `Missing B guide on ${n.id}`);
  }

  // TG-05: expanded mathematical micro-simulators & SVG SSR across all 10 interactive nodes
  const pp = simulatePurchasingPower(2, 3, 10);
  assert.equal(pp[pp.length - 1].nominal, 12.19);
  assert.equal(pp[pp.length - 1].real, 9.07);
  assert.ok(simulateBondPrice(3, 4, 10) < 93);
  assert.ok(simulateBondPrice(3, 4, 2) > 97);
  const irr = simulateInstallmentIrr(0.5, 12);
  assert.equal(irr.nominalAnnualPct, 6);
  assert.ok(irr.effectiveAprPct >= 10.5 && irr.effectiveAprPct <= 11.5);
  const fx = simulateFxCarry(4.5, -5, 0.4);
  assert.ok(fx.homeNetPct < 0);
  const fee = simulateFeeDrag(8, 20);
  assert.ok(fee.dragGap > 9.5);
  const dil = simulateEpsDilution(20, 50);
  assert.equal(dil.nextEps, 0.8);
  assert.equal(dil.epsChangePct, -20);

  for (const nodeId of HAS_CONCEPT_EXPLORER) {
    const html = renderToStaticMarkup(createElement(ConceptExplorer, { nodeId }));
    assert.ok(html.includes("<svg"), `Expected SVG explorer for ${nodeId}`);
  }

  // TG-01 & TG-02: deterministic Lv.1 -> Lv.2 upgrade, deletion rollback, and adaptive terminology prompt injection
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  try {
    const emptyProg = deriveLearnerProgress(allNodes, [], Date.now());
    assert.equal(emptyProg.levelProfile.current, 1);
    assert.equal(emptyProg.levelProfile.nextLevel, 2);

    // Helper to push a node through Independent verification deterministically
    const completeNode = (
      nodeId: string,
      opPrefix: string,
      taskPatch: {
        title: string;
        context: string;
        material: string;
        question: string;
        operation: string;
        representation: string;
      },
    ) => {
      const id = db.command("local", `${opPrefix}-c`, "create", null, {
        nodeId,
        instantStart: true,
      }).id;
      db.command("local", `${opPrefix}-d`, "diagnose", id, {
        text: "直觉选择 A",
        instantGuide: true,
      });
      const s = db.get("local", id);
      const checks = s.guide!.story!.checks;
      db.command("local", `${opPrefix}-s1`, "story", id, {
        practiceId: s.practiceId,
        step: 3,
        checkId: checks[0].id,
        choice: checks[0].recommended,
      });
      db.command("local", `${opPrefix}-s2`, "story", id, {
        practiceId: s.practiceId,
        step: 4,
        checkId: checks[1].id,
        choice: checks[1].recommended,
        collectLens: true,
      });
      const trLease = db.begin("local", id, "transfer", `${opPrefix}-tr`, {});
      const crit = s.grounding!.node.rubric.criteria;
      db.commit(
        "local",
        id,
        trLease.token!,
        {
          transfer: {
            ...transfer,
            task: {
              ...transfer.task,
              ...taskPatch,
              criteria: crit,
            },
          },
          review,
          sourceIds: s.guideSourceIds!,
        },
        stamp,
      );
      const att = db.command("local", `${opPrefix}-sub`, "submit", id, {
        taskId: db.get("local", id).task!.id,
        text: "测试独立理解原话覆盖全部关键机制",
        learnerProse: "测试独立理解原话覆盖全部关键机制",
      }).attemptId!;
      const evLease = db.begin("local", id, "evaluate", `${opPrefix}-ev`, {
        attemptId: att,
      });
      db.commit(
        "local",
        id,
        evLease.token!,
        {
          judgment: {
            criteria: crit.map((c) => ({
              id: c.id,
              status: "met",
              quote: "测试独立理解原话覆盖全部关键机制",
              feedback: "覆盖关键机制",
            })),
            expression: "清晰",
            nextAction: "继续下一节点",
          },
        },
        stamp,
      );
      return id;
    };

    const sid1 = completeNode("FIN-LEVERAGE", "tg1", {
      title: "震荡行情下的两倍杠杆底仓评估",
      context: "知乎投资者发帖声称两倍做多芯片 ETF 适合当作五年长线底仓。",
      material: "原帖称：只要大方向看涨，中间反复波动两成也不会影响多年后的双倍回报。",
      question: "结合每日复位与基数衰减机制，这条长期持仓理由是否成立？",
      operation: "critique leveraged etf hold claim",
      representation: "forum claim",
    });
    assert.equal(
      deriveLearnerProgress(allNodes, db.list("local"), Date.now()).levelProfile.current,
      1,
    );
    const sid2 = completeNode("FIN-INFLATION", "tg2", {
      title: "十年教育储蓄与物价涨幅核算",
      context: "家庭财务顾问推荐把孩子十年后的留学预算全部存进年息两厘的固定定期。",
      material: "方案说明书强调：十万元存满十年可拿回十二万一千九百元，本金绝对安全且利息为正。",
      question: "若同期海外学费与生活开支每年温和走高三个百分点，该储蓄规划存在什么隐忧？",
      operation: "diagnose negative real yield plan",
      representation: "family savings plan",
    });
    const lv2Prog = deriveLearnerProgress(allNodes, db.list("local"), Date.now());
    assert.equal(lv2Prog.levelProfile.current, 2);
    assert.equal(lv2Prog.levelProfile.verifiedTotal, 2);

    // Adaptive terminology prompt check on a free topic at Lv.2
    const seenInstructions: string[] = [];
    const freeId = db.command("local", "tg-free", "create", null, {
      topic: "提前还房贷到底划不划算",
    }).id;
    await learningAction(
      { action: "plan", id: freeId, operationId: crypto.randomUUID(), input: {} },
      db,
      usage,
      env,
      async (_stage, schema, instruction) => {
        seenInstructions.push(instruction);
        return {
          value: schema.parse({
            ...plan,
            diagnosticChoice: {
              scenario: "利率下行后考虑提前还贷。",
              prompt: "你的第一反应是？",
              optionA: "立刻提前还清",
              optionB: "先比理财与房贷利差",
            },
          }),
          stamp,
        };
      },
    );
    assert.ok(seenInstructions[0].includes("LEARNER LEVEL 2"));

    // Minimalist Explore & Studio SSR render Zhihu search, unified reference drawer, and readingBrief cleanly
    const exploreHtml = renderToStaticMarkup(
      createElement(Explore, {
        run: async () => {},
        busy: false,
        configured: true,
        curriculum: getFinanceCatalog(),
        progress: lv2Prog,
        onLiveZhihuSearch: async () => undefined,
      }),
    );
    assert.ok(exploreHtml.includes("搜知乎"));
    assert.ok(exploreHtml.includes("已通过检验"));
    assert.equal(exploreHtml.includes("stage-filter-bar"), false);

    const studioHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", sid1)),
        run: async () => {},
        busy: false,
        onFetchZhihuAnswers: async () => undefined,
      }),
    );
    assert.ok(studioHtml.includes("参考与原帖"));
    assert.ok(studioHtml.includes("延伸短文"));

    // Deleting sid2 rolls learner level cleanly back from Lv.2 to Lv.1
    db.command("local", "tg-del", "delete", sid2, {});
    assert.equal(
      deriveLearnerProgress(allNodes, db.list("local"), Date.now()).levelProfile.current,
      1,
    );
  } finally {
    db.close();
    usage.close();
  }

  // TG-06: Zhihu search filters promo spam, cleans tracking URLs, sorts by votes & caches; answer summaries parse cleanly
  clearZhihuQuestionCache();
  let searchCalls = 0;
  const searchRes = await searchZhihuContent({
    query: "储蓄险 IRR",
    env: { ZHIHU_ACCESS_SECRET: "present" },
    now: 10_000,
    runner: async () => {
      searchCalls++;
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "【某保险】最高97%保费折扣！快来领 - 知乎",
              ContentType: "Article",
              ContentID: "ad1",
              Url: "https://zhuanlan.zhihu.com/p/111?utm_source=spam",
              VoteUpCount: 999,
              AuthorName: "推广号",
              ContentText: "限时折扣",
            },
            {
              Title: "通俗易懂，解读 IRR 内部真实收益率 - 知乎",
              ContentType: "Article",
              ContentID: "good1",
              Url: "https://zhuanlan.zhihu.com/p/115912251?utm_medium=openapi",
              VoteUpCount: 99,
              AuthorName: "精算笔记",
              AuthorBadgeText: "金融答主",
              ContentText: "看清现金流时间点才能算准真实年化收益率。",
            },
          ],
        },
      });
    },
  });
  assert.equal(searchCalls, 1);
  assert.equal(searchRes.mode, "live_api");
  assert.equal(searchRes.items.length, 1);
  assert.equal(searchRes.items[0].title, "通俗易懂，解读 IRR 内部真实收益率");
  assert.equal(searchRes.items[0].url, "https://zhuanlan.zhihu.com/p/115912251");

  const ansRes = await fetchZhihuAnswerSummaries({
    questionUrl: "https://www.zhihu.com/question/2093467407721424393",
    env: { ZHIHU_ACCESS_SECRET: "present" },
    now: 10_000,
    runner: async () =>
      JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Url: "https://www.zhihu.com/question/2093467407721424393/answer/2094059786363057306",
              ContentType: "answer",
              Summary: "你最大的敌人不是那 5% 的利息，而是标的本身的剧烈波动和每日复位损耗。",
            },
          ],
        },
      }),
  });
  assert.equal(ansRes.mode, "live_api");
  assert.equal(ansRes.items.length, 1);
  assert.ok(ansRes.note.includes("不作为知识权威依据或评分标准"));

  // Unconfigured fallback works honestly
  const noKeySearch = await searchZhihuContent({ query: "债基", env: {} });
  assert.equal(noKeySearch.mode, "verified_seed");
  assert.ok(noKeySearch.items.length > 0);
  const badUrlAns = await fetchZhihuAnswerSummaries({
    questionUrl: "https://example.com/not-zhihu",
    env: { ZHIHU_ACCESS_SECRET: "present" },
  });
  assert.equal(badUrlAns.mode, "unavailable");
  assert.equal(badUrlAns.items.length, 0);
});

test("DR-01..DR-04: formula rigor, interactive Wikipedia glossary popovers, real-world case depth, SVG micro-missions, and Before-After mastery recap", () => {
  // DR-01: Fisher formula defines every symbol explicitly; zero bare undefined (1 + r) ÷ (1 + i)
  const infGuide = instantGuideForNode("FIN-INFLATION", "直觉选择 A")!;
  const infText = JSON.stringify(infGuide);
  assert.equal(infText.includes("(1 + r) ÷ (1 + i)"), false);
  assert.ok(infText.includes("(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1"));
  assert.ok(infText.includes("其中 r 为名义年利率"));

  // DR-02: Glossary coverage, valid HTTPS Wikipedia links, alias lookup & interactive SSR trigger
  assert.ok(GLOSSARY_ENTRIES.length >= 24);
  for (const g of GLOSSARY_ENTRIES) {
    assert.ok(
      g.wikiUrl.startsWith("https://zh.wikipedia.org/wiki/"),
      `Expected HTTPS Wikipedia URL for ${g.term}, got ${g.wikiUrl}`,
    );
    assert.ok(g.brief.length >= 15);
    assert.ok(g.example.length >= 10);
  }
  assert.equal(lookupGlossaryTerm("久期")?.id, "duration");
  assert.equal(lookupGlossaryTerm("单日复位（Daily Reset）")?.id, "daily-reset");
  assert.equal(lookupGlossaryTerm("IRR/APR")?.id, "irr");
  assert.equal(lookupGlossaryTerm("未知无义词"), null);

  const interactiveHtml = renderToStaticMarkup(
    createElement(HighlightedText, {
      text: "先查【久期】和【经营现金流】，再核验【非词典强调】",
    }),
  );
  assert.ok(interactiveHtml.includes("kw-term-trigger"));
  assert.ok(interactiveHtml.includes('aria-haspopup="dialog"'));
  assert.ok(interactiveHtml.includes('<mark class="kw-pill">久期</mark>'));
  assert.ok(interactiveHtml.includes('<mark class="kw-pill">经营现金流</mark>'));
  assert.ok(interactiveHtml.includes('<mark class="kw-pill">非词典强调</mark>'));

  const extracted = extractGlossaryTerms([
    "【单日复位】导致【波动率损耗】，同时要关注【久期】风险。",
  ]);
  assert.ok(extracted.some((e) => e.id === "daily-reset"));
  assert.ok(extracted.some((e) => e.id === "volatility-drag"));

  // DR-03: Real-world historical/commercial cases across nodes + SVG micro-missions
  const caseChecks: Array<[string, string]> = [
    ["FIN-LEVERAGE", "TQQQ"],
    ["FIN-BOND-RATE", "硅谷银行"],
    ["FIN-PE", "中远海控"],
    ["FIN-INDEX-FEE", "巴菲特"],
    ["FIN-DIVIDEND-TRAP", "AT&T"],
    ["FIN-OWNERSHIP", "伯克希尔"],
    ["FIN-PROFIT", "亚马逊"],
    ["FIN-FX-CARRY", "日元套息"],
  ];
  for (const [nodeId, keyword] of caseChecks) {
    const g = instantGuideForNode(nodeId, "直觉选择 A")!;
    assert.ok(
      JSON.stringify(g).includes(keyword),
      `Expected real-world case keyword "${keyword}" in ${nodeId}`,
    );
  }

  const levExplorerHtml = renderToStaticMarkup(
    createElement(ConceptExplorer, { nodeId: "FIN-LEVERAGE" }),
  );
  const bondExplorerHtml = renderToStaticMarkup(
    createElement(ConceptExplorer, { nodeId: "FIN-BOND-RATE" }),
  );
  assert.ok(levExplorerHtml.includes("动手试一下"));
  assert.ok(bondExplorerHtml.includes("动手试一下"));

  // DR-04: Completed Studio session renders Before->After Mastery Recap with clickable glossary chips
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("local", "dr-c1", "create", null, {
      nodeId: "FIN-BOND-RATE",
      instantStart: true,
    }).id;
    db.command("local", "dr-d1", "diagnose", id, {
      text: "直觉选择 A：还是按 100 元原价买",
      instantGuide: true,
    });
    const s = db.get("local", id);
    const checks = s.guide!.story!.checks;
    db.command("local", "dr-s1", "story", id, {
      practiceId: s.practiceId,
      step: 3,
      checkId: checks[0].id,
      choice: checks[0].recommended,
    });
    db.command("local", "dr-s2", "story", id, {
      practiceId: s.practiceId,
      step: 4,
      checkId: checks[1].id,
      choice: checks[1].recommended,
      collectLens: true,
    });
    const trLease = db.begin("local", id, "transfer", "dr-tr", {});
    const crit = s.grounding!.node.rubric.criteria;
    db.commit(
      "local",
      id,
      trLease.token!,
      {
        transfer: {
          ...transfer,
          task: {
            ...transfer.task,
            title: "加息周期下的纯债基金回撤拆解",
            context: "储户看到国债基金近两月回撤 3% 怀疑出现违约。",
            material: "市场 10 年期国债收益率近两月上行 0.4 个百分点，该基金持仓全部为国债。",
            question: "零违约国债基金为何出现回撤，投资者最该核查什么指标？",
            operation: "diagnose bond duration pullback",
            representation: "bond pullback case",
            criteria: crit,
          },
        },
        review,
        sourceIds: s.guideSourceIds!,
      },
      stamp,
    );
    const att = db.command("local", "dr-sub", "submit", id, {
      taskId: db.get("local", id).task!.id,
      text: "利率上行压低存量老债市价，久期越长回撤越大，还需查季报久期和持仓。",
      learnerProse:
        "利率上行压低存量老债市价，久期越长回撤越大，还需查季报久期和持仓。",
    }).attemptId!;
    const evLease = db.begin("local", id, "evaluate", "dr-ev", {
      attemptId: att,
    });
    db.commit(
      "local",
      id,
      evLease.token!,
      {
        judgment: {
          criteria: crit.map((c) => ({
            id: c.id,
            status: "met",
            quote: "利率上行压低存量老债市价，久期越长回撤越大，还需查季报久期和持仓。",
            feedback: "完整",
          })),
          expression: "清晰",
          nextAction: "继续下一题",
        },
      },
      stamp,
    );

    const completeHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(completeHtml.includes("本次前后对照 · 起点直觉 vs 本次实际作答"));
    assert.equal(completeHtml.includes("5 分钟前 vs 现在"), false);
    assert.ok(completeHtml.includes("起点的直觉选择"));
    assert.equal(completeHtml.includes("起点的初始直觉（你的原话）"), false);
    assert.ok(completeHtml.includes("直觉选择 A：还是按 100 元原价买"));
    assert.ok(completeHtml.includes("利率上行压低存量老债市价"));
    assert.ok(completeHtml.includes("整理为回复草稿"));
  } finally {
    db.close();
  }
});

test("V3S1-01..V3S1-05: focused Explore subtraction, Zhihu hidden-premise debate hooks, custom user-number calculators, and isolated Socratic side_question", async () => {
  // V3S1-01: all 12 nodes have Option-A-clean popularClaim, hiddenPremise & 2 counterQuestions; buildZhihuDraft omits banned buzzwords
  const allNodes = getAllFinanceNodes();
  const banned = /[!！]|照妖镜|排雷|暴雷|躺赢|割韭菜|抓手|底层逻辑|降维打击/;
  for (const n of allNodes) {
    const hook = getNodeDebateHook(n.id);
    assert.ok(hook, `Expected debate hook for ${n.id}`);
    assert.ok(hook.popularClaim.length >= 16);
    assert.ok(hook.hiddenPremise.length >= 16);
    assert.equal(hook.counterQuestions.length, 2);
    const combined = `${hook.popularClaim} ${hook.hiddenPremise} ${hook.counterQuestions.join(" ")}`;
    assert.equal(
      banned.test(combined),
      false,
      `Found banned editorial pattern in debate hook ${n.id}: ${combined}`,
    );
  }
  assert.equal(Object.keys(NODE_DEBATE_HOOKS).length, 12);

  const enrichedDraft = buildZhihuDraft({
    questionTitle: "信用卡分期月费率 0.5% 真实年化是多少？",
    personalSummary: "本金 12,000 元分 12 期、月费率 0.5% → 真实年化 APR 10.9%",
    stance: "真实年化远高于 6%",
    checkpoints: ["按平均占用本金测算 IRR"],
    reasoning: "每月归还本金导致实际占用资金逐月减少。",
  });
  assert.ok(enrichedDraft.includes("关于「信用卡分期月费率 0.5% 真实年化是多少？」"));
  assert.ok(enrichedDraft.includes("按我自己的数字算了一遍"));
  assert.equal(enrichedDraft.includes("先补一个原帖讨论里容易省略的前提"), false);
  assert.equal(enrichedDraft.includes("核验这个问题的关键维度"), false);
  assert.equal(enrichedDraft.includes("抓手"), false);

  // V3S1-02: minimalist Explore renders top command bar, clean 4-card scenario grid, expandable drawer, and zero taxonomy/judge clutter
  const progress = deriveLearnerProgress(allNodes, [], Date.now());
  const exploreHtml = renderToStaticMarkup(
    createElement(Explore, {
      run: async () => {},
      busy: false,
      configured: true,
      curriculum: getFinanceCatalog(),
      progress,
      onLiveZhihuSearch: async () => undefined,
    }),
  );
  assert.ok(exploreHtml.includes("explore-command-bar"));
  assert.equal(exploreHtml.includes("level-strip-compact"), false);
  assert.equal(exploreHtml.includes("featured-debate-quote"), false);
  assert.equal(exploreHtml.includes("常见流行说法 · 编辑归纳"), false);
  assert.equal(exploreHtml.includes("3 分钟评委导览"), false);
  assert.ok(exploreHtml.includes("more-topics-drawer"));
  assert.ok(exploreHtml.indexOf("explore-command-bar") < exploreHtml.indexOf("curiosity-grid"));

  // V3S1-03: custom user-number pure math + SSR toggle across all 6 flagship personal-finance explorers
  const customIrr = simulateInstallmentIrr(0.65, 12, 36000);
  assert.equal(customIrr.totalFee, 2808);
  assert.equal(customIrr.monthlyPayment, 3234);
  assert.ok(customIrr.effectiveAprPct >= 14 && customIrr.effectiveAprPct <= 15);

  const customPow = simulatePurchasingPower(2, 3, 10, 20);
  assert.ok(customPow[customPow.length - 1].nominal > 24);
  assert.ok(customPow[customPow.length - 1].real < 20);

  const customFx = simulateFxCarry(4.5, -5, 0.4, 200000);
  assert.ok(customFx.finalRmb < 200000);

  const customFee = simulateFeeDrag(8, 20, 20, 1.5, 0.15);
  assert.ok(customFee.dragGap > 18);

  const lev3x = simulateLeveragePath(10, 2, true, 3);
  assert.ok(lev3x[lev3x.length - 1].leveraged < 90);

  for (const nodeId of [
    "FIN-LEVERAGE",
    "FIN-INFLATION",
    "FIN-BOND-RATE",
    "FIN-APR-IRR",
    "FIN-FX-CARRY",
    "FIN-INDEX-FEE",
  ]) {
    const html = renderToStaticMarkup(createElement(ConceptExplorer, { nodeId }));
    assert.ok(
      html.includes("换成我的真实数字算一下"),
      `Expected custom calculator toggle in ${nodeId}`,
    );
  }

  // V3S1-04: isolated side_question works in practice, blocks in independent stage, never leaks private rubric/creates evidence
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { OPENAI_API_KEY: "test-key", OPENAI_MODEL: "gpt-6.2-sol" };
  try {
    const sid = db.command("local", "v3-c1", "create", null, {
      nodeId: "FIN-APR-IRR",
      instantStart: true,
    }).id;

    // Card 0 leads straight with the lived-in scenario without editorial banner clutter
    const card0Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", sid)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.equal(card0Html.includes("card0-debate-banner"), false);
    assert.ok(card0Html.includes("0.5%"));

    db.command("local", "v3-d1", "diagnose", sid, {
      text: "直觉选择 A：年化就是 6%",
      instantGuide: true,
    });

    // Story deck renders collapsed Socratic side-inquiry toggle + tailored counter-question chips
    const practiceHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", sid)),
        run: async () => {},
        busy: false,
        configured: true,
        onSideQuestion: async () => ({}),
      }),
    );
    assert.ok(practiceHtml.includes("对这一步有疑问？提个反问"));
    assert.ok(practiceHtml.includes("12 期真免息"));

    let seenInstruction = "";
    let seenEnvelope: unknown = null;
    const beforeUsage = usage.usageCount("local");
    const sideRes = await learningAction(
      {
        action: "side_question",
        id: sid,
        operationId: crypto.randomUUID(),
        input: {
          question: "如果我提前还清分期，手续费会退吗？",
          stepKind: "mechanism",
        },
      },
      db,
      usage,
      env,
      async (_stage, schema, instruction, envelope) => {
        seenInstruction = instruction;
        seenEnvelope = envelope;
        return {
          value: schema.parse({
            answer:
              "多数银行分期协议约定提前结清时，未出账期的【手续费】仍可能一次性收取或加收违约金，具体以分期合同条款为准。",
            takeaway: "签分期前先核查提前结清是否减免剩余手续费。",
          }),
          stamp,
        };
      },
    );
    assert.ok(sideRes.sideAnswer?.answer.includes("手续费"));
    assert.ok(seenInstruction.includes("LEARNER LEVEL 1"));
    assert.equal(JSON.stringify(seenEnvelope).includes("diagnosticOptions"), false);
    assert.equal(JSON.stringify(seenEnvelope).includes("criteria"), false);
    assert.equal(usage.usageCount("local"), beforeUsage + 1);
    assert.equal(db.get("local", sid).evidence.length, 0);
    assert.equal(db.get("local", sid).attempts.length, 0);

    // Move session to independent stage -> side_question MUST refuse with 0 spend
    const s = db.get("local", sid);
    const checks = s.guide!.story!.checks;
    db.command("local", "v3-s1", "story", sid, {
      practiceId: s.practiceId,
      step: 3,
      checkId: checks[0].id,
      choice: checks[0].recommended,
    });
    db.command("local", "v3-s2", "story", sid, {
      practiceId: s.practiceId,
      step: 4,
      checkId: checks[1].id,
      choice: checks[1].recommended,
      collectLens: true,
    });
    const trLease = db.begin("local", sid, "transfer", "v3-tr", {});
    db.commit(
      "local",
      sid,
      trLease.token!,
      {
        transfer: {
          ...transfer,
          task: {
            ...transfer.task,
            title: "汽车金融等额分期真实利率辨析",
            context: "销售宣称 24 期月息 0.4% 仅合年化 4.8%。",
            material: "客户借款 10 万元，每期等额归还本金并按初始全额本金收 0.4% 手续费。",
            question: "这条年化 4.8% 的说法为何失真？",
            operation: "diagnose auto loan irr",
            representation: "auto financing quote",
            criteria: s.grounding!.node.rubric.criteria,
          },
        },
        review,
        sourceIds: s.guideSourceIds!,
      },
      stamp,
    );
    assert.equal(db.get("local", sid).stage, "independent");
    const usageBeforeBlocked = usage.usageCount("local");
    await assert.rejects(
      () =>
        learningAction(
          {
            action: "side_question",
            id: sid,
            operationId: crypto.randomUUID(),
            input: { question: "这道题答案是不是 B？" },
          },
          db,
          usage,
          env,
        ),
      /新题检验进行中不支持课中追问/,
    );
    assert.equal(usage.usageCount("local"), usageBeforeBlocked);
  } finally {
    db.close();
    usage.close();
  }

  // V3S1-05: Judge Tour Act 1 surfaces Become x Zhihu hidden-premise dissection cleanly
  const judgeHtml = renderToStaticMarkup(
    createElement(JudgeTour, {
      nodes: allNodes,
      onLiveZhihuProbe: async () => undefined,
      onExitToExplore: () => {},
    }),
  );
  assert.ok(judgeHtml.includes("Become × 知乎核心张力 · 常见说法拆解（编辑归纳）"));
  assert.ok(judgeHtml.includes("常见流行说法"));
  assert.ok(judgeHtml.includes("它悄悄省略的前提"));
});

test("IA-01..IA-07: external judge integrity audit fixes & honest session finish roadmap", () => {
  // IA-01: Adversarial inverted prose MUST score 0 (needs_work, eligible: false) in both Judge sandboxes
  const judgeInverted =
    "每日复位就能保证长期收益一定是2倍。震荡不会产生任何亏损。说明书完全不用看。";
  const invRes = runJudgeLeverageCheck(judgeInverted);
  assert.equal(invRes.verdict, "needs_work");
  assert.equal(invRes.eligible, false);
  assert.equal(invRes.quantized.score, 0);
  assert.equal(invRes.quantized.tier, "starting");
  assert.ok(invRes.criteria.every((c) => c.status === "needs_work"));

  const profitInverted = runJudgeQuoteCheck(
    "营收等于利润。净利润就是现金流。现金流量表不用看。",
  );
  assert.equal(profitInverted.verdict, "needs_work");
  assert.equal(profitInverted.eligible, false);
  assert.equal(profitInverted.quantized.score, 0);
  assert.ok(profitInverted.criteria.every((c) => c.status === "needs_work"));

  // Legitimate strong, negated-phrasing & partial presets still evaluate accurately
  assert.equal(runJudgeLeverageCheck(JUDGE_LEV_GRADING_PRESETS.strong.prose).quantized.score, 100);
  assert.equal(
    runJudgeLeverageCheck(
      "每日复位不能保证长期 2 倍收益。震荡会产生波动率损耗导致亏损。不适合长期持有，需核验说明书规则。",
    ).quantized.score,
    100,
  );
  assert.equal(runJudgeLeverageCheck(JUDGE_LEV_GRADING_PRESETS.partial.prose).quantized.tier, "partial");
  assert.equal(runJudgeQuoteCheck(JUDGE_GRADING_PRESETS.strong.prose).quantized.score, 100);

  // IA-04: Single Lv.1 node + 1 retained recall MUST NOT catapult learner straight to global Lv.4
  const allNodes = getAllFinanceNodes();
  let clock = 1_710_000_000_000;
  const db = new LearningStore(":memory:", () => clock);
  try {
    const sid = db.command("local", "ia-c1", "create", null, {
      nodeId: "FIN-INFLATION",
      instantStart: true,
    }).id;
    db.command("local", "ia-d1", "diagnose", sid, {
      text: "直觉选择 A：本金安全",
      instantGuide: true,
    });
    const s = db.get("local", sid);
    const checks = s.guide!.story!.checks;
    db.command("local", "ia-s1", "story", sid, {
      practiceId: s.practiceId,
      step: 3,
      checkId: checks[0].id,
      choice: checks[0].recommended,
    });
    db.command("local", "ia-s2", "story", sid, {
      practiceId: s.practiceId,
      step: 4,
      checkId: checks[1].id,
      choice: checks[1].recommended,
      collectLens: true,
    });
    const crit = s.grounding!.node.rubric.criteria;
    const tLease = db.begin("local", sid, "transfer", "ia-tr1", {});
    db.commit(
      "local",
      sid,
      tLease.token!,
      {
        transfer: {
          ...transfer,
          task: {
            ...transfer.task,
            title: "定期存款真实购买力辨析",
            context: "储户计划把五十万拆迁款全部存入五年期固定定期存款。",
            material: "银行宣传五年定存年化利率两厘且绝对保本，而同期当地消费物价年均上涨三点五。",
            question: "只看本金安全与名义利息，这笔五年存款计划忽略了哪一层购买力折损？",
            operation: "analyze real purchasing power",
            representation: "deposit schedule",
            criteria: crit,
          },
        },
        review,
        sourceIds: s.guideSourceIds!,
      },
      stamp,
    );
    // First test IA-02: FAILED attempt MUST NOT claim "现在掌握" and MUST surface unmet gaps + session finish card
    const failAtt = db.command("local", "ia-sub-fail", "submit", sid, {
      taskId: db.get("local", sid).task!.id,
      text: "我觉得定存绝对不会缩水。",
      learnerProse: "我觉得定存绝对不会缩水。",
    }).attemptId!;
    const evFail = db.begin("local", sid, "evaluate", "ia-ev-fail", {
      attemptId: failAtt,
    });
    db.commit(
      "local",
      sid,
      evFail.token!,
      {
        judgment: {
          criteria: crit.map((c) => ({
            id: c.id,
            status: "needs_work",
            quote: "",
            feedback: "忽略了通胀侵蚀。",
          })),
          expression: "简略",
          nextAction: "重算真实购买力",
        },
      },
      stamp,
    );
    const progBeforePass = deriveLearnerProgress(allNodes, db.list("local"), clock);
    const failedHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", sid)),
        progress: progBeforePass,
        run: async () => {},
        busy: false,
        onFinishToExplore: () => {},
        onOpenGrowth: () => {},
      }),
    );
    assert.equal(failedHtml.includes("现在掌握的核心框架"), false);
    assert.equal(failedHtml.includes("5 分钟前"), false);
    assert.ok(failedHtml.includes("尚未过关"));
    assert.ok(failedHtml.includes("以下要点本次尚未证成"));
    assert.ok(failedHtml.includes("我觉得定存绝对不会缩水。"));
    assert.ok(failedHtml.includes("本轮收官 · 学习路线图位置"));
    assert.ok(failedHtml.includes("完成本次学习，返回首页"));
    assert.ok(failedHtml.includes("查看我的成长档案"));

    // Now pass 1 node + pass 24h recall on that SAME single Lv.1 node -> MUST stay Lv.1 (not leapfrog to Lv.4!)
    const sid2 = db.command("local", "ia-c2", "create", null, {
      nodeId: "FIN-INFLATION",
      instantStart: true,
    }).id;
    db.command("local", "ia-d2", "diagnose", sid2, {
      text: "直觉选择 B",
      instantGuide: true,
    });
    const s2 = db.get("local", sid2);
    const c2 = s2.guide!.story!.checks;
    db.command("local", "ia-s2a", "story", sid2, {
      practiceId: s2.practiceId,
      step: 3,
      checkId: c2[0].id,
      choice: c2[0].recommended,
    });
    db.command("local", "ia-s2b", "story", sid2, {
      practiceId: s2.practiceId,
      step: 4,
      checkId: c2[1].id,
      choice: c2[1].recommended,
      collectLens: true,
    });
    const t2 = db.begin("local", sid2, "transfer", "ia-tr2", {});
    db.commit(
      "local",
      sid2,
      t2.token!,
      {
        transfer: {
          ...transfer,
          task: {
            ...transfer.task,
            title: "长期教育金通胀折算",
            context: "家长为新生儿预留了一笔十年后使用的海外本科留学预算。",
            material: "理财经理建议买入固定年息两厘的大额存单，但过去十年海外学费年均涨幅超过四厘。",
            question: "面对学费涨幅快于存款利率的情况，十年后这笔预算的真实支付能力会怎样变化？",
            operation: "compute real yield",
            representation: "education savings",
            criteria: crit,
          },
        },
        review,
        sourceIds: s2.guideSourceIds!,
      },
      stamp,
    );
    const passAtt = db.command("local", "ia-sub-pass", "submit", sid2, {
      taskId: db.get("local", sid2).task!.id,
      text: "名义利率低于通胀率时真实购买力缩水。",
      learnerProse: "名义利率低于通胀率时真实购买力缩水。",
    }).attemptId!;
    const evPass = db.begin("local", sid2, "evaluate", "ia-ev-pass", {
      attemptId: passAtt,
    });
    db.commit(
      "local",
      sid2,
      evPass.token!,
      {
        judgment: {
          criteria: crit.map((c) => ({
            id: c.id,
            status: "met",
            quote: "名义利率低于通胀率时真实购买力缩水。",
            feedback: "到位",
          })),
          expression: "清晰",
          nextAction: "继续",
        },
      },
      stamp,
    );
    const recallId = db.get("local", sid2).recalls[0].id;
    clock += RECALL_INTERVAL + 1000;
    const rSid = db.command("local", "ia-rc", "recall", sid2, { recallId }).id;
    const rt = db.begin("local", rSid, "transfer", "ia-rtr", {});
    db.commit(
      "local",
      rSid,
      rt.token!,
      {
        transfer: {
          ...transfer,
          task: {
            ...transfer.task,
            title: "养老金购买力隔日复验",
            outputForm: transferForm(
              db.get("local", rSid).guide?.practice.outputForm || "critique",
            ),
            context: "退休家庭持有大量零息活期现金以备未来十五年医疗与日常开支。",
            material: "即便账户账面数字一分未少，若医疗服务和护理价格年均走高四个百分点，十五年后实际可购买的服务量将大幅缩水。",
            question: "如何用名义利率与通胀率的关系，向家人解释现金账面不亏不等于生活水平不降？",
            operation: "evaluate inflation impact on pension",
            representation: "retirement budget",
            criteria: crit,
          },
        },
        review,
        sourceIds: s2.guideSourceIds!,
      },
      stamp,
    );
    const rAtt = db.command("local", "ia-rsub", "submit", rSid, {
      taskId: db.get("local", rSid).task!.id,
      text: "剔除通胀后实际利率为负，十年购买力下降。",
      learnerProse: "剔除通胀后实际利率为负，十年购买力下降。",
    }).attemptId!;
    const rEv = db.begin("local", rSid, "evaluate", "ia-rev", {
      attemptId: rAtt,
    });
    db.commit(
      "local",
      rSid,
      rEv.token!,
      {
        judgment: {
          criteria: crit.map((c) => ({
            id: c.id,
            status: "met",
            quote: "剔除通胀后实际利率为负，十年购买力下降。",
            feedback: "稳定复现",
          })),
          expression: "清晰",
          nextAction: "完成",
        },
      },
      stamp,
    );
    const progAfterOneRetained = deriveLearnerProgress(allNodes, db.list("local"), clock);
    assert.equal(progAfterOneRetained.levelProfile.retainedTotal, 1);
    assert.equal(progAfterOneRetained.levelProfile.verifiedTotal, 1);
    assert.equal(progAfterOneRetained.levelProfile.current, 1);
  } finally {
    db.close();
  }

  // IA-05: evaluateStructuredChoices NEVER fabricates "已主动排除该误区" for unchecked traps and labels recognition mode honestly
  const structuredEval = evaluateStructuredChoices(
    {
      title: "test",
      context: "ctx",
      material: "mat",
      question: "q",
      outputForm: "critique",
      representation: "rep",
      operation: "op",
      criteria: [
        { id: "c1", description: "d1", critical: true },
        { id: "c2", description: "d2", critical: true },
      ],
      reference: "ref",
      resourceNote: "note",
      stanceOptions: ["A", "B"],
      recommendedStance: "A",
      diagnosticOptions: [
        { id: "o1", text: "正确依据一", isTrap: false, why: "理由一" },
        { id: "o2", text: "混淆陷阱一", isTrap: true, why: "陷阱一" },
      ],
    },
    "A",
    ["o1"],
    false,
  );
  assert.equal(structuredEval.verdict, "pass");
  assert.equal(JSON.stringify(structuredEval).includes("已主动排除该误区"), false);
  assert.ok(structuredEval.expression.includes("结构化选项辨识"));

  // IA-06: FIN-APR-IRR omits mismatched Zhihu threads instead of forcing an unrelated question
  const aprNode = allNodes.find((n) => n.id === "FIN-APR-IRR")!;
  assert.equal(aprNode.zhihuHook, undefined);

  // IA-07: 0% installment fee calculates exact 0 fee & 0% IRR (never clamped up to 0.05%)
  const zeroIrr = simulateInstallmentIrr(0, 12, 12000);
  assert.equal(zeroIrr.nominalAnnualPct, 0);
  assert.equal(zeroIrr.effectiveAprPct, 0);
  assert.equal(zeroIrr.totalFee, 0);
  assert.equal(zeroIrr.totalFeeOn12k, 0);
  assert.equal(zeroIrr.monthlyPayment, 1000);
});

test("UG-01..UG-04: D-032 Option A recognized vs independent split, universal transfer storyContext & previousRejection, 12-node 0ms backup bank, and unified 4-stage glossary", async () => {
  const allNodes = getAllFinanceNodes();
  assert.equal(allNodes.length, 12);

  // UG-03: All 12 curated Finance nodes have editorial-clean backup transfers
  const banned = ["照妖镜", "排雷", "暴雷", "躺赢", "包子铺", "披萨", "！"];
  for (const node of allNodes) {
    assert.equal(hasBackupTransfer(node.id), true, `Missing backup transfer for ${node.id}`);
    const built = backupTransferForNode(
      node.id,
      [{ id: "c1", description: "d1", critical: true }],
      ["P-1"],
    );
    assert.ok(built);
    assert.ok((built.transfer.task.stanceOptions?.length || 0) >= 2);
    assert.ok((built.transfer.task.diagnosticOptions?.length || 0) >= 4);
    assert.ok(
      built.transfer.task.diagnosticOptions!.some((o) => o.isTrap) &&
        built.transfer.task.diagnosticOptions!.some((o) => !o.isTrap),
      `${node.id} backup must mix truth and trap options`,
    );
    const blob = JSON.stringify(built.transfer.task);
    for (const bad of banned) {
      assert.equal(blob.includes(bad), false, `Backup ${node.id} contains banned token: ${bad}`);
    }
  }
  assert.equal(hasBackupTransfer(null), false);
  assert.equal(hasBackupTransfer("UNKNOWN-NODE"), false);

  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  try {
    // UG-02: Universal transfer receives storyContext + previousRejection on explicit retry (with 0 hidden retries)
    const freeId = db.command("local", "ug-free-c", "create", null, {
      topic: "为什么周期股不能只看低市盈率？",
      preferences: { minutes: 10, depth: "practical" },
    }).id;
    const pLease = db.begin("local", freeId, "plan", "ug-free-p", {});
    db.commit(
      "local",
      freeId,
      pLease.token!,
      {
        plan: {
          ...plan,
          title: "周期股低市盈率陷阱",
          goal: "能区分周期高点盈利膨胀与低估值安全边际。",
        },
      },
      stamp,
    );
    db.command("local", "ug-free-d", "diagnose", freeId, {
      text: "PE 只有 4 倍应该很便宜吧",
    });
    const gLease = db.begin("local", freeId, "guide", "ug-free-g", {});
    db.commit(
      "local",
      freeId,
      gLease.token!,
      {
        guide: {
          ...guide,
          story: {
            analogyTitle: "高点盈利把分母撑大",
            analogyBody: "煤炭与航运在景气顶峰时利润暴涨，静态市盈率反而降到个位数。",
            analogyHighlights: [
              { label: "景气高点", value: "PE 4x", tone: "negative" },
              { label: "景气低谷", value: "PE 40x", tone: "positive" },
            ],
            mechanismTitle: "分母周期性回落",
            mechanismSummary: "市盈率等于市值除以当前盈利，当盈利处在周期顶部时倍数会失真。",
            contrastRows: [
              { label: "静态倍数", surface: "4 倍很便宜", reality: "分母正处历史极值" },
              { label: "买点判断", surface: "低 PE 抄底", reality: "先看常态化盈利与产能周期" },
            ],
            keyRule: "周期股高点低 PE 往往是盈利见顶信号。",
            caseWalkthrough: {
              title: "集装箱航运景气顶峰案例",
              context: "运价飙升期，多家班轮公司静态市盈率跌破 3 倍。",
              steps: [
                { tag: "景气冲顶", headline: "运价暴涨推高单年利润", detail: "分母扩张让静态市盈率看起来极低。" },
                { tag: "新船交付", headline: "行业扩产压低后续运价", detail: "新增运力上线后盈利快速回落。" },
                { tag: "倍数反弹", headline: "股价回调同时市盈率变高", detail: "低 PE 买在高点反而承受回撤。" },
              ],
              verdict: "看周期股要先核验当前盈利是否高于历史中枢。",
            },
            checks: [
              {
                id: "ug-chk-1",
                scenario: "某化纤厂因原料短缺单年利润翻三倍，市盈率降到 5 倍。",
                prompt: "这能直接证明它进入低估区间吗？",
                optionA: "能，5 倍已经低于全市场均值",
                optionB: "不能，需先判断盈利是否处于周期顶点",
                recommended: "B",
                feedbackA: "单年异常高盈利会把分母撑大，掩盖估值风险。",
                feedbackB: "先核验盈利持续性，才能避免买在盈利顶点。",
                takeaway: "先看盈利处在周期哪个位置，再看静态倍数。",
              },
              {
                id: "ug-chk-2",
                scenario: "行业全线亏损底部时，龙头公司市盈率升至 50 倍。",
                prompt: "此时高市盈率一定说明估值最贵吗？",
                optionA: "不一定，底部微利会把分母压得很小",
                optionB: "一定最贵，50 倍绝对不能看",
                recommended: "A",
                feedbackA: "底部微利让静态市盈率虚高，需改看市净率与产能出清。",
                feedbackB: "周期底部的静态高 PE 往往源自暂时微利而非高估。",
                takeaway: "周期底部更适合看市净率与现金流韧性。",
              },
            ],
            lens: {
              title: "周期盈利归一化标尺",
              corePrinciple: "用跨周期常态盈利替代单年高点利润，避免落入低 PE 陷阱。",
              trap: "把周期高点的低静态市盈率当成安全边际。",
              truth: "景气顶峰盈利扩张会人为压低市盈率分母。",
              checkpoints: ["核查盈利是否处于历史高位", "对照产能周期与市净率"],
            },
          },
        },
      },
      stamp,
    );
    const fs = db.get("local", freeId);
    db.command("local", "ug-st-1", "story", freeId, {
      practiceId: fs.practiceId,
      step: 3,
      checkId: "ug-chk-1",
      choice: "B",
    });
    db.command("local", "ug-st-2", "story", freeId, {
      practiceId: fs.practiceId,
      step: 4,
      checkId: "ug-chk-2",
      choice: "A",
      collectLens: true,
    });

    const capturedEnvelopes: Array<{ stage: string; envelope: Record<string, unknown> }> = [];
    let attemptNum = 0;
    const transferGen: Generator = async (stage, _schema, _instruction, envelope) => {
      capturedEnvelopes.push({ stage, envelope: envelope as Record<string, unknown> });
      if (stage === "transfer") {
        attemptNum++;
        return {
          value: {
            ...transfer,
            task: {
              ...transfer.task,
              title: attemptNum === 1 ? "重复题目" : "生猪养殖周期低市盈率辨析",
              question:
                attemptNum === 1
                  ? "为什么低 PE 很便宜？"
                  : "单凭猪价高点期的 4 倍静态市盈率判断养殖股最便宜，站得住脚吗？",
              operation: attemptNum === 1 ? "same op" : "critique hog cycle low-PE claim",
              representation: attemptNum === 1 ? "same rep" : "livestock cycle debate",
            },
          },
          stamp,
        };
      }
      // First explicit run: reviewer rejects as sameSolutionPattern; second explicit run: approves
      return {
        value:
          attemptNum === 1
            ? {
                ...review,
                isNewApplication: false,
                sameSolutionPattern: true,
              }
            : review,
        stamp,
      };
    };

    // First explicit transfer fails cleanly with 0 hidden automatic retries (only 2 calls: transfer + review_transfer)
    const firstTry = await learningAction(
      { action: "transfer", id: freeId, operationId: crypto.randomUUID(), input: {} },
      db,
      usage,
      env,
      transferGen,
    );
    assert.equal(capturedEnvelopes.length, 2);
    assert.equal(capturedEnvelopes[0].stage, "transfer");
    assert.equal(
      (capturedEnvelopes[0].envelope.storyContext as { caseTitle: string }).caseTitle,
      "集装箱航运景气顶峰案例",
    );
    assert.equal(capturedEnvelopes[0].envelope.previousRejection, null);
    assert.equal(capturedEnvelopes[1].stage, "review_transfer");
    assert.equal(
      (capturedEnvelopes[1].envelope.storyContext as { caseTitle: string }).caseTitle,
      "集装箱航运景气顶峰案例",
    );
    assert.ok(firstTry.message?.includes("迁移"));

    // Free topic Step-5 error state ALWAYS offers calm exit and NEVER shows curated backup button
    const freeErrHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", freeId)),
        run: async () => {},
        busy: false,
        onFinishToExplore: () => {},
      }),
    );
    assert.ok(freeErrHtml.includes("回看小测"));
    assert.equal(freeErrHtml.includes("继续深入"),false);
    assert.equal(freeErrHtml.includes("换用内置新题检验"), false);

    // Explicit second retry passes previousRejection into transfer envelope and succeeds!
    await learningAction(
      { action: "transfer", id: freeId, operationId: crypto.randomUUID(), input: {} },
      db,
      usage,
      env,
      transferGen,
    );
    assert.equal(capturedEnvelopes.length, 4);
    assert.ok(
      String(capturedEnvelopes[2].envelope.previousRejection || "").includes("迁移"),
    );
    assert.equal(db.get("local", freeId).stage, "independent");

    // UG-03 + UG-01: Curated node fallback_transfer runs in 0ms / 0 LLM calls -> 0-typing submit yields "recognized" (已辨识)
    let fallbackLlmCalls = 0;
    const neverGen: Generator = async () => {
      fallbackLlmCalls++;
      throw Error("Should not call LLM during curated backup transfer or structured grading");
    };
    const curId = db.command("local", "ug-cur-c", "create", null, {
      nodeId: "FIN-APR-IRR",
      instantStart: true,
    }).id;
    db.command("local", "ug-cur-d", "diagnose", curId, {
      text: "直觉选择 A",
      instantGuide: true,
    });
    const cs = db.get("local", curId);
    const curChecks = cs.guide!.story!.checks;
    db.command("local", "ug-cur-s1", "story", curId, {
      practiceId: cs.practiceId,
      step: 3,
      checkId: curChecks[0].id,
      choice: curChecks[0].recommended,
    });
    db.command("local", "ug-cur-s2", "story", curId, {
      practiceId: cs.practiceId,
      step: 4,
      checkId: curChecks[1].id,
      choice: curChecks[1].recommended,
      collectLens: true,
    });
    const fbRes = await learningAction(
      { action: "fallback_transfer", id: curId, operationId: crypto.randomUUID(), input: {} },
      db,
      usage,
      env,
      neverGen,
    );
    assert.equal(fallbackLlmCalls, 0);
    const afterFb = db.get("local", curId);
    assert.equal(afterFb.stage, "independent");
    assert.ok(afterFb.task?.integrityHash);
    assert.equal(afterFb.task?.model.model, "curated-backup-transfer");
    const pubFb = publicTask(afterFb.task!.data, true);
    assert.equal("recommendedStance" in pubFb, false);
    assert.ok(pubFb.diagnosticChoices.length >= 4);

    // Submit 0-typing correct choices on backup task -> recognized (已辨识), NOT Lv promotion
    const truthIds = afterFb.task!.data.diagnosticOptions!
      .filter((o) => !o.isTrap)
      .map((o) => o.id);
    const fbSub = await learningAction(
      {
        action: "submit",
        id: curId,
        operationId: crypto.randomUUID(),
        input: {
          taskId: afterFb.task!.id,
          text: afterFb.task!.data.recommendedStance!,
          stance: afterFb.task!.data.recommendedStance!,
          selectedOptionIds: truthIds,
        },
      },
      db,
      usage,
      env,
      neverGen,
    );
    await learningAction(
      {
        action: "evaluate",
        id: curId,
        operationId: crypto.randomUUID(),
        input: { attemptId: fbSub.result!.attemptId },
      },
      db,
      usage,
      env,
      neverGen,
    );
    assert.equal(fallbackLlmCalls, 0);
    assert.ok(fbRes.state);

    // UG-04: Unified 4-stage glossary & recognized status render consistently across Studio, Explore, Growth, JudgeTour
    const unifiedProg = deriveLearnerProgress(allNodes, db.list("local"), Date.now());
    assert.equal(
      unifiedProg.nodes.find((n) => n.id === "FIN-APR-IRR")?.status,
      "recognized",
    );
    assert.equal(unifiedProg.levelProfile.verifiedTotal, 0);

    const studioDoneHtml = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", curId)),
        progress: unifiedProg,
        run: async () => {},
        busy: false,
        onFinishToExplore: () => {},
        onOpenGrowth: () => {},
      }),
    );
    for (const term of ["直觉起步", "机制推演", "新题检验", "收官复盘", "已辨识", "延伸短文"]) {
      assert.ok(studioDoneHtml.includes(term), `Studio missing unified term: ${term}`);
    }

    const exploreHtml = renderToStaticMarkup(
      createElement(Explore, {
        run: async () => {},
        busy: false,
        configured: true,
        curriculum: getFinanceCatalog(),
        progress: unifiedProg,
      }),
    );
    assert.ok(exploreHtml.includes("已辨识"));
    assert.ok(exploreHtml.includes("先弄清眼前这件事"));

    const growthHtml = renderToStaticMarkup(
      createElement(Growth, {
        state: learningState(db, usage, env),
        run: async () => {},
        open: () => {},
        busy: false,
      }),
    );
    assert.ok(growthHtml.includes("已辨识"));
    assert.ok(growthHtml.includes("本课结论卡"));
    assert.ok(growthHtml.includes("延伸短文"));
    assert.ok(growthHtml.includes("未开始"));

    const judgeHtml = renderToStaticMarkup(
      createElement(JudgeTour, {
        nodes: allNodes,
        onLiveZhihuProbe: async () => undefined,
        onExitToExplore: () => {},
      }),
    );
    assert.ok(judgeHtml.includes("二 · 机制推演"));
    assert.ok(judgeHtml.includes("三 · 新题检验与评分"));
    assert.ok(judgeHtml.includes("本课结论卡"));
  } finally {
    db.close();
    usage.close();
  }
});

test("MS-01..MS-03: D-033 radical minimalist subtraction, zero spoilers, PBOC APR/EAR alignment, shuffled non-formulaic stances, and lived-in phenomena", () => {
  const allNodes = getAllFinanceNodes();

  // MS-01a: No mismatched Zhihu hooks on FIN-LEVERAGE / FIN-APR-IRR / FIN-EPS / FIN-FX-CARRY; 8 exact-match hooks preserved
  for (const noMismatch of ["FIN-LEVERAGE", "FIN-APR-IRR", "FIN-EPS", "FIN-FX-CARRY"]) {
    const node = allNodes.find((n) => n.id === noMismatch)!;
    assert.equal(node.zhihuHook, undefined, `Expected mismatched hook removed on ${noMismatch}`);
  }
  for (const matched of [
    "FIN-OWNERSHIP",
    "FIN-PROFIT",
    "FIN-PE",
    "FIN-INFLATION",
    "FIN-BOND-RATE",
    "FIN-DIVIDEND-TRAP",
    "FIN-INDEX-FEE",
    "FIN-DIVERSIFY",
  ]) {
    const node = allNodes.find((n) => n.id === matched)!;
    assert.ok(
      node.zhihuHook?.url.startsWith("https://www.zhihu.com/question/"),
      `Expected exact-match Zhihu hook preserved on ${matched}`,
    );
  }

  // MS-01b: FIN-LEVERAGE headline does not spoil "96" before user picks A/B
  const levNode = allNodes.find((n) => n.id === "FIN-LEVERAGE")!;
  assert.equal(levNode.hookHeadline?.includes("96"), false);

  // MS-01c: FIN-APR-IRR simulator and instant guide agree identically on 10.9% PBOC APR & 11.5% monthly-compound EAR
  const irr = simulateInstallmentIrr(0.5, 12, 12000);
  assert.equal(irr.effectiveAprPct, 10.9);
  assert.equal(irr.compoundEarPct, 11.5);
  const aprGuide = instantGuideForNode("FIN-APR-IRR", "直觉选择 A")!;
  assert.ok(JSON.stringify(aprGuide.guide).includes("10.9%"));
  assert.ok(JSON.stringify(aprGuide.guide).includes("11.5%"));

  // MS-01d: All 12 backup transfers drop mechanical "站不住：" opening and runtime interleaving distributes correct stance across positions
  const recommendedPositions = new Set<number>();
  for (const node of allNodes) {
    const bk = backupTransferForNode(
      node.id,
      [{ id: "c1", description: "d1", critical: true }],
      ["P-1"],
    )!;
    assert.equal(
      bk.transfer.task.recommendedStance?.startsWith("站不住："),
      false,
      `Backup ${node.id} still uses mechanical "站不住：" stance prefix`,
    );
    const shuffled = interleaveStanceOptions(bk.transfer.task.stanceOptions!);
    recommendedPositions.add(shuffled.indexOf(bk.transfer.task.recommendedStance!));
  }
  assert.ok(
    recommendedPositions.size >= 2,
    `Expected interleaved correct stances across multiple indices, got ${[...recommendedPositions].join(",")}`,
  );

  // MS-02: Zero textbook stems in instant-guides & backup-transfers; natural buildZhihuDraft uses questionTitle & personalSummary
  const textbookStems = [
    "某上市公司",
    "在这组数据下，哪条结论成立",
    "一位准备十年后退休的职场人",
    "某投资讨论帖里，一位发帖人",
  ];
  for (const node of allNodes) {
    const g = JSON.stringify(instantGuideForNode(node.id, "直觉选择 A")!.guide);
    const b = JSON.stringify(
      backupTransferForNode(node.id, [{ id: "c1", description: "d1", critical: true }], ["P-1"])!.transfer.task,
    );
    for (const stem of textbookStems) {
      assert.equal(g.includes(stem), false, `Found textbook stem "${stem}" in instant guide ${node.id}`);
      assert.equal(b.includes(stem), false, `Found textbook stem "${stem}" in backup transfer ${node.id}`);
    }
  }
  const humanDraft = buildZhihuDraft({
    questionTitle: "净利润较高，为何现金流却表现不佳？",
    stance: "账面利润和银行现金不是一回事",
    reasoning: "赊销先把收入和利润记在报表上，但现金要等客户回款。",
    personalSummary: "90 天账期下利润 +400 万但现金 -600 万",
  });
  assert.ok(humanDraft.includes("关于「净利润较高，为何现金流却表现不佳？」"));
  assert.ok(humanDraft.includes("90 天账期下利润 +400 万但现金 -600 万"));
  assert.equal(humanDraft.includes("先补一个原帖讨论里容易省略的前提"), false);
  assert.equal(humanDraft.includes("核心判断："), false);

  // MS-03: Minimalist AssessmentResult omits artificial percentage dial and surfaces honest ratio
  const ratioHtml = renderToStaticMarkup(
    createElement(AssessmentResult, {
      quantized: scoreAssessment(
        {
          verdict: "pass",
          eligible: false,
          criteria: [
            { id: "c1", description: "d1", critical: true, status: "met", quote: "q1", feedback: "f1" },
            { id: "c2", description: "d2", critical: true, status: "met", quote: "q2", feedback: "f2" },
          ],
        },
        { assisted: false },
      ),
      eligible: false,
      recognized: true,
    }),
  );
  assert.ok(ratioHtml.includes("2/2"));
  assert.ok(ratioHtml.includes("已辨识"));
  assert.equal(ratioHtml.includes("85%"), false);
  assert.equal(ratioHtml.includes("score-bar"), false);
});

test("MS-05: Browser walkthrough defects (W-1..W-4) and visual/copy polish (P-1..P-6) stay fixed", async () => {
  // W-1: buildZhihuDraft never duplicates stance when reasoning starts with stance (with or without questionTitle)
  const noTitleDraft = buildZhihuDraft({
    stance: "统一年化后，设备商成本更高",
    reasoning: "统一年化后，设备商成本更高\n\n逐月还本使平均占用本金约 13 万",
    personalSummary: "本金 24,000 元分 12 期、月费率 0.6% → 真实年化 APR 13%",
  });
  assert.equal(
    noTitleDraft.split("统一年化后，设备商成本更高").length - 1,
    1,
    `Expected stance once in draft, got:\n${noTitleDraft}`,
  );
  assert.ok(noTitleDraft.includes("逐月还本使平均占用本金约 13 万"));

  // W-2: Growth renders honest met/total ratio (not XX 分) and uses "回复草稿" when session has no Zhihu question
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { ...process.env, OPENAI_API_KEY: "test-key" };
  const neverGen = async () => {
    throw new Error("should not call LLM for structured deterministic eval");
  };
  try {
    const created = db.command("local", "w2-create", "create", null, {
      nodeId: "FIN-APR-IRR",
      instantStart: true,
    });
    db.command("local", "w2-diag", "diagnose", created.id, {
      text: "直觉选择 A：0.5% × 12 = 6%",
      instantGuide: true,
    });
    const afterDiag = db.get("local", created.id);
    const checks = afterDiag.guide!.story!.checks;
    for (let i = 0; i < checks.length; i++) {
      db.command("local", `w2-chk-${i}`, "story", created.id, {
        practiceId: afterDiag.practiceId,
        step: 3,
        checkId: checks[i].id,
        choice: "A",
      });
    }
    db.command("local", "w2-fallback", "fallback_transfer", created.id, {});
    const taskSnap = db.get("local", created.id).task!;
    const wrongStance = taskSnap.data.stanceOptions!.find(
      (s) => s !== taskSnap.data.recommendedStance,
    )!;
    const oneChoice = taskSnap.data.diagnosticOptions![0]!;
    const subRes = await learningAction(
      {
        action: "submit",
        id: created.id,
        operationId: "w2-submit",
        input: {
          taskId: taskSnap.id,
          text: `${wrongStance}\n\n${oneChoice.text}`,
          stance: wrongStance,
          selectedOptionIds: [oneChoice.id],
          selectedCheckpoints: [oneChoice.text],
          learnerProse: "",
        },
      },
      db,
      usage,
      env,
      neverGen,
    );
    await learningAction(
      {
        action: "evaluate",
        id: created.id,
        operationId: "w2-eval",
        input: { attemptId: subRes.result!.attemptId },
      },
      db,
      usage,
      env,
      neverGen,
    );
    const attemptId = db.get("local", created.id).attempts.at(-1)!.id;
    const contribRes = await learningAction(
      {
        action: "contribution",
        id: created.id,
        operationId: "w2-contrib",
        input: { attemptId, text: "测试回复草稿保存" },
      },
      db,
      usage,
      env,
      neverGen,
    );
    // W-3: Failed structured nextAction points upward to .diff-grid (above .result-next-tip)
    const nextAction = db.get("local", created.id).attempts.at(-1)!.assessment!.nextAction;
    assert.ok(nextAction.includes("上方红色差异项"), `Expected 上方红色差异项, got ${nextAction}`);
    assert.equal(nextAction.includes("下方红色差异项"), false);

    const state = contribRes.state!;
    const trail = state.progress!.cognitiveTrails[0]!;
    assert.ok(typeof trail.verification?.metCount === "number");
    assert.ok((trail.verification?.totalCount || 0) >= 3);

    const growthHtml = renderToStaticMarkup(
      createElement(Growth, {
        state,
        run: async () => {},
        open: () => {},
        busy: false,
      }),
    );
    assert.ok(
      growthHtml.includes(
        `${trail.verification!.metCount}/${trail.verification!.totalCount} 要点`,
      ),
    );
    assert.equal(growthHtml.includes(`${trail.verification!.score} 分`), false);
    assert.ok(growthHtml.includes("回复草稿"));
    assert.equal(growthHtml.includes("<strong>知乎草稿</strong>"), false);
  } finally {
    db.close();
    usage.close();
  }

  // P-1: Explore omits asymmetrical "关联：" prerequisite subtitle on minimal cards
  const exploreHtml = renderToStaticMarkup(
    createElement(Explore, {
      run: async () => {},
      busy: false,
      configured: true,
      curriculum: getFinanceCatalog(),
      progress: deriveLearnerProgress(getAllFinanceNodes(), [], Date.now()),
      onLiveZhihuProbe: async () => undefined,
    }),
  );
  assert.equal(exploreHtml.includes("关联："), false);

  // P-3 & P-4: No duplicated "判断准确。" prefix in Step 4 feedback strings; accurate APR/EAR wording on FIN-APR-IRR lens
  for (const node of getAllFinanceNodes()) {
    const g = instantGuideForNode(node.id, "直觉选择 A")!;
    for (const chk of g.guide.story!.checks) {
      assert.equal(chk.feedbackA.startsWith("判断准确。"), false, `Duplicate prefix on ${node.id}/${chk.id}/A`);
      assert.equal(chk.feedbackB.startsWith("判断准确。"), false, `Duplicate prefix on ${node.id}/${chk.id}/B`);
    }
  }
  const aprLens = instantGuideForNode("FIN-APR-IRR", "直觉选择 A")!.guide.story!.lens;
  assert.equal(JSON.stringify(aprLens).includes("有效年化复利（IRR/APR）"), false);
  assert.ok(JSON.stringify(aprLens).includes("真实年化利率（APR/EAR）"));

  // P-6: Judge Tour Act 3 preset labels align with honest met/total ratio (no % / 0 分)
  for (const preset of Object.values(JUDGE_LEV_GRADING_PRESETS)) {
    assert.ok(preset.label.includes("要点"), `Expected 要点 in preset label: ${preset.label}`);
    assert.equal(preset.label.includes("%"), false, `Unexpected % in preset label: ${preset.label}`);
    assert.equal(preset.label.includes("0 分"), false, `Unexpected 0 分 in preset label: ${preset.label}`);
  }
  assert.equal(JUDGE_LEV_XRAY_SOURCES[0].whyLocalCanonical.includes("净值只剩 96"), false);
});

test("PS-01..PS-03: D-034 FIN-PROFIT Studio Practice Space sandbox math, honest 4-line cognitive diary, and 3 tightenings", async () => {
  // PS-01: Continuous slider invariance (+400万 profit vs -600..+400万 cash) & mirror counter-examples
  for (const collected of [0, 300, 600, 1000]) {
    const st = simulateProfitSandbox(collected, "credit_90d");
    assert.equal(st.accrualProfitWan, 400);
    assert.equal(st.netCashFlowWan, collected - 600);
    assert.equal(st.receivablesWan, 1000 - collected);
  }
  const defaulted = simulateProfitSandbox(0, "default_200");
  assert.equal(defaulted.badDebtWriteoffWan, 800);
  assert.equal(defaulted.accrualProfitWan, -400);
  assert.equal(defaulted.netCashFlowWan, -400);

  const prepay = simulateProfitSandbox(0, "prepay_500");
  assert.equal(prepay.revenueWan, 0);
  assert.equal(prepay.accrualProfitWan, 0);
  assert.equal(prepay.netCashFlowWan, 300);
  assert.equal(prepay.prepaymentLiabilityWan, 500);
  assert.ok(profitSandboxSummary(prepay).includes("+300 万"));

  // PS-02 & PS-03: Full FIN-PROFIT vertical-slice lifecycle & strict anti-flattery Cognitive Diary
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { ...process.env, OPENAI_API_KEY: "test-key" };
  const neverGen = async () => {
    throw new Error("should not call LLM during deterministic slice test");
  };
  try {
    const created = db.command("local", "ps-create", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    });

    // Beat 1 (diagnostic): no course progress strip, no mode buttons, no premature Zhihu spoiler
    const beat1Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", created.id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(beat1Html.includes("为什么一家公司赚了钱，却可能发不出工资？"));
    assert.ok(beat1Html.includes("1,000 万"));
    assert.ok(beat1Html.includes("600 万"));
    assert.ok(beat1Html.includes("90 天"));
    assert.equal(beat1Html.includes("直觉起步"), false);
    assert.equal(beat1Html.includes("参考与原帖"), false);
    assert.equal(beat1Html.includes("看看知乎怎么吵"), false);
    assert.equal(beat1Html.includes("导师模式"), false);

    // Beat 2 (practice): central slider sandbox, working judgment, quiet Become catalyst, lazy Zhihu unlocked
    db.command("local", "ps-diag", "diagnose", created.id, {
      text: "账上赚了 400 万，应该够发工资吧",
      instantGuide: true,
    });
    const afterDiag = db.get("local", created.id);
    const earlyDiary = buildCognitiveDiary(afterDiag);
    assert.equal(earlyDiary.steps[0].text, "账上赚了 400 万，应该够发工资吧");
    assert.equal(earlyDiary.steps[1].status, "pending"); // never copies textbook lens.corePrinciple!
    assert.equal(earlyDiary.steps[2].status, "pending");
    assert.equal(earlyDiary.steps[3].status, "pending");

    const beat2Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(afterDiag),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(beat2Html.includes("profit-collected-slider"));
    assert.ok(beat2Html.includes("本笔业务简化利润"));
    assert.ok(beat2Html.includes("该笔业务累计净现金流"));
    assert.ok(beat2Html.includes("给我一点提示"));
    assert.ok(beat2Html.includes("我想试个反例"));
    assert.ok(beat2Html.includes("拿判断去审知乎高赞"));
    assert.ok(beat2Html.includes("保存这一版判断"));
    assert.equal(beat2Html.includes("继续深入"),false);
    assert.equal(beat2Html.includes("1. 现象"), false);
    assert.equal(beat2Html.includes("5. 本课结论卡"), false);

    // Direct Challenge transition without mandatory AI chat (skipCoach workflow):
    db.command("local", "ps-practice-turn", "practice", created.id, {
      practiceId: afterDiag.practiceId,
      text: "当前推演：90 天账期订单\n\n我的初步判断：利润按发货确认，但现金要等客户回款，所以账面 +400 万时现金缺 600 万。",
    });
    db.command("local", "ps-fallback", "fallback_transfer", created.id, {});

    // Beat 3 (independent): withdraws sandbox & conclusion card, retains neutral calculator tool
    const beat3Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", created.id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(beat3Html.includes("独立检验"));
    assert.ok(beat3Html.includes("中性计算草稿"));
    assert.equal(beat3Html.includes("查看本课结论卡"), false);
    assert.equal(beat3Html.includes("profit-collected-slider"), false);

    // Submit wrong structured pick -> honest gap diary (allows not having mastered!)
    const taskSnap = db.get("local", created.id).task!;
    const wrongStance = taskSnap.data.stanceOptions!.find(
      (s) => s !== taskSnap.data.recommendedStance,
    )!;
    const trapChoice =
      taskSnap.data.diagnosticOptions!.find((o) => o.isTrap) ||
      taskSnap.data.diagnosticOptions![0]!;
    const subFail = await learningAction(
      {
        action: "submit",
        id: created.id,
        operationId: "ps-sub-fail",
        input: {
          taskId: taskSnap.id,
          text: `${wrongStance}\n\n${trapChoice.text}`,
          stance: wrongStance,
          selectedOptionIds: [trapChoice.id],
          selectedCheckpoints: [trapChoice.text],
          learnerProse: "",
        },
      },
      db,
      usage,
      env,
      neverGen,
    );
    await learningAction(
      {
        action: "evaluate",
        id: created.id,
        operationId: "ps-eval-fail",
        input: { attemptId: subFail.result!.attemptId },
      },
      db,
      usage,
      env,
      neverGen,
    );
    const failedSession = db.get("local", created.id);
    const failedDiary = buildCognitiveDiary(failedSession);
    assert.equal(failedDiary.steps[1].status, "observed");
    assert.ok(failedDiary.steps[1].text.startsWith("利润按发货确认"));
    assert.equal(failedDiary.steps[1].text.includes("我的初步判断："), false);
    assert.equal(failedDiary.steps[2].status, "gap");
    assert.ok(failedDiary.steps[2].text.includes("尚未完全证成"));
    assert.equal(failedDiary.steps[3].status, "pending");

    // Beat 4 (complete): renders honest 4-line diary + organic curiosity bridge
    const beat4Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(failedSession),
        run: async () => {},
        busy: false,
        onStartNode: () => {},
      }),
    );
    assert.ok(beat4Html.includes("我的认知演变"));
    assert.ok(beat4Html.includes("最初的我"));
    assert.ok(beat4Html.includes("我发现了什么"));
    assert.ok(beat4Html.includes("我现在能做到"));
    assert.ok(beat4Html.includes("后来再次用到"));
    assert.ok(beat4Html.includes("顺着知识脉络，继续弄懂下一条知乎真问题"));
    assert.equal(beat4Html.includes("本轮收官 · 学习路线图位置"), false);

    // Diary verified & retained states remain strictly earned
    const mockVerified = buildCognitiveDiary({
      ...failedSession,
      attempts: [
        {
          ...failedSession.attempts[0]!,
          learnerProse: "看一家公司盈利质量必须同时对照利润表与经营活动现金流。",
          assessment: {
            ...failedSession.attempts[0]!.assessment!,
            verdict: "pass",
            eligible: true,
          },
        },
      ],
      evidence: [{ kind: "Retained" }],
      needsConsolidation: false,
    });
    assert.equal(mockVerified.steps[2].status, "verified");
    assert.ok(mockVerified.steps[2].text.includes("经营活动现金流"));
    assert.equal(mockVerified.steps[3].status, "verified");
  } finally {
    db.close();
    usage.close();
  }
});

test("PS-04..PS-06: D-035 unified Living Artifact spine, real starting path divergence, cross-session diary, Path-B-first Challenge, and in-place green/red review with inline 'why?' inquiry", async () => {
  // PS-05a: Deterministic intuition posture classification
  assert.equal(
    detectProfitIntuitionPosture("账上赚了 400 万，发工资应该不难吧"),
    "cash_blind",
  );
  assert.equal(
    detectProfitIntuitionPosture("账面利润多了 400 万，但现金已经先少了 600 万"),
    "lag_aware",
  );
  assert.equal(detectProfitIntuitionPosture("先让我动手试一下"), "open");

  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { ...process.env, OPENAI_API_KEY: "test-key" };
  const neverGen = async () => {
    throw new Error("should not call LLM during deterministic test");
  };
  try {
    // PS-05b: Experienced / lag-aware learner genuinely takes a DIFFERENT Beat 2 path (skips basic 0-collection slider!)
    const expCreated = db.command("local", "ps4-exp-c", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    });
    db.command("local", "ps4-exp-d", "diagnose", expCreated.id, {
      text: "账面利润多了 400 万，但现金已经先少了 600 万",
      instantGuide: true,
    });
    // Untouched FIN-PROFIT Practice Space session must NOT prematurely claim "guided" purely from hidden s.guide
    const progUntouched = deriveLearnerProgress(
      getAllFinanceNodes(),
      db.list("local"),
    );
    assert.equal(
      progUntouched.nodes.find((n) => n.id === "FIN-PROFIT")!.status,
      "unseen",
    );

    const lagAwareBeat2 = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", expCreated.id)),
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(lagAwareBeat2.includes("反例：客户违约仅回款 200 万"));
    assert.ok(lagAwareBeat2.includes("现实讨论场"));
    assert.equal(lagAwareBeat2.includes("profit-collected-slider"), false);

    // PS-04a: Living Artifact (judgmentHistory + exploredModes) survives transfer clearing s.draft!
    db.command("local", "ps4-rec-1", "record_judgment", expCreated.id, {
      text: "面对违约反例后，我意识到应收账款还存在坏账风险，拍板前必须核查账龄、坏账准备和现有银行现金。",
      stageLabel: "面对坏账反例后",
      exploredMode: "default_200",
    });
    const progEngaged = deriveLearnerProgress(
      getAllFinanceNodes(),
      db.list("local"),
    );
    assert.equal(
      progEngaged.nodes.find((n) => n.id === "FIN-PROFIT")!.status,
      "guided",
    );

    // Trigger transfer (which clears s.draft = "") and verify judgmentHistory survives cleanly!
    db.command("local", "ps4-fb", "fallback_transfer", expCreated.id, {});
    const inChallenge = db.get("local", expCreated.id);
    assert.equal(inChallenge.stage, "independent");
    assert.equal(inChallenge.draft, "");
    assert.equal(inChallenge.judgmentHistory?.length, 2);
    assert.ok(
      inChallenge.judgmentHistory![1]!.text.includes("坏账准备和现有银行现金"),
    );
    assert.deepEqual(inChallenge.exploredModes, ["default_200"]);

    // Anti-cheat check: publicSession hides judgmentHistory during stage === "independent"
    const pubInd = publicSession(inChallenge);
    assert.deepEqual(pubInd.judgmentHistory, []);

    // PS-06a: Beat 3 renders Path-B-first (direct prose area + collapsed Path A scaffold)
    const beat3PathB = renderToStaticMarkup(
      createElement(Studio, {
        session: pubInd,
        run: async () => {},
        busy: false,
      }),
    );
    assert.ok(beat3PathB.includes("用你自己的话写出判断与核验项"));
    assert.ok(beat3PathB.includes("暂时没头绪？展开几个争议观点帮我找切入点"));
    assert.ok(beat3PathB.includes("中性计算草稿"));

    // Submit structured choice picking 1 trap -> verify in-place green/red review & "我不理解，为什么？"
    const taskSnap = inChallenge.task!;
    const wrongStance = taskSnap.data.stanceOptions!.find(
      (st) => st !== taskSnap.data.recommendedStance,
    )!;
    const trapOpt = taskSnap.data.diagnosticOptions!.find((o) => o.isTrap)!;
    const truthOpt = taskSnap.data.diagnosticOptions!.find((o) => !o.isTrap)!;
    const subRes = await learningAction(
      {
        action: "submit",
        id: expCreated.id,
        operationId: "ps4-sub",
        input: {
          taskId: taskSnap.id,
          text: `${wrongStance}\n\n${trapOpt.text}；${truthOpt.text}`,
          stance: wrongStance,
          selectedOptionIds: [trapOpt.id, truthOpt.id],
          selectedCheckpoints: [trapOpt.text, truthOpt.text],
          learnerProse: "",
        },
      },
      db,
      usage,
      env,
      neverGen,
    );
    await learningAction(
      {
        action: "evaluate",
        id: expCreated.id,
        operationId: "ps4-eval",
        input: { attemptId: subRes.result!.attemptId },
      },
      db,
      usage,
      env,
      neverGen,
    );

    const completed = db.get("local", expCreated.id);
    const pubComplete = publicSession(completed);
    // judgmentHistory survived transfer and surfaces in Cognitive Diary line 2!
    const diaryAfter = buildCognitiveDiary(pubComplete, [pubComplete]);
    assert.ok(diaryAfter.steps[1].text.includes("坏账准备和现有银行现金"));

    // PS-06b: In-place green/red option review renders exact options & "我不理解，为什么？" (no jumping score-dial!)
    const beat4Html = renderToStaticMarkup(
      createElement(Studio, {
        session: pubComplete,
        allSessions: [pubComplete],
        run: async () => {},
        busy: false,
        onSideQuestion: async () => ({
          sideAnswer: {
            question: "why",
            answer: "具体数字反例",
            takeaway: "核心提醒",
          },
        }),
      }),
    );
    assert.ok(beat4Html.includes("原选项逐条对照"));
    assert.ok(beat4Html.includes("已选 · 站得住"));
    assert.ok(beat4Html.includes("已选 · 混淆项"));
    assert.ok(beat4Html.includes("漏看了这条关键依据"));
    assert.ok(beat4Html.includes("我不理解，为什么？"));
    assert.ok(beat4Html.includes("查看完整判断轨迹"));
    assert.equal(beat4Html.includes("score-ratio-dial"), false);

    // PS-06c: Post-assessment side_question ("review_inquiry") succeeds on complete stage without mutating frozen attempt
    let inquiryCalls = 0;
    const inquiryGen: Generator = async () => {
      inquiryCalls++;
      return {
        value: {
          answer: "假如应收账款 1,000 万三个月后才到账，明天发工资能用它付吗？",
          takeaway: "应收账款不是现钱，必须核查账龄与坏账风险。",
        },
        stamp: {
          model: "test-model",
          effort: "low",
          promptVersion: "v-test",
          at: Date.now(),
        },
      };
    };
    const inqRes = await learningAction(
      {
        action: "side_question",
        id: expCreated.id,
        operationId: "ps4-why",
        input: {
          question: "为什么这条混淆项不对？",
          stepKind: "review_inquiry",
        },
      },
      db,
      usage,
      env,
      inquiryGen,
    );
    assert.equal(inquiryCalls, 1);
    assert.ok(inqRes.sideAnswer?.answer.includes("1,000 万"));
    assert.equal(db.get("local", expCreated.id).attempts[0]!.assessment!.verdict, "needs_work");

    // PS-04b: Cross-session buildCognitiveDiary detects Retained evidence on child recall session!
    const crossDiary = buildCognitiveDiary(pubComplete, [
      pubComplete,
      {
        id: "child-recall-1",
        parentId: pubComplete.id,
        evidence: [{ kind: "Retained" }],
        needsConsolidation: false,
      },
    ]);
    assert.equal(crossDiary.steps[3].status, "verified");
    assert.ok(crossDiary.steps[3].text.includes("24 小时"));
  } finally {
    db.close();
    usage.close();
  }
});


test("TAX-06..TAX-09: D-036 v1.1 negation fix, 3-statement balance, scaffoldOpened isolation, transferOrigin alignment, typed taxonomy & Zhihu-first Explore", async () => {
  // 1. P0 Audit Fix #2: detectProfitIntuitionPosture guards negation prefixes ("不够发" must NOT match "够发")
  assert.equal(
    detectProfitIntuitionPosture("客户还没回款，公司现金不够发工资"),
    "lag_aware",
  );
  assert.equal(
    detectProfitIntuitionPosture("账上虽然有盈利，但现在手头现金不够发薪水"),
    "lag_aware",
  );
  assert.equal(
    detectProfitIntuitionPosture("账上已经赚了 400 万，发工资够发没问题"),
    "cash_blind",
  );

  // 2. P1 Live 3-Statement Incremental Delta strictly satisfies accounting identity across all modes & slider values
  for (const c of [0, 350, 600, 1000]) {
    const s = simulateProfitSandbox(c, "credit_90d");
    assert.equal(s.threeStatements.incomeStatementDeltaWan, 400);
    assert.equal(s.threeStatements.cashFlowDeltaWan, c - 600);
    assert.equal(s.threeStatements.receivablesDeltaWan, 1000 - c);
    assert.equal(
      s.threeStatements.assetsNetDeltaWan,
      s.threeStatements.liabilitiesAndEquityDeltaWan,
      `Accounting equation must balance at collected=${c}`,
    );
  }
  for (const mode of ["default_200", "prepay_500"] as const) {
    const s = simulateProfitSandbox(0, mode);
    assert.equal(
      s.threeStatements.assetsNetDeltaWan,
      s.threeStatements.liabilitiesAndEquityDeltaWan,
      `Accounting equation must balance in mode=${mode}`,
    );
  }

  // 3. P0 Taxonomy Graph & Zhihu Bidirectional Mapping integrity
  assert.equal(FINANCE_PILLARS.length, 4);
  const allRuntimeNodeIds = getAllFinanceNodes().map((n) => n.id);
  for (const nid of allRuntimeNodeIds) {
    const mod = getModuleTaxonomy(nid);
    assert.ok(mod, `Active runtime node ${nid} must map in taxonomy.ts`);
    assert.equal(mod.status, "active");
    assert.ok(formatKnowledgeCoordinate(nid)?.includes("·"));
  }
  const plannedCount = FINANCE_TAXONOMY_MODULES.filter(
    (m) => m.status !== "active",
  ).length;
  assert.ok(plannedCount >= 4);
  const profitMod = getModuleTaxonomy("FIN-PROFIT")!;
  assert.ok(profitMod.relations.some((r) => r.type === "extension"));
  assert.ok(profitMod.relations.some((r) => r.type === "application"));
  assert.ok(!profitMod.relations.some((r) => r.type === "prerequisite" && r.targetId === "FIN-OWNERSHIP"));
  assert.ok(getModuleTaxonomy("FIN-BALANCE-WC")!.relations.some(r => r.type === "prerequisite" && r.targetId === "FIN-PROFIT"));
  assert.equal(
    matchZhihuUrlToModule(
      "https://www.zhihu.com/question/1920461239680739034",
    )?.module.id,
    "FIN-PROFIT",
  );

  // 4. P0 Audit Fix #1 (scaffoldOpened evidence isolation) + Fix #4 (transferOrigin alignment) + Fix #3 (userObjection forwarding)
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { ...process.env, OPENAI_API_KEY: "test-key" };
  try {
    const created = db.command("local", "tax-create", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    });
    db.command("local", "tax-diag", "diagnose", created.id, {
      text: "客户还没回款，公司现金不够发工资",
      instantGuide: true,
    });
    db.command("local", "tax-rec", "record_judgment", created.id, {
      text: "需要同时看三张报表：利润表 +400 万不代表现金流为正，还要查应收账款账龄。",
      stageLabel: "面对坏账反例后",
      exploredMode: "default_200",
    });

    // Audit Fix #4: transferOrigin returns real Practice Space Friday-payroll task (not legacy hidden guide.practice)
    const origin = db.transferOrigin("local", db.get("local", created.id))!;
    assert.ok(origin.title.includes("周五发薪"));
    assert.ok(origin.material.includes("default_200"));

    // Move to Beat 3 via curated backup transfer
    db.command("local", "tax-bk", "fallback_transfer", created.id, {});
    const taskId = db.get("local", created.id).task!.id;
    const taskData = db.get("local", created.id).task!.data;

    // Submit Path B prose AFTER opening Path A scaffold (scaffoldOpened: true) -> must NOT earn Independent evidence!
    const userProse =
      "利润确认按权责发生制计算，并不等于经营活动现金已经到账；判断偿付能力必须核查现金流量表与期末可用现金余额。";
    const sub = db.command("local", "tax-sub-scaf", "submit", created.id, {
      taskId,
      text: userProse,
      learnerProse: userProse,
      scaffoldOpened: true,
    });
    const evalGen: Generator = async () => ({
      value: {
        criteria: taskData.criteria.map((c) => ({
          id: c.id,
          status: "met",
          quote: userProse.slice(0, 18),
          feedback: "准确指出了利润确认与现金收付的差异。",
        })),
        expression: "表述清晰。",
        nextAction: "换一道新情境纯独立验证。",
      },
      stamp: {
        model: "test-model",
        effort: "medium",
        promptVersion: "v-test",
        at: Date.now(),
      },
    });
    await learningAction(
      {
        action: "evaluate",
        id: created.id,
        operationId: "tax-eval-scaf",
        input: { attemptId: sub.attemptId },
      },
      db,
      usage,
      env,
      evalGen,
    );
    const settled = db.get("local", created.id);
    const attempt = settled.attempts[0]!;
    assert.equal(attempt.scaffoldOpened, true);
    assert.equal(attempt.assessment!.verdict, "pass");
    assert.equal(
      attempt.assessment!.eligible,
      false,
      "Opening Path A scaffold before writing prose must NOT grant unassisted Independent eligibility",
    );
    assert.equal(settled.evidence.length, 0);
    assert.equal(settled.recalls.length, 0);

    // Honest diary + Beat 4 SSR reflect "参考观点后完成", separate Canonical Knowledge Card, and typed Zhihu migration!
    const pubSettled = publicSession(settled);
    const diary = buildCognitiveDiary(pubSettled);
    assert.equal(diary.steps[2].status, "partial");
    assert.ok(diary.steps[2].text.includes("参考观点后完成"));

    const beat4Html = renderToStaticMarkup(
      createElement(Studio, {
        session: pubSettled,
        allSessions: [pubSettled],
        run: async () => {},
        busy: false,
        configured: true,
        onSideQuestion: async () => ({}),
      }),
    );
    assert.ok(beat4Html.includes("参考观点后完成"));
    assert.ok(beat4Html.includes("换一道未曝光的新情境，纯独立验证"));
    assert.ok(beat4Html.includes("我的认知演变 · 个人观察记录"));
    assert.ok(beat4Html.includes("规范知识参考 · 权责发生制与现金流量表口径"));
    assert.ok(beat4Html.includes("企业会计准则第 31 号——现金流量表"));
    assert.ok(beat4Html.includes("原理延伸"));
    assert.ok(beat4Html.includes("跨场景应用"));
    assert.ok(beat4Html.includes("已开放应收与存货练习"));

    // Audit Fix #3: side_question forwards learner's own userObjection to model envelope without mutating verdict
    let capturedEnvelope: Record<string, unknown> | null = null;
    const rebuttalGen: Generator = async (_op, _schema, _inst, input) => {
      capturedEnvelope = input as Record<string, unknown>;
      return {
        value: {
          answer: "如果仅看你提到的单月高毛利，假设 100 万货款半年后才收，周五发 40 万工资照样会断流。",
          takeaway: "高毛利解决盈利问题，不能替代短期现金余额核查。",
        },
        stamp: {
          model: "test-model",
          effort: "low",
          promptVersion: "v-test",
          at: Date.now(),
        },
      };
    };
    await learningAction(
      {
        action: "side_question",
        id: created.id,
        operationId: "tax-rebuttal",
        input: {
          question: "我对这条判定有异议，毛利率高难道不算安全垫吗？",
          stepKind: "review_inquiry",
          userObjection: "毛利率高说明生意赚钱，银行也更愿意放贷，为什么判我有偏差？",
        },
      },
      db,
      usage,
      env,
      rebuttalGen,
    );
    assert.equal(
      (capturedEnvelope as Record<string, unknown> | null)?.userObjection,
      "毛利率高说明生意赚钱，银行也更愿意放贷，为什么判我有偏差？",
    );

    // P1 SSR checks: Zhihu-first Explore + Beat 2 live 3-Statement Delta & on-demand Theory toggle
    const exploreHtml = renderToStaticMarkup(
      createElement(Explore, {
        run: async () => {},
        busy: false,
        configured: true,
        curriculum: getFinanceCatalog(),
        progress: deriveLearnerProgress(getAllFinanceNodes(), db.list("local")),
      }),
    );
    assert.ok(exploreHtml.includes("先弄清眼前这件事"));
    assert.ok(exploreHtml.includes("查看知识脉络"));
    assert.ok(exploreHtml.includes("01 企业与财务"));
    assert.ok(exploreHtml.includes("知乎原帖"));

    const created2 = db.command("local", "tax-create-2", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    });
    db.command("local", "tax-diag-2", "diagnose", created2.id, {
      text: "账上赚了 400 万，发工资应该没问题",
      instantGuide: true,
    });
    const beat2Html = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("local", created2.id)),
        run: async () => {},
        busy: false,
        configured: true,
      }),
    );
    assert.ok(beat2Html.includes("同一笔交易如何同时影响三张财务报表"));
    assert.ok(beat2Html.includes("理论 · 权责发生制与准则定义"));
    assert.ok(beat2Html.includes("应收账款"));
    assert.ok(beat2Html.includes("所有者权益"));
  } finally {
    db.close();
    usage.close();
  }
});

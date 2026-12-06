import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction, learningState } from "../src/server/learning-app";
import { publicSession, type ModelStamp } from "../src/domain/general";
import { assertContinuationDelta } from "../src/domain/learning-delta";
import Studio from "../app/components/Studio";
import ConceptGraph, { conceptMasteryTier } from "../app/components/ConceptGraph";

const stamp: ModelStamp = {
  model: "fixture",
  effort: "low",
  promptVersion: "fixture",
  at: 1000,
};

function makeGeneratedPlan(idx: number, followUp: string, pace: "focused" | "full" = "focused") {
  return {
    title: `第${idx}轮深挖：${followUp.slice(0, 12)}`,
    goal: `针对「${followUp}」建立第 ${idx} 层新判断`,
    why: `承接上一轮，推进到第 ${idx} 层新角度`,
    minutes: 6,
    diagnosticQuestion: `关于「${followUp}」，你先怎么看？`,
    diagnosticChoice: {
      scenario: `第 ${idx} 轮新场景：围绕「${followUp}」的真实财务决策。`,
      prompt: "你会优先核对哪一项？",
      optionA: `先看第 ${idx} 层账务影响`,
      optionB: `先看第 ${idx} 层现金约束`,
    },
    learningDelta: {
      skipSummary: `已掌握前 ${idx - 1} 轮基础机制，本轮不再重复旧案例。`,
      newObjective: `独立拆解「${followUp}」带来的第 ${idx} 层新变量。`,
      deltaAngle: `脱离已看过的旧卡片，直接切入「${followUp}」边界。`,
      pace,
      knowledgeBoundary:
        idx >= 4
          ? "已超出基础精编资料覆盖范围，按延伸探索诚实说明边界。"
          : null,
    },
    assumptions: [],
    tags: ["FIN-PROFIT"],
  };
}

function makeGeneratedGuide(idx: number, title: string, sourceIds?: string[]) {
  return {
    insight: `${title}：核心机制洞察`,
    explanation: `第 ${idx} 轮针对新问题的专属机制拆解，围绕「${title}」展开全新因果链路。`,
    example: `第 ${idx} 轮原创场景：${title}下的现金与利润变动示例。`,
    story: {
      analogyTitle: title,
      analogyBody: `第 ${idx} 轮全新切入场景：围绕「${title}」观察报表数字如何分叉，避免重复前面已经做过的发薪与常规回款示例。`,
      analogyHighlights: [
        { label: `指标 ${idx}A`, value: `${idx * 10} 万元`, tone: "neutral" as const },
        { label: `指标 ${idx}B`, value: `-${idx * 4} 万元`, tone: "negative" as const },
      ],
      mechanismTitle: `${title}的底层传导`,
      mechanismSummary: `把第 ${idx} 轮焦点落到报表确认与现金流的时间边界。`,
      mechanismPoints: [
        `要点 1：识别「${title}」对应的会计科目变动`,
        `要点 2：区分账面计提与当期现金流动`,
        `要点 3：边界反转——当条件反向变化时结论如何翻转`,
      ],
      contrastRows: [
        { label: "关注对象", surface: "只看单期表象", reality: `同时核对「${title}」两期变动` },
        { label: "决策后果", surface: "误判流动资金", reality: "按真实约束安排付款" },
      ],
      keyRule: `判断「${title}」必须同时核对确认口径与资金时点。`,
      caseWalkthrough: null,
      checks: [
        {
          id: `chk-${idx}-1`,
          scenario: `第 ${idx} 轮情境 A：${title} 发生时的第一反应。`,
          prompt: "哪种判断更站得住？",
          optionA: `围绕「${title}」核对当期现金约束`,
          optionB: "只看账面净利润增长",
          recommended: "A" as const,
          feedbackA: "抓住了本轮新增的约束条件。",
          feedbackB: "忽略了本轮新增变量对现金的影响。",
          takeaway: `${title}要先查真实资金与科目联动。`,
        },
        {
          id: `chk-${idx}-2`,
          scenario: `第 ${idx} 轮情境 B：${title} 的边界反转情形。`,
          prompt: "条件反转后该如何修正判断？",
          optionA: "沿用旧结论不变",
          optionB: `按「${title}」新边界重新测算`,
          recommended: "B" as const,
          feedbackA: "条件已变，旧结论不再适用。",
          feedbackB: "准确识别了边界条件。",
          takeaway: "边界改变时结论必须同步校准。",
        },
      ],
      lens: {
        title: `${title.slice(0, 12)}卡`,
        corePrinciple: `${title}决定了利润与现金在第 ${idx} 层的真实偏离路径。`,
        trap: "把旧场景结论直接套到新问题上",
        truth: `针对「${title}」核查新增科目与现金时点`,
        checkpoints: [`核对「${title}」变动`, "对照期初现金与到期付款"],
      },
    },
    practice: {
      title: `${title}应用核对`,
      context: `围绕「${title}」做简短判断复述。`,
      material: `第 ${idx} 轮新案例：${title}（独立于前 ${idx - 1} 轮案例）。`,
      question: `用一两句话说明「${title}」的核心判断依据。`,
      outputForm: "explain" as const,
      representation: "简洁复述",
      operation: "解释新增机制",
      criteria: [
        { id: "C1", description: `说明「${title}」的核心机制`, critical: true },
        { id: "C2", description: "指出关键的现金或边界核对条件", critical: true },
      ],
      reference: `围绕「${title}」说明确认口径与现金差异。`,
      resourceNote: "续学原创教学情境。",
      tables: [],
      answerFields: [],
      stanceOptions: null,
      recommendedStance: null,
      diagnosticOptions: null,
    },
    ...(sourceIds ? { sourceIds } : {}),
  };
}

test("D-041 AC-1: Continuing from FIN-PROFIT or StoryCard node NEVER hijacks back to canned instantGuide or ProfitPracticeWorkbench", async () => {
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { OPENAI_API_KEY: "test-key" };
  try {
    // 1. Complete FIN-PROFIT round 1 and ask a follow-up inside FIN-PROFIT
    const p1 = db.command("u1", "c1", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("u1", "d1", "diagnose", p1, {
      text: "账面有 400 万利润应该能发工资",
      instantGuide: true,
    });
    db.command("u1", "r1", "record_judgment", p1, {
      text: "利润不等于现金，发薪要看回款时间。",
      exploredMode: "credit_90d_dragged",
    });
    db.command("u1", "cl1", "close_round", p1, {});

    const followUp = "如果客户最终不还钱，坏账会怎么反噬利润？";
    const childId = db.command("u1", "cont1", "continue", p1, {
      followUp,
      routeConfirmed: true,
      routeNode: "FIN-PROFIT",
    }).id;

    const child = db.get("u1", childId);
    assert.equal(child.stage, "planning", "FIN-PROFIT follow-up must enter LearningDelta planning, not canned practice");
    assert.equal(child.generatedContinuation, true);
    assert.ok(
      (child.continuation?.handoff?.seenCaseTitles.length || 0) >= 1,
      "handoff must record prior FIN-PROFIT titles",
    );
    assert.equal(child.continuation?.handoff?.sameNodeDepth, 1);

    // Run plan -> diagnostic -> click binary option WITH instantGuide: true (old hijack vector!)
    const planLease = db.begin("u1", childId, "plan", "pl1", {});
    db.commit("u1", childId, planLease.token!, { plan: makeGeneratedPlan(2, followUp) }, stamp);

    // Even if a client sends instantGuide: true, server MUST NOT hijack with instantGuideForNode!
    db.command("u1", "diag-child", "diagnose", childId, {
      text: "先看坏账计提对利润表的影响",
      instantGuide: true,
    });
    const afterDiag = db.get("u1", childId);
    assert.equal(
      afterDiag.stage,
      "preparing",
      "continuation diagnose must go to preparing (generated guide), NEVER canned instantGuide",
    );
    assert.equal(afterDiag.guide, null);

    // Commit fresh LearningDelta guide
    const gLease = db.begin("u1", childId, "guide", "gd1", {});
    db.commit(
      "u1",
      childId,
      gLease.token!,
      {
        guide: makeGeneratedGuide(2, "预期信用损失与坏账核销"),
        sourceIds: ["P-PROFIT", "P-CASH"],
      },
      stamp,
    );

    const rendered = renderToStaticMarkup(
      createElement(Studio, {
        session: publicSession(db.get("u1", childId)),
        run: async () => {},
        busy: false,
      }),
    );
    // Must render LearningDelta card and NEW title, NEVER the old Friday payroll ProfitPracticeWorkbench!
    assert.ok(rendered.includes("预期信用损失与坏账核销"));
    assert.ok(rendered.includes("本轮新增目标"));
    assert.ok(rendered.includes("聚焦深挖"));
    assert.equal(rendered.includes("周五发薪前的经营推演"), false);
    assert.equal(rendered.includes("1,000 万订单"), false);

    // 2. Same check on a StoryCard node (FIN-PE): clicking diagnostic A/B must NEVER reload canned FIN-PE deck!
    const pe1 = db.command("u1", "pe-c", "create", null, {
      nodeId: "FIN-PE",
      instantStart: true,
    }).id;
    db.command("u1", "pe-d", "diagnose", pe1, {
      text: "低市盈率更便宜",
      instantGuide: true,
    });
    const peSession = db.get("u1", pe1);
    const cannedTitle = peSession.guide!.story!.analogyTitle;
    const pid = peSession.practiceId;
    db.command("u1", "pe-s1", "story", pe1, { practiceId: pid, step: 1 });
    for (const q of peSession.guide!.story!.checks) {
      db.command("u1", "pe-q-" + q.id, "story", pe1, {
        practiceId: pid,
        checkId: q.id,
        choice: "A",
        step: 2,
      });
    }
    db.command("u1", "pe-s3", "story", pe1, { practiceId: pid, step: 3 });
    db.command("u1", "pe-s4", "story", pe1, { practiceId: pid, step: 4 });
    db.command("u1", "pe-close", "close_round", pe1, {});

    const peChild = db.command("u1", "pe-cont", "continue", pe1, {
      followUp: "周期股盈利高点时的低 PE 为什么反而是陷阱？",
      routeConfirmed: true,
      routeNode: "FIN-PE",
    }).id;
    const pePlanLease = db.begin("u1", peChild, "plan", "pe-pl", {});
    db.commit(
      "u1",
      peChild,
      pePlanLease.token!,
      { plan: makeGeneratedPlan(2, "周期股盈利高点时的低 PE 为什么反而是陷阱？") },
      stamp,
    );
    db.command("u1", "pe-diag2", "diagnose", peChild, {
      text: "盈利高点不可持续",
      instantGuide: true,
    });
    assert.equal(db.get("u1", peChild).stage, "preparing");
    assert.ok(
      db.get("u1", peChild).continuation?.handoff?.seenCaseTitles.includes(cannedTitle),
    );
  } finally {
    db.close();
    usage.close();
  }
});

test("D-041 AC-2: 5 consecutive same-node follow-ups accumulate history, produce 5 distinct lessons, and reject repeated titles", () => {
  const db = new LearningStore(":memory:");
  try {
    // Round 1: initial FIN-PROFIT session
    let currentId = db.command("u5", "r1-c", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("u5", "r1-d", "diagnose", currentId, {
      text: "先看公司利润",
      instantGuide: true,
    });
    db.command("u5", "r1-j", "record_judgment", currentId, {
      text: "利润和现金回款存在时间差。",
      exploredMode: "credit_90d_dragged",
    });
    db.command("u5", "r1-cl", "close_round", currentId, {});

    const questions = [
      { q: "如果客户最终不还钱呢？", title: "预期信用损失与坏账减值" },
      { q: "为什么客户按时付款，公司还是缺钱？", title: "备货周期与营运资金沉淀" },
      { q: "怎样判断公司的现金流质量好不好？", title: "经营投资融资现金流三分法" },
      { q: "现金流和企业估值有什么关系？", title: "自由现金流与折现估值锚点" },
      { q: "权责发生制为什么比收付实现制更合理？", title: "期间归属与会计信息可比性" },
    ];

    const seenLessonTitles = new Set<string>();
    const seenMechanisms = new Set<string>();

    for (let i = 0; i < questions.length; i++) {
      const roundNum = i + 2;
      const { q, title } = questions[i];
      const nextId = db.command("u5", `cont-${roundNum}`, "continue", currentId, {
        followUp: q,
        routeConfirmed: true,
        routeNode: "FIN-PROFIT",
      }).id;
      const child = db.get("u5", nextId);
      assert.equal(child.continuation?.handoff?.sameNodeDepth, i + 1);
      assert.ok((child.continuation?.handoff?.priorLessons.length || 0) >= i + 1);

      const pLease = db.begin("u5", nextId, "plan", `pl-${roundNum}`, {});
      db.commit("u5", nextId, pLease.token!, { plan: makeGeneratedPlan(roundNum, q) }, stamp);

      db.command("u5", `dg-${roundNum}`, "diagnose", nextId, {
        text: `第 ${roundNum} 轮初始判断：围绕${title}`,
        instantGuide: true,
      });

      // First verify anti-repetition gate rejects repeating a previously seen title!
      if (i > 0) {
        const dupLease = db.begin("u5", nextId, "guide", `dup-${roundNum}`, {});
        assert.throws(
          () =>
            db.commit(
              "u5",
              nextId,
              dupLease.token!,
              {
                guide: makeGeneratedGuide(roundNum, questions[i - 1].title),
                sourceIds: ["P-PROFIT", "P-CASH"],
              },
              stamp,
            ),
          /过于接近|重复课堂/,
        );
        db.fail("u5", nextId, dupLease.token!, "重复拦截测试");
      }

      const gLease = db.begin("u5", nextId, "guide", `gd-${roundNum}`, {});
      db.commit(
        "u5",
        nextId,
        gLease.token!,
        {
          guide: makeGeneratedGuide(roundNum, title),
          sourceIds: ["P-PROFIT", "P-CASH"],
        },
        stamp,
      );

      const updated = db.get("u5", nextId);
      const actualTitle = updated.guide!.story!.analogyTitle;
      const actualMech = updated.guide!.story!.mechanismTitle;
      assert.equal(seenLessonTitles.has(actualTitle), false, `Round ${roundNum} repeated lesson title`);
      assert.equal(seenMechanisms.has(actualMech), false, `Round ${roundNum} repeated mechanism`);
      seenLessonTitles.add(actualTitle);
      seenMechanisms.add(actualMech);

      // Complete compact focused story steps (0 -> 1 -> 2 checks -> 3 lens) and close round
      const pid = updated.practiceId!;
      db.command("u5", `st1-${roundNum}`, "story", nextId, { practiceId: pid, step: 1 });
      for (const chk of updated.guide!.story!.checks) {
        db.command("u5", `chk-${roundNum}-${chk.id}`, "story", nextId, {
          practiceId: pid,
          checkId: chk.id,
          choice: "A",
          step: 2,
        });
      }
      db.command("u5", `st3-${roundNum}`, "story", nextId, { practiceId: pid, step: 3 });
      db.command("u5", `cl-${roundNum}`, "close_round", nextId, {});
      currentId = nextId;
    }

    assert.equal(seenLessonTitles.size, 5, "all 5 consecutive follow-ups produced genuinely distinct lessons");

    // Unit check for near-duplicate rejection helper
    assert.throws(
      () =>
        assertContinuationDelta(
          makeGeneratedGuide(9, "预期信用损失与坏账减值") as never,
          ["预期信用损失与坏账减值"],
          [],
        ),
      /过于接近/,
    );
  } finally {
    db.close();
  }
});

test("D-041 AC-3 & AC-5: WorkingCapitalPractice renders exactly once alongside LessonClose and Zhihu preview strip is visible by default", () => {
  const db = new LearningStore(":memory:");
  try {
    const id = db.command("u", "c", "create", null, {
      nodeId: "FIN-BALANCE-WC",
      instantStart: true,
    }).id;
    db.command("u", "j", "record_judgment", id, {
      text: "存货增加也会占用现金流。",
      checked: true,
      compared: true,
      workingCapitalInputs: { receivables: 20, inventory: 15 },
    });
    const s = publicSession(db.get("u", id));
    const markup = renderToStaticMarkup(
      createElement(Studio, {
        session: s,
        run: async () => {},
        busy: false,
      }),
    );
    // Exactly ONE capital-lab workbench, NEVER duplicated!
    assert.equal((markup.match(/这季赚了 40 万，多少变成了经营现金？/g) || []).length, 1);
    assert.equal((markup.match(/完成本轮，看看我的结论/g) || []).length, 1);
    // Visible Zhihu strip appears outside closed details before expanding
    assert.ok(markup.includes("知乎也在讨论"));
    assert.ok(markup.includes("related-preview-bar"));
    if (s.originQuestion) {
      assert.ok(markup.includes(s.originQuestion.title));
    }
  } finally {
    db.close();
  }
});

test("D-041 AC-4: Single-canvas Knowledge Constellation encodes objective mastery depth, needsReview, zero self-loops, and merged cross-node edges", () => {
  // Pure tier verification
  assert.equal(
    conceptMasteryTier({ totalObjectives: 3, provedObjectives: 0, retainedObjectives: 0, sessionCount: 0, hasJudgment: false }),
    0,
  );
  assert.equal(
    conceptMasteryTier({ totalObjectives: 3, provedObjectives: 0, retainedObjectives: 0, sessionCount: 1, hasJudgment: false }),
    1,
  );
  assert.equal(
    conceptMasteryTier({ totalObjectives: 3, provedObjectives: 0, retainedObjectives: 0, sessionCount: 1, hasJudgment: true }),
    2,
  );
  assert.equal(
    conceptMasteryTier({ totalObjectives: 3, provedObjectives: 1, retainedObjectives: 0, sessionCount: 1, hasJudgment: true }),
    3,
  );
  assert.equal(
    conceptMasteryTier({ totalObjectives: 3, provedObjectives: 3, retainedObjectives: 0, sessionCount: 2, hasJudgment: true }),
    4,
  );

  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  try {
    // Build: (1) FIN-PROFIT session + same-concept follow-up (should NOT draw self-loop!)
    //        (2) Cross-concept follow-up to FIN-BALANCE-WC twice (should MERGE into ONE edge!)
    //        (3) Independent verified proof on FIN-LIQUIDITY-DUE -> higher mastery tier!
    const p1 = db.command("g", "p1", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("g", "p1d", "diagnose", p1, { text: "先看回款", instantGuide: true });
    db.command("g", "p1j", "record_judgment", p1, {
      text: "回款慢导致发薪紧张。",
      exploredMode: "credit_90d_dragged",
    });
    db.command("g", "p1c", "close_round", p1, {});

    // Same-concept follow-up (accrual -> accrual)
    db.command("g", "same1", "continue", p1, {
      followUp: "坏账准备怎么影响利润？",
      routeConfirmed: true,
      routeNode: "FIN-PROFIT",
    });

    // Two cross-concept follow-ups (accrual -> working-capital)
    db.command("g", "cross1", "continue", p1, {
      followUp: "为什么存货增加也会占用现金？",
      routeConfirmed: true,
      routeNode: "FIN-BALANCE-WC",
    });
    db.command("g", "cross2", "continue", p1, {
      followUp: "如果应收净减少，现金流会怎么变？",
      routeConfirmed: true,
      routeNode: "FIN-BALANCE-WC",
    });

    // Independently proven session on FIN-LIQUIDITY-DUE
    const dueId = db.command("g", "due1", "create", null, {
      nodeId: "FIN-LIQUIDITY-DUE",
    }).id;
    const dueAnswer = "只有二十七万可用，超过截止日期的回款不能用于本周五的到期债务。";
    db.command("g", "duej", "record_judgment", dueId, { text: dueAnswer });
    db.command("g", "duet", "fallback_transfer", dueId, {});
    const task = db.get("g", dueId).task!;
    const attId = db.command("g", "dues", "submit", dueId, {
      taskId: task.id,
      text: dueAnswer,
      learnerProse: dueAnswer,
    }).attemptId!;
    const evalLease = db.begin("g", dueId, "evaluate", "duee", { attemptId: attId });
    db.commit(
      "g",
      dueId,
      evalLease.token!,
      {
        judgment: {
          criteria: task.data.criteria.map((c) => ({
            id: c.id,
            status: "met",
            quote: dueAnswer,
            feedback: "已准确说明到期现金约束。",
          })),
          expression: "清晰",
          nextAction: "继续探索",
        },
      },
      stamp,
    );

    const state = learningState(db, usage, {}, undefined, "g");
    const graphHtml = renderToStaticMarkup(
      createElement(ConceptGraph, {
        state,
        open: () => {},
        run: async () => {},
        busy: false,
      }),
    );

    // Unified single constellation canvas with 7 domain aura clouds
    assert.ok(graphHtml.includes("constellation-svg"));
    assert.equal((graphHtml.match(/class="domain-aura"/g) || []).length, 7);
    // Zero self-loops!
    assert.equal(graphHtml.includes("同一概念的追问"), false);
    // Cross-concept accrual -> working-capital transitions merged into ONE clickable edge group!
    assert.equal((graphHtml.match(/class="constellation-edge-group"/g) || []).length, 1);
    assert.ok(graphHtml.includes("2 次跨概念探索"));
    // Mastery tiers visibly differentiated: liquidity (proved all objectives) -> tier 4; accrual -> tier 2; deposits (unseen) -> tier 0
    assert.ok(graphHtml.includes('data-concept="liquidity" data-domain="accounts" data-tier="4"'));
    assert.ok(graphHtml.includes('data-concept="accrual" data-domain="accounts" data-tier="2"'));
    assert.ok(graphHtml.includes('data-concept="deposits" data-domain="money" data-tier="0"'));
  } finally {
    db.close();
    usage.close();
  }
});

test("D-041: learningAction plan/guide passes full priorLessons & LearningDelta to generator on continuation", async () => {
  const db = new LearningStore(":memory:");
  const usage = new Store(":memory:");
  const env = { OPENAI_API_KEY: "test-key" };
  try {
    const p1 = db.command("u", "c", "create", null, {
      nodeId: "FIN-PROFIT",
      instantStart: true,
    }).id;
    db.command("u", "d", "diagnose", p1, { text: "先看利润", instantGuide: true });
    db.command("u", "j", "record_judgment", p1, {
      text: "账面利润高但货款 90 天后才到。",
      exploredMode: "credit_90d_dragged",
    });
    db.command("u", "cl", "close_round", p1, {});
    const c1 = db.command("u", "cont", "continue", p1, {
      followUp: "如果客户最终违约不还钱呢？",
      routeConfirmed: true,
      routeNode: "FIN-PROFIT",
    }).id;

    let planEnvelope: Record<string, unknown> | null = null;
    await learningAction(
      { action: "plan", id: c1, operationId: "op-plan", input: {} },
      db,
      usage,
      env,
      async (_stage, _schema, _instruction, envelope) => {
        planEnvelope = envelope as Record<string, unknown>;
        return {
          value: makeGeneratedPlan(2, "如果客户最终违约不还钱呢？"),
          stamp,
        };
      },
      undefined,
      undefined,
      "u",
    );
    assert.ok(planEnvelope);
    const inq = (planEnvelope as { inquiry: { prior: { handoff: { priorLessons: unknown[]; seenCaseTitles: string[] } } } }).inquiry;
    assert.ok(inq.prior.handoff.priorLessons.length >= 1);
    assert.ok(inq.prior.handoff.seenCaseTitles.length >= 1);
    assert.ok(db.get("u", c1).plan?.learningDelta?.newObjective);
  } finally {
    db.close();
    usage.close();
  }
});

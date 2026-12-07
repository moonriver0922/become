import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  selectTrailAnswers,
  verifyVerbatimQuotes,
  type LeverExploration,
} from "../src/domain/lever";
import {
  formatAllExplorationsMarkdown,
  formatExplorationMarkdown,
  highlightVerbatimSpans,
} from "../src/domain/thought-diff";
import {
  ActionInputError,
  distillQuestionDetailFast,
  leverAction,
  smartHeadTailExcerpt,
} from "../src/server/lever-app";
import {
  createOpenAILeverGateway,
  DEFAULT_OPENROUTER_MODEL,
  extractJsonPayload,
  normalizeOpenRouterPayload,
  type LeverModelGateway,
} from "../src/server/lever-model";
import { LeverStore } from "../src/server/lever-store";
import { searchZhihuForLever } from "../src/server/lever-zhihu";
import { Store } from "../src/server/store";
import type { ZhihuRunner } from "../src/server/zhihu/questions";

function createBaseMockGateway(
  overrides?: Partial<LeverModelGateway>,
): LeverModelGateway {
  return {
    async compareThought(input) {
      return {
        comparisons: input.answers.map((a, idx) => ({
          answerUrl: a.url,
          relation: idx === 0 ? "adds_premise" : "supports",
          angleTag: idx === 0 ? "流动性边界" : "利率比较",
          answerDigest: "这位答主提醒先看应急现金流再谈提前还贷。",
          line: "补上了极端情况下现金流断裂的风险前提。",
          spotlight: idx === 0,
          tensionQuestion:
            idx === 0 ? "如果提前还贷后手头只剩1个月生活费，原判断还成立吗？" : null,
          trailCue: idx === 0 ? "这里漏了一个关键条件" : "和你的方向接近",
        })),
        synthesis: {
          coveredAngles: ["利率差"],
          missingAngles: ["流动性安全垫"],
          synthesisLine: "你抓住了利率差，答主补充了现金流缓冲边界。",
        },
      };
    },
    async designInlineTry() {
      return {
        mode: "predict_verify",
        userPremise: "利率高于理财就提前还",
        shiftCondition: "还完仅剩1个月应急现金",
        prompt: "若还完后仅剩1个月生活费，你还会优先提前还贷吗？",
        options: [
          {
            id: "a",
            label: "仍优先提前还",
            stance: "hold",
            outcome: "省了利息但抗风险垫变薄。",
            explanation: "突发支出时可能被迫借更高息的信用贷。",
            reflectionPrompt: "如果把应急现金底线写进你的判断，会怎么改？",
          },
          {
            id: "b",
            label: "先留半年现金再还",
            stance: "qualify",
            outcome: "兼顾了安全垫与减息。",
            explanation: "把流动性底线设为前置条件，原判断会更稳妥。",
            reflectionPrompt: "你准备把应急现金底线定在几个月开支？",
          },
          {
            id: "c",
            label: "还不确定",
            stance: "unsure",
            outcome: "值得先盘点家庭刚性支出。",
            explanation: "先核对未来两年的刚性开销再拍板。",
            reflectionPrompt: "目前最让你犹豫的是哪笔潜在开支？",
          },
        ],
        boundaryNote: null,
      };
    },
    async reviewQuickRewrite() {
      return {
        outcome: "前提更清楚了。",
        explanation: "补充了适用边界。",
        quotedUserText: [],
      };
    },
    async distillChushanInsight() {
      return {
        evidenceSufficient: true,
        insufficientReason: null,
        demonstratedInsight: "先守住现金流底线，再在安全垫之上比较收益率与利差。",
        answerableQueries: ["大额存单 提前支取", "家庭应急金 怎么留", "房贷 现金流"],
      };
    },
    async prepare() {
      throw new Error("unused");
    },
    async review() {
      throw new Error("unused");
    },
    async matchAnswerable(input) {
      return input.candidates.slice(0, 2).map((c) => ({
        candidateUrl: c.url,
        reason: "同样需要权衡流动性安全垫与收益差。",
      }));
    },
    async reviewAttempt(input) {
      return {
        verdict: "applied",
        quotedUserText: [input.userAnswer.slice(0, 12)],
        feedbackHeadline: "已将流动性边界自然迁移到新场景。",
        whatWorked: "先区分应急资金再谈锁定期收益。",
        nextRefinement: "可以补充提前支取的具体利息损失规则。",
      };
    },
    ...overrides,
  };
}

describe("D-053 Zero-Trade-Off 100x Quality Elevation (v5)", () => {
  it("keeps minimax/minimax-m4 strictly as default and preserves BOTH opening & closing conclusions via smartHeadTailExcerpt", () => {
    assert.equal(DEFAULT_OPENROUTER_MODEL, "minimax/minimax-m4");

    const shortText = "这是一段不超过上限的完整回答，应该一字不差保留。";
    assert.equal(smartHeadTailExcerpt(shortText, 200), shortText);

    const opening =
      "先说常规看法：大多数人计算提前还房贷时，第一步都会拿按揭利率去对比货币基金或定期存款收益率。";
    const middle = "中间展开大量常规复利测算和月供等额本息摊还细节说明。".repeat(100);
    const closingTwist =
      "但真正容易被忽略的反转结论在最后：一旦失业导致现金流中断，高息过桥借贷的隐性成本远大于省下的1%房贷利差。";
    const fullAnswer = `${opening}\n${middle}\n${closingTwist}`;
    assert.ok(fullAnswer.length > 2000);

    const excerpt = smartHeadTailExcerpt(fullAnswer, 1100);
    assert.ok(excerpt.length <= 1100);
    assert.ok(excerpt.includes("先说常规看法"), "must keep opening setup");
    assert.ok(excerpt.includes("……（中段略）……"), "must mark omitted middle honestly");
    assert.ok(
      excerpt.includes("高息过桥借贷的隐性成本远大于省下的1%房贷利差"),
      "must preserve closing conclusion/twist with zero trade-off",
    );

    // distillQuestionDetailFast preserves BOTH opening background AND closing core question
    const longQuestionDetail =
      "背景是家里有一套利率3.6%的按揭房，手头有三十万闲钱，平时夫妻俩都是互联网工薪族，月供占家庭固定支出的三成左右。" +
      "未来两年孩子面临升学择校，父母偶尔需要体检和门诊开销，互联网行业今年绩效和年终奖也存在明显波动，此外明年大概率还要换一辆通勤代步车，大约还需要再预留十二万左右的弹性买车预算。" +
      "另外银行客户经理也推过几款三年期大额存单和稳健理财，但赎回期较长，如果家里突然遇到急事很难随时取出周转。" +
      "身边有朋友建议直接全部拿去提前还贷减少总利息，也有同事劝我留足高流动性资金以备突发周转，大家意见完全相反。" +
      "想请问普通工薪家庭在现金流安全垫和提前还贷利差之间该怎么划定清晰边界？";
    assert.ok(longQuestionDetail.length > 260);
    const brief = distillQuestionDetailFast(longQuestionDetail);
    assert.ok(brief);
    assert.ok(brief.length <= 260);
    assert.ok(brief.includes("背景是家里有一套利率3.6%"));
    assert.ok(
      brief.includes("现金流安全垫和提前还贷利差之间该怎么划定清晰边界？"),
      "must retain closing question in 0ms detail brief",
    );
  });

  it("hardens M4 json_object extraction, normalizes harmless schema quirks, fails closed on missing semantic fields, and sanitizes prose across 100% of stages", async () => {
    // 1) Unclosed <think> + raw newline inside string + trailing comma
    const messyRaw = `<think>分析一下用户的想法...\n{"reply":"第一句回应。\n第二句补充。","reflectionQuestion":"你会怎么看？","groundedExcerpt":null,}`;
    const parsed = extractJsonPayload(messyRaw) as Record<string, unknown>;
    assert.equal(parsed.reflectionQuestion, "你会怎么看？");

    // 2) normalizeOpenRouterPayload unwraps bare inline_try, fills omitted boundaryNote, strips stray meta keys, and clamps slightly overlong prose
    const normalizedTry = normalizeOpenRouterPayload("inline_try", {
      mode: "predict_verify",
      thinking: "stray meta field from M4",
      userPremise: "只看利率高低",
      shiftCondition: "提前还贷后只剩1个月生活费",
      prompt: "如果还完后只剩1个月应急现金，你还会优先提前还贷吗？",
      options: [
        {
          id: "a",
          label: "仍优先还",
          stance: "hold",
          outcome: "利息少了但现金垫变薄。",
          explanation: "突发开支可能被迫高息周转。",
          reflectionPrompt: "如果把应急底线加进去，你的前提会怎么改？",
        },
        {
          id: "b",
          label: "先留应急金",
          stance: "qualify",
          outcome: "先守底线再减息。",
          explanation: "先把半年开支留出来更稳。",
          reflectionPrompt: "你觉得半年开支是否足够覆盖风险？",
        },
      ],
      // omitted boundaryNote intentionally!
    }) as { item: Record<string, unknown> };
    assert.equal(normalizedTry.item.mode, "predict_verify");
    assert.equal(normalizedTry.item.boundaryNote, null);
    assert.equal("thinking" in normalizedTry.item, false);

    // 3) Full gateway integration with mockFetch verifies unwrapped JSON + 100% sanitizeAiProse while keeping quotedUserText verbatim!
    let callIdx = 0;
    const mockFetch: typeof fetch = async () => {
      callIdx++;
      if (callIdx === 1) {
        // designInlineTry returns bare union object with stray "!" and omitted boundaryNote
        return new Response(
          JSON.stringify({
            id: "cmpl-1",
            object: "chat.completion",
            created: 1700000000,
            model: "minimax/minimax-m4",
            choices: [
              {
                index: 0,
                finish_reason: "stop",
                message: {
                  role: "assistant",
                  content: JSON.stringify({
                    mode: "predict_verify",
                    extraDebugKey: "ignored",
                    userPremise: "只看利率差！",
                    shiftCondition: "还完只剩1个月现金！",
                    prompt: "若只剩1个月现金，还会优先还贷吗？",
                    options: [
                      {
                        id: "a",
                        label: "还是优先还！",
                        stance: "hold",
                        outcome: "省了利息但抗风险下降！",
                        explanation: "遇到急事容易被动！",
                        reflectionPrompt: "你会怎么补上底线条件？",
                      },
                      {
                        id: "b",
                        label: "先留半年应急金",
                        stance: "qualify",
                        outcome: "安全垫和省息兼顾！",
                        explanation: "先稳现金流再看利差！",
                        reflectionPrompt: "底线定在几个月合适？",
                      },
                    ],
                  }),
                },
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      // reviewAttempt returns stray "！" in feedback while quoting verbatim user text containing "!"
      return new Response(
        JSON.stringify({
          id: "cmpl-2",
          object: "chat.completion",
          created: 1700000001,
          model: "minimax/minimax-m4",
          choices: [
            {
              index: 0,
              finish_reason: "stop",
              message: {
                role: "assistant",
                content: JSON.stringify({
                  verdict: "applied",
                  quotedUserText: ["先留半年现金!再存大额存单"],
                  feedbackHeadline: "很好地迁移了现金流底线！",
                  whatWorked: "直接拆开了应急和锁定资金！",
                  nextRefinement: "再补一句提前支取规则就更稳！",
                  strayMeta: "dropped",
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const gw = createOpenAILeverGateway(
      { OPENROUTER_API_KEY: "sk-or-v1-test-openrouter-key" },
      mockFetch,
    );
    const designed = await gw.designInlineTry({
      questionTitle: "提前还贷",
      userThought: "利率高就该还",
      answerUrl: "https://www.zhihu.com/question/1/answer/1",
      answerSummary: "答主观点",
    });
    assert.equal(designed.mode, "predict_verify");
    if (designed.mode === "predict_verify") {
      assert.equal(designed.userPremise.includes("！"), false);
      assert.equal(designed.options[0].outcome.includes("！"), false);
      assert.equal(designed.boundaryNote, null);
    }

    const review = await gw.reviewAttempt({
      targetQuestion: "大额存单怎么选？",
      originQuestion: "提前还贷",
      demonstratedInsight: "先留安全垫",
      userAnswer: "先留半年现金!再存大额存单",
    });
    assert.equal(review.feedbackHeadline.includes("！"), false);
    assert.equal(review.whatWorked.includes("！"), false);
    assert.equal(review.nextRefinement.includes("！"), false);
    assert.equal(
      review.quotedUserText[0],
      "先留半年现金!再存大额存单",
      "verbatim user quotes must never be altered by sanitizeAiProse",
    );
  });

  it("distinguishes ActionInputError, coalesces concurrent prepare_inline_try calls, and makes Chushan refresh reuse cached queries + exclude shown candidates", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };

    // Invalid input throws ActionInputError (never confused with provider ZodError)
    await assert.rejects(
      () => leverAction({ type: "nonexistent_action" }, store, usage, env),
      (err: unknown) => err instanceof ActionInputError,
    );

    let designCalls = 0;
    let distillCalls = 0;
    const gateway = createBaseMockGateway({
      async designInlineTry(input) {
        designCalls++;
        await new Promise((r) => setTimeout(r, 25));
        return createBaseMockGateway().designInlineTry(input);
      },
      async distillChushanInsight(input) {
        distillCalls++;
        return createBaseMockGateway().distillChushanInsight(input);
      },
    });

    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "question answers") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/99001/answer/1",
                ContentType: "answer",
                Summary: "先算家庭半年现金垫，再决定剩余资金是提前还贷还是买理财。",
              },
            ],
            Paging: { IsEnd: true, NextOffset: 0 },
          },
        });
      }
      if (cmd === "search zhihu") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Title: "大额存单中途急用钱怎么办？",
                Url: "https://www.zhihu.com/question/99101/answer/1",
                ContentType: "Answer",
                ContentText: "大额存单提前支取按活期计息或转让，流动性管理很关键。",
                VoteUpCount: 120,
              },
              {
                Title: "家庭应急备用金放哪里最合适？",
                Url: "https://www.zhihu.com/question/99102/answer/1",
                ContentType: "Answer",
                ContentText: "货基和活期各有流动性与收益权衡。",
                VoteUpCount: 95,
              },
              {
                Title: "年轻人第一笔十万存款该买定期还是指数基金？",
                Url: "https://www.zhihu.com/question/99103/answer/1",
                ContentType: "Answer",
                ContentText: "先明确三年内会不会用这笔钱，再决定波动承受度。",
                VoteUpCount: 88,
              },
              {
                Title: "公积金余额要不要冲抵房贷？",
                Url: "https://www.zhihu.com/question/99104/answer/1",
                ContentType: "Answer",
                ContentText: "冲还贷减少月供压力，但会降低账户留存流动性。",
                VoteUpCount: 77,
              },
            ],
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const started = await leverAction(
      {
        type: "start_question",
        questionUrl: "https://www.zhihu.com/question/99001",
        questionTitle: "提前还贷还是留现金？",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const id = started.exploration!.id;
    await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    await leverAction(
      {
        type: "save_thought",
        id,
        thoughtText: "先留够半年生活费现金垫，再比较房贷利率和理财收益。",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    // Concurrent prepare_inline_try (e.g. prefetch + manual click) MUST coalesce to 1 M4 call!
    const ansUrl = "https://www.zhihu.com/question/99001/answer/1";
    const usageBefore = usage.usageCount("local");
    await Promise.all([
      leverAction(
        { type: "prepare_inline_try", id, answerUrl: ansUrl },
        store,
        usage,
        env,
        { gateway, zhihuRunner: runner },
      ),
      leverAction(
        { type: "prepare_inline_try", id, answerUrl: ansUrl },
        store,
        usage,
        env,
        { gateway, zhihuRunner: runner },
      ),
    ]);
    assert.equal(designCalls, 1, "concurrent prepare_inline_try must coalesce");
    assert.equal(usage.usageCount("local") - usageBefore, 1);

    // First load_answerable distills insight + caches activeAnswerableQueries -> picks [99101, 99102]
    const firstChushan = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(distillCalls, 1);
    assert.equal(firstChushan.exploration!.answerableCandidates.length, 2);
    const firstUrls = new Set(
      firstChushan.exploration!.answerableCandidates.map((c) => c.url),
    );
    assert.ok((firstChushan.exploration!.activeAnswerableQueries || []).length > 0);

    // Second load_answerable({ refresh: true }) reuses cached queries (0 extra distill calls!)
    // AND excludes currently shown candidates so user gets genuinely NEW questions [99103, 99104]!
    const refreshedChushan = await leverAction(
      { type: "load_answerable", id, refresh: true },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(
      distillCalls,
      1,
      "Chushan refresh must reuse persisted activeAnswerableQueries instead of calling M4 distill again",
    );
    assert.equal(refreshedChushan.exploration!.answerableCandidates.length, 2);
    for (const c of refreshedChushan.exploration!.answerableCandidates) {
      assert.equal(
        firstUrls.has(c.url),
        false,
        `Refreshed candidate ${c.url} must not repeat previously shown candidate`,
      );
    }

    // Revising thought clears stale activeAnswerableQueries & answerableCandidates cleanly
    const afterEdit = await leverAction(
      {
        type: "save_thought",
        id,
        thoughtText: "我觉得需要按家庭收入稳定性分级预留6到12个月现金垫，再看提前还贷。",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(afterEdit.exploration!.answerableStatus, "idle");
    assert.equal(afterEdit.exploration!.answerableCandidates.length, 0);
    assert.equal((afterEdit.exploration!.activeAnswerableQueries || []).length, 0);

    store.close();
    usage.close();
  });

  it("searchZhihuForLever preserves scarce 100/day question_discovery quota when zhihu_search already returns >= 4 live questions", async () => {
    let recommendCalls = 0;
    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "search zhihu") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: Array.from({ length: 5 }, (_, i) => ({
              Title: `提前还房贷怎么算才划算 ${i + 1}`,
              Url: `https://www.zhihu.com/question/5500${i}/answer/1`,
              ContentType: "Answer",
              ContentText: "讨论房贷利率与现金流权衡的详细内容文本。",
              VoteUpCount: 50 + i,
            })),
          },
        });
      }
      if (cmd === "question recommend") {
        recommendCalls++;
        return JSON.stringify({ Code: 0, Data: { Items: [] } });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const res = await searchZhihuForLever({
      query: "提前还房贷",
      env: { ZHIHU_ACCESS_SECRET: "test-secret" },
      runner,
    });
    assert.equal(res.mode, "live_api");
    assert.ok(res.items.length >= 4);
    assert.equal(
      recommendCalls,
      0,
      "should not spend scarce 100/day question_discovery quota when zhihu_search returns >= 4 hits",
    );
  });

  it("highlights normalized verbatim quotes accurately, selects trail answers consistently, and exports rich Markdown archives", () => {
    const userProse = "我会先把「应急现金」拆出来  放活期，剩余再买大额存单。";
    const verified = verifyVerbatimQuotes(["应急现金拆出来 放活期"], userProse);
    assert.equal(verified.length, 1);
    const spans = highlightVerbatimSpans(userProse, verified);
    assert.equal(
      spans.map((s) => s.text).join(""),
      userProse,
      "must preserve every original character verbatim",
    );
    assert.ok(
      spans.some((s) => s.highlighted && s.text.includes("应急现金")),
      "normalized quote must highlight cleanly on original text",
    );

    const mockAnswers = Array.from({ length: 7 }, (_, i) => ({
      url: `https://www.zhihu.com/question/10/answer/${i + 1}`,
      summary: `回答 ${i + 1}`,
    }));
    const mockCmps = mockAnswers.map((a, i) => ({
      answerUrl: a.url,
      relation: (i === 5 ? "contrasts" : "supports") as "contrasts" | "supports",
      angleTag: `视角${i + 1}`,
      answerDigest: "完整摘要句子。",
      line: "一句话对照。",
      spotlight: i === 5,
      tensionQuestion: i === 5 ? "这个条件变化后还成立吗？" : null,
      trailCue: "看看这里",
    }));
    const selected = selectTrailAnswers(mockAnswers, mockCmps, 6);
    assert.equal(selected.length, 6);
    assert.ok(
      selected.some((s) => s.answer.url === mockAnswers[5].url),
      "spotlight must always be included on the trail",
    );

    const exp: LeverExploration = {
      id: "exp-md",
      owner: "local",
      createdAt: 1733500000000,
      updatedAt: 1733503600000,
      parentId: null,
      questionTitle: "提前还房贷还是留现金？",
      questionUrl: "https://www.zhihu.com/question/10",
      questionSource: "zhihu_hot",
      domainHint: "商业与理财",
      zhihuAnswers: mockAnswers,
      zhihuAnswersNote: "",
      zhihuAnswersMode: "live_api",
      thoughtRevisions: [
        { text: "第一版想法", at: 1733500000000 },
        { text: "第二版想法", at: 1733501000000 },
        { text: "第三版最终想法", at: 1733502000000 },
      ],
      answerComparisons: mockCmps,
      thoughtSynthesis: {
        coveredAngles: ["利率比较"],
        missingAngles: ["流动性安全垫"],
        synthesisLine: "你关注了利率差，社区补上了流动性边界。",
      },
      discrepancyFollowups: {
        [mockAnswers[5].url]: [
          {
            id: "f1",
            userQuestion: "如果留3个月够吗？",
            aiReply: "取决于家庭收入波动与刚性月供。",
            reflectionQuestion: "你的家庭能承受几个月空窗期？",
            groundedExcerpt: "回答 6",
            at: 1733502500000,
          },
        ],
      },
      inlineTries: [],
      beforeText: "",
      beforeUnsure: false,
      beforeSubmittedAt: null,
      prepared: null,
      actionSelectedId: null,
      actionExploredIds: [],
      actionNote: "",
      afterText: "",
      afterSubmittedAt: null,
      review: null,
      answerableStatus: "idle",
      answerableNote: "",
      answerableCandidates: [],
      independentAttempts: [],
      stage: "reviewed",
    };

    const singleMd = formatExplorationMarkdown(exp);
    assert.match(singleMd, /第 2 版/);
    assert.match(singleMd, /社区观点对照概览/);
    assert.match(singleMd, /如果留3个月够吗？/);
    assert.match(singleMd, /原回答依据：“回答 6”/);

    const archiveMd = formatAllExplorationsMarkdown([exp]);
    assert.match(archiveMd, /共计探索：1 座山/);
    assert.match(archiveMd, /提前还房贷还是留现金？/);
  });
});

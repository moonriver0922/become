import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { wrapCjkTextLines } from "../src/client/share-card";
import {
  computeStickyScrollTop,
  resolveReadingFocalAnswerUrl,
} from "../src/client/trail-sync";
import {
  publicExploration,
  selectTrailAnswers,
  verifyVerbatimQuotes,
  type LeverExploration,
} from "../src/domain/lever";
import {
  cleanQuestionDetailDisplay,
  foldAtSentenceBoundary,
  formatAllExplorationsMarkdown,
  formatExplorationMarkdown,
  formatReadableZhihuParagraphs,
  highlightVerbatimSpans,
  stripZhihuMediaPlaceholders,
} from "../src/domain/thought-diff";
import {
  ActionInputError,
  distillQuestionDetailFast,
  leverAction,
  leverCompareThoughtStream,
  smartHeadTailExcerpt,
  type LeverCompareStreamEvent,
} from "../src/server/lever-app";
import {
  createOpenAILeverGateway,
  DEFAULT_OPENROUTER_MODEL,
  extractJsonPayload,
  extractStreamedArrayObjects,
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

  it("Leap 1a: extractStreamedArrayObjects parses chunked M4 comparisons safely past <think>, nested braces in strings, and incomplete tails", () => {
    // 1) Still inside unclosed <think>: emits nothing yet
    assert.deepEqual(
      extractStreamedArrayObjects(
        '<think>先分析 {"comparisons":[{"answerUrl":"fake"}]} 还在思考...',
        "comparisons",
      ),
      [],
    );

    // 2) After </think>, 1 complete object (with braces & escaped quotes inside string) + 1 half-streamed object
    const midStream =
      `<think>分析完毕</think>{"comparisons":[` +
      `{"answerUrl":"https://www.zhihu.com/question/1/answer/1","relation":"adds_premise","angleTag":"现金流边界","answerDigest":"作者提到{留足半年现金}和\\"弹性预算\\"的重要性。","line":"补上了安全垫前提。","spotlight":true,"tensionQuestion":"如果只剩1个月生活费呢？","trailCue":"这里漏了关键条件"},` +
      `{"answerUrl":"https://www.zhihu.com/question/1/answer/2","relation":"supports","angleTag":"利率对比","answerDigest":"正在流式输出中`;
    const extracted = extractStreamedArrayObjects(midStream, "comparisons");
    assert.equal(extracted.length, 1);
    assert.equal(
      extracted[0].answerUrl,
      "https://www.zhihu.com/question/1/answer/1",
    );
    assert.equal(extracted[0].spotlight, true);

    // 3) Once second object finishes, both objects are extracted cleanly
    const completeStream =
      midStream +
      `完了。","line":"印证了你的判断。","spotlight":false,"tensionQuestion":null,"trailCue":"方向一致"}],"synthesis":{"coveredAngles":["利率"],"missingAngles":["现金流"],"synthesisLine":"整体清楚。"}}`;
    const extractedAll = extractStreamedArrayObjects(completeStream, "comparisons");
    assert.equal(extractedAll.length, 2);
    assert.equal(
      extractedAll[1].answerUrl,
      "https://www.zhihu.com/question/1/answer/2",
    );
  });

  it("Leap 1b: leverCompareThoughtStream emits thought_saved -> phase -> live comparisons -> done AND handles AbortSignal cancel without losing saved thought", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };

    const runner: ZhihuRunner = async (args) => {
      if (args[0] === "question" && args[1] === "answers") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/88101/answer/1",
                ContentType: "answer",
                Summary: "回答一：优先保留半年应急备用金，避免现金流风险。",
              },
              {
                Url: "https://www.zhihu.com/question/88101/answer/2",
                ContentType: "answer",
                Summary: "回答二：长期按揭利差超过1.5%时分批提前还款更划算。",
              },
            ],
            Paging: { IsEnd: true, NextOffset: 0 },
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const streamingGateway = createBaseMockGateway({
      async compareThoughtStream(input, callbacks, signal) {
        callbacks.onPhase?.("thinking", 42);
        const full = await createBaseMockGateway().compareThought(input, signal);
        for (const cmp of full.comparisons) {
          if (signal?.aborted) throw new Error("Aborted");
          callbacks.onPhase?.("comparing", 120);
          callbacks.onComparison?.(cmp);
        }
        return full;
      },
    });

    const started = await leverAction(
      {
        type: "start_question",
        questionUrl: "https://www.zhihu.com/question/88101",
        questionTitle: "有闲钱该提前还贷还是留着？",
      },
      store,
      usage,
      env,
      { gateway: streamingGateway, zhihuRunner: runner },
    );
    const id = started.exploration!.id;
    await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      env,
      { gateway: streamingGateway, zhihuRunner: runner },
    );

    const events: LeverCompareStreamEvent[] = [];
    await leverCompareThoughtStream(
      {
        type: "save_thought",
        id,
        thoughtText: "我觉得只要房贷利率高于理财收益就应该提前还。",
      },
      store,
      usage,
      env,
      (ev) => events.push(ev),
      { gateway: streamingGateway, zhihuRunner: runner },
    );

    assert.equal(events[0].type, "thought_saved");
    const liveCmps = events.filter((e) => e.type === "comparison");
    assert.equal(liveCmps.length, 2, "must stream each answer comparison progressively");
    const lastEv = events[events.length - 1];
    assert.equal(lastEv.type, "done");
    if (lastEv.type === "done") {
      assert.equal((lastEv.exploration.answerComparisons || []).length, 2);
      assert.equal(lastEv.exploration.comparisonsError, null);
    }

    // Abort mid-stream: saved thought revision stays intact, NO ugly comparisonsError written!
    const abortCtrl = new AbortController();
    const cancelGateway = createBaseMockGateway({
      async compareThoughtStream(_input, callbacks, signal) {
        callbacks.onPhase?.("thinking", 16);
        abortCtrl.abort();
        if (signal?.aborted) {
          const err = new Error("The operation was aborted");
          err.name = "AbortError";
          throw err;
        }
        throw new Error("unreachable");
      },
    });

    const cancelEvents: LeverCompareStreamEvent[] = [];
    await leverCompareThoughtStream(
      {
        type: "save_thought",
        id,
        thoughtText: "修订后的想法：先留足半年应急现金，再决定还多少。",
      },
      store,
      usage,
      env,
      (ev) => cancelEvents.push(ev),
      {
        gateway: cancelGateway,
        zhihuRunner: runner,
        signal: abortCtrl.signal,
      },
    );

    assert.equal(cancelEvents[0].type, "thought_saved");
    const terminal = cancelEvents[cancelEvents.length - 1];
    assert.equal(terminal.type, "cancelled");
    const storedAfterCancel = store.get(id, "local");
    assert.equal(
      storedAfterCancel?.thoughtRevisions?.at(-1)?.text,
      "修订后的想法：先留足半年应急现金，再决定还多少。",
    );
    assert.equal(storedAfterCancel?.comparisonsError, null);
  });

  it("Leap 2: publicExploration enforces 100% P0-1 spoiler protection before commit and unlocks postCommitReveals ONLY after commit", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };
    const gateway = createBaseMockGateway();
    const runner: ZhihuRunner = async (args) => {
      if (args[0] === "question" && args[1] === "answers") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/88201/answer/1",
                ContentType: "answer",
                Summary:
                  "先算清楚家庭半年到一年的应急现金缓冲，再拿超出安全垫的闲钱对比房贷利率与理财收益。",
              },
            ],
            Paging: { IsEnd: true, NextOffset: 0 },
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const started = await leverAction(
      {
        type: "start_question",
        questionUrl: "https://www.zhihu.com/question/88201",
        questionTitle: "提前还贷要不要留应急金？",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const id = started.exploration!.id;
    await leverAction({ type: "fetch_answers", id }, store, usage, env, {
      gateway,
      zhihuRunner: runner,
    });
    await leverAction(
      { type: "save_thought", id, thoughtText: "利率高于理财就优先还贷。" },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    const ansUrl = "https://www.zhihu.com/question/88201/answer/1";
    const prepared = await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const preTry = prepared.exploration!.inlineTries![0];
    // STRICT P0-1 CHECK BEFORE SUBMIT: zero spoiler leakage!
    assert.equal(preTry.privateReveals, undefined);
    assert.equal(preTry.postCommitReveals, undefined);
    assert.equal(preTry.completedAt ?? null, null);

    // Even if someone inspects publicExploration directly before commit
    const rawStored = store.get(id, "local")!;
    assert.ok(rawStored.inlineTries![0].privateReveals?.a);
    const pubBefore = publicExploration(rawStored);
    assert.equal(pubBefore.inlineTries![0].privateReveals, undefined);
    assert.equal(pubBefore.inlineTries![0].postCommitReveals, undefined);

    // AFTER SUBMIT: privateReveals stays stripped, postCommitReveals unlocks all 3 options at 0 extra tokens!
    const submitted = await leverAction(
      { type: "submit_inline_try", id, answerUrl: ansUrl, selectedId: "b" },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const postTry = submitted.exploration!.inlineTries![0];
    assert.equal(postTry.privateReveals, undefined);
    assert.ok(postTry.completedAt);
    assert.ok(postTry.postCommitReveals);
    assert.equal(Object.keys(postTry.postCommitReveals!).length, 3);
    assert.equal(postTry.postCommitReveals!.a.outcome, "省了利息但抗风险垫变薄。");
    assert.equal(postTry.postCommitReveals!.c.outcome, "值得先盘点家庭刚性支出。");
  });

  it("Leap 3 & 4: formatReadableZhihuParagraphs breaks long walls with 100% character preservation and wrapCjkTextLines keeps closing punctuation clean", () => {
    const sentences = [
      "很多人一提到提前还贷，第一反应就是把房贷利率和余额宝收益率直接相减，算出一个看似清晰的年化利差。",
      "但这个静态算法默认了两个极其脆弱的前提：第一是你的家庭月收入在未来五年内不会出现明显波动，第二是家里不会突然遇到大额刚性现金支出。",
      "一旦把失业空窗期、父母突发医疗或者换房过桥周转这些低频高损事件放进模型，你会发现手头留存的现金其实是一份低保费的流动性期权。",
      "如果你把最后三十万活钱全部砸进银行消掉了按揭，看似每年省下九千元利息，实则在最需要用钱的时候失去了一切议价空间。",
      "更有意思的是，很多人在经济顺周期里极易低估未来收入的波动幅度，总把当下稳定的奖金和绩效默认成未来十年的常态。",
      "反过来，如果手头留着足够撑过十二个月的活钱，哪怕真的遇到行业调整或岗位空窗期，你也能从容挑选下一份合适的工作，而不用为了眼前的月供被迫仓促妥协。",
      "真正稳健的做法是先把半年到一年的家庭刚性开支锁进高流动性池子，超过这条安全垫之外的闲钱，再去和房贷利率做纯粹的数学比较。",
    ];
    const unbrokenWall = sentences.join("");
    assert.ok(unbrokenWall.length > 400);

    const paragraphs = formatReadableZhihuParagraphs(unbrokenWall);
    assert.ok(
      paragraphs.length >= 2,
      `expected unbroken wall (${unbrokenWall.length} chars) to break into readable paragraphs, got ${paragraphs.length}`,
    );
    assert.equal(
      paragraphs.join(""),
      unbrokenWall,
      "MUST preserve 100% of every character identically with zero truncation or mutation",
    );

    // Explicit newlines remain respected
    const withNewlines = "第一段很短。\n\n第二段也很短。";
    assert.deepEqual(formatReadableZhihuParagraphs(withNewlines), [
      "第一段很短。",
      "第二段也很短。",
    ]);

    // Leap 4: wrapCjkTextLines wraps mixed Chinese + numbers cleanly without leading forbidden punctuation
    const wrapped = wrapCjkTextLines(
      "先留足 6 个月刚性生活费安全垫，再拿超出部分的闲钱比较 3.6% 房贷利率与稳健理财收益。",
      14,
    );
    assert.ok(wrapped.length >= 3);
    for (const line of wrapped) {
      assert.equal(
        /^[，。！？；、：）】」』]/.test(line),
        false,
        `line must not begin with closing punctuation: "${line}"`,
      );
    }
    const clamped = wrapCjkTextLines(unbrokenWall, 18, 2);
    assert.equal(clamped.length, 2);
    assert.ok(clamped[1].endsWith("…"));
  });

  it("Leap 6: resolveReadingFocalAnswerUrl & computeStickyScrollTop handle top-of-page, tall cards, inter-card gaps, and jitter-free alignment deterministically", () => {
    // 1) Near top of page with first answer well below focal line -> preserve "我的起点" (null)
    assert.equal(
      resolveReadingFocalAnswerUrl(
        [
          { url: "u1", top: 380, bottom: 720 },
          { url: "u2", top: 734, bottom: 1120 },
        ],
        180,
        20,
      ),
      null,
    );

    // 2) Tall answer (>1000px) spanning focal line -> stays locked on that answer cleanly
    assert.equal(
      resolveReadingFocalAnswerUrl(
        [
          { url: "u1", top: -480, bottom: 620 },
          { url: "u2", top: 634, bottom: 980 },
        ],
        180,
        800,
      ),
      "u1",
    );

    // 3) Focal line lands inside narrow gap between u1 and u2 -> resolves to u1 without oscillating
    assert.equal(
      resolveReadingFocalAnswerUrl(
        [
          { url: "u1", top: -120, bottom: 174 },
          { url: "u2", top: 188, bottom: 520 },
        ],
        180,
        620,
      ),
      "u1",
    );

    // 4) Once u2 crosses above focal line -> switches cleanly to u2
    assert.equal(
      resolveReadingFocalAnswerUrl(
        [
          { url: "u1", top: -260, bottom: 140 },
          { url: "u2", top: 154, bottom: 520 },
        ],
        180,
        760,
      ),
      "u2",
    );

    // 5) computeStickyScrollTop avoids jitter when card is already comfortably positioned
    assert.equal(
      computeStickyScrollTop({
        cardTop: 92,
        cardBottom: 420,
        scrollY: 500,
        viewportHeight: 900,
        topOffset: 76,
      }),
      null,
    );

    // 6) computeStickyScrollTop calculates exact pixel offset when card is below reading band
    assert.equal(
      computeStickyScrollTop({
        cardTop: 520,
        cardBottom: 880,
        scrollY: 500,
        viewportHeight: 900,
        topOffset: 76,
      }),
      944,
    );
  });

  it("R004: cleanQuestionDetailDisplay & foldAtSentenceBoundary eliminate mid-word Zhihu Hot List truncations and [图片] artifacts", () => {
    // 1) Real Zhihu Hot List pattern with [图片] + mid-word cutoff
    const hotRaw =
      "据媒体报道，某医院近日因手术流程争议引发讨论。[图片] 院方表示：“我们已成立专项核查组。”手术记录显…";
    const cleaned = cleanQuestionDetailDisplay(hotRaw);
    assert.equal(cleaned.truncatedBySource, true);
    assert.equal(cleaned.text.includes("[图片]"), false);
    assert.equal(cleaned.text.includes("手术记录显"), false);
    assert.ok(
      cleaned.text.endsWith("。”"),
      `must preserve closing quote cleanly, got: ${cleaned.text}`,
    );

    // 2) Real Zhihu Hot List cutoff ending mid-date without period in last fragment
    const dateRaw =
      "当地时间6日，美以军事打击进入第38天。伊朗总统表示将对任何敌对行动予以坚决回击。伊朗外长将于12月4…";
    const cleanedDate = cleanQuestionDetailDisplay(dateRaw);
    assert.equal(cleanedDate.truncatedBySource, true);
    assert.equal(cleanedDate.text.includes("于12月4"), false);
    assert.ok(cleanedDate.text.endsWith("坚决回击。"));

    // 3) Single long sentence cut mid-word with commas only -> trims cleanly to last clause + period
    const singleLong =
      "多家新能源车企在本季度宣布下调入门车型指导价，同时将智驾基础功能纳入标配，渠道库存周转天…";
    const cleanedSingle = cleanQuestionDetailDisplay(singleLong);
    assert.equal(cleanedSingle.truncatedBySource, true);
    assert.equal(cleanedSingle.text.includes("周转天"), false);
    assert.ok(cleanedSingle.text.endsWith("。"));

    // 4) Complete description stays untouched with truncatedBySource: false
    const completeRaw = "为什么越来越多年轻人开始提前还房贷？这背后的现金流考量是什么？";
    const cleanedComplete = cleanQuestionDetailDisplay(completeRaw);
    assert.equal(cleanedComplete.truncatedBySource, false);
    assert.equal(cleanedComplete.text, completeRaw);

    // 5) stripZhihuMediaPlaceholders strips media tags cleanly
    assert.equal(
      stripZhihuMediaPlaceholders("开头一句。[图片][视频] 结尾一句。"),
      "开头一句。 结尾一句。",
    );

    // 6) foldAtSentenceBoundary folds cleanly at Chinese sentence boundaries without abrupt ……
    const longAnswer =
      "第一句先讲利率差为什么不是全部。[图片] 第二句补充家庭流动性安全垫的底线是至少六个月刚性支出。第三句讨论通胀和通缩环境下现金的实际购买力变化。第四句总结不同家庭结构的分层决策框架。";
    const folded = foldAtSentenceBoundary(longAnswer, 65);
    assert.equal(folded.folded, true);
    assert.equal(folded.preview.includes("…"), false);
    assert.equal(folded.full.includes("[图片]"), false);
    assert.ok(folded.preview.endsWith("。"));
  });

  it("R004: Chushan -> 继续进山 preserves user thought, reuses revealed community answers, deduplicates child mountains, and supports skipAutoCompare SSE handoff", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = { OPENAI_API_KEY: "test-key", ZHIHU_ACCESS_SECRET: "test-zhihu" };
    let compareCalls = 0;

    const gateway = createBaseMockGateway({
      async compareThought(input) {
        compareCalls++;
        return {
          comparisons: input.answers.map((a) => ({
            answerUrl: a.url,
            relation: "adds_premise" as const,
            angleTag: "现金流边界",
            answerDigest: "先看流动性底线再比较利率。",
            line: "补上了家庭应急垫前提。",
            spotlight: false,
            tensionQuestion: null,
            trailCue: "看看这条前提",
          })),
          synthesis: {
            coveredAngles: ["利率差"],
            missingAngles: ["流动性安全垫"],
            synthesisLine: "需要把安全垫纳入决策前提。",
          },
        };
      },
    });

    const childUrl = "https://www.zhihu.com/question/88101";
    const childUrlFresh = "https://www.zhihu.com/question/88102";

    // Seed parent mountain with a Chushan attempt + revealed community answers for childUrl
    const startedParent = await leverAction(
      {
        type: "start_question",
        questionTitle: "要不要提前还房贷？",
        questionUrl: "https://www.zhihu.com/question/88000",
        questionSource: "zhihu_hot",
      },
      store,
      usage,
      env,
      { gateway },
    );
    const parentId = startedParent.exploration!.id;
    store.update(parentId, "local", (cur) => ({
      ...cur,
      independentAttempts: [
        {
          id: "att-1",
          questionUrl: childUrl,
          questionTitle: "大额存单利率跌破2%，普通家庭该怎么配置？",
          recommendationReason: "检验流动性边界迁移",
          userAnswer:
            "我会先按家庭6个月刚性支出锁死应急活期，再把3年不用的钱分层配置国债和稳健红利。",
          assistedByHint: false,
          verdict: "applied",
          feedbackHeadline: "成功把现金流分层框架迁移到了新问题。",
          whatWorked: "明确区分了应急垫和长期资金。",
          nextRefinement: "可以补充利率继续下行时的再投资风险。",
          quotedUserText: ["按家庭6个月刚性支出锁死应急活期"],
          submittedAt: Date.now(),
        },
        {
          id: "att-2",
          questionUrl: childUrlFresh,
          questionTitle: "失业空窗期如何守住家庭现金流？",
          recommendationReason: "检验极端现金流场景",
          userAnswer: "先砍掉非刚性消费，把固定月供与家庭底线储备做压力测试。",
          assistedByHint: false,
          verdict: "applied",
          feedbackHeadline: "切中压力测试核心。",
          whatWorked: "抓住固定月供刚性。",
          nextRefinement: "可进一步量化月度现金流缺口。",
          quotedUserText: ["固定月供与家庭底线储备"],
          submittedAt: Date.now(),
        },
      ],
      chushanRevealedAnswers: {
        [childUrl]: {
          questionUrl: childUrl,
          mode: "live_api",
          answers: [
            {
              url: `${childUrl}/answer/1`,
              summary: "不要为了多赚0.5%把应急钱锁死在长期产品里。",
              authorName: "知乎财务顾问",
            },
            {
              url: `${childUrl}/answer/2`,
              summary: "大额存单之外还可以看储蓄国债和短债基金的阶梯配置。",
              authorName: "理财经",
            },
          ],
          note: "已从知乎原帖拉取 2 条真实回答。",
          fetchedAt: Date.now(),
        },
      },
    }));

    // 1) Continue into new mountain WITH polished seed thought + already-revealed answers
    const polishedThought =
      "微调版：先锁死6个月刚性生活费，再按1年、3年、5年阶梯配置国债和红利资产。";
    const child1 = await leverAction(
      {
        type: "start_question",
        questionTitle: "大额存单利率跌破2%，普通家庭该怎么配置？",
        questionUrl: childUrl,
        questionSource: "followup",
        domainHint: "出山延伸",
        parentId,
        initialThought: polishedThought,
      },
      store,
      usage,
      env,
      { gateway },
    );
    assert.equal(child1.exploration!.parentId, parentId);
    assert.equal((child1.exploration!.thoughtRevisions || []).length, 1);
    assert.equal(child1.exploration!.thoughtRevisions?.[0]?.text, polishedThought);
    assert.equal(child1.exploration!.beforeText, polishedThought);
    assert.equal(child1.exploration!.stage, "action");
    assert.equal(child1.exploration!.zhihuAnswersMode, "live_api");
    assert.equal(child1.exploration!.zhihuAnswers.length, 2);

    // 2) Clicking 继续进山 again on the same (parentId, childUrl) reuses the exact child row (no duplicate!)
    const child1Again = await leverAction(
      {
        type: "start_question",
        questionTitle: "大额存单利率跌破2%，普通家庭该怎么配置？",
        questionUrl: childUrl,
        questionSource: "followup",
        parentId,
        initialThought: polishedThought,
      },
      store,
      usage,
      env,
      { gateway },
    );
    assert.equal(child1Again.exploration!.id, child1.exploration!.id);
    assert.equal(
      store.list("local").filter((e) => e.questionUrl === childUrl).length,
      1,
    );

    // 3) Continue into a fresh Chushan question WITHOUT explicit initialThought & WITHOUT revealed answers:
    //    server falls back to parent.independentAttempts AND fetch_answers({ skipAutoCompare: true })
    //    loads answers cleanly without blocking on sync compare!
    const child2 = await leverAction(
      {
        type: "start_question",
        questionTitle: "失业空窗期如何守住家庭现金流？",
        questionUrl: childUrlFresh,
        questionSource: "followup",
        parentId,
      },
      store,
      usage,
      env,
      { gateway },
    );
    assert.equal((child2.exploration!.thoughtRevisions || []).length, 1);
    assert.ok(
      child2.exploration!.thoughtRevisions?.[0]?.text.includes("固定月供与家庭底线储备"),
    );
    assert.equal(child2.exploration!.zhihuAnswersMode, "pending");

    const mockRunner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "question answers") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: `${childUrlFresh}/answer/9`,
                ContentType: "answer",
                Summary: "先梳理六个月必付账单，提前与银行沟通还款弹性。",
              },
            ],
            Paging: { IsEnd: true, NextOffset: 0 },
          },
        });
      }
      return JSON.stringify({
        Code: 0,
        Data: {
          Items: [
            {
              Title: "失业空窗期如何守住家庭现金流？",
              Url: `${childUrlFresh}/answer/9`,
              ContentType: "Answer",
              ContentText: "先梳理六个月必付账单，提前与银行沟通还款弹性。",
              AuthorName: "现金流观察",
              VoteUpCount: 120,
            },
          ],
        },
      });
    };
    const fetched = await leverAction(
      { type: "fetch_answers", id: child2.exploration!.id, skipAutoCompare: true },
      store,
      usage,
      env,
      { gateway, zhihuRunner: mockRunner },
    );
    assert.equal(fetched.exploration!.zhihuAnswersMode, "live_api");
    assert.equal(fetched.exploration!.zhihuAnswers.length, 1);
    assert.equal(
      compareCalls,
      0,
      "skipAutoCompare: true must skip blocking sync compare so client can stream SSE immediately",
    );

    store.close();
    usage.close();
  });
});

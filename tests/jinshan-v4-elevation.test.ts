import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseHashRoute, serializeHashRoute } from "../src/client/hash-router";
import {
  findCurrentInlineTry,
  MAX_FOLLOWUPS_PER_ANSWER,
  sanitizeAiProse,
} from "../src/domain/lever";
import {
  diffChineseThoughts,
  formatExplorationMarkdown,
  highlightVerbatimSpans,
} from "../src/domain/thought-diff";
import { distillQuestionDetailFast, leverAction, leverState } from "../src/server/lever-app";
import {
  createOpenAILeverGateway,
  DEFAULT_OPENROUTER_MODEL,
  extractJsonPayload,
  type LeverModelGateway,
} from "../src/server/lever-model";
import { LeverStore } from "../src/server/lever-store";
import { discoverAnswerablePool, fetchZhihuHotList } from "../src/server/lever-zhihu";
import { Store } from "../src/server/store";
import { createZhihuHttpRunner } from "../src/server/zhihu/http-runner";
import type { ZhihuRunner } from "../src/server/zhihu/questions";

function createMockGateway(overrides?: Partial<LeverModelGateway>): LeverModelGateway {
  return {
    async compareThought(input) {
      return {
        comparisons: input.answers.map((a, idx) => ({
          answerUrl: a.url,
          relation: idx === 0 ? "adds_premise" : "supports",
          angleTag: idx === 0 ? "流动性安全垫" : "长期收益",
          answerDigest: "这位答主提醒先留够半年现金缓冲，再考虑提前还贷。",
          line: "补上了应急现金垫这个关键前提。",
          spotlight: idx === 0,
          tensionQuestion: idx === 0 ? "如果还完只剩1个月生活费，原判断还成立吗？" : null,
          trailCue: idx === 0 ? "这里漏了一个关键条件" : "和你想得比较接近",
        })),
        synthesis: {
          coveredAngles: ["利率比较"],
          missingAngles: ["现金流缓冲"],
          synthesisLine: "你已经想到利率差，答主补充了流动性边界。",
        },
      };
    },
    async designInlineTry() {
      return {
        mode: "predict_verify",
        userPremise: "只看利率差",
        shiftCondition: "还完只剩1个月生活费",
        prompt: "若提前还贷后仅剩1个月生活费，你还会优先还贷吗？",
        options: [
          {
            id: "a",
            label: "会，先省利息",
            stance: "hold",
            outcome: "短期省了利息，但抗风险能力会明显变脆弱。",
            explanation: "一旦遇到突发支出，可能被迫高息借贷。",
            reflectionPrompt: "如果把应急现金垫算进来，你会怎么改写前提？",
          },
          {
            id: "b",
            label: "不会，先留够现金垫",
            stance: "qualify",
            outcome: "你补上了流动性前提。",
            explanation: "先保证 6 个月现金安全垫，再用余钱对比利率更稳妥。",
            reflectionPrompt: "你现在会怎么重新表述提前还贷的成立条件？",
          },
          {
            id: "c",
            label: "还不确定",
            stance: "unsure",
            outcome: "先保留判断是合理的。",
            explanation: "这取决于收入稳定性与应急储蓄规模。",
            reflectionPrompt: "对你自己而言，最少需要留几个月生活费才踏实？",
          },
        ],
        boundaryNote: null,
      };
    },
    async reviewQuickRewrite() {
      return {
        outcome: "表述更具体了。",
        explanation: "补上了受众前提。",
        quotedUserText: [],
      };
    },
    async distillChushanInsight() {
      return {
        evidenceSufficient: true,
        insufficientReason: null,
        demonstratedInsight: "做财务决策不能只看单一利率差，还要先看流动性安全垫。",
        answerableQueries: ["大额存单 提前支取", "信用贷 提前还款", "理财 流动性 收益"],
      };
    },
    async prepare() {
      throw Error("not used");
    },
    async review() {
      throw Error("not used");
    },
    async matchAnswerable(input) {
      return input.candidates.slice(0, 1).map((c) => ({
        candidateUrl: c.url,
        reason: "同样需要权衡收益差与现金流动性安全垫。",
      }));
    },
    async reviewAttempt(input) {
      const snippet = input.userAnswer.slice(0, Math.min(12, input.userAnswer.length));
      return {
        verdict: "applied",
        quotedUserText: [snippet],
        feedbackHeadline: "把流动性边界迁移到了新问题里。",
        whatWorked: "你先界定了应急现金底线，再讨论收益。",
        nextRefinement: "还可以补充资金在未来两年的确定性用途。",
      };
    },
    async answerDiscrepancyFollowup(input) {
      return {
        reply: `围绕「${input.userQuestion}」，这位答主真正卡在突发开支时的现金周转，而不是单纯的利率高低！`,
        reflectionQuestion: "如果把收入波动也算进来，你的底线会变化吗？",
        groundedExcerpt: input.answerSummary.slice(0, 18),
      };
    },
    ...overrides,
  };
}

describe("Jinshan v4 100x Quality Elevation (D-051)", () => {
  it("diffChineseThoughts, highlightVerbatimSpans, formatExplorationMarkdown & sanitizeAiProse work deterministically", () => {
    const diff = diffChineseThoughts(
      "只要投资收益低于房贷利率，就应该优先提前还贷。",
      "在留足半年应急现金垫的前提下，只要投资收益低于房贷利率，才应该优先提前还贷。",
    );
    assert.equal(diff.changed, true);
    assert.ok(diff.addedChars >= 10);
    assert.ok(diff.afterSegments.some((s) => s.kind === "added" && s.text.includes("半年应急现金垫")));
    assert.ok(diff.afterSegments.some((s) => s.kind === "same" && s.text.includes("房贷利率")));

    const same = diffChineseThoughts("完全一样。", "完全一样。");
    assert.equal(same.changed, false);

    // Smooth Chinese diff: "我直觉觉得..." -> "...我觉得..." must NOT split "直觉觉得" into choppy 1-char islands
    const smooth = diffChineseThoughts(
      "我直觉觉得这件事不能只看表面情绪。",
      "看完不同答主后，我觉得这件事不能只看表面情绪。",
    );
    assert.equal(
      smooth.beforeSegments.map((s) => s.text).join(""),
      "我直觉觉得这件事不能只看表面情绪。",
    );
    assert.ok(
      smooth.beforeSegments.some((s) => s.kind === "removed" && s.text === "直觉"),
      "Should cleanly mark '直觉' as a single removed span",
    );

    const spans = highlightVerbatimSpans(
      "我觉得不能只看利率差，必须先留够半年生活费作为安全垫。",
      ["半年生活费", "不能只看利率差"],
    );
    assert.equal(spans.map((s) => s.text).join(""), "我觉得不能只看利率差，必须先留够半年生活费作为安全垫。");
    assert.equal(spans.filter((s) => s.highlighted).length, 2);

    assert.equal(sanitizeAiProse("这点很关键！不要忽略!!"), "这点很关键。不要忽略。");

    const extracted = extractJsonPayload("\uFEFF<think>reasoning</think>\n```json\n{\"ok\": true,}\n```");
    assert.deepEqual(extracted, { ok: true });

    const currentTry = findCurrentInlineTry(
      [
        { answerUrl: "https://www.zhihu.com/question/1/answer/1", thoughtVersion: 1, mode: "predict_verify", prompt: "old" },
        { answerUrl: "https://www.zhihu.com/question/1/answer/1", thoughtVersion: 2, mode: "predict_verify", prompt: "new" },
      ],
      "https://www.zhihu.com/question/1/answer/1",
      2,
    );
    assert.equal(currentTry?.prompt, "new");
  });

  it("hash-router round-trips all 5 routes and degrades malformed hashes safely", () => {
    const cases = [
      { name: "home" as const },
      { name: "footprint" as const },
      { name: "settings" as const },
      { name: "question" as const, id: "exp-123" },
      {
        name: "challenge" as const,
        id: "exp-123",
        candidateUrl: "https://www.zhihu.com/question/999888",
      },
    ];
    for (const c of cases) {
      assert.deepEqual(parseHashRoute(serializeHashRoute(c)), c);
    }
    assert.deepEqual(parseHashRoute(""), { name: "home" });
    assert.deepEqual(parseHashRoute("#/unknown/path"), { name: "home" });
    assert.deepEqual(parseHashRoute("#/c/exp-123"), { name: "question", id: "exp-123" });
  });

  it("fixes OpenRouter loadMore auto-compare, forwards questionDetail, resolves placeholder title & preserves rich Zhihu author metadata", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const openRouterEnv = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      OPENROUTER_MODEL: "minimax/minimax-m4",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };

    const compareCalls: Array<{ detail: string | null | undefined; answerCount: number }> = [];
    const gateway = createMockGateway({
      async compareThought(input) {
        compareCalls.push({
          detail: input.questionDetail,
          answerCount: input.answers.length,
        });
        return createMockGateway().compareThought(input);
      },
    });

    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "question answers") {
        const offset = Number(args[args.indexOf("--offset") + 1] || "0");
        if (offset === 0) {
          return JSON.stringify({
            Code: 0,
            Data: {
              Items: [
                {
                  Url: "https://www.zhihu.com/question/777001/answer/1",
                  ContentType: "answer",
                  Summary: "第一条回答：先看家庭应急资金和现金流安全垫，再算房贷利率差。",
                },
              ],
              Paging: { IsEnd: false, NextOffset: 6 },
            },
          });
        }
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/777001/answer/2",
                ContentType: "answer",
                Summary: "第二页回答：如果未来三年有大额教育或医疗开支，流动性的价值远高于 1% 利差。",
              },
            ],
            Paging: { IsEnd: true, NextOffset: 12 },
          },
        });
      }
      if (cmd === "search zhihu") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Title: "提前还房贷到底划算吗？",
                ContentType: "Answer",
                ContentText:
                  "第一条回答：先看家庭应急资金和现金流安全垫，再算房贷利率差，否则突发失业或医疗支出会非常被动。",
                Url: "https://www.zhihu.com/question/777001/answer/1",
                VoteUpCount: 420,
                CommentCount: 58,
                AuthorName: "林远",
                AuthorBadgeText: "注册会计师 · 金融答主",
                EditTime: 1764000000,
                AuthorityLevel: "3",
              },
            ],
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const st0 = leverState(store, usage, openRouterEnv);
    assert.equal(st0.voiceAvailable, false, "OpenRouter-only mode must not claim OpenAI voice transcription");

    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "知乎问题 #777001",
        questionUrl: "https://www.zhihu.com/question/777001",
        questionDetail: "某家庭房贷利率 3.6%，手头有 30 万存款，纠结是否提前还贷。",
        questionSource: "zhihu_url",
      },
      store,
      usage,
      openRouterEnv,
      { gateway, zhihuRunner: runner },
    );
    const id = started.exploration!.id;

    // Save thought while answers are still pending -> should resolve placeholder title & preserve rich author metadata
    const afterThought = await leverAction(
      { type: "save_thought", id, thoughtText: "只要理财跑不赢房贷利率，就应该优先提前还贷。" },
      store,
      usage,
      openRouterEnv,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(afterThought.exploration!.questionTitle, "提前还房贷到底划算吗？");
    const firstAnswer = afterThought.exploration!.zhihuAnswers[0];
    assert.equal(firstAnswer.authorBadgeText, "注册会计师 · 金融答主");
    assert.equal(firstAnswer.commentCount, 58);
    assert.equal(firstAnswer.editTime, 1764000000);
    assert.equal(compareCalls.length, 1);
    assert.match(compareCalls[0].detail || "", /房贷利率 3.6%/);

    // Load more answers on OpenRouter-only env -> MUST auto-compare AND forward questionDetail!
    const afterLoadMore = await leverAction(
      { type: "fetch_answers", id, loadMore: true },
      store,
      usage,
      openRouterEnv,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(afterLoadMore.exploration!.zhihuAnswers.length, 2);
    assert.equal(compareCalls.length, 2, "OpenRouter loadMore must trigger auto-comparison");
    assert.match(compareCalls[1].detail || "", /房贷利率 3.6%/);
    assert.equal(afterLoadMore.exploration!.answerComparisons?.length, 2);

    store.close();
    usage.close();
  });

  it("quota-smart discoverAnswerablePool prefers zhihu_search (5000/day) and skips scarce question_discovery (100/day) when search yields >= 6", async () => {
    const calledCmds: string[] = [];
    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      calledCmds.push(cmd);
      if (cmd === "search zhihu") {
        const q = args[args.indexOf("--query") + 1] || "q";
        const base = q.length * 1000;
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [1, 2, 3].map((n) => ({
              Title: `问题 ${q} #${n}`,
              ContentType: "Answer",
              ContentText: "这是一段足够长的知乎公开回答摘要内容，用于验证候选问题池召回。",
              Url: `https://www.zhihu.com/question/${base + n}/answer/99`,
              VoteUpCount: 50,
            })),
          },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    const pool = await discoverAnswerablePool({
      queries: ["提前还贷 流动性", "大额存单 支取", "现金流 安全垫"],
      blockedUrls: [],
      env: { ZHIHU_ACCESS_SECRET: "secret" },
      runner,
    });
    assert.equal(pool.mode, "live_api");
    assert.ok(pool.candidates.length >= 6);
    assert.equal(
      calledCmds.filter((c) => c === "question recommend").length,
      0,
      "Should NOT burn scarce question_discovery quota when zhihu_search returns >= 6 candidates",
    );
  });

  it("supports official zero-cost GET /api/v1/quota and surfaces explicit Code 30001 rate-limit notices", async () => {
    const urls: string[] = [];
    const httpRunner = createZhihuHttpRunner(async (input) => {
      const url = typeof input === "string" ? input : input.toString();
      urls.push(url);
      return new Response(
        JSON.stringify({
          Code: 0,
          Data: [
            {
              APIID: "zhihu_search",
              APIName: "知乎搜索",
              TotalQuota: 5000,
              TotalUsed: 120,
              RemainingQuota: 4880,
            },
          ],
        }),
        { status: 200 },
      );
    });

    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const res = await leverAction(
      { type: "fetch_zhihu_quota" },
      store,
      usage,
      { ZHIHU_ACCESS_SECRET: "test-secret" },
      { zhihuRunner: httpRunner },
    );
    assert.match(urls[0], /\/api\/v1\/quota\?APIIDs=hot_list%2Czhihu_search%2Cquestion_discovery/);
    assert.equal(res.quota!.mode, "live_api");
    assert.equal(res.quota!.items[0].remainingQuota, 4880);

    const rateLimited = await fetchZhihuHotList({
      env: { ZHIHU_ACCESS_SECRET: "test-secret" },
      runner: async () => JSON.stringify({ Code: 30001, Message: "rate limit" }),
    });
    assert.equal(rateLimited.mode, "unavailable");
    assert.match(rateLimited.note, /额度|频率限制/);

    store.close();
    usage.close();
  });

  it("enforces bounded Socratic follow-up (<=3 turns, zero thought mutation, verified grounding) and strict spoiler-free Chushan reveal gate", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = { OPENAI_API_KEY: "sk-test", ZHIHU_ACCESS_SECRET: "zhihu-secret" };
    const gateway = createMockGateway();

    let revealedFetchCount = 0;
    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "question answers") {
        const qUrl = args[args.indexOf("--question-url") + 1];
        if (qUrl === "https://www.zhihu.com/question/888002") {
          revealedFetchCount++;
          return JSON.stringify({
            Code: 0,
            Data: {
              Items: [
                {
                  Url: "https://www.zhihu.com/question/888002/answer/10",
                  ContentType: "answer",
                  Summary: "大额存单提前支取会按活期计息，流动性折损很明显，所以必须分层配置。",
                },
              ],
              Paging: { IsEnd: true },
            },
          });
        }
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Url: "https://www.zhihu.com/question/888001/answer/1",
                ContentType: "answer",
                Summary: "手头至少保留半年生活费作为现金流安全垫，再考虑提前还贷。",
              },
            ],
            Paging: { IsEnd: true },
          },
        });
      }
      if (cmd === "search zhihu") {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Title: "大额存单中途用钱怎么办？",
                ContentType: "Answer",
                ContentText: "大额存单提前支取会按活期计息，流动性折损很明显，所以必须分层配置。",
                Url: "https://www.zhihu.com/question/888002/answer/10",
                VoteUpCount: 88,
                AuthorName: "周晴",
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
        questionTitle: "提前还房贷还是留现金？",
        questionUrl: "https://www.zhihu.com/question/888001",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const id = started.exploration!.id;

    await leverAction(
      { type: "save_thought", id, thoughtText: "我直觉觉得利率高就该提前还。" },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    const ansUrl = "https://www.zhihu.com/question/888001/answer/1";
    for (let i = 1; i <= MAX_FOLLOWUPS_PER_ANSWER; i++) {
      const f = await leverAction(
        {
          type: "ask_discrepancy_followup",
          id,
          answerUrl: ansUrl,
          userQuestion: `追问第 ${i} 个条件如果变了呢？`,
        },
        store,
        usage,
        env,
        { gateway, zhihuRunner: runner },
      );
      assert.equal(f.exploration!.discrepancyFollowups?.[ansUrl]?.length, i);
      // Must sanitize stray exclamation mark & preserve grounded excerpt
      assert.equal(f.turn!.aiReply.includes("！"), false);
      assert.ok(f.turn!.groundedExcerpt);
      // Must NEVER mutate user's thoughtRevisions!
      assert.equal(f.exploration!.thoughtRevisions?.length, 1);
    }

    // 4th follow-up must fail cleanly at cap
    await assert.rejects(
      () =>
        leverAction(
          {
            type: "ask_discrepancy_followup",
            id,
            answerUrl: ansUrl,
            userQuestion: "第 4 次追问",
          },
          store,
          usage,
          env,
          { gateway, zhihuRunner: runner },
        ),
      /上限/,
    );

    // Load Chushan candidate
    const loaded = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const cand = loaded.exploration!.answerableCandidates[0];
    assert.equal(cand.url, "https://www.zhihu.com/question/888002");

    // STRICT SPOILER-FREE GATE: reveal_chushan_answers MUST FAIL before submission & make 0 fetches
    await assert.rejects(
      () =>
        leverAction(
          { type: "reveal_chushan_answers", id, questionUrl: cand.url },
          store,
          usage,
          env,
          { gateway, zhihuRunner: runner },
        ),
      /先不看答案提交/,
    );
    assert.equal(revealedFetchCount, 0);

    // Submit independent attempt
    await leverAction(
      {
        type: "submit_independent_answer",
        id,
        questionUrl: cand.url,
        questionTitle: cand.title,
        userAnswer: "我会先把应急现金拆出来放活期，剩余确认三年不用的钱再存大额存单。",
        assistedByHint: false,
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    // Now reveal_chushan_answers MUST succeed and return real community answers!
    const revealed = await leverAction(
      { type: "reveal_chushan_answers", id, questionUrl: cand.url },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    assert.equal(revealedFetchCount, 1);
    assert.equal(revealed.revealed!.answers.length, 1);
    assert.match(revealed.revealed!.answers[0].summary, /大额存单提前支取/);

    // Verify Markdown export includes question, thought, and independent attempt cleanly
    const md = formatExplorationMarkdown(revealed.exploration!);
    assert.match(md, /# 提前还房贷还是留现金？/);
    assert.match(md, /大额存单中途用钱怎么办？/);
    assert.match(md, /应急现金拆出来/);

    // Regression: preparing a fresh v2 inline try after thought revision must NEVER erase a completed v1 try!
    await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    await leverAction(
      { type: "submit_inline_try", id, answerUrl: ansUrl, selectedId: "b" },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    await leverAction(
      {
        type: "save_thought",
        id,
        thoughtText: "先留够半年现金垫，再用余钱对比房贷利率决定是否提前还。",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const afterV2Prep = await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const completedHistory = (afterV2Prep.exploration!.inlineTries || []).filter(
      (t) => t.answerUrl === ansUrl && Boolean(t.completedAt),
    );
    assert.equal(
      completedHistory.length,
      1,
      "Completed v1 inline try must be preserved when preparing a fresh v2 try",
    );

    store.close();
    usage.close();
  });

  it("D-052: defaults OpenRouter to minimax/minimax-m3.1-flash with latency routing, minimal reasoning, strict json_schema & clean HTTP 400 fallback", async () => {
    assert.equal(DEFAULT_OPENROUTER_MODEL, "minimax/minimax-m3.1-flash");

    const requests: Array<{
      model?: string;
      provider?: unknown;
      reasoning?: unknown;
      response_format?: { type?: string };
      systemContent: string;
    }> = [];

    const mockFetch: typeof fetch = async (_input, init) => {
      const body = JSON.parse(String(init?.body || "{}")) as {
        model?: string;
        provider?: unknown;
        reasoning?: unknown;
        response_format?: { type?: string };
        messages?: Array<{ role?: string; content?: string }>;
      };
      const sys =
        body.messages?.find((m) => m.role === "system")?.content || "";
      requests.push({
        model: body.model,
        provider: body.provider,
        reasoning: body.reasoning,
        response_format: body.response_format,
        systemContent: sys,
      });

      if (requests.length === 1) {
        return new Response(
          JSON.stringify({
            error: { message: "json_schema unsupported by backend" },
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(
        JSON.stringify({
          id: "chatcmpl-d052",
          object: "chat.completion",
          created: 1700000001,
          model: DEFAULT_OPENROUTER_MODEL,
          choices: [
            {
              index: 0,
              finish_reason: "stop",
              message: {
                role: "assistant",
                content:
                  '{"evidenceSufficient":true,"insufficientReason":null,"demonstratedInsight":"先比较流动性底线，再看固定收益或提前还贷利差。","answerableQueries":["大额存单 提前支取","房贷 提前还贷 现金流","消费维权 举证"]}',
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
    const res = await gw.distillChushanInsight({
      questionTitle: "提前还贷与流动性选择",
      userWrittenEvidence: {
        thoughtRevisions: ["先留半年生活费，再决定是否提前还房贷。"],
        userRewrites: [],
      },
      readTryMaterials: [],
    });

    assert.equal(res.evidenceSufficient, true);
    assert.equal(requests.length, 2);

    // Attempt 1: fast minimax/minimax-m3.1-flash defaults (latency routing, minimal effort, strict json_schema, no schema text bloat)
    assert.equal(requests[0].model, "minimax/minimax-m3.1-flash");
    assert.deepEqual(requests[0].provider, {
      sort: "latency",
      allow_fallbacks: true,
    });
    assert.deepEqual(requests[0].reasoning, { effort: "minimal" });
    assert.equal(requests[0].response_format?.type, "json_schema");
    assert.equal(requests[0].systemContent.includes("JSON Schema (strict):"), false);

    // Attempt 2 (HTTP 400 fallback): json_object + low effort + compacted schema without $schema/additionalProperties bloat
    assert.equal(requests[1].response_format?.type, "json_object");
    assert.deepEqual(requests[1].reasoning, { effort: "low" });
    assert.equal(requests[1].systemContent.includes("JSON Schema (strict):"), true);
    assert.equal(requests[1].systemContent.includes('"$schema"'), false);
    assert.equal(requests[1].systemContent.includes('"additionalProperties"'), false);
  });

  it("D-052: distillQuestionDetailFast trims >260-char questionDetail in 0ms and fetch_answers makes 0 LLM calls", async () => {
    assert.equal(distillQuestionDetailFast("只有短短几十字的问题补充。"), null);

    const longDetail =
      "背景是这样：家里目前有一套刚需房按揭利率 3.6%，手里有大约三十万现金存款，未来两年孩子可能面临跨区入学的择校缓冲支出。" +
      "另外夫妻双方都在互联网行业，今年绩效存在波动预期，老人偶尔也会有体检医疗方面的临时开销，同时还有一笔定期存款将在年底到期。" +
      "而且明年家里大概率需要更换一辆通勤代步车，大约还需要再预留十二万左右的弹性买车预算，这部分开支时间比较刚性。" +
      "有人建议全部拿去提前还贷减轻月供压力，也有人提醒先把高流动性资金留出来避免遇到急事被迫借高息信用贷，或者保留一部分随时可赎回的货币基金作为过渡安全垫，想听听大家在家庭资产负债表权衡时的核心判断标准。";
    assert.ok(longDetail.length > 260);
    const distilled = distillQuestionDetailFast(longDetail);
    assert.ok(distilled);
    assert.ok(distilled.length <= 241);
    assert.ok(distilled.endsWith("。") || distilled.endsWith("…"));

    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };

    let summarizeCalls = 0;
    const gateway = createMockGateway({
      async summarizeQuestionDetail() {
        summarizeCalls++;
        throw new Error("fetch_answers should not block on LLM summarizeQuestionDetail");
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
                Url: "https://www.zhihu.com/question/888001/answer/1",
                ContentType: "answer",
                Summary: "先算家庭半年刚性开支，再决定余钱如何处理。",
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
        questionUrl: "https://www.zhihu.com/question/888001",
        questionTitle: "手握现金是提前还贷还是留作缓冲？",
        questionDetail: longDetail,
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    const fetched = await leverAction(
      { type: "fetch_answers", id: started.exploration!.id },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    assert.equal(summarizeCalls, 0);
    assert.equal(fetched.exploration!.questionDetailSummary, distilled);
    assert.equal(fetched.exploration!.zhihuAnswers.length, 1);

    store.close();
    usage.close();
  });

  it("D-052: compacts compareThought & designInlineTry prompt payloads while keeping full 4,000-char Zhihu answers intact in SQLite", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const env = {
      OPENROUTER_API_KEY: "sk-or-test-key",
      ZHIHU_ACCESS_SECRET: "test-secret",
    };

    const longDetail = "详细补充条件。".repeat(70); // ~490 chars
    const longAnswerSummary = "核心财务边界分析：先测算现金流中断六个月时的兜底能力，再考虑利差。".repeat(45); // ~1485 chars
    const runner: ZhihuRunner = async (args) => {
      const cmd = `${args[0]} ${args[1] || ""}`.trim();
      if (cmd === "question answers") {
        const items = Array.from({ length: 8 }, (_, idx) => ({
          Url: `https://www.zhihu.com/question/888002/answer/${idx + 1}`,
          ContentType: "answer",
          Summary: `第${idx + 1}条回答：${longAnswerSummary}`,
        }));
        return JSON.stringify({
          Code: 0,
          Data: { Items: items, Paging: { IsEnd: true, NextOffset: 0 } },
        });
      }
      if (cmd === "search zhihu") {
        const items = Array.from({ length: 8 }, (_, idx) => ({
          Title: "长内容测试问题",
          Url: `https://www.zhihu.com/question/888002/answer/${idx + 1}`,
          ContentType: "answer",
          ContentText: `第${idx + 1}条回答：${longAnswerSummary}`,
          CommentInfoList: [
            { Content: "热评1：同意先把现金流留稳" },
            { Content: "热评2：补充了失业险覆盖窗口" },
            { Content: "热评3：别忽略违约金条款" },
          ],
        }));
        return JSON.stringify({
          Code: 0,
          Data: { Items: items },
        });
      }
      return JSON.stringify({ Code: 0, Data: { Items: [] } });
    };

    let capturedCompare:
      | {
          questionDetail?: string | null;
          answerCount: number;
          maxSummaryLen: number;
          maxCommentCount: number;
        }
      | undefined;
    let capturedTry:
      | {
          questionDetail?: string | null;
          answerSummaryLen: number;
        }
      | undefined;

    const baseGw = createMockGateway();
    const gateway = createMockGateway({
      async compareThought(input) {
        capturedCompare = {
          questionDetail: input.questionDetail,
          answerCount: input.answers.length,
          maxSummaryLen: Math.max(...input.answers.map((a) => a.summary.length)),
          maxCommentCount: Math.max(
            ...input.answers.map((a) => (a.commentSnippets || []).length),
          ),
        };
        return baseGw.compareThought(input);
      },
      async designInlineTry(input) {
        capturedTry = {
          questionDetail: input.questionDetail,
          answerSummaryLen: input.answerSummary.length,
        };
        return baseGw.designInlineTry(input);
      },
    });

    const started = await leverAction(
      {
        type: "start_question",
        questionUrl: "https://www.zhihu.com/question/888002",
        questionTitle: "长内容测试问题",
        questionDetail: longDetail,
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
        thoughtText: "我觉得只要利率高于理财收益就可以考虑提前还贷。",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );
    await leverAction(
      {
        type: "prepare_inline_try",
        id,
        answerUrl: "https://www.zhihu.com/question/888002/answer/1",
      },
      store,
      usage,
      env,
      { gateway, zhihuRunner: runner },
    );

    assert.ok(capturedCompare);
    assert.equal(capturedCompare.answerCount, 6);
    assert.ok(capturedCompare.maxSummaryLen <= 521);
    assert.equal(capturedCompare.maxCommentCount, 1);
    assert.ok((capturedCompare.questionDetail || "").length <= 401);

    assert.ok(capturedTry);
    assert.ok(capturedTry.answerSummaryLen <= 751);
    assert.ok((capturedTry.questionDetail || "").length <= 321);

    // SQLite & UI payload must preserve all 7 full-length Zhihu answers & comments untouched
    const persisted = store.get(id, "local")!;
    assert.equal(persisted.zhihuAnswers.length, 7);
    assert.ok(persisted.zhihuAnswers[0].summary.length > 1400);
    assert.equal((persisted.zhihuAnswers[0].commentSnippets || []).length, 2);

    store.close();
    usage.close();
  });
});

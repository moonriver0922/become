import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { extractZhihuQuestionUrl } from "../src/domain/general";
import {
  evaluateTrailHonesty,
  publicExploration,
  sanitizeAnswerComparisons,
  sanitizeZhihuAngles,
  type AnswerComparison,
} from "../src/domain/lever";
import { LeverStore } from "../src/server/lever-store";
import { Store } from "../src/server/store";
import { leverAction, leverState } from "../src/server/lever-app";
import { resetZhihuLiveStatusForTest } from "../src/server/lever-zhihu";
import type { LeverModelGateway } from "../src/server/lever-model";
import type { ZhihuRunner } from "../src/server/zhihu/questions";

const testEnv = {
  OPENAI_API_KEY: "sk-test-key-1234567890",
  OPENAI_MODEL: "gpt-6.2-sol",
  OPENAI_REASONING_EFFORT: "medium",
  ZHIHU_ACCESS_SECRET: "test-zhihu-secret",
};

const LONG_RICH_EXCERPT =
  "不能给整个房间降温，反而会让封闭房间越来越热。".repeat(18) +
  "真正决定室内净温度变化的，是冰箱背面的冷凝散热端有没有和房间隔开。如果散热端留在同一间封闭屋子里，压缩机每消耗一度电，这部分电能最终也会全部转化为室内热能。";

function makeRunner(options?: { delayAnswersMs?: number }): ZhihuRunner {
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
              Title: "一篇专栏文章应被过滤",
              Url: "https://zhuanlan.zhihu.com/p/99887766",
              Summary: "文章摘要",
              ThumbnailUrl: "",
            },
          ],
        },
      });
    }
    if (cmd === "question answers") {
      if (options?.delayAnswersMs) {
        await new Promise((r) => setTimeout(r, options.delayAnswersMs));
      }
      const qUrlIdx = args.indexOf("--question-url");
      const qUrl = qUrlIdx >= 0 ? args[qUrlIdx + 1] : "";
      if (qUrl.includes("5500112233")) {
        return JSON.stringify({
          Code: 0,
          Data: { Items: [], Paging: { IsEnd: true, NextOffset: 0, Totals: 0 } },
        });
      }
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
                Summary: "不能，冰箱背后一直在散热，且压缩机耗电全部变成室内热量。",
              },
              {
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/1002",
                ContentType: "answer",
                Summary: "除非把冰箱背面的散热端放到室外，否则只会越开越热。",
              },
            ],
            Paging: { IsEnd: false, NextOffset: 2, Totals: 3 },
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
              Summary: "第三条分页回答：密闭空间能量守恒，电能最终都变成热能。",
            },
          ],
          Paging: { IsEnd: true, NextOffset: 3, Totals: 3 },
        },
      });
    }
    if (cmd === "search zhihu") {
      const qIdx = args.indexOf("--query");
      const query = qIdx >= 0 ? args[qIdx + 1] : "";
      if (query.includes("冰箱")) {
        return JSON.stringify({
          Code: 0,
          Data: {
            Items: [
              {
                Title: "把冰箱门一直敞开，能不能给整个房间降温？ - 知乎",
                ContentType: "Answer",
                ContentID: "rich-1001",
                ContentText: LONG_RICH_EXCERPT,
                Url: "https://www.zhihu.com/question/2089681005284176799/answer/1001?utm_medium=openapi_platform",
                VoteUpCount: 245,
                AuthorName: "热力学观察者",
                CommentInfoList: [
                  { Content: "把热量搬运和能量守恒讲透了。" },
                ],
              },
              {
                Title: "为什么其他不相关问题不应混入？",
                ContentType: "Answer",
                ContentID: "other-q",
                ContentText: "另一个问题的长回答，绝不能混进冰箱问题。",
                Url: "https://www.zhihu.com/question/9999999999/answer/8888",
                VoteUpCount: 500,
                AuthorName: "无关答主",
              },
            ],
          },
        });
      }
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

function makeGateway(overrides?: {
  onDesignInlineTry?: (input: Parameters<LeverModelGateway["designInlineTry"]>[0]) => void;
  onCompareThought?: (input: Parameters<LeverModelGateway["compareThought"]>[0]) => void;
  onDistillChushan?: (input: Parameters<LeverModelGateway["distillChushanInsight"]>[0]) => void;
  onReviewAttempt?: (input: Parameters<LeverModelGateway["reviewAttempt"]>[0]) => void;
  failCompare?: boolean;
  insufficientChushan?: boolean;
  delayTryMs?: number;
}): LeverModelGateway {
  return {
    async compareThought(input) {
      overrides?.onCompareThought?.(input);
      if (overrides?.failCompare) {
        throw Error("simulated compare provider failure");
      }
      const dynamic = input.answers.map((a, idx) => ({
        answerUrl: a.url,
        relation: (idx === 0 ? "adds_premise" : "deepens") as AnswerComparison["relation"],
        angleTag: idx === 0 ? "背面散热边界" : "能量守恒",
        answerDigest:
          idx === 0
            ? "答主指出冰箱背面的散热与压缩机耗电全排在同屋，密闭空间里反而会越开越热。"
            : "答主从封闭系统能量守恒出发，说明电能最终都会变成室内热能。",
        line:
          idx === 0
            ? "补上了你没算进来的背面散热与压缩机耗电发热。"
            : "进一步从封闭系统能量守恒解释为什么会变热。",
        spotlight: idx === 0 && (input.maxSpotlights ?? 2) > 0,
        tensionQuestion:
          idx === 0 && (input.maxSpotlights ?? 2) > 0
            ? "如果把冰箱背面散热端放到窗外，其他条件不变，房间会怎样？"
            : null,
        trailCue:
          idx === 0
            ? "等等，这里补上了你没算进来的散热端条件"
            : "这条顺着你的思路多往前推了一步",
      }));
      return {
        comparisons: [
          ...dynamic,
          {
            answerUrl: "https://www.zhihu.com/question/2089681005284176799/answer/9999",
            relation: "contrasts",
            angleTag: "伪造",
            answerDigest: "伪造的回答摘要。",
            line: "伪造的回答链接，必须被严格剔除。",
            spotlight: true,
            tensionQuestion: "不应出现的伪造问题",
            trailCue: "伪造提示",
          },
        ],
        synthesis: {
          coveredAngles: ["正面冷气直觉"],
          missingAngles: ["背面散热端位置", "压缩机耗电产热"],
          synthesisLine: "你关注到了正面制冷，高赞回答重点补上了背面散热与封闭空间边界。",
        },
      };
    },
    async designInlineTry(input) {
      overrides?.onDesignInlineTry?.(input);
      if (overrides?.delayTryMs) {
        await new Promise((r) => setTimeout(r, overrides.delayTryMs));
      }
      return {
        mode: "predict_verify",
        userPremise: "冷气吹出能让房间凉快",
        shiftCondition: "把冰箱背面散热端放到窗外",
        prompt:
          input.comparison?.tensionQuestion ||
          "如果把冰箱背面散热端放到窗外，其他条件不变，房间会怎样？",
        options: [
          {
            id: "cool",
            label: "房间有可能整体降温",
            stance: "flip",
            outcome: "抓住了散热边界这个关键前提。",
            explanation: "热量不再排回屋内，冰箱就相当于一台简陋的穿墙空调。",
            reflectionPrompt: "如果把散热端位置算进去，你会怎么用自己的话修改最初的想法？",
          },
          {
            id: "same",
            label: "还是会升温",
            stance: "hold",
            outcome: "散热移到窗外后，情况其实反过来了。",
            explanation: "此时热端不再加热房间，屋内热量能被持续搬运出去。",
            reflectionPrompt: "现在再看密闭房间和开放排热的区别，你想怎么调整表述？",
          },
          {
            id: "unsure",
            label: "还不确定",
            stance: "unsure",
            outcome: "沿着热量去向看就很清楚。",
            explanation: "热端在室外时，室内只剩吸热端，房间整体温度会下降。",
            reflectionPrompt: "理清热量去向后，你会用哪句话概括能否降温的条件？",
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
    async distillChushanInsight(input) {
      overrides?.onDistillChushan?.(input);
      if (overrides?.insufficientChushan) {
        return {
          evidenceSufficient: false,
          insufficientReason:
            "目前只有一句初步猜测，先挑山路上的分歧点试一下再出山会更准。",
          demonstratedInsight: "",
          answerableQueries: [],
        };
      }
      return {
        evidenceSufficient: true,
        insufficientReason: null,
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
    async reviewAttempt(input) {
      overrides?.onReviewAttempt?.(input);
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

describe("Jinshan Active Reading Layer & Mountain Trail Convergence (D-043 / D-045)", () => {
  it("supports live Zhihu hot list, dual-source rich answer enrichment, pagination + loadMore auto-compare, and single evolving thought", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const compareBatches: number[] = [];
    const gateway = makeGateway({
      onCompareThought: (inp) => compareBatches.push(inp.answers.length),
    });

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

    // Fetch first page -> enriched in-place from same-question search zhihu (600+ chars, author, votes, comments)
    // and strictly excludes unrelated question 9999999999 (P0-2)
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
    const enriched = p1.exploration!.zhihuAnswers[0];
    assert.equal(enriched.authorName, "热力学观察者");
    assert.equal(enriched.voteUpCount, 245);
    assert.equal(enriched.enrichedFromSearch, true);
    assert.ok(enriched.summary.length > 460, "Rich search excerpt must preserve >460 chars");
    assert.equal(enriched.commentSnippets?.[0], "把热量搬运和能量守恒讲透了。");

    // Save thought -> synthesis + exact-URL comparisons (fabricated 9999 stripped)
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
    assert.equal(t1.exploration!.answerComparisons!.length, 2);
    assert.ok(t1.exploration!.thoughtSynthesis?.missingAngles.includes("背面散热端位置"));

    // D-045 consistency fix: loadMore automatically generates comparison for the newly fetched 3rd answer!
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
    assert.equal(
      p2.exploration!.answerComparisons!.length,
      3,
      "Newly loaded answers must automatically receive comparisons when a thought exists",
    );
    assert.ok(
      p2.exploration!.answerComparisons!.some((c) => c.answerUrl.endsWith("/1003")),
    );
    assert.deepEqual(compareBatches, [2, 1]);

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

  it("D-045 P0: forwards exact discovered comparison into designInlineTry, caps spotlights at <=2, and keeps privateReveals stripped (P0-1)", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const capturedComparisons: Array<
      NonNullable<Parameters<LeverModelGateway["designInlineTry"]>[0]["comparison"]>
    > = [];
    const gateway = makeGateway({
      onDesignInlineTry: (inp) => {
        if (inp.comparison) capturedComparisons.push(inp.comparison);
      },
    });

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
    await leverAction(
      { type: "save_thought", id, thoughtText: "冷气吹出来应该能凉快一点。" },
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

    // Causal coupling check: designInlineTry MUST receive the exact comparison & tensionQuestion
    const capturedComparison = capturedComparisons[0];
    assert.ok(capturedComparison, "comparison must be forwarded into designInlineTry");
    assert.equal(capturedComparison.angleTag, "背面散热边界");
    assert.match(capturedComparison.tensionQuestion || "", /散热端放到窗外/);

    const pubTry = prep.exploration!.inlineTries![0];
    assert.equal(pubTry.completedAt, null);
    assert.equal(pubTry.revealedOutcome, null);
    assert.equal(pubTry.revealedReflectionPrompt, null);
    assert.equal(pubTry.userPremise, "冷气吹出能让房间凉快");
    assert.equal(
      "privateReveals" in pubTry,
      false,
      "Unrevealed outcomes & reflectionPrompt must never leak to client before user predicts (P0-1)",
    );

    // Committing user prediction reveals tailored outcome + reflective question (ZERO AI ghostwriting)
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
    assert.match(revealed.revealedReflectionPrompt || "", /自己的话/);

    // Pure deterministic cap check: even if LLM marks 4 spotlights, sanitizeAnswerComparisons caps at <= 2
    const capped = sanitizeAnswerComparisons(
      [1, 2, 3, 4].map((n) => ({
        answerUrl: `https://www.zhihu.com/question/100/answer/${n}`,
        relation: n >= 3 ? "contrasts" : "supports",
        angleTag: `视角${n}`,
        answerDigest: `完整的一句话答主观点摘要 ${n}。`,
        line: `对照说明 ${n}`,
        spotlight: true,
        tensionQuestion: `检验问题 ${n}？`,
        trailCue: `路标提示 ${n}`,
      })),
      [1, 2, 3, 4].map((n) => ({
        url: `https://www.zhihu.com/question/100/answer/${n}`,
        summary: `真实回答 ${n}`,
      })),
      2,
    );
    assert.equal(capped.filter((c) => c.spotlight).length, 2);
    assert.equal(
      capped.filter((c) => c.spotlight && c.relation === "contrasts").length,
      2,
      "Higher-leverage contrasts should be prioritized within the <=2 spotlight cap",
    );
    assert.equal(
      capped.filter((c) => !c.spotlight && c.tensionQuestion !== null).length,
      0,
    );

    store.close();
    usage.close();
  });

  it("D-045 P1 consistency: clears stale comparisons on failed edit refresh, recovers on retry, honors evidenceSufficient=false and assistedByHint", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const okGateway = makeGateway();

    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "把冰箱门一直敞开，能不能给整个房间降温？",
        questionUrl: "https://www.zhihu.com/question/2089681005284176799",
      },
      store,
      usage,
      testEnv,
      { gateway: okGateway, zhihuRunner: runner },
      "local",
    );
    const id = started.exploration!.id;
    await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      testEnv,
      { gateway: okGateway, zhihuRunner: runner },
      "local",
    );
    const initial = await leverAction(
      { type: "save_thought", id, thoughtText: "我觉得冷气吹出来就能降温。" },
      store,
      usage,
      testEnv,
      { gateway: okGateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(initial.exploration!.answerComparisons!.length, 2);

    // Now edit thought while AI comparison fails -> MUST clear old comparisons & report honest error
    const failGateway = makeGateway({ failCompare: true });
    const afterFail = await leverAction(
      { type: "save_thought", id, thoughtText: "我改想法了，应该不能降温。" },
      store,
      usage,
      testEnv,
      { gateway: failGateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(
      afterFail.exploration!.answerComparisons!.length,
      0,
      "Stale comparisons from prior thought must NEVER persist when refresh fails",
    );
    assert.equal(afterFail.exploration!.thoughtSynthesis, null);
    assert.ok(afterFail.exploration!.comparisonsError);

    // Explicit retry recovers cleanly
    const recovered = await leverAction(
      { type: "retry_comparisons", id },
      store,
      usage,
      testEnv,
      { gateway: okGateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(recovered.exploration!.answerComparisons!.length, 2);
    assert.equal(recovered.exploration!.comparisonsError, null);

    // Chushan evidenceSufficient=false returns honest `insufficient` status without fabricating candidates
    const strictGateway = makeGateway({ insufficientChushan: true });
    const insufficient = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      testEnv,
      { gateway: strictGateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(insufficient.exploration!.answerableStatus, "insufficient");
    assert.equal(insufficient.exploration!.answerableCandidates.length, 0);
    assert.match(insufficient.exploration!.answerableNote, /分歧点试一下/);

    // When evidence IS sufficient, assistedByHint is recorded honestly on IndependentAttempt
    let seenAssisted: boolean | undefined;
    const assistGateway = makeGateway({
      onReviewAttempt: (inp) => {
        seenAssisted = inp.assistedByHint;
      },
    });
    const ready = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      testEnv,
      { gateway: assistGateway, zhihuRunner: runner },
      "local",
    );
    const target = ready.exploration!.answerableCandidates[0];
    const submitted = await leverAction(
      {
        type: "submit_independent_answer",
        id,
        questionUrl: target.url,
        questionTitle: target.title,
        userAnswer: "因为必须把热量排到窗外，否则屋子里只会更热。",
        assistedByHint: true,
      },
      store,
      usage,
      testEnv,
      { gateway: assistGateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(seenAssisted, true);
    assert.equal(submitted.attempt!.assistedByHint, true);
    assert.equal(submitted.exploration!.independentAttempts[0].assistedByHint, true);

    store.close();
    usage.close();
  });

  it("D-045 P1 concurrency regression: overlapping fetch_answers, save_thought, and parallel prepare_inline_try never clobber each other", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner({ delayAnswersMs: 35 });
    const gateway = makeGateway({ delayTryMs: 25 });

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

    // Overlap initial fetch_answers AND immediate save_thought simultaneously
    await Promise.all([
      leverAction(
        { type: "fetch_answers", id },
        store,
        usage,
        testEnv,
        { gateway, zhihuRunner: runner },
        "local",
      ),
      leverAction(
        {
          type: "save_thought",
          id,
          thoughtText: "我觉得冷气一直吹出来会降温，但我没算背面散热。",
        },
        store,
        usage,
        testEnv,
        { gateway, zhihuRunner: runner },
        "local",
      ),
    ]);

    const afterOverlap = store.get(id, "local")!;
    assert.equal(
      afterOverlap.zhihuAnswers.length,
      2,
      "Answers loaded concurrently must be preserved",
    );
    assert.equal(
      afterOverlap.thoughtRevisions!.length,
      1,
      "Thought saved concurrently must not be clobbered by fetch_answers",
    );
    assert.equal(
      afterOverlap.answerComparisons!.length,
      2,
      "Comparisons must be generated and preserved across concurrent load + save",
    );

    // Overlap two prepare_inline_try calls in parallel -> BOTH inlineTries must survive!
    await Promise.all([
      leverAction(
        {
          type: "prepare_inline_try",
          id,
          answerUrl: "https://www.zhihu.com/question/2089681005284176799/answer/1001",
        },
        store,
        usage,
        testEnv,
        { gateway, zhihuRunner: runner },
        "local",
      ),
      leverAction(
        {
          type: "prepare_inline_try",
          id,
          answerUrl: "https://www.zhihu.com/question/2089681005284176799/answer/1002",
        },
        store,
        usage,
        testEnv,
        { gateway, zhihuRunner: runner },
        "local",
      ),
    ]);

    const afterParallelTries = store.get(id, "local")!;
    assert.equal(
      afterParallelTries.inlineTries!.length,
      2,
      "Both parallel prepare_inline_try writes must merge atomically without overwriting each other",
    );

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
      [
        {
          answerUrl: "https://www.zhihu.com/question/100/answer/999",
          relation: "supports",
          angleTag: "标签",
          answerDigest: "完整摘要句子。",
          line: "x",
          spotlight: false,
          tensionQuestion: null,
          trailCue: "提示",
        },
      ],
      [{ url: "https://www.zhihu.com/question/100/answer/111", summary: "real answer" }],
    );
    assert.equal(strictCmp.length, 0);
    assert.equal(publicExploration(chushan.exploration!).id, freeId);

    store.close();
    usage.close();
  });

  it("D-046 Causal Trail Honesty & Strict User-Written vs Read-Only Chushan Evidence Separation", async () => {
    // 1. Direct jump to summit without exploring or shifting NEVER fakes progress or bright sunrise
    const skippedJump = evaluateTrailHonesty({
      answerStopIds: ["a1", "a2", "a3"],
      visitedIds: ["start", "summit"],
      completedSpotlightCount: 0,
      thoughtRevisionCount: 1,
    });
    assert.equal(skippedJump.visitedAnswerCount, 0);
    assert.equal(skippedJump.contiguousVisitedEnd, 0);
    assert.equal(skippedJump.hasGenuineCognitiveShift, false);

    // 2. Partial exploration + 1 completed spotlight genuinely unlocks sunrise with exact honest counts
    const partialVerified = evaluateTrailHonesty({
      answerStopIds: ["a1", "a2", "a3"],
      visitedIds: ["start", "a1", "a2", "summit"],
      completedSpotlightCount: 1,
      thoughtRevisionCount: 1,
    });
    assert.equal(partialVerified.visitedAnswerCount, 2);
    assert.equal(partialVerified.contiguousVisitedEnd, 2);
    assert.equal(partialVerified.hasGenuineCognitiveShift, true);

    // 3. Skipping a1 while revising thought keeps contiguousVisitedEnd at 0 (no fake blue line over a1)
    const skippedFirstRevised = evaluateTrailHonesty({
      answerStopIds: ["a1", "a2", "a3"],
      visitedIds: ["start", "a2", "summit"],
      completedSpotlightCount: 0,
      thoughtRevisionCount: 2,
    });
    assert.equal(skippedFirstRevised.visitedAnswerCount, 1);
    assert.equal(skippedFirstRevised.contiguousVisitedEnd, 0);
    assert.equal(skippedFirstRevised.hasGenuineCognitiveShift, true);

    // 4. distillChushanInsight receives userWrittenEvidence strictly separated from readTryMaterials
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const capturedDistill: Array<
      Parameters<LeverModelGateway["distillChushanInsight"]>[0]
    > = [];
    const gateway = makeGateway({
      onDistillChushan: (inp) => capturedDistill.push(inp),
    });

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
    await leverAction(
      { type: "save_thought", id, thoughtText: "冷气出来可能降温。" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const ansUrl = "https://www.zhihu.com/question/2089681005284176799/answer/1001";
    await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    await leverAction(
      { type: "submit_inline_try", id, answerUrl: ansUrl, selectedId: "cool" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );

    const dist = capturedDistill[0];
    assert.ok(dist);
    assert.deepEqual(dist.userWrittenEvidence.thoughtRevisions, ["冷气出来可能降温。"]);
    assert.equal(dist.userWrittenEvidence.userRewrites.length, 0);
    assert.equal(dist.readTryMaterials.length, 1);
    assert.equal(dist.readTryMaterials[0].userChoice, "房间有可能整体降温");
    assert.match(dist.readTryMaterials[0].aiExplanationShown, /散热边界/);

    store.close();
    usage.close();
  });

  it("D-047 URL & App-share pasting: resolves mobile/bare/long-share Zhihu URLs directly via search_zhihu and start_question", async () => {
    // Mobile, bare, answer-scoped, and >200 char App copy-share strings all normalize cleanly
    assert.equal(
      extractZhihuQuestionUrl("https://m.zhihu.com/question/660749312/answer/3552916959?utm_psn=123"),
      "https://www.zhihu.com/question/660749312",
    );
    assert.equal(
      extractZhihuQuestionUrl("zhihu.com/question/660749312"),
      "https://www.zhihu.com/question/660749312",
    );

    const longShare =
      "【为什么很多人觉得越忙反而越没有成长？ - 知乎】 https://m.zhihu.com/question/5500112233/answer/999888777?utm_psn=" +
      "a".repeat(220);
    assert.ok(longShare.length > 250);

    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const gateway = makeGateway();

    // Pasting long >200-char App share string must NOT fail Zod max(200) and MUST recognize the exact question!
    // D-048 honesty: when API returns no content for an unknown ID, label honestly as unverified_link
    const searchRes = await leverAction(
      { type: "search_zhihu", query: longShare },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(searchRes.search!.items.length, 1);
    assert.equal(searchRes.search!.items[0].source, "unverified_link");
    assert.match(searchRes.search!.note, /尚未核验/);
    assert.equal(
      searchRes.search!.items[0].url,
      "https://www.zhihu.com/question/5500112233",
    );
    assert.equal(
      searchRes.search!.items[0].title,
      "为什么很多人觉得越忙反而越没有成长？",
    );

    // Arbitrary bare unseen Zhihu URL that IS verified via API resolves as live_api
    const bareRes = await leverAction(
      { type: "search_zhihu", query: "https://www.zhihu.com/question/6600112233" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(bareRes.search!.mode, "live_api");
    assert.equal(bareRes.search!.items.length, 1);
    assert.equal(bareRes.search!.items[0].source, "live_api");
    assert.equal(
      bareRes.search!.items[0].url,
      "https://www.zhihu.com/question/6600112233",
    );
    assert.equal(
      bareRes.search!.items[0].title,
      "如果把空调室外机装在屋里，房间会变热吗？",
    );

    store.close();
    usage.close();
  });

  it("D-048 Pre-freeze honesty: dynamic fetch_discover batches, zhihuStatus configured->live_verified, and server-persisted mark_hint_opened", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const gateway = makeGateway();

    // 1. Before any real Zhihu call succeeds, status must honestly be "configured" (not "live_verified")
    resetZhihuLiveStatusForTest();
    assert.equal(leverState(store, usage, testEnv, "local").zhihuStatus, "configured");
    assert.equal(
      leverState(store, usage, { ...testEnv, ZHIHU_ACCESS_SECRET: "" }, "local")
        .zhihuStatus,
      "unconfigured",
    );

    // 2. Dynamic non-hot-list fetch_discover calls official `question recommend` and verifies live connectivity
    const disc0 = await leverAction(
      { type: "fetch_discover", batch: 0 },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(disc0.discover!.mode, "live_api");
    assert.ok(disc0.discover!.items.length >= 1);
    assert.equal(disc0.discover!.items[0].topicTag, "知乎推荐");
    assert.equal(disc0.state!.zhihuStatus, "live_verified");

    const disc1 = await leverAction(
      { type: "fetch_discover", batch: 1, refresh: true },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(disc1.discover!.mode, "live_api");
    assert.equal(disc1.discover!.batch, 1);
    assert.equal(disc1.discover!.items[0].topicTag, "生活与常识");

    // 3. Server-persisted mark_hint_opened cannot be bypassed by exiting & re-entering with assistedByHint=false
    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "把冰箱门一直敞开，能不能给整个房间降温？",
        questionUrl: "https://www.zhihu.com/question/2089681005284176799",
        questionSource: "zhihu_discover",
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
    await leverAction(
      { type: "save_thought", id, thoughtText: "散热端留在屋里反而更热。" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const chushan = await leverAction(
      { type: "load_answerable", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const cand = chushan.exploration!.answerableCandidates[0];
    assert.ok(cand);

    const marked = await leverAction(
      { type: "mark_hint_opened", id, questionUrl: cand.url },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.ok(marked.exploration!.openedHintUrls!.includes(cand.url));

    // Even if client exits/re-enters and sends assistedByHint: false, server MUST enforce true!
    const submitted = await leverAction(
      {
        type: "submit_independent_answer",
        id,
        questionUrl: cand.url,
        questionTitle: cand.title,
        userAnswer: "如果散热端没有排到室外，热量最终还是留在屋子里。",
        assistedByHint: false,
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(submitted.attempt!.assistedByHint, true);

    store.close();
    usage.close();
  });

  it("D-049 Final freeze guards: forwards questionDetail, regenerates inlineTry on thought revision, guards stale load_answerable races, and invalidates zhihuStatus on failure", async () => {
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const runner = makeRunner();
    const seenCompareDetails: Array<string | null | undefined> = [];
    const seenTryThoughts: string[] = [];
    const gateway = makeGateway({
      onCompareThought: (inp) => seenCompareDetails.push(inp.questionDetail),
      onDesignInlineTry: (inp) => seenTryThoughts.push(inp.userThought),
    });

    const detail = "事发于11月27日纽约飞往芝加哥的航班，乘客因携带宠物猫特意购买了头等舱。";
    const started = await leverAction(
      {
        type: "start_question",
        questionTitle: "把冰箱门一直敞开，能不能给整个房间降温？",
        questionDetail: detail,
        questionUrl: "https://www.zhihu.com/question/2089681005284176799",
        questionSource: "zhihu_hot",
      },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const id = started.exploration!.id;
    assert.equal(started.exploration!.questionDetail, detail);

    await leverAction(
      { type: "fetch_answers", id },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    await leverAction(
      { type: "save_thought", id, thoughtText: "第一版想法：能降温。" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(seenCompareDetails[0], detail);

    const ansUrl = "https://www.zhihu.com/question/2089681005284176799/answer/1001";
    const tryV1 = await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(tryV1.exploration!.inlineTries![0].thoughtVersion, 1);
    assert.equal(seenTryThoughts.length, 1);

    // Calling prepare_inline_try again on same thoughtVersion reuses cache (still 1 call)
    await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(seenTryThoughts.length, 1);

    // Revising thought increments version to 2 -> prepare_inline_try MUST regenerate against new thought!
    await leverAction(
      { type: "save_thought", id, thoughtText: "第二版想法：散热端在屋里所以会更热。" },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    const tryV2 = await leverAction(
      { type: "prepare_inline_try", id, answerUrl: ansUrl },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: runner },
      "local",
    );
    assert.equal(seenTryThoughts.length, 2);
    assert.equal(seenTryThoughts[1], "第二版想法：散热端在屋里所以会更热。");
    assert.equal(tryV2.exploration!.inlineTries![0].thoughtVersion, 2);

    // Stale load_answerable race protection: if thought updates while load_answerable is in flight, stale result is discarded
    const slowChushanGateway: LeverModelGateway = {
      ...gateway,
      async distillChushanInsight(input, signal) {
        await new Promise((r) => setTimeout(r, 40));
        return gateway.distillChushanInsight(input, signal);
      },
    };
    const [staleRes] = await Promise.all([
      leverAction(
        { type: "load_answerable", id },
        store,
        usage,
        testEnv,
        { gateway: slowChushanGateway, zhihuRunner: runner },
        "local",
      ),
      (async () => {
        await new Promise((r) => setTimeout(r, 15));
        return leverAction(
          { type: "save_thought", id, thoughtText: "第三版想法：把散热端放窗外才行。" },
          store,
          usage,
          testEnv,
          { gateway, zhihuRunner: runner },
          "local",
        );
      })(),
    ]);
    assert.equal(
      staleRes.exploration!.answerableStatus,
      "idle",
      "Stale in-flight load_answerable must not overwrite newer thought state",
    );

    // Live Zhihu failure resets zhihuStatus from live_verified back to configured
    const failingRunner: ZhihuRunner = async () => {
      throw Error("network timeout");
    };
    await leverAction(
      { type: "fetch_hot", refresh: true },
      store,
      usage,
      testEnv,
      { gateway, zhihuRunner: failingRunner },
      "local",
    );
    assert.equal(leverState(store, usage, testEnv, "local").zhihuStatus, "configured");

    store.close();
    usage.close();
  });
});

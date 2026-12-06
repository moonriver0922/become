import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  authorizeRequest,
  isPublicDemoMode,
  isSettingsLocked,
} from "../src/server/preview-auth";
import { LeverStore } from "../src/server/lever-store";
import { Store } from "../src/server/store";
import { leverAction, leverState } from "../src/server/lever-app";
import {
  createOpenAILeverGateway,
  extractJsonPayload,
  hasLeverModelConfigured,
  isOpenRouterEnabled,
} from "../src/server/lever-model";
import { createZhihuHttpRunner } from "../src/server/zhihu/http-runner";

describe("Production Deployment Readiness (D-050)", () => {
  it("BECOME_PUBLIC_DEMO=1: zero-password entry automatically mints isolated signed guest cookies and locks Settings", async () => {
    const pubEnv = {
      BECOME_PUBLIC_DEMO: "1",
      BECOME_SESSION_SECRET: "unit-test-secret-32-bytes-0123456789",
      BECOME_ALLOWED_HOSTS: "jinshan.example.com",
      OPENROUTER_API_KEY: "sk-or-v1-test-key",
      OPENROUTER_MODEL: "minimax/minimax-m4",
      ZHIHU_ACCESS_SECRET: "test-zhihu-secret",
    };
    assert.equal(isPublicDemoMode(pubEnv), true);
    assert.equal(isSettingsLocked(pubEnv), true);

    const makeReq = (cookie?: string, host = "jinshan.example.com") =>
      new Request(`https://${host}/api/lever/state`, {
        headers: {
          host,
          "x-forwarded-proto": "https",
          ...(cookie ? { cookie } : {}),
        },
      });

    // Visitor A arrives with no cookie -> zero 401 gate, auto-minted isolated HttpOnly cookie
    const authA1 = authorizeRequest(makeReq(), pubEnv);
    assert.match(authA1.owner, /^guest-[a-f0-9]{16}$/);
    assert.equal(authA1.settingsLocked, true);
    assert.ok(authA1.setCookieHeader?.includes("HttpOnly"));
    assert.ok(authA1.setCookieHeader?.includes("Secure"));

    // Visitor A returns with their cookie -> same owner, no re-mint
    const cookieA = authA1.setCookieHeader!.split(";")[0];
    const authA2 = authorizeRequest(makeReq(cookieA), pubEnv);
    assert.equal(authA2.owner, authA1.owner);
    assert.equal(authA2.setCookieHeader, undefined);

    // Visitor B arrives with no cookie -> gets a DIFFERENT isolated guest owner!
    const authB = authorizeRequest(makeReq(), pubEnv);
    assert.match(authB.owner, /^guest-[a-f0-9]{16}$/);
    assert.notEqual(authB.owner, authA1.owner);

    // Unlisted foreign host is rejected cleanly
    assert.throws(
      () => authorizeRequest(makeReq(undefined, "evil.example.net"), pubEnv),
      /白名单/,
    );

    // Verify SQLite data isolation & hard-locked Settings between Visitor A and Visitor B
    const store = new LeverStore(":memory:");
    const usage = new Store(":memory:");
    const dummyRunner = async () => JSON.stringify({ Code: 0, Data: { Items: [] } });
    await leverAction(
      {
        type: "start_question",
        questionTitle: "访客 A 的私有问题",
        questionSource: "user_question",
      },
      store,
      usage,
      pubEnv,
      { zhihuRunner: dummyRunner },
      authA1.owner,
    );

    const stateA = leverState(store, usage, pubEnv, authA1.owner);
    const stateB = leverState(store, usage, pubEnv, authB.owner);
    assert.equal(stateA.explorations.length, 1);
    assert.equal(stateB.explorations.length, 0);
    assert.equal(stateA.settingsLocked, true);
    assert.equal(stateA.model.configured, true);

    await assert.rejects(
      () =>
        leverAction(
          { type: "models" },
          store,
          usage,
          pubEnv,
          { zhihuRunner: dummyRunner },
          authA1.owner,
        ),
      /设置已锁定/,
    );

    store.close();
    usage.close();
  });

  it("OpenRouter adapter: calls chat/completions with minimax/minimax-m4, strips <think> blocks, and validates via Zod", async () => {
    const orEnv = {
      OPENROUTER_API_KEY: "sk-or-v1-test-openrouter-key",
      OPENROUTER_MODEL: "minimax/minimax-m4",
      OPENROUTER_BASE_URL: "https://openrouter.ai/api/v1",
    };
    assert.equal(isOpenRouterEnabled(orEnv), true);
    assert.equal(hasLeverModelConfigured(orEnv), true);

    // Unit test extractJsonPayload against <think> + markdown fences
    const extracted = extractJsonPayload(
      '<think>reasoning here</think>\n```json\n{"ok":true,"n":42}\n```',
    );
    assert.deepEqual(extracted, { ok: true, n: 42 });

    const captured: { url: string; model: string; auth: string }[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const body = JSON.parse(String(init?.body || "{}"));
      const headers = new Headers(init?.headers);
      captured.push({
        url,
        model: body.model,
        auth: headers.get("authorization") || "",
      });
      return new Response(
        JSON.stringify({
          id: "chatcmpl-test",
          object: "chat.completion",
          created: 1700000000,
          model: "minimax/minimax-m4",
          choices: [
            {
              index: 0,
              finish_reason: "stop",
              message: {
                role: "assistant",
                content: `<think>先想一下</think>{"evidenceSufficient":true,"insufficientReason":null,"demonstratedInsight":"区分差价退款与额外违约赔偿并保留现场凭证。","answerableQueries":["酒店降房 维权","快递 赔偿 优惠券","服务违约 退差价"]}`,
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const gw = createOpenAILeverGateway(orEnv, mockFetch);
    const res = await gw.distillChushanInsight({
      questionTitle: "美航降舱维权",
      userWrittenEvidence: {
        thoughtRevisions: ["退差价和额外违约赔偿应该分开主张，现场留凭证。"],
        userRewrites: [],
      },
      readTryMaterials: [],
    });

    assert.equal(captured.length, 1);
    assert.equal(captured[0].url, "https://openrouter.ai/api/v1/chat/completions");
    assert.equal(captured[0].model, "minimax/minimax-m4");
    assert.equal(captured[0].auth, "Bearer sk-or-v1-test-openrouter-key");
    assert.equal(res.evidenceSufficient, true);
    assert.equal(res.answerableQueries.length, 3);
  });

  it("Official Zhihu pure HTTPS runner: maps all 4 commands to developer.zhihu.com endpoints with Bearer + Timestamp headers", async () => {
    const calls: Array<{ url: string; auth: string; ts: string }> = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input.toString();
      const headers = new Headers(init?.headers);
      calls.push({
        url,
        auth: headers.get("authorization") || "",
        ts: headers.get("x-request-timestamp") || "",
      });
      return new Response(JSON.stringify({ Code: 0, Data: { Items: [] } }), {
        status: 200,
      });
    };

    const runner = createZhihuHttpRunner(mockFetch);
    const env = { ZHIHU_ACCESS_SECRET: "secret-abc" };

    await runner(["hot", "--limit", "12"], env);
    await runner(["search", "zhihu", "--query", "房贷", "--count", "10"], env);
    await runner(["question", "recommend", "--count", "8"], env);
    await runner(
      [
        "question",
        "answers",
        "--question-url",
        "https://www.zhihu.com/question/123",
        "--offset",
        "0",
        "--limit",
        "6",
      ],
      env,
    );

    assert.equal(calls.length, 4);
    assert.match(calls[0].url, /\/api\/v1\/content\/hot_list\?Limit=12$/);
    assert.match(calls[1].url, /\/api\/v1\/content\/zhihu_search\?Query=.*&Count=10$/);
    assert.match(calls[2].url, /\/api\/v1\/user\/question_recommendations\?Count=8$/);
    assert.match(calls[3].url, /\/api\/v1\/content\/question_answers\?QuestionUrl=.*&Offset=0&Limit=6$/);
    for (const c of calls) {
      assert.equal(c.auth, "Bearer secret-abc");
      assert.match(c.ts, /^\d{10}$/);
    }
  });
});

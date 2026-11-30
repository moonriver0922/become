import test from "node:test";
import assert from "node:assert/strict";
import OpenAI from "openai";
import {
  describeProviderFailure,
  friendlyProviderFailure,
} from "../src/server/ai-errors";
import { Store } from "../src/server/store";
import { handleAction } from "../src/server/application";
const api = (status: number, code: string) =>
  OpenAI.APIError.generate(
    status,
    {
      error: {
        code,
        type: "api_error",
        param: "model",
        message: "PRIVATE_ANSWER sk-never-log-this",
      },
    },
    "PRIVATE_ANSWER sk-never-log-this",
    new Headers({
      "x-request-id": "req_safe123",
      authorization: "Bearer sk-never-log-this",
    }),
  );
test("timeout, transport, quota, provider outage and invalid requests have distinct actionable failures", () => {
  const cases: [unknown, string, boolean][] = [
    [new OpenAI.APIConnectionTimeoutError(), "timeout", true],
    [
      new OpenAI.APIConnectionError({
        cause: Object.assign(new Error("PRIVATE_ANSWER"), {
          code: "ECONNRESET",
        }),
      }),
      "network",
      true,
    ],
    [api(429, "rate_limit_exceeded"), "rate_limit", true],
    [api(503, "server_error"), "provider_unavailable", true],
    [api(400, "invalid_request_error"), "invalid_request", false],
    [api(401, "invalid_api_key"), "authentication", false],
  ];
  for (const [error, kind, retryable] of cases) {
    assert.equal(describeProviderFailure(error).kind, kind);
    assert.equal(describeProviderFailure(error).retryable, retryable);
  }
  assert.notEqual(
    friendlyProviderFailure(cases[0][0]),
    friendlyProviderFailure(cases[4][0]),
  );
});
test("diagnostics exclude credentials, answer text, raw messages, headers and stacks", () => {
  const info = describeProviderFailure(api(503, "server_error"));
  assert.equal(info.status, 503);
  assert.equal(info.requestId, "req_safe123");
  for (const value of [
    JSON.stringify(info),
    friendlyProviderFailure(api(503, "server_error")),
  ]) {
    assert.equal(value.includes("PRIVATE_ANSWER"), false);
    assert.equal(value.includes("sk-never-log-this"), false);
    assert.equal(value.includes("authorization"), false);
  }
});
test("failed evaluation preserves the original, creates no evidence and stores only scoped sanitized diagnostics", async () => {
  const store = new Store(":memory:");
  try {
    const id = store.command("local", "s", "start", null, {
      interest: "股价",
    }).id;
    store.command("local", "d", "diagnose", id, { text: "test" });
    store.command("local", "g", "guided", id, {
      answer: {
        marketA: 80,
        marketB: 40,
        larger: "A",
        priceOnly: "unknown",
        explanation: "test",
      },
    });
    store.command("local", "i", "independent", id, {});
    const original = {
      marketA: 120,
      marketB: 200,
      larger: "B",
      priceOnly: "unknown",
      explanation: "PRIVATE_ANSWER",
    };
    const attempt = store.command("local", "a", "submit", id, {
      taskId: "orchard",
      answer: original,
    });
    const request = new Request("http://127.0.0.1:3000/api/action", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        op: "eval",
        action: "evaluate",
        sessionId: id,
        input: { attemptId: attempt.attemptId },
      }),
    });
    await assert.rejects(
      handleAction(
        request,
        store,
        { OPENAI_API_KEY: "sk-test" },
        {
          evaluate: async () => {
            throw api(503, "server_error");
          },
        },
      ),
      /繁忙/,
    );
    const state = store.snapshot("local");
    assert.equal(state.attempts[0].status, "pending");
    assert.deepEqual(state.attempts[0].answer, original);
    assert.equal(
      state.evidence.filter((e) => e.kind === "Independent").length,
      0,
    );
    const db = (
      store as unknown as {
        db: {
          prepare: (sql: string) => { all: () => Record<string, unknown>[] };
        };
      }
    ).db;
    const events = db
      .prepare("SELECT owner,payload FROM provider_failures")
      .all();
    assert.equal(events.length, 1);
    assert.equal(events[0].owner, "local");
    assert.equal(JSON.stringify(events).includes("PRIVATE_ANSWER"), false);
    assert.equal("providerFailures" in state, false);
    store.command("local", "reset", "reset", null, {});
    assert.equal(db.prepare("SELECT * FROM provider_failures").all().length, 0);
  } finally {
    store.close();
  }
});
test("unknown provider exceptions fail safely without leaking raw messages or crashing the classifier", () => {
  const error = new Error("PRIVATE_ANSWER sk-never-log-this");
  assert.equal(describeProviderFailure(error).kind, "unknown");
  assert.equal(
    friendlyProviderFailure(error).includes("PRIVATE_ANSWER"),
    false,
  );
});

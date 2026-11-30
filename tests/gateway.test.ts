import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, safeConfig, requireLocal } from "../src/server/gateway";
import { assessments } from "../src/content/pilot";
const a = {
  marketA: 120,
  marketB: 200,
  larger: "B",
  priceOnly: "unknown",
  explanation: "市值=股价乘总股本。",
};
test("unconfigured evaluation cannot masquerade as a live result", async () => {
  await assert.rejects(
    evaluate(assessments[0], a, undefined, { OPENAI_API_KEY: "" }),
    /Key/,
  );
});
test("configuration never exposes the key and user selected Sol/high defaults are carried through", () => {
  const c = safeConfig({ OPENAI_API_KEY: "sk-private-test" });
  assert.equal(c.configured, true);
  assert.equal(c.model, "gpt-6.1-sol");
  assert.equal(c.effort, "high");
  assert.equal(JSON.stringify(c).includes("sk-private-test"), false);
});
test("off-origin and nonlocal requests are rejected before private data or secrets are used", () => {
  assert.throws(() =>
    requireLocal(new Request("http://evil.example/api/state")),
  );
  assert.throws(() =>
    requireLocal(
      new Request("http://127.0.0.1:3000/api/action", {
        headers: { Origin: "https://evil.example" },
      }),
    ),
  );
  assert.doesNotThrow(() =>
    requireLocal(new Request("http://127.0.0.1:3000/api/state")),
  );
});
test("Responses requests use strict schema, store:false, high effort and treat incomplete output as failure", async () => {
  let payload: Record<string, unknown> = {};
  const fake: typeof fetch = async (_url, init) => {
    payload = JSON.parse(init!.body as string);
    return new Response(
      JSON.stringify({
        id: "resp_test",
        object: "response",
        created_at: 1,
        status: "incomplete",
        error: null,
        incomplete_details: { reason: "max_output_tokens" },
        model: "gpt-6.1-sol",
        output: [],
        parallel_tool_calls: true,
        tool_choice: "auto",
        tools: [],
        usage: {
          input_tokens: 1,
          output_tokens: 1,
          total_tokens: 2,
          output_tokens_details: { reasoning_tokens: 1 },
        },
      }),
      { headers: { "Content-Type": "application/json" } },
    );
  };
  await assert.rejects(
    evaluate(assessments[0], a, undefined, { OPENAI_API_KEY: "sk-test" }, fake),
  );
  assert.equal(payload.store, false);
  assert.deepEqual(payload.reasoning, { effort: "high" });
  assert.equal(
    (payload.text as { format: { strict: boolean } }).format.strict,
    true,
  );
});
test("same-origin loopback posts remain valid when Next internally normalizes request URL to localhost", () => {
  assert.doesNotThrow(() =>
    requireLocal(
      new Request("http://localhost:3000/api/action", {
        headers: { Host: "127.0.0.1:3000", Origin: "http://127.0.0.1:3000" },
      }),
    ),
  );
  assert.throws(() =>
    requireLocal(
      new Request("http://localhost:3000/api/action", {
        headers: { Host: "evil.example", Origin: "http://evil.example" },
      }),
    ),
  );
});
test("an inherited model environment variable cannot override the user-selected model while UI claims Sol", () => {
  assert.equal(
    safeConfig({ OPENAI_MODEL: "gpt-other-model" }).model,
    "gpt-6.1-sol",
  );
});

import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { structured } from "../src/server/learning-model";
test("general gateway actually sends configured model, omits automatic reasoning, and includes the universal policy", async () => {
  let payload: Record<string, any> = {};
  const fake: typeof fetch = async (_url, init) => {
    payload = JSON.parse(init!.body as string);
    const response = {
      id: "resp_test",
      object: "response",
      created_at: 1,
      status: "completed",
      model: "my-test-model",
      output: [
        {
          type: "message",
          id: "msg_test",
          role: "assistant",
          status: "completed",
          content: [
            { type: "output_text", text: '{"ready":true}', annotations: [] },
          ],
        },
      ],
    };
    return payload.stream
      ? new Response(
          `event: response.created\ndata: ${JSON.stringify({ type: "response.created", response: { ...response, status: "in_progress", output: [] } })}\n\nevent: response.completed\ndata: ${JSON.stringify({ type: "response.completed", response })}\n\n`,
          { headers: { "Content-Type": "text/event-stream" } },
        )
      : new Response(JSON.stringify(response), {
          headers: { "Content-Type": "application/json" },
        });
  };
  const result = await structured(
    "check",
    z.object({ ready: z.boolean() }).strict(),
    "Check.",
    { interest: "摄影" },
    {
      OPENAI_API_KEY: "sk-fake-only",
      OPENAI_MODEL: "my-test-model",
      OPENAI_REASONING_EFFORT: "auto",
    },
    undefined,
    fake,
  );
  assert.equal(payload.stream, true);
  assert.equal(payload.model, "my-test-model");
  assert.equal("reasoning" in payload, false);
  assert.equal(payload.store, false);
  assert.match(payload.input[0].content, /subject is a runtime input/);
  assert.equal(payload.text.format.strict, true);
  assert.equal(result.value.ready, true);
});

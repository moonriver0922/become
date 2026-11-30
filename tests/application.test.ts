import test from "node:test";
import assert from "node:assert/strict";
import { Store } from "../src/server/store";
import { handleAction } from "../src/server/application";
test("application rejects foreign origins before mutations and preserves originals on absent provider config", async () => {
  const store = new Store(":memory:");
  try {
    const req = (origin: string, body: unknown) =>
      new Request("http://127.0.0.1:3000/api/action", {
        method: "POST",
        headers: { origin, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    await assert.rejects(
      handleAction(req("https://evil.example", { action: "reset" }), store, {}),
    );
    assert.equal(store.snapshot("local").sessions.length, 0);
    const result = await handleAction(
      req("http://127.0.0.1:3000", {
        op: "s",
        action: "start",
        input: { interest: "股价" },
      }),
      store,
      {},
    );
    assert.equal(result.state.sessions[0].stage, "diagnostic");
  } finally {
    store.close();
  }
});

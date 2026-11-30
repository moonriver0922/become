import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
test("model check runs under the configured module format and fails safely before network use without a key", () => {
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "scripts/check-model.ts"],
    {
      cwd: process.cwd(),
      env: { ...process.env, OPENAI_API_KEY: "" },
      encoding: "utf8",
    },
  );
  assert.equal(result.status, 1);
  assert.match(result.stderr, /OpenAI key is not configured/);
  assert.equal(result.stderr.includes("Transform failed"), false);
});

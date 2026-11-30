import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  writeFileSync,
  statSync,
  rmSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { modelConfig, configureModel } from "../src/server/model-config";
test("model and effort are configurable; invalid values cannot inject environment lines", () => {
  const c = modelConfig({
    OPENAI_API_KEY: "saved",
    OPENAI_MODEL: "my-model",
    OPENAI_REASONING_EFFORT: "auto",
  });
  assert.equal(c.model, "my-model");
  assert.equal(c.effort, "auto");
  assert.throws(() => modelConfig({ OPENAI_MODEL: "x\nOPENAI_API_KEY=bad" }));
});
test("compatibility is checked before atomic settings save and a blank key preserves the existing secret", async () => {
  const dir = mkdtempSync(join(tmpdir(), "become-settings-")),
    path = join(dir, ".env.local");
  const env = {
    OPENAI_API_KEY: "sk-existing-not-real",
    OPENAI_MODEL: "old-model",
    OPENAI_REASONING_EFFORT: "high",
  };
  writeFileSync(
    path,
    "OPENAI_API_KEY=sk-existing-not-real\nOPENAI_MODEL=old-model\n",
  );
  try {
    await assert.rejects(
      configureModel(
        { model: "new-model", effort: "auto", key: "" },
        env,
        path,
        async () => {
          throw Error("unsupported");
        },
      ),
    );
    assert.match(readFileSync(path, "utf8"), /old-model/);
    assert.equal(env.OPENAI_MODEL, "old-model");
    let seen = "";
    await configureModel(
      { model: "new-model", effort: "auto", key: "" },
      env,
      path,
      async (candidate) => {
        seen = candidate.OPENAI_API_KEY!;
      },
    );
    assert.equal(seen, "sk-existing-not-real");
    assert.equal(env.OPENAI_MODEL, "new-model");
    assert.match(readFileSync(path, "utf8"), /OPENAI_REASONING_EFFORT=auto/);
    assert.equal(statSync(path).mode & 0o777, 0o600);
  } finally {
    rmSync(dir, { recursive: true });
  }
});

test("owner-approved default is the live-verified model and effort, with the authorized ceiling", () => {
  const config = modelConfig({});
  assert.equal(config.model, "gpt-6.2-sol");
  assert.equal(config.effort, "medium");
  assert.equal(config.dailyLimit, 500);
});

import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, statSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveApiKey } from "../src/server/settings";
test("paste-only setup stores credentials privately, replaces rather than duplicates, and rejects newline injection", () => {
  const dir = mkdtempSync(join(tmpdir(), "become-settings-"));
  try {
    const path = join(dir, ".env.local");
    saveApiKey("sk-test-placeholder", path);
    assert.equal(statSync(path).mode & 0o777, 0o600);
    assert.match(readFileSync(path, "utf8"), /OPENAI_MODEL=gpt-6.1-sol/);
    saveApiKey("sk-replacement-placeholder", path);
    const text = readFileSync(path, "utf8");
    assert.equal(text.includes("sk-test-placeholder"), false);
    assert.equal(text.match(/OPENAI_API_KEY=/g)?.length, 1);
    assert.throws(() => saveApiKey("sk-test\nEVIL=1", path));
  } finally {
    rmSync(dir, { recursive: true });
  }
});

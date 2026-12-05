import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";
function files(path) {
  return readdirSync(path, { withFileTypes: true }).flatMap((f) =>
    f.isDirectory() ? files(join(path, f.name)) : [join(path, f.name)],
  );
}
for (const path of files(".next/server").filter((f) =>
  f.endsWith(".nft.json"),
)) {
  const trace = JSON.parse(readFileSync(path, "utf8"));
  assert.equal(
    trace.files.some((f) => /(^|\/)\.env[^/]*$|(^|\/)\.data\//.test(f)),
    false,
    "Private local configuration/data must not enter dependency traces: " +
      path,
  );
}
const client = files(".next/static")
  .filter((f) => f.endsWith(".js"))
  .map((f) => readFileSync(f, "utf8"))
  .join("\n");
for (const marker of [
  "transfer-large",
  "concept-reasoning-limits-v1",
  "OPENAI_API_KEY",
  "You help an adult turn a changing interest",
  "CURRENT STAGE:",
  "Primary excerpt:",
  "FIN-PROFIT-C1",
  "DUE-C1",
  "TC-C1",
  "fin-bank-settle-audit-1",
  "fin-liquidity-due-1",
  "bk-lev-1",
  "Incomplete or unknown source declaration",
])
  assert.equal(
    client.includes(marker),
    false,
    "Server-only assessment/configuration marker exposed in client: " + marker,
  );
console.log(
  "Build artifacts omit private configuration/data traces and server-only assessment/config markers.",
);

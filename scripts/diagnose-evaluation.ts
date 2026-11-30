import { DatabaseSync } from "node:sqlite";
import { writeFileSync } from "node:fs";
import OpenAI from "openai";
import { Store } from "../src/server/store";
import { evaluate, safeConfig } from "../src/server/gateway";
import { assessments } from "../src/content/pilot";
import { assess, type Answer } from "../src/domain/learning";
const identifier = (v: unknown) =>
  typeof v === "string" && /^[a-zA-Z0-9_.:/-]{1,150}$/.test(v) ? v : undefined;
async function main() {
  const config = safeConfig();
  if (!config.configured) throw Error("Key not configured");
  const db = new DatabaseSync(
    process.env.BECOME_DB_PATH || ".data/become.sqlite",
    { readOnly: true },
  );
  const row = db
    .prepare(
      "SELECT id,original FROM attempts WHERE owner='local' AND status='pending' ORDER BY rowid DESC LIMIT 1",
    )
    .get() as { id: string; original: string } | undefined;
  db.close();
  if (!row) throw Error("No pending original");
  const original = JSON.parse(row.original) as {
    taskId: string;
    answer: Answer;
  };
  const task = assessments.find((t) => t.id === original.taskId);
  if (!task) throw Error("Unknown task");
  const store = new Store(process.env.BECOME_DB_PATH || ".data/become.sqlite");
  store.reserveCall("local", config.dailyLimit);
  store.close();
  const metadata: Record<string, unknown> = {
    checkedAt: new Date().toISOString(),
    operation:
      "read-only replay of existing original; no evaluation/evidence commit",
    model: config.model,
    effort: config.effort,
    answerChars: original.answer.explanation.length,
  };
  const fetcher: typeof fetch = async (input, init) => {
    const response = await fetch(input, init);
    metadata.httpStatus = response.status;
    metadata.requestId = identifier(response.headers.get("x-request-id"));
    if (!response.ok) {
      try {
        const data = await response.clone().json();
        metadata.providerCode = identifier(data.error?.code);
        metadata.providerType = identifier(data.error?.type);
        metadata.parameter = identifier(data.error?.param);
      } catch {
        metadata.errorBody = "not JSON";
      }
    }
    return response;
  };
  const start = Date.now();
  try {
    const result = await evaluate(
      task,
      original.answer,
      undefined,
      process.env,
      fetcher,
    );
    const assessment = assess(task, original.answer, result.judgment, false);
    Object.assign(metadata, {
      outcome: "completed",
      verdict: assessment.verdict,
      eligible: assessment.eligible,
      criterionStatuses: assessment.checks.map((c) => c.status),
    });
  } catch (error) {
    Object.assign(metadata, {
      outcome: "failed",
      errorName: error instanceof Error ? error.name : "unknown",
      httpStatus:
        error instanceof OpenAI.APIError ? error.status : metadata.httpStatus,
      providerCode:
        error instanceof OpenAI.APIError
          ? identifier(error.code)
          : metadata.providerCode,
      causeCode: identifier(
        (error as { cause?: { code?: unknown } })?.cause?.code,
      ),
    });
    process.exitCode = 1;
  }
  metadata.elapsedMs = Date.now() - start;
  writeFileSync(
    "docs/tasks/2026-11-28-005-become-mvp/evidence/r003-provider-replay.json",
    JSON.stringify(metadata, null, 2) + "\n",
  );
  console.log(JSON.stringify(metadata));
}
void main().catch(() => {
  console.error(
    "Diagnostic did not complete; no secret or learner text is printed.",
  );
  process.exitCode = 1;
});

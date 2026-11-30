// Explicit manual QA only. Each model action consumes the shared configured quota.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction } from "../src/server/learning-app";
const root = process.env.BECOME_FINANCE_QA_ROOT || ".data/qa-finance-005";
async function main() {
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const [action, body = "{}"] = process.argv.slice(2);
  const db = new LearningStore(root + "/become.sqlite");
  const usage = new Store(".data/become.sqlite");
  const archive = new Store(root + "/become.sqlite");
  try {
    let id: string | null = null;
    if (action !== "create")
      id = JSON.parse(readFileSync(root + "/current.json", "utf8")).id;
    const s = id ? db.get("local", id) : null;
    const input = {
      ...(action === "coach"
        ? { practiceId: s?.practiceId, turnId: s?.turns.at(-1)?.id }
        : action === "practice"
          ? { practiceId: s?.practiceId }
          : action === "submit"
            ? { taskId: s?.task?.id }
            : action === "evaluate"
              ? { attemptId: s?.attempts.at(-1)?.id }
              : {}),
      ...JSON.parse(body),
    };
    const start = Date.now(),
      before = usage.usageCount("local");
    const r = await learningAction(
      { action, id, input, operationId: crypto.randomUUID() },
      db,
      usage,
      process.env,
      undefined,
      undefined,
      archive,
    );
    id = r.result?.id || id;
    if (id)
      writeFileSync(root + "/current.json", JSON.stringify({ id }), {
        mode: 0o600,
      });
    writeFileSync(root + "/" + action + ".json", JSON.stringify(r, null, 2), {
      mode: 0o600,
    });
    const result = id ? db.get("local", id) : null;
    const receipt = {
      action,
      stage: result?.stage,
      elapsedMs: Date.now() - start,
      calls: usage.usageCount("local") - before,
      message: r.message || null,
      sourceIds:
        result?.task?.grounding?.declaredSourceIds || result?.guideSourceIds,
      plan: result?.plan,
      guide:
        action === "guide"
          ? r.state.sessions.find((s) => s.id === id)?.guide
          : undefined,
      practiceFeedback:
        action === "coach" ? result?.turns.at(-1)?.response : undefined,
      task:
        action === "transfer"
          ? r.state.sessions.find((s) => s.id === id)?.task
          : undefined,
      assessment:
        action === "evaluate" ? result?.attempts.at(-1)?.assessment : undefined,
      evidence: result?.evidence.length,
    };
    writeFileSync(
      root + "/" + action + "-receipt.json",
      JSON.stringify(receipt, null, 2),
      { mode: 0o600 },
    );
    console.log(JSON.stringify(receipt, null, 2));
    if (r.message) process.exitCode = 1;
  } finally {
    db.close();
    usage.close();
    archive.close();
  }
}
main().catch(() => {
  console.error(
    "Finance QA failed. Inspect local sanitized state; no credentials logged.",
  );
  process.exitCode = 1;
});

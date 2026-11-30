import { readFileSync, writeFileSync } from "node:fs";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction } from "../src/server/learning-app";
import { structured } from "../src/server/learning-model";
async function main() {
  const db = new LearningStore(".data/qa-general-007/become.sqlite"),
    usage = new Store(".data/become.sqlite");
  try {
    const id = JSON.parse(
      readFileSync(".data/qa-general-007/current.json", "utf8"),
    ).id;
    const result = await learningAction(
      { action: "transfer", id, input: {}, operationId: crypto.randomUUID() },
      db,
      usage,
      process.env,
      async (stage, schema, instruction, envelope, env, signal) => {
        const r = await structured(
          stage,
          schema,
          instruction,
          envelope,
          env,
          signal,
        );
        writeFileSync(
          ".data/qa-general-007/private-" + stage + ".json",
          JSON.stringify(r, null, 2),
        );
        return r;
      },
    );
    console.log(
      JSON.stringify({
        message: result.message,
        stage: db.get("local", id).stage,
        usage: result.state.usage,
      }),
    );
  } finally {
    db.close();
    usage.close();
  }
}
main().catch(() => {
  console.error("QA operation failed; inspect isolated safe diagnostics.");
  process.exitCode = 1;
});

// Run with Node 22 and tsx. --live uses configured services and the normal shared call ledger.
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { resolveQuestion } from "../src/server/question-intake";
import { structured } from "../src/server/learning-model";
import { relatedQuestions } from "../src/server/zhihu/related";
import { modelConfig } from "../src/server/model-config";

async function main() {
  const live = process.argv.includes("--live");
  const env = live ? process.env : {};
  if (live && !modelConfig(env).configured)
    throw Error("Live evaluation requires a configured model.");
  const cases = JSON.parse(
    readFileSync(
      process.argv.includes("--continuity") ? "docs/tasks/2026-12-05-009-continuous-finance-lessons/evidence/blind-cases.json" : "docs/tasks/2026-12-05-007-finance-foundation-and-unified-learning/evidence/blind-cases.json",
      "utf8",
    ),
  ) as { question: string; acceptable: string[] }[];
  const ledger = new Store(
    live
      ? process.env.BECOME_USAGE_DB_PATH || ".data/become.sqlite"
      : ":memory:",
  );
  const db = new LearningStore(":memory:");
  try {
    const rows = [];
    for (const [index, c] of cases.entries()) {
      const start = performance.now();
      const route = await resolveQuestion(
        c.question,
        "qa-foundation",
        env,
        ledger,
        structured,
      );
      const routeMs = Math.round(performance.now() - start);
      const nodeId =
        route.kind === "resolved" ? route.candidates[0] : undefined;
      const { id } = db.command("qa", "case-" + index, "create", null, {
        nodeId,
        topic: c.question,
        intakeTitle: c.question,
        instantStart: true,
      });
      const s = db.get("qa", id);
      const related = await relatedQuestions(s, env);
      rows.push({
        case: index + 1,
        route: route.kind,
        candidates: route.candidates,
        mode: route.timing?.mode,
        routeMs,
        acceptable: c.acceptable.includes(nodeId || route.kind) || (route.kind==="choose" && route.candidates.length===2 && route.candidates.every(id=>c.acceptable.includes(id))),
        activity:
          s.guide?.practice.title || s.plan?.title || "general/clarification",
        related: related.items.map((q) => ({
          title: q.title,
          url: q.url,
          source: q.source,
          reason: q.reason,
        })),
        relatedMs: related.ms,
      });
    }
    console.log(JSON.stringify(rows, null, 2));
    if (
      live &&
      (rows.filter((r) => r.acceptable).length < 10 ||
        rows.some((r) => r.mode === "local"))
    )
      process.exitCode = 1;
  } finally {
    db.close();
    ledger.close();
  }
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

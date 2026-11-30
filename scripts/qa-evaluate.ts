import { LearningStore } from "../src/server/learning-store";
import { Store } from "../src/server/store";
import { learningAction } from "../src/server/learning-app";
import { modelClient } from "../src/server/learning-model";
import { modelConfig } from "../src/server/model-config";
import { SYSTEM_POLICY } from "../src/server/learning-policy";
import { PROMPT_VERSION } from "../src/domain/general";
import { zodTextFormat } from "openai/helpers/zod";
async function main() {
  const db = new LearningStore(".data/qa-general-007/become.sqlite"),
    usage = new Store(".data/become.sqlite");
  const s = db.list("local").find((s) => s.topic.includes("工作邮件"))!;
  try {
    const result = await learningAction(
      {
        action: "evaluate",
        id: s.id,
        input: { attemptId: s.attempts.at(-1)!.id },
        operationId: crypto.randomUUID(),
      },
      db,
      usage,
      process.env,
      async (stage, schema, instruction, envelope, env) => {
        const c = modelConfig(env),
          started = Date.now(),
          deadline = AbortSignal.timeout(c.timeoutMs);
        const client = modelClient(env, async (url, init) => {
          const r = await fetch(url, init);
          console.log(
            JSON.stringify({
              phase: "headers",
              ms: Date.now() - started,
              status: r.status,
              contentType: r.headers.get("content-type"),
            }),
          );
          return r;
        });
        const stream = client.responses.stream(
          {
            model: c.model,
            ...(c.effort === "auto" ? {} : { reasoning: { effort: c.effort } }),
            store: false,
            max_output_tokens: c.maxOutputTokens,
            input: [
              {
                role: "system",
                content:
                  SYSTEM_POLICY +
                  "\nCURRENT STAGE: " +
                  stage +
                  "\n" +
                  instruction,
              },
              { role: "user", content: JSON.stringify(envelope) },
            ],
            text: { format: zodTextFormat(schema, "learning_" + stage) },
          },
          { signal: deadline },
        );
        let first = false;
        stream.on("event", (e) => {
          if (
            [
              "response.created",
              "response.completed",
              "response.failed",
              "response.incomplete",
            ].includes(e.type) ||
            (!first && e.type === "response.output_text.delta")
          ) {
            if (e.type === "response.output_text.delta") first = true;
            console.log(
              JSON.stringify({ phase: e.type, ms: Date.now() - started }),
            );
          }
        });
        const response = await stream.finalResponse();
        console.log(
          JSON.stringify({
            phase: "final",
            ms: Date.now() - started,
            status: response.status,
          }),
        );
        if (response.status !== "completed" || !response.output_parsed)
          throw Error("not completed");
        return {
          value: schema.parse(response.output_parsed),
          stamp: {
            model: response.model,
            effort: c.effort,
            promptVersion: PROMPT_VERSION,
            at: Date.now(),
          },
        };
      },
    );
    console.log(
      JSON.stringify({
        message: result.message,
        usage: result.state.usage,
        stage: db.get("local", s.id).stage,
        verdict: db.get("local", s.id).attempts.at(-1)?.assessment?.verdict,
      }),
    );
  } finally {
    db.close();
    usage.close();
  }
}
main().catch(() => {
  console.error("QA observation failed; see safe phase metadata.");
  process.exitCode = 1;
});

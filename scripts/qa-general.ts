import { writeFileSync, readFileSync, mkdirSync } from "node:fs";
const root = ".data/qa-general-007";
mkdirSync(root, { recursive: true });
async function main() {
  const [action, body = "{}"] = process.argv.slice(2);
  const input = JSON.parse(body);
  const saved = (() => {
    try {
      return JSON.parse(readFileSync(root + "/current.json", "utf8"));
    } catch {
      return {};
    }
  })();
  const response = await fetch("http://127.0.0.1:3001/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      id: action === "create" ? null : saved.id,
      operationId: crypto.randomUUID(),
      input,
    }),
  });
  const result = await response.json();
  if (!response.ok) throw Error(JSON.stringify(result));
  const id = action === "create" ? result.result.id : saved.id;
  writeFileSync(root + "/current.json", JSON.stringify({ id }));
  const s = result.state.sessions.find((s: { id: string }) => s.id === id);
  writeFileSync(root + "/" + action + ".json", JSON.stringify(result, null, 2));
  console.log(
    JSON.stringify(
      {
        id,
        usage: result.state.usage,
        message: result.message,
        stage: s?.stage,
        plan: s?.plan,
        guide: s?.guide,
        task: s?.task,
        attempt: s?.attempts.at(-1),
        models: result.models?.length,
      },
      null,
      2,
    ),
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});

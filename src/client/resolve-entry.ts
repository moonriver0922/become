import type { IntakeChoice } from "../domain/continuous-exploration";
export async function resolveEntry(
  topic: string,
  options: { id?: string; judgment?: string; cardId?: string } = {},
): Promise<IntakeChoice> {
  const { id, ...context } = options;
  const response = await fetch("/api/action", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action: "resolve_question",
      operationId: crypto.randomUUID(),
      id: id ?? null,
      input: { topic, ...context },
    }),
  });
  const data = await response.json();
  if (!response.ok || !data.intake)
    throw Error(data.error || "暂时无法定位问题，请重试。");
  return data.intake;
}

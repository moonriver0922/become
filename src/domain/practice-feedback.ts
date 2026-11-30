import { z } from "zod";
export const coachingOutputSchema = z
  .object({
    verdict: z.enum(["ready", "developing", "rethink"]),
    headline: z.string().trim().min(1).max(100),
    highlight: z.string().max(400),
    feedback: z.string().trim().min(1).max(1800),
    hint: z.string().max(1500),
    adaptation: z.string().trim().min(1).max(500),
  })
  .strict();
export function normalizeCoaching(raw: unknown) {
  const value = coachingOutputSchema.parse(raw);
  return { ...value, ready: value.verdict === "ready" };
}
export function practiceSignal(response: {
  ready: boolean;
  verdict?: "ready" | "developing" | "rethink";
  headline?: string;
  highlight?: string;
}) {
  const verdict = response.verdict || (response.ready ? "ready" : "developing");
  return {
    verdict,
    headline:
      response.headline ||
      (verdict === "ready"
        ? "答在点上了，可以继续"
        : verdict === "rethink"
          ? "这里有个关键点需要修正"
          : "再补一个关键点"),
    highlight: response.highlight || "",
  };
}

import raw from "./question-registry.json";
import type { PackZhihuQuestion } from "../../domain/curriculum";

const questions: Record<
  string,
  { title: string; verifiedAt: string; teaser: string }
> = raw.questions;
const associations: Record<string, { key: string; role: string }[]> =
  raw.associations;

export function registeredQuestion(key: string) {
  const q = questions[key];
  if (!q) throw Error("Unknown registered question");
  return {
    ...q,
    url: "https://www.zhihu.com/question/" + key,
    id: "zhihu-" + key,
    source: "verified_seed" as const,
  };
}
export function questionsForConcept(id: string): PackZhihuQuestion[] {
  return (associations[id] || []).map((a) => ({
    ...registeredQuestion(a.key),
    role: a.role === "hook" ? "hook" : "transfer",
  }));
}

import { z } from "zod";
import { createHash } from "node:crypto";
const id = z.string().min(1).max(80);
const criterion = z
  .object({ id, description: z.string().min(1), critical: z.boolean() })
  .strict();
export const packSchema = z
  .object({
    id,
    version: id,
    title: z.string(),
    scope: z.string(),
    sources: z
      .array(
        z
          .object({
            id,
            title: z.string(),
            issuer: z.string(),
            url: z.url().startsWith("https://"),
            version: id,
            usage: z.string(),
            jurisdiction: z.string(),
          })
          .strict(),
      )
      .min(1),
    passages: z
      .array(
        z
          .object({
            id,
            sourceId: id,
            locator: z.string(),
            text: z.string().min(1),
            sha256: z.string().regex(/^[a-f0-9]{64}$/),
            keywords: z.array(z.string()).min(1),
          })
          .strict(),
      )
      .min(1),
    nodes: z
      .array(
        z
          .object({
            id,
            name: z.string(),
            core: z.boolean(),
            prerequisites: z.array(id),
            objectives: z
              .array(z.object({ id, description: z.string() }).strict())
              .min(1),
            misconceptions: z.array(z.string()).min(1),
            query: z.string().min(1),
            rubric: z
              .object({
                id,
                version: id,
                criteria: z.array(criterion).min(2).max(4),
              })
              .strict(),
            bindings: z
              .array(
                z
                  .object({
                    objectiveId: id,
                    criterionId: id,
                    passageIds: z.array(id).min(1),
                  })
                  .strict(),
              )
              .min(1),
          })
          .strict(),
      )
      .min(1),
  })
  .strict();
export type DomainPack = z.infer<typeof packSchema>;
export type KnowledgeNode = DomainPack["nodes"][number];
export type Resource = DomainPack["passages"][number] & {
  source: DomainPack["sources"][number];
};
export type Grounding = {
  packId: string;
  packVersion: string;
  corpusHash: string;
  mode: "local_canonical";
  retriever: "minisearch-7.2.0";
  query: string;
  node: KnowledgeNode;
  resources: Resource[];
  declaredSourceIds?: string[];
};
export const sha256 = (text: string) =>
  createHash("sha256").update(text).digest("hex");
export function validatePack(raw: unknown): DomainPack {
  const p = packSchema.parse(raw);
  const unique = (ids: string[]) => {
    if (new Set(ids).size !== ids.length)
      throw Error("Duplicate curriculum ID");
  };
  unique(p.nodes.map((n) => n.id));
  unique(p.sources.map((s) => s.id));
  unique(p.passages.map((s) => s.id));
  for (const passage of p.passages) {
    if (
      !p.sources.some((s) => s.id === passage.sourceId) ||
      sha256(passage.text) !== passage.sha256
    )
      throw Error("Unverified canonical passage");
  }
  const visiting = new Set<string>(),
    visited = new Set<string>();
  function visit(nodeId: string) {
    if (visiting.has(nodeId)) throw Error("Cyclic curriculum");
    if (visited.has(nodeId)) return;
    const n = p.nodes.find((n) => n.id === nodeId);
    if (!n) throw Error("Missing prerequisite");
    visiting.add(nodeId);
    n.prerequisites.forEach(visit);
    visiting.delete(nodeId);
    visited.add(nodeId);
  }
  for (const n of p.nodes) {
    visit(n.id);
    unique(n.objectives.map((o) => o.id));
    unique(n.rubric.criteria.map((c) => c.id));
    unique(n.bindings.map((b) => b.objectiveId));
    for (const b of n.bindings) {
      if (
        !n.objectives.some((o) => o.id === b.objectiveId) ||
        !n.rubric.criteria.some((c) => c.id === b.criterionId) ||
        b.passageIds.some((id) => !p.passages.some((p) => p.id === id))
      )
        throw Error("Invalid objective/source/criterion binding");
    }
    if (
      n.objectives.some(
        (o) => !n.bindings.some((b) => b.objectiveId === o.id),
      ) ||
      n.rubric.criteria.some(
        (c) => !n.bindings.some((b) => b.criterionId === c.id),
      )
    )
      throw Error("Incomplete knowledge coverage");
  }
  return p;
}

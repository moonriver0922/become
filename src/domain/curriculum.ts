import { z } from "zod";
import { createHash } from "node:crypto";
const id = z.string().min(1).max(80);
const criterion = z
  .object({ id, description: z.string().min(1), critical: z.boolean() })
  .strict();
export const zhihuQuestionSchema = z
  .object({
    id,
    title: z.string().min(1).max(200),
    url: z.url().startsWith("https://www.zhihu.com/question/"),
    role: z.enum(["hook", "transfer"]),
    verifiedAt: z.string().min(1).max(32),
    source: z.enum(["verified_seed", "live_api"]),
    teaser: z.string().min(1).max(240),
  })
  .strict();
export const starterHookSchema = z
  .object({
    hookHeadline: z.string().min(1).max(120),
    hookSubtitle: z.string().min(1).max(200),
    goal: z.string().min(1).max(300),
    why: z.string().min(1).max(300),
    scenario: z.string().min(1).max(500),
    prompt: z.string().min(1).max(240),
    optionA: z.string().min(1).max(140),
    optionB: z.string().min(1).max(140),
    lensPreview: z.string().min(1).max(80),
  })
  .strict();
export const readingBriefSchema = z
  .object({
    title: z.string().min(1).max(120),
    lead: z.string().min(1).max(320),
    paragraphs: z.array(z.string().min(1).max(480)).min(2).max(4),
    takeaway: z.string().min(1).max(240),
    sourceLabel: z.string().min(1).max(120),
    sourceUrl: z.url().startsWith("https://"),
  })
  .strict();
export type ReadingBrief = z.infer<typeof readingBriefSchema>;
export type PackZhihuQuestion = z.infer<typeof zhihuQuestionSchema>;
export type StarterHook = z.infer<typeof starterHookSchema>;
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
            zhihuQuestions: z.array(zhihuQuestionSchema).optional(),
            starterHook: starterHookSchema.optional(),
            level: z.number().int().min(1).max(4).optional(),
            stageLabel: z.string().min(1).max(40).optional(),
            domainTag: z.string().min(1).max(32).optional(),
            readingBrief: readingBriefSchema.optional(),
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
  snapshotHash: string;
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
    if (n.zhihuQuestions) unique(n.zhihuQuestions.map((q) => q.id));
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

export class KnowledgeIntegrityError extends Error {}
const sorted = (value: unknown): unknown =>
  Array.isArray(value)
    ? value.map(sorted)
    : value && typeof value === "object"
      ? Object.fromEntries(
          Object.entries(value)
            .filter(([, v]) => v !== undefined)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([k, v]) => [k, sorted(v)]),
        )
      : value;
export const snapshotHash = (value: unknown) =>
  sha256(JSON.stringify(sorted(value)));
export function sealGrounding(g: Omit<Grounding, "snapshotHash">): Grounding {
  return structuredClone({ ...g, snapshotHash: snapshotHash(g) });
}
const groundingSchema = z
  .object({
    snapshotHash: z.string().regex(/^[a-f0-9]{64}$/),
    packId: id,
    packVersion: id,
    corpusHash: z.string().regex(/^[a-f0-9]{64}$/),
    mode: z.literal("local_canonical"),
    retriever: z.literal("minisearch-7.2.0"),
    query: z.string(),
    node: packSchema.shape.nodes.element,
    resources: z
      .array(
        packSchema.shape.passages.element.extend({
          source: packSchema.shape.sources.element,
        }),
      )
      .min(1),
    declaredSourceIds: z.array(id).optional(),
  })
  .strict();
export function verifyGrounding(raw: Grounding): Grounding {
  try {
    const g = groundingSchema.parse(raw);
    const { snapshotHash: digest, ...body } = g;
    if (
      digest !== snapshotHash(body) ||
      new Set(g.resources.map((r) => r.id)).size !== g.resources.length ||
      g.resources.some(
        (r) => sha256(r.text) !== r.sha256 || r.sourceId !== r.source.id,
      )
    )
      throw Error("Source snapshot mismatch");
    return g;
  } catch {
    throw new KnowledgeIntegrityError(
      "学习资料快照校验未通过，进度已保留，请重新开始该节点。",
    );
  }
}

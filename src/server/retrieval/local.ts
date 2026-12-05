import MiniSearch from "minisearch";
import {
  validatePack,
  sha256,
  sealGrounding,
  verifyGrounding,
  snapshotHash,
  KnowledgeIntegrityError,
  type DomainPack,
  type Grounding,
} from "../../domain/curriculum";
const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
export const tokenize = (text: string) =>
  [...segmenter.segment(text.normalize("NFKC").toLowerCase())]
    .filter((s) => s.isWordLike)
    .map((s) => s.segment);
const covered = (g: Grounding, ids: string[]) =>
  g.node.bindings.every((b) => b.passageIds.every((id) => ids.includes(id)));
export function declaredGrounding(g: Grounding, raw: unknown): Grounding {
  g = verifyGrounding(g);
  if (
    !Array.isArray(raw) ||
    !raw.length ||
    raw.some(
      (id) => typeof id !== "string" || !g.resources.some((r) => r.id === id),
    ) ||
    !covered(g, raw)
  )
    throw Error("Incomplete or unknown source declaration");
  const { snapshotHash: _hash, ...original } = g;
  return sealGrounding({
    ...original,
    declaredSourceIds: [...new Set(raw as string[])],
  });
}
export class LocalKnowledgeRetriever {
  private pack: DomainPack;
  private index: MiniSearch;
  constructor(pack: DomainPack) {
    this.pack = validatePack(pack);
    this.index = new MiniSearch({
      fields: ["text", "keywords"],
      tokenize,
      searchOptions: { combineWith: "OR" },
    });
    this.index.addAll(
      this.pack.passages.map((p) => ({
        id: p.id,
        text: p.text,
        keywords: p.keywords.join(" "),
      })),
    );
  }
  retrieve(
    nodeId: string,
    query?: string,
  ):
    | { status: "ready"; snapshot: Grounding }
    | { status: "insufficient"; reason: string } {
    const n = this.pack.nodes.find((n) => n.id === nodeId);
    if (!n) throw Error("Unknown knowledge node");
    const q = query ?? n.query;
    const relevant = new Set(n.bindings.flatMap((b) => b.passageIds));
    const hits = this.index
      .search(q)
      .filter((hit) => relevant.has(String(hit.id)));
    const resources = hits.map((hit) => {
      const p = this.pack.passages.find((p) => p.id === hit.id)!;
      return {
        ...p,
        source: this.pack.sources.find((s) => s.id === p.sourceId)!,
      };
    });
    const snapshot = sealGrounding({
      packId: this.pack.id,
      packVersion: this.pack.version,
      corpusHash: sha256(JSON.stringify(this.pack)),
      mode: "local_canonical",
      retriever: "minisearch-7.2.0",
      query: q,
      node: n,
      resources,
    });
    if (
      !resources.length ||
      !covered(
        snapshot,
        resources.map((r) => r.id),
      )
    )
      return {
        status: "insufficient",
        reason:
          "Verified local sources do not cover all node objectives for this query.",
      };
    return { status: "ready", snapshot: structuredClone(snapshot) };
  }
}

export function verifyFrozenTask(
  task: import("../../domain/general").FrozenTask,
  required = false,
) {
  if (!task.grounding) {
    if (required || task.integrityHash)
      throw new KnowledgeIntegrityError(
        "学习资料快照缺失，进度已保留，请重新开始该节点。",
      );
    return;
  }
  verifyGrounding(task.grounding);
  if (
    !task.integrityHash ||
    task.integrityHash !==
      snapshotHash({ data: task.data, grounding: task.grounding })
  )
    throw new KnowledgeIntegrityError(
      "题目与资料快照校验未通过，原始作答已保留，请重新开始该节点。",
    );
}

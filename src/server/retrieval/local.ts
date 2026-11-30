import MiniSearch from "minisearch";
import {
  validatePack,
  sha256,
  type DomainPack,
  type Grounding,
} from "../../domain/curriculum";
const segmenter = new Intl.Segmenter("zh", { granularity: "word" });
const tokenize = (text: string) =>
  [...segmenter.segment(text.normalize("NFKC").toLowerCase())]
    .filter((s) => s.isWordLike)
    .map((s) => s.segment);
const covered = (g: Grounding, ids: string[]) =>
  g.node.bindings.every((b) => b.passageIds.some((id) => ids.includes(id)));
export function declaredGrounding(g: Grounding, raw: unknown): Grounding {
  if (
    !Array.isArray(raw) ||
    !raw.length ||
    raw.some(
      (id) => typeof id !== "string" || !g.resources.some((r) => r.id === id),
    ) ||
    !covered(g, raw)
  )
    throw Error("Incomplete or unknown source declaration");
  return structuredClone({
    ...g,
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
    const snapshot: Grounding = {
      packId: this.pack.id,
      packVersion: this.pack.version,
      corpusHash: sha256(JSON.stringify(this.pack)),
      mode: "local_canonical",
      retriever: "minisearch-7.2.0",
      query: q,
      node: n,
      resources,
    };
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

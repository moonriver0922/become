import type { Grounding } from "./curriculum";
export function publicGrounding(g?: Grounding) {
  if (!g) return null;
  const resources = g.declaredSourceIds
    ? g.resources.filter((r) => g.declaredSourceIds!.includes(r.id))
    : g.resources;
  return {
    mode: g.mode,
    nodeId: g.node.id,
    nodeName: g.node.name,
    packVersion: g.packVersion,
    sources: [
      ...new Map(resources.map((r) => [r.source.id, { ...r.source }])).values(),
    ].map(({ id, title, issuer, url, version, jurisdiction }) => ({
      id,
      title,
      issuer,
      url,
      version,
      jurisdiction,
    })),
  };
}

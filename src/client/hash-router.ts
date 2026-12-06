export type HashRoute =
  | { name: "home" }
  | { name: "question"; id: string }
  | { name: "challenge"; id: string; candidateUrl: string }
  | { name: "footprint" }
  | { name: "settings" };

/**
 * Serializes active workspace route into a clean, reload-safe URL hash.
 */
export function serializeHashRoute(route: HashRoute): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "footprint":
      return "#/footprint";
    case "settings":
      return "#/settings";
    case "question":
      return `#/q/${encodeURIComponent(route.id)}`;
    case "challenge":
      return `#/c/${encodeURIComponent(route.id)}?u=${encodeURIComponent(route.candidateUrl)}`;
  }
}

/**
 * Parses a URL hash (e.g. window.location.hash) back into a typed route.
 * Falls back safely to { name: "home" } on malformed hashes.
 */
export function parseHashRoute(rawHash: string): HashRoute {
  const cleaned = String(rawHash || "").replace(/^#/, "").trim();
  if (!cleaned || cleaned === "/") return { name: "home" };

  const [pathPart, queryPart = ""] = cleaned.split("?");
  const segments = pathPart.split("/").filter(Boolean);
  if (segments.length === 0) return { name: "home" };

  if (segments[0] === "footprint") return { name: "footprint" };
  if (segments[0] === "settings") return { name: "settings" };

  if (segments[0] === "q" && segments[1]) {
    try {
      const id = decodeURIComponent(segments[1]).trim();
      if (id) return { name: "question", id };
    } catch {}
    return { name: "home" };
  }

  if (segments[0] === "c" && segments[1]) {
    try {
      const id = decodeURIComponent(segments[1]).trim();
      const params = new URLSearchParams(queryPart);
      const candidateUrl = (params.get("u") || "").trim();
      if (id && candidateUrl) {
        return { name: "challenge", id, candidateUrl };
      }
      if (id) return { name: "question", id };
    } catch {}
    return { name: "home" };
  }

  return { name: "home" };
}

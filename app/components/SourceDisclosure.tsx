import type { PublicSession } from "../../src/domain/general";
export default function SourceDisclosure({
  sources,
}: {
  sources: PublicSession["sources"];
}) {
  if (!sources) return null;
  return (
    <details className="source-disclosure">
      <summary>知识来源</summary>
      <p className="caption">
        本次使用本地核验资料 · 美国投资者教育 / IFRS 概念范围
      </p>
      <ul>
        {sources.sources.map((s) => (
          <li key={s.id}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
            </a>
            <span className="caption"> · {s.issuer}</span>
          </li>
        ))}
      </ul>
    </details>
  );
}

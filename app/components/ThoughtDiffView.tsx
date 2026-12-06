"use client";

import { useMemo } from "react";
import { diffChineseThoughts } from "../../src/domain/thought-diff";

type Props = {
  before: string;
  after: string;
  revisionCount?: number;
  compact?: boolean;
};

/**
 * Visualizes a learner's real thought evolution ("最初的想法" -> "修订后的想法")
 * with deterministic Chinese clause/character highlights. Zero AI alteration.
 */
export default function ThoughtDiffView({
  before,
  after,
  revisionCount,
  compact = false,
}: Props) {
  const diff = useMemo(() => diffChineseThoughts(before, after), [before, after]);

  if (!diff.changed) {
    return <p className="js-thought-body">{after || before}</p>;
  }

  return (
    <div className={`js-diff-wrap ${compact ? "is-compact" : ""}`}>
      <div className="js-diff-meta">
        <span className="js-diff-pill">
          {diff.summaryLine}
          {revisionCount && revisionCount >= 2 ? ` · 共修订 ${revisionCount - 1} 次` : ""}
        </span>
      </div>
      <div className="js-diff-grid">
        <div className="js-diff-col is-before">
          <span className="js-label" style={{ marginBottom: 4 }}>
            最初的想法
          </span>
          <p className="js-diff-text">
            {diff.beforeSegments.map((seg, idx) =>
              seg.kind === "removed" ? (
                <del key={idx} className="js-diff-del">
                  {seg.text}
                </del>
              ) : (
                <span key={idx}>{seg.text}</span>
              ),
            )}
          </p>
        </div>
        <div className="js-diff-col is-after">
          <span
            className="js-label"
            style={{ marginBottom: 4, color: "var(--js-blue)" }}
          >
            修订后的想法
          </span>
          <p className="js-diff-text">
            {diff.afterSegments.map((seg, idx) =>
              seg.kind === "added" ? (
                <mark key={idx} className="js-diff-add">
                  {seg.text}
                </mark>
              ) : (
                <span key={idx}>{seg.text}</span>
              ),
            )}
          </p>
        </div>
      </div>
    </div>
  );
}

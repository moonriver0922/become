"use client";

import { useMemo, useState } from "react";
import type { ThoughtRevision } from "../../src/domain/lever";
import { diffChineseThoughts } from "../../src/domain/thought-diff";

type Props = {
  before: string;
  after: string;
  revisionCount?: number;
  revisions?: ThoughtRevision[];
  compact?: boolean;
};

function fmtRevTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

/**
 * Visualizes a learner's real thought evolution ("最初的想法" -> "修订后的想法")
 * with deterministic Chinese clause/character highlights and optional full
 * multi-version history (>=3 revisions). Zero AI alteration.
 */
export default function ThoughtDiffView({
  before,
  after,
  revisionCount,
  revisions,
  compact = false,
}: Props) {
  const [showAllVersions, setShowAllVersions] = useState(false);
  const diff = useMemo(() => diffChineseThoughts(before, after), [before, after]);

  if (!diff.changed) {
    return <p className="js-thought-body">{after || before}</p>;
  }

  const hasMultiHistory = !compact && revisions && revisions.length >= 3;

  return (
    <div className={`js-diff-wrap ${compact ? "is-compact" : ""}`}>
      <div className="js-diff-meta">
        <span className="js-diff-pill">
          {diff.summaryLine}
          {revisionCount && revisionCount >= 2 ? ` · 共修订 ${revisionCount - 1} 次` : ""}
        </span>
        {hasMultiHistory && (
          <button
            type="button"
            className="js-text-btn"
            style={{ fontSize: 12.5 }}
            onClick={() => setShowAllVersions((v) => !v)}
          >
            {showAllVersions
              ? "收起各版记录 ▴"
              : `查看全部 ${revisions.length} 版轨迹 ▾`}
          </button>
        )}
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
      {hasMultiHistory && showAllVersions && (
        <ol className="js-revisions-timeline">
          {revisions.map((rev, idx) => (
            <li key={`${rev.at}-${idx}`} className="js-revision-step">
              <div className="js-revision-step-meta js-num">
                <strong>
                  {idx === 0
                    ? "第 1 版（最初）"
                    : idx === revisions.length - 1
                      ? `第 ${idx + 1} 版（当前）`
                      : `第 ${idx + 1} 版`}
                </strong>
                <span className="js-muted">{fmtRevTime(rev.at)}</span>
              </div>
              <p className="js-revision-step-text">{rev.text}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

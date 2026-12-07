"use client";

import { useMemo, useRef, useState } from "react";
import {
  attemptVerdictLabel,
  latestThoughtText,
  type LeverExploration,
} from "../../src/domain/lever";
import { downloadThinkingCardPng } from "../../src/client/share-card";
import {
  formatAllExplorationsMarkdown,
  formatExplorationMarkdown,
} from "../../src/domain/thought-diff";
import {
  IconArrowLeft,
  IconCopy,
  IconExternal,
  IconImage,
  IconSearch,
} from "./Icons";
import ThoughtDiffView from "./ThoughtDiffView";

type Props = {
  explorations: LeverExploration[];
  onBack: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
  onNotify?: (message: string) => void;
};

type MountainStage = "kanshan" | "jinshan" | "chushan";
type StageFilter = "all" | MountainStage;

type FootprintPeak = {
  exp: LeverExploration;
  stage: MountainStage;
  shortLabel: string;
  labelBelow: boolean;
  x: number;
  y: number;
};

function fmtTime(ts: number): string {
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

export function explorationStage(exp: LeverExploration): MountainStage {
  if (exp.independentAttempts.length > 0) return "chushan";
  const tried = (exp.inlineTries || []).some((t) => Boolean(t.completedAt));
  const revised = (exp.thoughtRevisions || []).length >= 2;
  const hasTrail =
    Boolean(latestThoughtText(exp)) && (exp.answerComparisons || []).length > 0;
  if (tried || revised || hasTrail) return "jinshan";
  return "kanshan";
}

function stageLabel(stage: MountainStage): string {
  if (stage === "chushan") return "已出山";
  if (stage === "jinshan") return "已进山";
  return "看山中";
}

function compactTitle(title: string): string {
  const clean = title
    .replace(/^[「『《【("]+/, "")
    .replace(/[？?！!。，,]+$/g, "")
    .trim();
  return clean.length > 7 ? `${clean.slice(0, 7)}…` : clean;
}

function buildSmoothCurve(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = Math.round((p0.x + p1.x) / 2);
    d += ` C ${midX} ${p0.y}, ${midX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function FootprintView({
  explorations,
  onBack,
  onOpen,
  onDelete,
  onNotify,
}: Props) {
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredPeakId, setHoveredPeakId] = useState<string | null>(null);
  const [stageFilter, setStageFilter] = useState<StageFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingCardId, setSavingCardId] = useState<string | null>(null);
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());

  const byId = useMemo(
    () => new Map(explorations.map((e) => [e.id, e])),
    [explorations],
  );

  const withThought = explorations.filter((e) => Boolean(latestThoughtText(e))).length;
  const totalTries = explorations.reduce(
    (n, e) => n + (e.inlineTries || []).filter((t) => Boolean(t.completedAt)).length,
    0,
  );
  const totalAttempts = explorations.reduce(
    (n, e) => n + e.independentAttempts.length,
    0,
  );
  const totalRevisions = explorations.reduce(
    (n, e) => n + Math.max(0, (e.thoughtRevisions || []).length - 1),
    0,
  );
  const linkedChainCount = explorations.filter(
    (e) => Boolean(e.parentId && byId.has(e.parentId)),
  ).length;

  const stageCounts = useMemo(() => {
    const counts: Record<MountainStage, number> = {
      kanshan: 0,
      jinshan: 0,
      chushan: 0,
    };
    for (const exp of explorations) counts[explorationStage(exp)]++;
    return counts;
  }, [explorations]);

  // Build chronological anti-collision mountain trajectory (createdAt ASC so parent -> child arcs always flow left-to-right!)
  const peaks: FootprintPeak[] = useMemo(() => {
    const ordered = [...explorations]
      .sort((a, b) => a.createdAt - b.createdAt)
      .slice(-12);
    if (ordered.length === 0) return [];
    const startX = ordered.length === 1 ? 360 : 72;
    const endX = ordered.length === 1 ? 360 : 648;
    const stagger = ordered.length >= 5;
    return ordered.map((exp, idx) => {
      const t = ordered.length === 1 ? 0.5 : idx / (ordered.length - 1);
      const stage = explorationStage(exp);
      const x = Math.round(startX + (endX - startX) * t);
      const baseY = stage === "chushan" ? 64 : stage === "jinshan" ? 102 : 134;
      const gentleSlope = Math.round((0.5 - t) * 14);
      const ridgeWave = Math.round(Math.sin(idx * 1.65) * 9);
      const y = Math.max(54, Math.min(144, baseY + gentleSlope + ridgeWave));
      return {
        exp,
        stage,
        shortLabel: compactTitle(exp.questionTitle),
        labelBelow: stagger ? idx % 2 === 0 : true,
        x,
        y,
      };
    });
  }, [explorations]);

  const filteredExplorations = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return explorations.filter((exp) => {
      if (stageFilter !== "all" && explorationStage(exp) !== stageFilter) {
        return false;
      }
      if (!q) return true;
      const hay = `${exp.questionTitle} ${latestThoughtText(exp)} ${exp.domainHint || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [explorations, keyword, stageFilter]);

  const hasAnyChushan = totalAttempts > 0;
  const latestPeak = peaks[peaks.length - 1] || null;
  const hoveredPeak =
    peaks.find((p) => p.exp.id === hoveredPeakId) || null;
  const trailPathD = buildSmoothCurve(peaks);

  // D-053 Leap 4: Visual cross-mountain parent -> child lineage arcs in the Footprint skyline
  const lineageArcs = useMemo(() => {
    const peakById = new Map(peaks.map((p) => [p.exp.id, p]));
    const arcs: Array<{ key: string; d: string }> = [];
    for (const pk of peaks) {
      if (!pk.exp.parentId) continue;
      const parent = peakById.get(pk.exp.parentId);
      if (!parent) continue;
      const midX = Math.round((parent.x + pk.x) / 2);
      const archY = Math.max(22, Math.min(parent.y, pk.y) - 34);
      arcs.push({
        key: `${parent.exp.id}->${pk.exp.id}`,
        d: `M ${parent.x} ${parent.y} Q ${midX} ${archY} ${pk.x} ${pk.y}`,
      });
    }
    return arcs;
  }, [peaks]);

  function scrollToFootprint(id: string) {
    setStageFilter("all");
    setKeyword("");
    setFocusedId(id);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = cardRefs.current.get(id);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });
    setTimeout(() => {
      setFocusedId((cur) => (cur === id ? null : cur));
    }, 2000);
  }

  async function handleDelete(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setDeleteError("");
    try {
      await onDelete(id);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "删除暂未完成，请重试。",
      );
    } finally {
      setDeletingId((cur) => (cur === id ? null : cur));
    }
  }

  async function handleCopyMarkdown(exp: LeverExploration) {
    try {
      const md = formatExplorationMarkdown(exp);
      await navigator.clipboard.writeText(md);
      setCopiedId(exp.id);
      onNotify?.("已复制为 Markdown 思考笔记");
      setTimeout(() => {
        setCopiedId((cur) => (cur === exp.id ? null : cur));
      }, 2000);
    } catch {
      setCopiedId(null);
    }
  }

  async function handleSaveCard(exp: LeverExploration) {
    if (savingCardId) return;
    setSavingCardId(exp.id);
    try {
      await downloadThinkingCardPng(exp);
      onNotify?.("已保存 2× 高清进山思考长图");
    } catch {
      onNotify?.("生成长图暂未完成，请重试");
    } finally {
      setSavingCardId((cur) => (cur === exp.id ? null : cur));
    }
  }

  function handleExportAllMarkdown() {
    if (explorations.length === 0) return;
    try {
      const md = formatAllExplorationsMarkdown(explorations);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `jinshan-footprints-${new Date().toISOString().slice(0, 10)}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      onNotify?.(`已导出全部 ${explorations.length} 座山的 Markdown 笔记`);
    } catch {
      onNotify?.("导出未完成，请重试");
    }
  }

  return (
    <div className="js-single-col">
      <div className="js-q-topbar">
        <button type="button" className="js-text-btn" onClick={onBack}>
          <IconArrowLeft size={14} />
          <span>返回逛知乎</span>
        </button>
        {explorations.length > 0 && (
          <button
            type="button"
            className="js-text-btn"
            onClick={handleExportAllMarkdown}
          >
            <IconCopy size={13} />
            <span>导出全部笔记 (.md)</span>
          </button>
        )}
      </div>

      {/* Cohesive Shanshui Mountain Footprint Stage */}
      <section className="js-card js-footprint-hero js-fp-stage-card">
        <div className="js-footprint-hero-top">
          <h1 className="js-q-title">我的足迹</h1>
          <div className="js-fp-legend" aria-label="足迹图例">
            <span className="js-fp-leg-item">
              <i className="js-fp-leg-dot is-kanshan" />
              看山
            </span>
            <span className="js-fp-leg-item">
              <i className="js-fp-leg-dot is-jinshan" />
              进山
            </span>
            <span className="js-fp-leg-item">
              <i className="js-fp-leg-dot is-chushan" />
              出山
            </span>
            {lineageArcs.length > 0 && (
              <span className="js-fp-leg-item">
                <i className="js-fp-leg-arc" />
                出山延伸
              </span>
            )}
          </div>
        </div>

        <div
          className="js-fp-mountain"
          aria-label="山形足迹轨迹"
          onMouseLeave={() => setHoveredPeakId(null)}
        >
          <svg
            className="js-trail-svg"
            viewBox="0 0 720 198"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="jsFpSky" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor={hasAnyChushan ? "#FFF7E2" : "#E5F0FF"}
                />
                <stop offset="68%" stopColor="#F4F9FF" />
                <stop offset="100%" stopColor="#FFFFFF" />
              </linearGradient>
              <radialGradient id="jsFpSun" cx="88%" cy="22%" r="44%">
                <stop
                  offset="0%"
                  stopColor="#FFE18C"
                  stopOpacity={hasAnyChushan ? 0.85 : 0.24}
                />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="jsFpFar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8DEF9" />
                <stop offset="100%" stopColor="#EFF6FE" />
              </linearGradient>
              <linearGradient id="jsFpMid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A9CDF9" />
                <stop offset="100%" stopColor="#F2F8FF" />
              </linearGradient>
              <linearGradient id="jsFpNear" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8BBCFA" stopOpacity="0.56" />
                <stop offset="100%" stopColor="#F7FAFF" stopOpacity="0.96" />
              </linearGradient>
            </defs>

            <rect x="0" y="0" width="720" height="198" fill="url(#jsFpSky)" />
            <rect x="0" y="0" width="720" height="198" fill="url(#jsFpSun)" />
            <circle
              cx="638"
              cy="40"
              r={hasAnyChushan ? 21 : 13}
              fill="#FFE185"
              opacity={hasAnyChushan ? 0.92 : 0.26}
            />

            {/* Layered Shanshui Ink-Wash Ridges */}
            <path
              d="M 0 162 C 72 114, 146 96, 224 120 C 292 142, 344 76, 424 88 C 498 98, 560 56, 642 48 C 678 44, 704 58, 720 68 L 720 198 L 0 198 Z"
              fill="url(#jsFpFar)"
              opacity="0.72"
            />
            <path
              d="M 0 174 C 86 138, 162 132, 246 120 C 330 110, 404 92, 492 102 C 562 110, 622 76, 720 86 L 720 198 L 0 198 Z"
              fill="url(#jsFpMid)"
              opacity="0.86"
            />
            <path
              d="M 0 186 C 110 158, 206 166, 318 144 C 430 122, 536 142, 636 110 C 676 98, 704 106, 720 114 L 720 198 L 0 198 Z"
              fill="url(#jsFpNear)"
            />

            {/* Connecting Mountain Trajectory Path */}
            {peaks.length >= 2 && (
              <path
                d={trailPathD}
                fill="none"
                stroke="#0066FF"
                strokeWidth="3"
                strokeLinecap="round"
                opacity="0.85"
              />
            )}

            {/* Cross-Mountain Parent -> Child Lineage Arcs */}
            {lineageArcs.map((arc) => (
              <path
                key={arc.key}
                d={arc.d}
                fill="none"
                stroke="#D98A1A"
                strokeWidth="2.1"
                strokeDasharray="4 4"
                strokeLinecap="round"
                opacity="0.78"
                className="js-fp-lineage-arc"
              />
            ))}
          </svg>

          {/* Interactive Peak Waypoints with Anti-Collision Staggered Labels */}
          {peaks.map((pk) => {
            const left = `${(pk.x / 720) * 100}%`;
            const top = `${(pk.y / 198) * 100}%`;
            return (
              <button
                key={pk.exp.id}
                type="button"
                style={{ left, top }}
                className={[
                  "js-fp-node",
                  `is-${pk.stage}`,
                  pk.labelBelow ? "is-label-below" : "is-label-above",
                  focusedId === pk.exp.id || hoveredPeakId === pk.exp.id
                    ? "is-focused"
                    : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                title={pk.exp.questionTitle}
                onMouseEnter={() => setHoveredPeakId(pk.exp.id)}
                onFocus={() => setHoveredPeakId(pk.exp.id)}
                onClick={() => scrollToFootprint(pk.exp.id)}
              >
                <span className="js-fp-dot">
                  {pk.stage === "chushan" ? "☀" : ""}
                </span>
                <span className="js-fp-node-label">{pk.shortLabel}</span>
              </button>
            );
          })}

          {/* Liu Kanshan standing on latest ridge */}
          <div
            className="js-fp-kanshan"
            style={{
              left: latestPeak ? `${(latestPeak.x / 720) * 100}%` : "50%",
              top: latestPeak ? `${(latestPeak.y / 198) * 100}%` : "62%",
            }}
            aria-hidden="true"
          >
            <img
              src={hasAnyChushan ? "/kanshan/wave.gif" : "/kanshan/idle.gif"}
              alt="刘看山"
            />
          </div>

          {/* Interactive Peak Preview Bar on hover/focus */}
          {hoveredPeak && (
            <div className="js-fp-preview-bar" role="status">
              <span className={`js-stage-chip is-${hoveredPeak.stage}`}>
                {stageLabel(hoveredPeak.stage)}
              </span>
              <span className="js-fp-preview-title">
                {hoveredPeak.exp.questionTitle}
              </span>
              <span className="js-muted js-num" style={{ fontSize: 12, flexShrink: 0 }}>
                {fmtTime(hoveredPeak.exp.updatedAt)}
              </span>
            </div>
          )}
        </div>

        <div className="js-stat-grid js-num">
          <div className="js-stat-tile">
            <span className="js-stat-num">{withThought}</span>
            <span className="js-stat-label">
              份个人想法{totalRevisions > 0 ? ` · 修订 ${totalRevisions}` : ""}
            </span>
          </div>
          <div className="js-stat-tile">
            <span className="js-stat-num">{totalTries}</span>
            <span className="js-stat-label">次分歧推演</span>
          </div>
          <div className="js-stat-tile">
            <span className="js-stat-num">{totalAttempts}</span>
            <span className="js-stat-label">
              次出山试答{linkedChainCount > 0 ? ` · 延伸 ${linkedChainCount}` : ""}
            </span>
          </div>
        </div>
      </section>

      {/* Stage Filter & Quick Search Bar */}
      {explorations.length > 0 && (
        <div className="js-fp-controls">
          <div className="js-filter-bar js-num" role="tablist" aria-label="按阶段筛选足迹">
            {(
              [
                { key: "all" as const, label: `全部 (${explorations.length})` },
                { key: "chushan" as const, label: `已出山 (${stageCounts.chushan})` },
                { key: "jinshan" as const, label: `已进山 (${stageCounts.jinshan})` },
                { key: "kanshan" as const, label: `看山中 (${stageCounts.kanshan})` },
              ]
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={stageFilter === tab.key}
                className={`js-filter-pill ${stageFilter === tab.key ? "is-active" : ""}`}
                onClick={() => setStageFilter(tab.key)}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {explorations.length >= 2 && (
            <div className="js-fp-search">
              <IconSearch size={14} />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="筛选足迹关键词…"
                aria-label="筛选足迹关键词"
              />
            </div>
          )}
        </div>
      )}

      {deleteError && <p className="js-error">{deleteError}</p>}

      {explorations.length === 0 ? (
        <section
          className="js-card js-question-card"
          style={{ alignItems: "center", textAlign: "center", padding: "36px 24px" }}
        >
          <p style={{ margin: 0, fontWeight: 600 }}>还没有留下足迹</p>
          <button
            type="button"
            className="js-btn js-btn-primary"
            style={{ marginTop: 8 }}
            onClick={onBack}
          >
            去逛知乎热榜
          </button>
        </section>
      ) : filteredExplorations.length === 0 ? (
        <section
          className="js-card js-question-card"
          style={{ alignItems: "center", textAlign: "center", padding: "28px 20px" }}
        >
          <p className="js-muted" style={{ margin: 0 }}>
            当前筛选条件下暂无匹配记录。
          </p>
          <button
            type="button"
            className="js-btn js-btn-soft"
            style={{ marginTop: 8 }}
            onClick={() => {
              setStageFilter("all");
              setKeyword("");
            }}
          >
            查看全部足迹
          </button>
        </section>
      ) : (
        <div className="js-timeline">
          {filteredExplorations.map((exp) => {
            const thought = latestThoughtText(exp);
            const revs = exp.thoughtRevisions || [];
            const tryCount = (exp.inlineTries || []).filter((t) =>
              Boolean(t.completedAt),
            ).length;
            const stage = explorationStage(exp);
            const isDeleting = deletingId === exp.id;
            const parentExp = exp.parentId ? byId.get(exp.parentId) || null : null;

            return (
              <div
                key={exp.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(exp.id, el);
                  else cardRefs.current.delete(exp.id);
                }}
                className="js-timeline-item"
              >
                <span
                  className={`js-timeline-dot is-${stage}`}
                  aria-hidden="true"
                />
                <article
                  className={`js-card js-footprint-card ${focusedId === exp.id ? "is-highlighted" : ""}`}
                >
                  <div className="js-row js-num" style={{ gap: 8 }}>
                    <span className={`js-stage-chip is-${stage}`}>
                      {stageLabel(stage)}
                    </span>
                    <span className="js-muted" style={{ fontSize: 13 }}>
                      {fmtTime(exp.updatedAt)}
                    </span>
                    {exp.domainHint && (
                      <span className="js-muted" style={{ fontSize: 13 }}>
                        · {exp.domainHint}
                      </span>
                    )}
                    {revs.length >= 2 && (
                      <span className="js-badge">已修订 {revs.length - 1} 次</span>
                    )}
                    {tryCount > 0 && (
                      <span className="js-badge js-badge-green">
                        分歧推演 {tryCount} 次
                      </span>
                    )}
                  </div>

                  {parentExp && (
                    <div className="js-chain-link-row">
                      <span className="js-muted" style={{ fontSize: 12.5 }}>
                        由「
                        <button
                          type="button"
                          className="js-text-btn"
                          style={{ fontSize: 12.5, padding: 0, display: "inline" }}
                          onClick={() => scrollToFootprint(parentExp.id)}
                        >
                          {parentExp.questionTitle.slice(0, 26)}
                          {parentExp.questionTitle.length > 26 ? "…" : ""}
                        </button>
                        」出山延伸
                      </span>
                    </div>
                  )}

                  <h2>{exp.questionTitle}</h2>

                  {thought && (
                    <div className="js-footprint-thought">
                      {revs.length >= 2 ? (
                        <ThoughtDiffView
                          before={revs[0].text}
                          after={thought}
                          revisionCount={revs.length}
                          compact
                        />
                      ) : (
                        <>
                          <span className="js-label" style={{ marginBottom: 4 }}>
                            我的想法
                          </span>
                          {thought}
                        </>
                      )}
                    </div>
                  )}

                  {exp.independentAttempts.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <span className="js-label">出山试答</span>
                      {exp.independentAttempts.map((att) => (
                        <div key={att.id} className="js-footprint-attempt">
                          <strong>{att.questionTitle}</strong>
                          <span className="js-muted" style={{ fontSize: 13 }}>
                            {att.assistedByHint ? "查看提示后试答" : "独立试答"} ·{" "}
                            {attemptVerdictLabel(att.verdict)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="js-row" style={{ gap: 14, paddingTop: 4 }}>
                    <button
                      type="button"
                      className="js-btn js-btn-secondary"
                      style={{ minHeight: 36, padding: "0 14px", fontSize: 14 }}
                      onClick={() => onOpen(exp.id)}
                    >
                      打开继续看
                    </button>
                    <button
                      type="button"
                      className="js-text-btn"
                      onClick={() => void handleCopyMarkdown(exp)}
                    >
                      <IconCopy size={13} />
                      <span>
                        {copiedId === exp.id ? "已复制笔记" : "复制思考笔记"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="js-text-btn"
                      disabled={savingCardId === exp.id}
                      onClick={() => void handleSaveCard(exp)}
                    >
                      <IconImage size={13} />
                      <span>
                        {savingCardId === exp.id ? "生成中…" : "保存长图"}
                      </span>
                    </button>
                    {exp.questionUrl && (
                      <a
                        className="js-link"
                        href={exp.questionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>知乎原问题</span>
                        <IconExternal size={13} />
                      </a>
                    )}
                    {confirmDeleteId === exp.id ? (
                      <div className="js-fp-delete-confirm">
                        <button
                          type="button"
                          className="js-text-btn js-danger-btn"
                          disabled={isDeleting}
                          onClick={() => {
                            setConfirmDeleteId(null);
                            void handleDelete(exp.id);
                          }}
                        >
                          {isDeleting ? "删除中……" : "确认删除"}
                        </button>
                        <button
                          type="button"
                          className="js-text-btn"
                          disabled={isDeleting}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ marginLeft: "auto" }}
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(exp.id)}
                      >
                        {isDeleting ? "删除中……" : "删除"}
                      </button>
                    )}
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

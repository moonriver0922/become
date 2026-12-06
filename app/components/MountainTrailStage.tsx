"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  latestThoughtText,
  relationLabel,
  type AnswerComparison,
  type InlineTryRecord,
  type LeverExploration,
  type ZhihuAnswerSnippet,
} from "../../src/domain/lever";
import InlineTryBox from "./InlineTryBox";

type TrailStop =
  | {
      kind: "start";
      id: string;
      label: string;
      x: number;
      y: number;
    }
  | {
      kind: "answer";
      id: string;
      answer: ZhihuAnswerSnippet;
      comparison: AnswerComparison;
      answerIndex: number;
      label: string;
      x: number;
      y: number;
    }
  | {
      kind: "summit";
      id: string;
      label: string;
      x: number;
      y: number;
    };

type Props = {
  exploration: LeverExploration;
  preparingTryUrl: string | null;
  submittingTryUrl: string | null;
  loadingChushan: boolean;
  tryError: string;
  onSelectAnswerInStream: (answerUrl: string) => void;
  onPrepareTry: (answerUrl: string) => Promise<void>;
  onSubmitTryPredict: (answerUrl: string, selectedId: string) => Promise<void>;
  onSubmitTryRewrite: (answerUrl: string, rewriteText: string) => Promise<void>;
  onFoldIntoThought: (addition?: string | null) => void;
  onTriggerChushan: () => Promise<void>;
};

const MAX_TRAIL_ANSWERS = 6;

/**
 * Generates smooth ascending mountain coordinates along a 720x210 SVG ridge
 * from foothill (left) through scenic mid-slope/peaks to the sunlit summit (right).
 */
function buildTrailCoordinates(totalStops: number): Array<{ x: number; y: number }> {
  const startX = 68;
  const endX = 652;
  const coords: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < totalStops; i++) {
    const t = totalStops <= 1 ? 0 : i / (totalStops - 1);
    const x = Math.round(startX + (endX - startX) * t);
    // Gentle organic climbing curve with a scenic ridge dip before the bright summit
    const baseClimb = 156 - t * 92;
    const ridgeWave = Math.sin(t * Math.PI * 2.15) * 14 * (1 - t * 0.45);
    const y = Math.round(Math.max(54, Math.min(162, baseClimb - ridgeWave)));
    coords.push({ x, y });
  }
  return coords;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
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

export default function MountainTrailStage({
  exploration,
  preparingTryUrl,
  submittingTryUrl,
  loadingChushan,
  tryError,
  onSelectAnswerInStream,
  onPrepareTry,
  onSubmitTryPredict,
  onSubmitTryRewrite,
  onFoldIntoThought,
  onTriggerChushan,
}: Props) {
  const comparisons = exploration.answerComparisons || [];
  const inlineTries = exploration.inlineTries || [];
  const revisions = exploration.thoughtRevisions || [];
  const synthesis = exploration.thoughtSynthesis || null;

  const stops: TrailStop[] = useMemo(() => {
    const matched = exploration.zhihuAnswers
      .map((answer, answerIndex) => {
        const comparison = comparisons.find((c) => c.answerUrl === answer.url);
        if (!comparison) return null;
        return { answer, comparison, answerIndex };
      })
      .filter(
        (
          entry,
        ): entry is {
          answer: ZhihuAnswerSnippet;
          comparison: AnswerComparison;
          answerIndex: number;
        } => Boolean(entry),
      );

    // Ensure spotlight answers are always included within the <= 6 trail cap
    const spotlights = matched.filter((m) => m.comparison.spotlight);
    const ordinary = matched.filter((m) => !m.comparison.spotlight);
    const chosen: typeof matched = [];
    // Weave ordinary approach stops with spotlight forks on the upper ridge for dramatic pacing
    const ordinaryCap = Math.max(0, MAX_TRAIL_ANSWERS - spotlights.length);
    const pickedOrdinary = ordinary.slice(0, ordinaryCap);
    const firstHalfOrd = pickedOrdinary.slice(0, Math.ceil(pickedOrdinary.length / 2));
    const secondHalfOrd = pickedOrdinary.slice(Math.ceil(pickedOrdinary.length / 2));

    chosen.push(...firstHalfOrd);
    if (spotlights[0]) chosen.push(spotlights[0]);
    chosen.push(...secondHalfOrd);
    for (const extraSpot of spotlights.slice(1)) {
      if (chosen.length < MAX_TRAIL_ANSWERS) chosen.push(extraSpot);
    }

    const total = chosen.length + 2; // start + answer stops + summit
    const coords = buildTrailCoordinates(total);

    const result: TrailStop[] = [
      {
        kind: "start",
        id: "start",
        label: "我的起点",
        x: coords[0].x,
        y: coords[0].y,
      },
    ];

    chosen.forEach((item, idx) => {
      const pt = coords[idx + 1];
      result.push({
        kind: "answer",
        id: item.answer.url,
        answer: item.answer,
        comparison: item.comparison,
        answerIndex: item.answerIndex,
        label: item.comparison.angleTag || relationLabel(item.comparison.relation),
        x: pt.x,
        y: pt.y,
      });
    });

    const summitPt = coords[coords.length - 1];
    result.push({
      kind: "summit",
      id: "summit",
      label: "出山",
      x: summitPt.x,
      y: summitPt.y,
    });

    return result;
  }, [exploration.zhihuAnswers, comparisons]);

  const [stepIdx, setStepIdx] = useState(0);
  const [visitedIds, setVisitedIds] = useState<string[]>(["start"]);
  const [isWalking, setIsWalking] = useState(false);
  const [stageTryOpenUrl, setStageTryOpenUrl] = useState<string | null>(null);
  const [localTryError, setLocalTryError] = useState("");
  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset cleanly when switching explorations or when stop count shrinks
  useEffect(() => {
    setStepIdx(0);
    setVisitedIds(["start"]);
    setStageTryOpenUrl(null);
    setLocalTryError("");
    setIsWalking(false);
  }, [exploration.id]);

  useEffect(() => {
    if (stepIdx >= stops.length) {
      setStepIdx(Math.max(0, stops.length - 1));
    }
  }, [stops.length, stepIdx]);

  useEffect(() => {
    return () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    };
  }, []);

  if (stops.length < 3) return null; // Need at least 1 real compared answer

  const activeStop = stops[Math.min(stepIdx, stops.length - 1)];
  const progressRatio = stops.length <= 1 ? 0 : stepIdx / (stops.length - 1);
  const isSummit = activeStop.kind === "summit";
  const isSpotlightStop =
    activeStop.kind === "answer" && activeStop.comparison.spotlight;

  const fullPathD = buildSmoothPath(stops);
  const walkedPathD = buildSmoothPath(stops.slice(0, stepIdx + 1));

  const triedUrls = new Set(
    inlineTries.filter((t) => Boolean(t.completedAt)).map((t) => t.answerUrl),
  );
  const spotlightStops = stops.filter(
    (s): s is Extract<TrailStop, { kind: "answer" }> =>
      s.kind === "answer" && s.comparison.spotlight,
  );
  const completedSpotlights = spotlightStops.filter((s) =>
    triedUrls.has(s.answer.url),
  ).length;

  function goToStep(nextIdx: number) {
    const clamped = Math.max(0, Math.min(stops.length - 1, nextIdx));
    if (clamped === stepIdx) return;
    setStepIdx(clamped);
    setLocalTryError("");
    const target = stops[clamped];
    if (target) {
      setVisitedIds((prev) =>
        prev.includes(target.id) ? prev : [...prev, target.id],
      );
      if (target.kind !== "answer" || stageTryOpenUrl !== target.answer.url) {
        setStageTryOpenUrl(null);
      }
    }
    setIsWalking(true);
    if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    walkTimerRef.current = setTimeout(() => {
      setIsWalking(false);
    }, 580);
  }

  async function handleOpenStageTry(answerUrl: string) {
    setLocalTryError("");
    if (stageTryOpenUrl === answerUrl) {
      setStageTryOpenUrl(null);
      return;
    }
    setStageTryOpenUrl(answerUrl);
    const exists = inlineTries.some((t) => t.answerUrl === answerUrl);
    if (!exists) {
      try {
        await onPrepareTry(answerUrl);
      } catch (err) {
        setLocalTryError(
          err instanceof Error ? err.message : "暂时无法生成小验证，请重试。",
        );
      }
    }
  }

  // Choose the 4-state official Liu Kanshan motion sprite
  const kanshanSprite = isWalking
    ? "/kanshan/walk.gif"
    : isSummit
      ? "/kanshan/wave.gif"
      : isSpotlightStop
        ? "/kanshan/laptop.gif"
        : "/kanshan/idle.gif";

  const kanshanAlt = isWalking
    ? "刘看山正在山路上行走"
    : isSummit
      ? "刘看山在山顶挥手庆祝出山"
      : isSpotlightStop
        ? "刘看山停下来提醒关键分歧"
        : "刘看山陪伴看山";

  const activeTryRecord: InlineTryRecord | null =
    activeStop.kind === "answer"
      ? inlineTries.find((t) => t.answerUrl === activeStop.answer.url) || null
      : null;

  const spriteLeftPct = (activeStop.x / 720) * 100;
  const spriteTopPct = (activeStop.y / 210) * 100;
  const answerStopCount = stops.length - 2;

  return (
    <section
      className={`js-card js-trail-card ${isSummit ? "is-summit" : ""}`}
      aria-label="刘看山进山步道"
      tabIndex={0}
      onKeyDown={(e) => {
        if (
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        ) {
          return;
        }
        if (e.key === "ArrowRight") {
          e.preventDefault();
          goToStep(stepIdx + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          goToStep(stepIdx - 1);
        }
      }}
    >
      {/* Top Stage Header */}
      <div className="js-trail-head">
        <div className="js-trail-head-left">
          <span className="js-trail-kicker">
            {isSummit
              ? "出山 · 一片光明"
              : stepIdx === 0
                ? "进山步道"
                : isSpotlightStop
                  ? "山脊岔口 · 值得停步"
                  : `进山途中 · 第 ${stepIdx}/${answerStopCount} 处观点`}
          </span>
          <span className="js-muted js-num" style={{ fontSize: 13 }}>
            {spotlightStops.length > 0
              ? `已挑出 ${spotlightStops.length} 处最值得检验的分歧 · 下方回答随时可自由阅读`
              : `共 ${answerStopCount} 处真实观点路标 · 随时可跳点或跳过`}
          </span>
        </div>
        <div className="js-trail-step-pills js-num" aria-hidden="true">
          <span>
            {stepIdx}/{stops.length - 1}
          </span>
        </div>
      </div>

      {/* Animated SVG Mountain Landscape + 4-State Liu Kanshan Sprite */}
      <div className={`js-trail-canvas ${isSummit ? "is-bright" : ""}`}>
        <svg
          className="js-trail-svg"
          viewBox="0 0 720 210"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="jsSkyMist" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isSummit ? "#DDF0FF" : "#EAF3FF"} />
              <stop offset="65%" stopColor={isSummit ? "#FFF5DE" : "#F5F9FF"} />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <radialGradient id="jsSunriseGlow" cx="88%" cy="22%" r="42%">
              <stop
                offset="0%"
                stopColor="#FFE599"
                stopOpacity={isSummit ? 0.85 : 0.14 + progressRatio * 0.25}
              />
              <stop
                offset="55%"
                stopColor="#FFD27D"
                stopOpacity={isSummit ? 0.32 : 0.04}
              />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="jsMountainFar" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isSummit ? "#B7D9FF" : "#C9E0FF"} />
              <stop offset="100%" stopColor="#EEF5FF" />
            </linearGradient>
            <linearGradient id="jsMountainNear" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isSummit ? "#9BC7FF" : "#B4D4FF"} />
              <stop offset="100%" stopColor="#F5F9FF" />
            </linearGradient>
          </defs>

          {/* Dynamic Sky & Sunrise Atmosphere */}
          <rect x="0" y="0" width="720" height="210" fill="url(#jsSkyMist)" />
          <rect x="0" y="0" width="720" height="210" fill="url(#jsSunriseGlow)" />

          {/* Rising Sun Disc (softly appears as user approaches summit) */}
          <circle
            cx="646"
            cy="46"
            r={isSummit ? 24 : 16}
            fill="#FFE28A"
            opacity={isSummit ? 0.92 : 0.18 + progressRatio * 0.32}
            className="js-trail-sun"
          />

          {/* Subtle Drifting Mountain Mist (fades away into clarity at summit) */}
          <g
            opacity={Math.max(0.06, 0.72 - progressRatio * 0.66)}
            className="js-trail-mist"
          >
            <ellipse cx="180" cy="58" rx="74" ry="15" fill="#FFFFFF" opacity="0.72" />
            <ellipse cx="395" cy="44" rx="88" ry="14" fill="#FFFFFF" opacity="0.62" />
            <ellipse cx="530" cy="72" rx="64" ry="12" fill="#FFFFFF" opacity="0.55" />
          </g>

          {/* Far Mountain Silhouette */}
          <path
            d="M 0 185 L 95 122 L 195 148 L 315 88 L 430 130 L 548 70 L 660 54 L 720 74 L 720 210 L 0 210 Z"
            fill="url(#jsMountainFar)"
            opacity="0.7"
          />

          {/* Near Mountain Silhouette */}
          <path
            d="M 0 198 L 76 154 L 188 140 L 296 116 L 408 112 L 516 94 L 648 64 L 720 82 L 720 210 L 0 210 Z"
            fill="url(#jsMountainNear)"
            opacity="0.88"
          />

          {/* Full Unwalked Dotted Trail */}
          <path
            d={fullPathD}
            fill="none"
            stroke="#94BAEE"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Walked Illuminated Solid Trail */}
          {stepIdx > 0 && (
            <path
              d={walkedPathD}
              fill="none"
              stroke={isSummit ? "#0066FF" : "#0066FF"}
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Interactive Waypoint Buttons Positioned Exactly on Trail Coordinates */}
        {stops.map((stop, idx) => {
          const isActive = idx === stepIdx;
          const isVisited = idx <= stepIdx || visitedIds.includes(stop.id);
          const isSpot = stop.kind === "answer" && stop.comparison.spotlight;
          const isTried =
            stop.kind === "answer" && triedUrls.has(stop.answer.url);
          const left = `${(stop.x / 720) * 100}%`;
          const top = `${(stop.y / 210) * 100}%`;

          return (
            <button
              key={stop.id}
              type="button"
              style={{ left, top }}
              className={[
                "js-trail-node",
                isActive ? "is-active" : "",
                isVisited ? "is-visited" : "",
                isSpot ? "is-spotlight" : "",
                isTried ? "is-tried" : "",
                stop.kind === "summit" ? "is-summit-node" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-current={isActive ? "step" : undefined}
              aria-label={`跳到${stop.label}`}
              title={stop.label}
              onClick={() => goToStep(idx)}
            >
              <span className="js-trail-dot">
                {isTried ? "✓" : stop.kind === "summit" ? "☀" : ""}
              </span>
              <span className="js-trail-node-label">{stop.label}</span>
            </button>
          );
        })}

        {/* Animated 4-State Official Liu Kanshan Walking Sprite */}
        <div
          className={`js-trail-walker ${isWalking ? "is-walking" : ""} ${isSummit ? "is-celebrating" : ""}`}
          style={{
            left: `${spriteLeftPct}%`,
            top: `${spriteTopPct}%`,
          }}
          aria-hidden="true"
        >
          <img src={kanshanSprite} alt={kanshanAlt} />
        </div>
      </div>

      {/* Contextual Story Dock Beneath the Mountain (Zero Quiz Spam!) */}
      <div className="js-trail-dock">
        {/* START STOP: Overview & Vision Coverage */}
        {activeStop.kind === "start" && (
          <div className="js-trail-panel">
            <p className="js-trail-speech">
              {synthesis?.synthesisLine ||
                "已经把下方知乎回答对照到你的想法上了，跟着刘看山沿着山路走一圈，看看哪些视角最值得停下来想。"}
            </p>

            {synthesis &&
              (synthesis.coveredAngles.length > 0 ||
                synthesis.missingAngles.length > 0) && (
                <div className="js-vision-strip">
                  {synthesis.coveredAngles.length > 0 && (
                    <div className="js-vision-group">
                      <span className="js-vision-label">你已想到</span>
                      {synthesis.coveredAngles.map((tag, i) => (
                        <span key={i} className="js-vision-pill is-covered">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  {synthesis.missingAngles.length > 0 && (
                    <div className="js-vision-group">
                      <span className="js-vision-label">路上补上的视角</span>
                      {synthesis.missingAngles.map((tag, i) => (
                        <span key={i} className="js-vision-pill is-missing">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

            <div className="js-trail-controls">
              <button
                type="button"
                className="js-btn js-btn-primary"
                onClick={() => goToStep(1)}
              >
                跟着刘看山进山走一走 →
              </button>
              <span className="js-muted" style={{ fontSize: 13 }}>
                点山上任意路标也能直接跳转
              </span>
            </div>
          </div>
        )}

        {/* ANSWER STOP: Ordinary Light Glide OR Spotlight Blind-Spot Fork */}
        {activeStop.kind === "answer" && (
          <div
            className={`js-trail-panel ${activeStop.comparison.spotlight ? "is-fork" : ""}`}
          >
            <div className="js-trail-panel-meta">
              <span
                className={`js-compare-badge is-${activeStop.comparison.relation}`}
              >
                {relationLabel(activeStop.comparison.relation)}
              </span>
              <span className="js-trail-angle-chip">
                {activeStop.comparison.angleTag}
              </span>
              <span className="js-muted js-num" style={{ fontSize: 13 }}>
                {activeStop.answer.authorName ||
                  `知乎回答 ${activeStop.answerIndex + 1}`}
                {activeStop.answer.voteUpCount
                  ? ` · ${activeStop.answer.voteUpCount} 赞同`
                  : ""}
              </span>
            </div>

            {activeStop.comparison.spotlight ? (
              <>
                <p className="js-trail-speech is-fork-speech">
                  <strong className="js-fork-kicker">刘看山提醒：</strong>
                  {activeStop.comparison.trailCue}
                </p>
                <p className="js-trail-tension">
                  {activeStop.comparison.tensionQuestion ||
                    activeStop.comparison.line}
                </p>
                <p className="js-trail-excerpt">
                  「{activeStop.answer.summary.slice(0, 118)}
                  {activeStop.answer.summary.length > 118 ? "……" : ""}」
                </p>

                <div className="js-trail-controls">
                  <button
                    type="button"
                    className="js-btn js-btn-primary"
                    onClick={() => void handleOpenStageTry(activeStop.answer.url)}
                  >
                    {stageTryOpenUrl === activeStop.answer.url
                      ? "收起试一下"
                      : triedUrls.has(activeStop.answer.url)
                        ? "已验证 · 回看推演"
                        : "停下来，进山试一下"}
                  </button>
                  <button
                    type="button"
                    className="js-btn js-btn-secondary"
                    onClick={() => goToStep(stepIdx + 1)}
                  >
                    {stepIdx === stops.length - 2
                      ? "记下了，继续出山 →"
                      : "记下了，继续往前走 →"}
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() => onSelectAnswerInStream(activeStop.answer.url)}
                  >
                    定位下方原回答 ↓
                  </button>
                </div>

                {stageTryOpenUrl === activeStop.answer.url && (
                  <div style={{ marginTop: 10 }}>
                    <InlineTryBox
                      item={activeTryRecord}
                      loading={preparingTryUrl === activeStop.answer.url}
                      submitting={submittingTryUrl === activeStop.answer.url}
                      error={localTryError || tryError}
                      onClose={() => setStageTryOpenUrl(null)}
                      onSubmitPredict={async (selectedId) => {
                        setLocalTryError("");
                        try {
                          await onSubmitTryPredict(
                            activeStop.answer.url,
                            selectedId,
                          );
                        } catch (err) {
                          setLocalTryError(
                            err instanceof Error
                              ? err.message
                              : "提交未完成，请重试。",
                          );
                        }
                      }}
                      onSubmitRewrite={async (rewriteText) => {
                        setLocalTryError("");
                        try {
                          await onSubmitTryRewrite(
                            activeStop.answer.url,
                            rewriteText,
                          );
                        } catch (err) {
                          setLocalTryError(
                            err instanceof Error
                              ? err.message
                              : "提交未完成，请重试。",
                          );
                        }
                      }}
                      onUpdateMyThought={(addition) =>
                        onFoldIntoThought(addition)
                      }
                    />
                  </div>
                )}
              </>
            ) : (
              <>
                <p className="js-trail-speech">
                  {activeStop.comparison.trailCue} — {activeStop.comparison.line}
                </p>
                <p className="js-trail-excerpt">
                  「{activeStop.answer.summary.slice(0, 108)}
                  {activeStop.answer.summary.length > 108 ? "……" : ""}」
                </p>
                <div className="js-trail-controls">
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      className="js-btn js-btn-ghost"
                      onClick={() => goToStep(stepIdx - 1)}
                    >
                      ← 上一步
                    </button>
                  )}
                  <button
                    type="button"
                    className="js-btn js-btn-primary"
                    onClick={() => goToStep(stepIdx + 1)}
                  >
                    {stepIdx === stops.length - 2
                      ? "翻过山脊，准备出山 →"
                      : "继续往前走 →"}
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() => onSelectAnswerInStream(activeStop.answer.url)}
                  >
                    定位下方原回答 ↓
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* SUMMIT STOP: Bright Clearing 「出山 · 一片光明」 Summary */}
        {activeStop.kind === "summit" && (
          <div className="js-trail-panel is-summit-panel">
            <div className="js-summit-headline">
              <strong>翻过山脊，视野已经打开了</strong>
              <span className="js-muted js-num">
                走完 {answerStopCount} 处知乎观点
                {completedSpotlights > 0
                  ? ` · 亲手验证了 ${completedSpotlights} 处关键分歧`
                  : ""}
              </span>
            </div>

            <div className="js-summit-grid">
              <div className="js-summit-col">
                <span className="js-label">
                  {revisions.length >= 2 ? "你现在的想法" : "你出发时的想法"}
                </span>
                <p className="js-summit-text">
                  {latestThoughtText(exploration)}
                </p>
              </div>
              {spotlightStops.length > 0 && (
                <div className="js-summit-col">
                  <span className="js-label">山路上重点核对的盲区</span>
                  <ul className="js-summit-list">
                    {spotlightStops.map((s) => {
                      const done = triedUrls.has(s.answer.url);
                      return (
                        <li key={s.id}>
                          <span
                            className={`js-summit-check ${done ? "is-done" : ""}`}
                          >
                            {done ? "✓" : "·"}
                          </span>
                          <span>
                            <strong>{s.comparison.angleTag}</strong>：
                            {s.comparison.line}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <div className="js-trail-controls">
              <button
                type="button"
                className="js-btn js-btn-primary"
                disabled={loadingChushan}
                onClick={() => void onTriggerChushan()}
              >
                {loadingChushan
                  ? "正在寻找适合你的知乎新问题……"
                  : "出山 · 试答一道知乎新问题 →"}
              </button>
              <button
                type="button"
                className="js-btn js-btn-soft"
                onClick={() => onFoldIntoThought(null)}
              >
                顺手完善我的想法 ↑
              </button>
              <button
                type="button"
                className="js-text-btn"
                onClick={() => goToStep(0)}
              >
                重新走一遍
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

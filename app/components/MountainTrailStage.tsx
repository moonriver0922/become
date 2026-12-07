"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  evaluateTrailHonesty,
  findCurrentInlineTry,
  latestThoughtText,
  relationLabel,
  selectTrailAnswers,
  type AnswerableCandidate,
  type AnswerComparison,
  type InlineTryRecord,
  type LeverExploration,
  type ZhihuAnswerSnippet,
} from "../../src/domain/lever";
import { downloadThinkingCardPng } from "../../src/client/share-card";
import DiscrepancyFollowupBox from "./DiscrepancyFollowupBox";
import {
  IconArrowLeft,
  IconArrowRight,
  IconCheck,
  IconExternal,
  IconImage,
} from "./Icons";
import InlineTryBox from "./InlineTryBox";
import ThinkingSteps from "./ThinkingSteps";
import ThoughtDiffView from "./ThoughtDiffView";
import VoiceThoughtButton from "./VoiceThoughtButton";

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

export type ActiveTrailStopInfo = {
  stopId: string;
  kind: "start" | "answer" | "summit";
  stepIdx: number;
  totalStops: number;
  label: string;
  answerUrl: string | null;
  spotlight: boolean;
  relation: AnswerComparison["relation"] | null;
  source: "trail" | "external" | "init";
};

type Props = {
  exploration: LeverExploration;
  displayedThought: string;
  savingThought?: boolean;
  voiceAvailable?: boolean;
  enableTryShortcuts?: boolean;
  focusStopRequest?: {
    answerUrl: string;
    seq: number;
    source?: "click" | "scroll";
  } | null;
  preparingTryUrl: string | null;
  submittingTryUrl: string | null;
  askingFollowupUrl: string | null;
  loadingChushan: boolean;
  tryError: string;
  onSelectAnswerInStream: (answerUrl: string, autoExpand?: boolean) => void;
  onActiveStopChange?: (info: ActiveTrailStopInfo) => void;
  onPrepareTry: (answerUrl: string) => Promise<void>;
  onPrefetchTry?: (answerUrl: string) => void;
  onSubmitTryPredict: (answerUrl: string, selectedId: string) => Promise<void>;
  onSubmitTryRewrite: (answerUrl: string, rewriteText: string) => Promise<void>;
  onAskFollowup: (answerUrl: string, userQuestion: string) => Promise<void>;
  onSaveThought?: (text: string) => Promise<void>;
  onOpenThoughtEditor: (reflectionCue?: string | null) => void;
  onTriggerChushan: (refresh?: boolean) => Promise<void>;
  onPrefetchChushan?: () => void;
  onOpenChallenge: (candidate: AnswerableCandidate) => void;
  onFilterByRelation?: (relation: AnswerComparison["relation"]) => void;
  onNotify?: (message: string) => void;
};

const CHUSHAN_SEARCH_STEPS = [
  "提炼你亲笔写下的判断视角",
  "从知乎实时检索跨场景新问题",
  "过滤旧题并核验可迁移切入点",
];

const MAX_TRAIL_ANSWERS = 6;
const SWIPE_DEADZONE_PX = 8;
const SWIPE_COMMIT_PX = 34;

function triggerSubtleHaptic(duration = 8) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(duration);
    }
  } catch {}
}

/**
 * Generates smooth ascending mountain coordinates along a 720x224 SVG ridge
 * from foothill (left) through scenic mid-slope/peaks to the summit clearing (right).
 */
function buildTrailCoordinates(totalStops: number): Array<{ x: number; y: number }> {
  const startX = 68;
  const endX = 652;
  const coords: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < totalStops; i++) {
    const t = totalStops <= 1 ? 0 : i / (totalStops - 1);
    const x = Math.round(startX + (endX - startX) * t);
    const baseClimb = 166 - t * 98;
    const ridgeWave = Math.sin(t * Math.PI * 2.1) * 14 * (1 - t * 0.42);
    const y = Math.round(Math.max(56, Math.min(172, baseClimb - ridgeWave)));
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
  displayedThought,
  savingThought = false,
  voiceAvailable = false,
  enableTryShortcuts = true,
  focusStopRequest = null,
  preparingTryUrl,
  submittingTryUrl,
  askingFollowupUrl,
  loadingChushan,
  tryError,
  onSelectAnswerInStream,
  onActiveStopChange,
  onPrepareTry,
  onPrefetchTry,
  onSubmitTryPredict,
  onSubmitTryRewrite,
  onAskFollowup,
  onSaveThought,
  onOpenThoughtEditor,
  onTriggerChushan,
  onPrefetchChushan,
  onOpenChallenge,
  onFilterByRelation,
  onNotify,
}: Props) {
  const comparisons = exploration.answerComparisons || [];
  const inlineTries = exploration.inlineTries || [];
  const revisions = exploration.thoughtRevisions || [];
  const synthesis = exploration.thoughtSynthesis || null;
  const followupsMap = exploration.discrepancyFollowups || {};
  const thoughtVersion = revisions.length;

  const stops: TrailStop[] = useMemo(() => {
    const chosen = selectTrailAnswers(
      exploration.zhihuAnswers,
      comparisons,
      MAX_TRAIL_ANSWERS,
    );

    const total = chosen.length + 2;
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

  const persistKey = `jinshan:trail:${exploration.id}`;
  const [activeStopId, setActiveStopId] = useState<string>("start");
  const [visitedIds, setVisitedIds] = useState<string[]>(["start"]);
  const [isWalking, setIsWalking] = useState(false);
  const [walkDirection, setWalkDirection] = useState<"forward" | "backward">(
    "forward",
  );
  const [hoveredStopId, setHoveredStopId] = useState<string | null>(null);
  const [savingCard, setSavingCard] = useState(false);
  const [summitEditing, setSummitEditing] = useState(false);
  const [summitDraft, setSummitDraft] = useState("");
  const [summitEditError, setSummitEditError] = useState("");
  const [stageTryOpenUrl, setStageTryOpenUrl] = useState<string | null>(null);
  const [localTryError, setLocalTryError] = useState("");
  const [followupError, setFollowupError] = useState("");
  const [dragNudgePx, setDragNudgePx] = useState(0);

  const walkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetchedRef = useRef<Set<string>>(new Set());
  const prefetchedChushanRef = useRef<Set<string>>(new Set());
  const activeStopIdRef = useRef<string>(activeStopId);
  const stageTryOpenUrlRef = useRef<string | null>(stageTryOpenUrl);
  const onActiveStopChangeRef = useRef(onActiveStopChange);
  activeStopIdRef.current = activeStopId;
  stageTryOpenUrlRef.current = stageTryOpenUrl;
  onActiveStopChangeRef.current = onActiveStopChange;

  function emitActiveStop(
    stop: TrailStop,
    idx: number,
    source: ActiveTrailStopInfo["source"],
  ) {
    onActiveStopChangeRef.current?.({
      stopId: stop.id,
      kind: stop.kind,
      stepIdx: idx,
      totalStops: stops.length,
      label: stop.label,
      answerUrl: stop.kind === "answer" ? stop.answer.url : null,
      spotlight: stop.kind === "answer" ? stop.comparison.spotlight : false,
      relation: stop.kind === "answer" ? stop.comparison.relation : null,
      source,
    });
  }

  const gestureRef = useRef<{
    active: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    lockedAxis: "none" | "horizontal" | "vertical";
  } | null>(null);

  // Sync Liu Kanshan position from explicit card click ("步道定位" / Mobile Sticky Ridge) OR passive scroll-spy
  useEffect(() => {
    if (!focusStopRequest) return;
    const isScrollSync = focusStopRequest.source === "scroll";
    // Protect active user work: never hijack trail via scroll-spy while user has InlineTryBox open or is viewing Summit!
    if (
      isScrollSync &&
      (stageTryOpenUrlRef.current !== null ||
        activeStopIdRef.current === "summit")
    ) {
      return;
    }
    const targetIdx = stops.findIndex((s) => s.id === focusStopRequest.answerUrl);
    if (targetIdx < 0) return;
    const target = stops[targetIdx];
    const currentIdx = stops.findIndex((s) => s.id === activeStopIdRef.current);
    if (target.id === activeStopIdRef.current) return;
    if (currentIdx >= 0 && targetIdx !== currentIdx) {
      setWalkDirection(targetIdx < currentIdx ? "backward" : "forward");
    }
    setActiveStopId(target.id);
    if (!isScrollSync && (target.kind !== "answer" || stageTryOpenUrlRef.current !== target.answer.url)) {
      setStageTryOpenUrl(null);
    }
    setVisitedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
    setIsWalking(true);
    if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    walkTimerRef.current = setTimeout(() => setIsWalking(false), isScrollSync ? 380 : 520);
    emitActiveStop(target, targetIdx, "external");
  }, [focusStopRequest, stops]);

  // Silent background pre-warm for primary spotlight (immediately on trail mount) or active spotlight stop -> 0ms try open!
  useEffect(() => {
    if (!onPrefetchTry || savingThought) return;
    const current = stops.find((s) => s.id === activeStopId);
    const target =
      current && current.kind === "answer" && current.comparison.spotlight
        ? current
        : stops.find(
            (s): s is Extract<TrailStop, { kind: "answer" }> =>
              s.kind === "answer" && s.comparison.spotlight,
          );
    if (!target) return;
    const url = target.answer.url;
    const cacheKey = `${exploration.id}:${url}:${thoughtVersion}`;
    if (prefetchedRef.current.has(cacheKey)) return;
    const alreadyPreparedForVersion = inlineTries.some(
      (t) =>
        t.answerUrl === url && (t.thoughtVersion ?? 0) === thoughtVersion,
    );
    if (alreadyPreparedForVersion || preparingTryUrl === url) return;
    prefetchedRef.current.add(cacheKey);
    onPrefetchTry(url);
  }, [
    activeStopId,
    exploration.id,
    inlineTries,
    onPrefetchTry,
    preparingTryUrl,
    savingThought,
    stops,
    thoughtVersion,
  ]);

  // Silent background pre-warm when arriving at a bright summit -> near-0ms Chushan open
  useEffect(() => {
    if (!onPrefetchChushan || savingThought || loadingChushan) return;
    if (stops.length < 3 || activeStopId !== "summit") return;
    if (exploration.answerableStatus !== "idle") return;
    const serverThought = latestThoughtText(exploration);
    if (displayedThought && displayedThought !== serverThought) return;
    const completedTryCount = inlineTries.filter((t) => Boolean(t.completedAt)).length;
    const hasGenuineShift = completedTryCount > 0 || revisions.length >= 2;
    if (!hasGenuineShift) return;
    const cacheKey = `${exploration.id}:${thoughtVersion}:${completedTryCount}`;
    if (prefetchedChushanRef.current.has(cacheKey)) return;
    prefetchedChushanRef.current.add(cacheKey);
    onPrefetchChushan();
  }, [
    activeStopId,
    displayedThought,
    exploration,
    inlineTries,
    loadingChushan,
    onPrefetchChushan,
    revisions.length,
    savingThought,
    stops.length,
    thoughtVersion,
  ]);

  // State restoration per exploration (zero task-resumption latency, semantic stop ID)
  useEffect(() => {
    setStageTryOpenUrl(null);
    setSummitEditing(false);
    setSummitEditError("");
    setLocalTryError("");
    setIsWalking(false);
    setDragNudgePx(0);
    try {
      const raw = window.sessionStorage.getItem(persistKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          activeStopId?: string;
          visitedIds?: string[];
        };
        const restored =
          typeof parsed.activeStopId === "string" && parsed.activeStopId
            ? parsed.activeStopId
            : "start";
        activeStopIdRef.current = restored;
        setActiveStopId(restored);
        if (Array.isArray(parsed.visitedIds) && parsed.visitedIds.length > 0) {
          setVisitedIds(parsed.visitedIds);
        } else {
          setVisitedIds(["start"]);
        }
        return;
      }
    } catch {}
    activeStopIdRef.current = "start";
    setActiveStopId("start");
    setVisitedIds(["start"]);
  }, [exploration.id, persistKey]);

  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        persistKey,
        JSON.stringify({ activeStopId, visitedIds }),
      );
    } catch {}
  }, [persistKey, activeStopId, visitedIds]);

  // Report initial/restored stop to parent cleanly for synced card highlight & mobile sticky bar
  useEffect(() => {
    if (stops.length < 3) return;
    const idx = stops.findIndex((s) => s.id === activeStopIdRef.current);
    const safeIdx = idx >= 0 ? idx : 0;
    emitActiveStop(stops[safeIdx], safeIdx, "init");
  }, [exploration.id, stops]);

  useEffect(() => {
    return () => {
      if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    };
  }, []);

  if (stops.length < 3) return null;

  const foundIdx = stops.findIndex((s) => s.id === activeStopId);
  const stepIdx = foundIdx >= 0 ? foundIdx : 0;
  const activeStop = stops[stepIdx];
  const answerStops = stops.filter(
    (s): s is Extract<TrailStop, { kind: "answer" }> => s.kind === "answer",
  );
  const spotlightStops = answerStops.filter((s) => s.comparison.spotlight);
  const triedUrls = new Set(
    inlineTries.filter((t) => Boolean(t.completedAt)).map((t) => t.answerUrl),
  );
  const completedSpotlights = spotlightStops.filter((s) =>
    triedUrls.has(s.answer.url),
  ).length;

  const serverThought = latestThoughtText(exploration);
  const effectiveThought = displayedThought || serverThought;
  const hasPendingEdit =
    Boolean(displayedThought) && displayedThought !== serverThought;
  const effectiveRevisionCount = hasPendingEdit
    ? Math.max(revisions.length + 1, 2)
    : revisions.length;

  // D-046 / D-048 Causal Honesty: exact visited tracking & immediate optimistic revision reflection
  const honesty = evaluateTrailHonesty({
    answerStopIds: answerStops.map((s) => s.id),
    visitedIds,
    completedSpotlightCount: completedSpotlights,
    thoughtRevisionCount: effectiveRevisionCount,
  });

  const isSummit = activeStop.kind === "summit";
  const isBrightSummit = isSummit && honesty.hasGenuineCognitiveShift;
  const isSpotlightStop =
    activeStop.kind === "answer" && activeStop.comparison.spotlight;

  // Sky clarity reflects real visited exploration + genuine shift, NEVER skipped jumps
  const genuineClarity =
    (honesty.visitedAnswerCount / Math.max(1, honesty.totalAnswerCount)) * 0.55 +
    (honesty.hasGenuineCognitiveShift ? 0.45 : 0);

  const fullPathD = buildSmoothPath(stops);
  const contiguousPathD =
    honesty.contiguousVisitedEnd > 0
      ? buildSmoothPath(stops.slice(0, honesty.contiguousVisitedEnd + 1))
      : "";

  function goToStep(nextIdx: number) {
    const clamped = Math.max(0, Math.min(stops.length - 1, nextIdx));
    const target = stops[clamped];
    if (!target || target.id === activeStop.id) return;
    setWalkDirection(clamped < stepIdx ? "backward" : "forward");
    setActiveStopId(target.id);
    setHoveredStopId(null);
    if (target.kind !== "summit") {
      setSummitEditing(false);
      setSummitEditError("");
    }
    setLocalTryError("");
    setVisitedIds((prev) =>
      prev.includes(target.id) ? prev : [...prev, target.id],
    );
    if (target.kind !== "answer" || stageTryOpenUrl !== target.answer.url) {
      setStageTryOpenUrl(null);
    }
    if (target.kind === "summit" && honesty.hasGenuineCognitiveShift) {
      triggerSubtleHaptic(12);
    } else {
      triggerSubtleHaptic(6);
    }
    setIsWalking(true);
    if (walkTimerRef.current) clearTimeout(walkTimerRef.current);
    walkTimerRef.current = setTimeout(() => {
      setIsWalking(false);
    }, 560);
    emitActiveStop(target, clamped, "trail");
  }

  // Pointer-captured horizontal swipe with touch tolerance, vertical scroll disambiguation & rubber-band resistance
  function handleCanvasPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    gestureRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lockedAxis: "none",
    };
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const g = gestureRef.current;
    if (!g || !g.active || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    if (g.lockedAxis === "none") {
      if (Math.hypot(dx, dy) < SWIPE_DEADZONE_PX) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.35) {
        g.lockedAxis = "horizontal";
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else {
        g.lockedAxis = "vertical";
        return;
      }
    }
    if (g.lockedAxis === "horizontal") {
      const resistance = Math.min(24, Math.log1p(Math.abs(dx)) * 6.2);
      setDragNudgePx(Math.sign(dx) * resistance);
    }
  }

  function finishCanvasGesture(
    e: React.PointerEvent<HTMLDivElement>,
    cancelled: boolean,
  ) {
    const g = gestureRef.current;
    if (!g || !g.active || g.pointerId !== e.pointerId) return;
    const dx = e.clientX - g.startX;
    const wasHorizontal = g.lockedAxis === "horizontal";
    gestureRef.current = null;
    setDragNudgePx(0);
    if (wasHorizontal) {
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {}
      if (!cancelled && Math.abs(dx) >= SWIPE_COMMIT_PX) {
        // Swipe left -> advance forward along trail; swipe right -> step back
        goToStep(dx < 0 ? stepIdx + 1 : stepIdx - 1);
      }
    }
  }

  async function handleOpenStageTry(answerUrl: string) {
    setLocalTryError("");
    if (stageTryOpenUrl === answerUrl) {
      setStageTryOpenUrl(null);
      return;
    }
    setStageTryOpenUrl(answerUrl);
    const exists = inlineTries.some(
      (t) =>
        t.answerUrl === answerUrl &&
        (t.thoughtVersion ?? 0) === revisions.length,
    );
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

  // Honest 4-state Liu Kanshan sprite (waves at summit ONLY after genuine cognitive shift!)
  const kanshanSprite = isWalking
    ? "/kanshan/walk.gif"
    : isBrightSummit
      ? "/kanshan/wave.gif"
      : isSpotlightStop
        ? "/kanshan/laptop.gif"
        : "/kanshan/idle.gif";

  const kanshanAlt = isWalking
    ? "刘看山正在山路上行走"
    : isBrightSummit
      ? "刘看山在晨光中挥手迎接出山"
      : isSpotlightStop
        ? "刘看山停下来提醒关键分歧"
        : "刘看山陪伴看山";

  const activeTryRecord: InlineTryRecord | null =
    activeStop.kind === "answer"
      ? findCurrentInlineTry(inlineTries, activeStop.answer.url, thoughtVersion)
      : null;

  const relationCounts = useMemo(() => {
    const counts: Record<AnswerComparison["relation"], number> = {
      contrasts: 0,
      adds_premise: 0,
      deepens: 0,
      supports: 0,
    };
    for (const c of comparisons) counts[c.relation]++;
    return counts;
  }, [comparisons]);

  const spriteLeftPct = (activeStop.x / 720) * 100;
  const spriteTopPct = (activeStop.y / 224) * 100;
  const hoveredStop = hoveredStopId
    ? stops.find((s) => s.id === hoveredStopId) || null
    : null;
  const firstUnverifiedSpotlightIdx = stops.findIndex(
    (s) =>
      s.kind === "answer" &&
      s.comparison.spotlight &&
      !triedUrls.has(s.answer.url),
  );

  async function handleSaveThinkingCard() {
    if (savingCard) return;
    setSavingCard(true);
    try {
      await downloadThinkingCardPng(exploration);
      onNotify?.("已保存 2× 高清进山思考长图");
    } catch {
      onNotify?.("生成思考长图暂未完成，请重试");
    } finally {
      setSavingCard(false);
    }
  }

  function openSummitInlineEditor() {
    if (!onSaveThought) {
      onOpenThoughtEditor(null);
      return;
    }
    if (summitEditing) {
      setSummitEditing(false);
      return;
    }
    setSummitDraft(effectiveThought);
    setSummitEditError("");
    setSummitEditing(true);
  }

  async function submitSummitInlineThought() {
    if (!onSaveThought || savingThought) return;
    const clean = summitDraft.trim();
    if (clean.length < 2) {
      setSummitEditError("请至少写下几个字的想法。");
      return;
    }
    setSummitEditError("");
    setSummitEditing(false);
    try {
      await onSaveThought(clean);
    } catch (err) {
      setSummitDraft(clean);
      setSummitEditing(true);
      setSummitEditError(
        err instanceof Error ? err.message : "保存修订失败，请重试。",
      );
    }
  }

  return (
    <section
      className={`js-card js-trail-card ${isBrightSummit ? "is-summit" : ""}`}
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
            {isBrightSummit
              ? "出山 · 一片光明"
              : isSummit
                ? "出山路口"
                : stepIdx === 0
                  ? "进山步道"
                  : isSpotlightStop
                    ? "核心分歧"
                    : activeStop.label}
          </span>
          {savingThought && (
            <span className="js-badge" style={{ fontSize: 12 }}>
              正在按新想法更新山路对照……
            </span>
          )}
        </div>
        <div className="js-trail-step-pills js-num" title="已浏览观点">
          <span>
            {honesty.visitedAnswerCount}/{honesty.totalAnswerCount}
          </span>
        </div>
      </div>

      {/* Layered Ink-Wash (Shanshui) SVG Landscape + Pointer-Captured Swipe Surface */}
      <div
        className={`js-trail-canvas ${isBrightSummit ? "is-bright" : ""}`}
        onMouseLeave={() => setHoveredStopId(null)}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={(e) => finishCanvasGesture(e, false)}
        onPointerCancel={(e) => finishCanvasGesture(e, true)}
      >
        <svg
          className="js-trail-svg"
          viewBox="0 0 720 224"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="jsSkyMist" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isBrightSummit ? "#D4ECFF" : "#E6F0FD"}
              />
              <stop
                offset="60%"
                stopColor={isBrightSummit ? "#FFF4DB" : "#F3F8FF"}
              />
              <stop offset="100%" stopColor="#FFFFFF" />
            </linearGradient>
            <radialGradient id="jsSunriseGlow" cx="89%" cy="22%" r="48%">
              <stop
                offset="0%"
                stopColor="#FFE18C"
                stopOpacity={isBrightSummit ? 0.92 : 0.08 + genuineClarity * 0.24}
              />
              <stop
                offset="52%"
                stopColor="#FFD07B"
                stopOpacity={isBrightSummit ? 0.36 : 0.03}
              />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="jsShanshuiFar" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isBrightSummit ? "#BBD8FB" : "#CDDEF6"}
              />
              <stop offset="100%" stopColor="#EFF5FC" />
            </linearGradient>
            <linearGradient id="jsShanshuiMid" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isBrightSummit ? "#9EC8FB" : "#B2CFF7"}
              />
              <stop offset="100%" stopColor="#F2F7FE" />
            </linearGradient>
            <linearGradient id="jsShanshuiNear" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="0%"
                stopColor={isBrightSummit ? "#84BAFA" : "#9CC2F6"}
                stopOpacity="0.62"
              />
              <stop offset="100%" stopColor="#F7FAFE" stopOpacity="0.96" />
            </linearGradient>
          </defs>

          {/* Dynamic Atmospheric Sky */}
          <rect x="0" y="0" width="720" height="224" fill="url(#jsSkyMist)" />
          <rect x="0" y="0" width="720" height="224" fill="url(#jsSunriseGlow)" />

          {/* Subtle Golden Dawn Rays (appear ONLY on genuine cognitive-shift summit) */}
          <g opacity={isBrightSummit ? 0.42 : 0} className="js-trail-rays">
            <polygon points="646,48 525,0 578,0" fill="#FFE8A6" />
            <polygon points="646,48 612,0 662,0" fill="#FFE8A6" />
            <polygon points="646,48 720,0 720,38" fill="#FFE8A6" />
            <polygon points="646,48 455,48 475,20" fill="#FFE8A6" opacity="0.55" />
          </g>

          {/* Subtle Golden Dawn Dust Motes (bright summit celebration) */}
          {isBrightSummit && (
            <g className="js-dawn-motes" aria-hidden="true">
              <circle cx="584" cy="46" r="2.2" fill="#FFD36B" opacity="0.82" />
              <circle cx="614" cy="30" r="1.7" fill="#FFF0B8" opacity="0.9" />
              <circle cx="678" cy="36" r="2" fill="#FFD36B" opacity="0.78" />
              <circle cx="630" cy="76" r="1.6" fill="#FFE496" opacity="0.72" />
              <circle cx="688" cy="64" r="1.9" fill="#FFF2BF" opacity="0.8" />
            </g>
          )}

          {/* Sun Disc */}
          <circle
            cx="646"
            cy="48"
            r={isBrightSummit ? 25 : 15}
            fill="#FFE185"
            opacity={isBrightSummit ? 0.96 : 0.14 + genuineClarity * 0.28}
            className="js-trail-sun"
          />

          {/* Layered Organic Mountain Mist (clears honestly with genuine exploration) */}
          <g
            opacity={
              isBrightSummit ? 0.08 : Math.max(0.18, 0.78 - genuineClarity * 0.56)
            }
            className="js-trail-mist js-mist-drift"
          >
            <ellipse cx="165" cy="60" rx="82" ry="15" fill="#FFFFFF" opacity="0.78" />
            <ellipse cx="385" cy="46" rx="96" ry="15" fill="#FFFFFF" opacity="0.68" />
            <ellipse cx="555" cy="74" rx="70" ry="13" fill="#FFFFFF" opacity="0.58" />
          </g>

          {/* Shanshui Ink-Wash Ridge Layer 1 (Far Atmospheric Peaks) */}
          <path
            d="M 0 182 C 70 132, 130 112, 198 138 C 258 160, 305 84, 372 94 C 435 104, 488 122, 545 78 C 598 38, 662 46, 720 74 L 720 224 L 0 224 Z"
            fill="url(#jsShanshuiFar)"
            opacity="0.72"
          />

          {/* Shanshui Ink-Wash Ridge Layer 2 (Mid Slopes) */}
          <path
            d="M 0 198 C 68 156, 138 148, 212 138 C 288 128, 342 106, 422 114 C 492 122, 560 88, 646 66 C 680 58, 704 68, 720 82 L 720 224 L 0 224 Z"
            fill="url(#jsShanshuiMid)"
            opacity="0.86"
          />

          {/* Shanshui Ink-Wash Ridge Layer 3 (Foreground Contour) */}
          <path
            d="M 0 212 C 95 178, 175 184, 272 162 C 378 138, 466 154, 578 118 C 642 98, 686 106, 720 118 L 720 224 L 0 224 Z"
            fill="url(#jsShanshuiNear)"
          />

          {/* Full Unwalked Dotted Trail */}
          <path
            d={fullPathD}
            fill="none"
            stroke="#8FB6EA"
            strokeWidth="2.8"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />

          {/* Honestly Walked Contiguous Solid Trail (never fakes skipped segments!) */}
          {contiguousPathD && (
            <path
              d={contiguousPathD}
              fill="none"
              stroke="#0066FF"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          )}
        </svg>

        {/* Interactive Waypoint Buttons */}
        {stops.map((stop, idx) => {
          const isActive = idx === stepIdx;
          const isVisited = visitedIds.includes(stop.id);
          const isSpot = stop.kind === "answer" && stop.comparison.spotlight;
          const isTried =
            stop.kind === "answer" && triedUrls.has(stop.answer.url);
          const labelAbove =
            stops.length >= 6 &&
            idx > 0 &&
            idx < stops.length - 1 &&
            idx % 2 === 1;
          const left = `${(stop.x / 720) * 100}%`;
          const top = `${(stop.y / 224) * 100}%`;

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
                labelAbove ? "is-label-above" : "",
                stop.kind === "summit" ? "is-summit-node" : "",
                stop.kind === "summit" && honesty.hasGenuineCognitiveShift
                  ? "is-summit-ready"
                  : "",
              ]
                .filter(Boolean)
                .join(" ")}
              aria-current={isActive ? "step" : undefined}
              aria-label={`跳到${stop.label}`}
              title={stop.label}
              onMouseEnter={() => setHoveredStopId(stop.id)}
              onFocus={() => setHoveredStopId(stop.id)}
              onBlur={() => setHoveredStopId((cur) => (cur === stop.id ? null : cur))}
              onClick={() => goToStep(idx)}
            >
              <span className="js-trail-dot">
                {isSpot && !isTried && (
                  <span className="js-beacon-ring" aria-hidden="true" />
                )}
                {isTried ? <IconCheck size={11} /> : stop.kind === "summit" ? "☀" : ""}
              </span>
              <span className="js-trail-node-label">{stop.label}</span>
            </button>
          );
        })}

        {/* Animated 4-State Official Liu Kanshan Walking Sprite with Directional Flip & Rubber-Band Nudge */}
        <div
          className={[
            "js-trail-walker",
            isWalking ? "is-walking" : "",
            isBrightSummit ? "is-celebrating" : "",
            walkDirection === "backward" && !isBrightSummit ? "is-facing-left" : "",
          ]
            .filter(Boolean)
            .join(" ")}
          style={{
            left: `calc(${spriteLeftPct}% + ${dragNudgePx}px)`,
            top: `${spriteTopPct}%`,
          }}
          aria-hidden="true"
        >
          <img src={kanshanSprite} alt={kanshanAlt} />
        </div>

        {/* Glassmorphic Waypoint Hover Preview Bar */}
        {hoveredStop && hoveredStop.id !== activeStop.id && (
          <div className="js-trail-hover-bar" role="status">
            {hoveredStop.kind === "answer" ? (
              <>
                <span className={`js-compare-badge is-${hoveredStop.comparison.relation}`}>
                  {relationLabel(hoveredStop.comparison.relation)}
                </span>
                <span className="js-trail-hover-author">
                  {hoveredStop.answer.authorName || "知乎答主"}
                </span>
                <span className="js-trail-hover-line">
                  {hoveredStop.comparison.line}
                </span>
              </>
            ) : hoveredStop.kind === "start" ? (
              <span className="js-trail-hover-line">回到起点 · 查看全部观点对照概览</span>
            ) : (
              <span className="js-trail-hover-line">
                {honesty.hasGenuineCognitiveShift
                  ? "出山 · 查看想法演进与相通新问题"
                  : "出山路口 · 试一处分歧或修订想法后点亮"}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Contextual Story Dock Beneath the Mountain */}
      <div className="js-trail-dock">
        {/* START STOP */}
        {activeStop.kind === "start" && (
          <div className="js-trail-panel">
            <p className="js-trail-speech">
              {synthesis?.synthesisLine ||
                "已经把下方知乎回答对照到你的想法上了。可以跟着刘看山沿着山路逐个看观点，也可以随时自由浏览下方回答。"}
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

            {/* Interactive Cognitive Landscape Breakdown Bar */}
            {comparisons.length >= 2 && (
              <div className="js-spectrum-row js-num" aria-label="社区观点分布">
                <span className="js-vision-label">观点分布</span>
                {(
                  [
                    ["contrasts", "角度不同"],
                    ["adds_premise", "补上前提"],
                    ["deepens", "更进一步"],
                    ["supports", "印证了你"],
                  ] as const
                )
                  .filter(([key]) => relationCounts[key] > 0)
                  .map(([key, label]) =>
                    onFilterByRelation ? (
                      <button
                        key={key}
                        type="button"
                        className={`js-spectrum-chip js-spectrum-btn is-${key}`}
                        title={`只看「${label}」的回答`}
                        onClick={() => onFilterByRelation(key)}
                      >
                        {label} {relationCounts[key]}
                      </button>
                    ) : (
                      <span key={key} className={`js-spectrum-chip is-${key}`}>
                        {label} {relationCounts[key]}
                      </span>
                    ),
                  )}
              </div>
            )}

            <div className="js-trail-controls">
              <button
                type="button"
                className="js-btn js-btn-primary"
                onClick={() => goToStep(1)}
              >
                <span>跟着刘看山进山走一走</span>
                <IconArrowRight size={14} />
              </button>
              {firstUnverifiedSpotlightIdx > 0 && (
                <button
                  type="button"
                  className="js-btn js-btn-soft"
                  onClick={() => goToStep(firstUnverifiedSpotlightIdx)}
                >
                  直奔第 1 处核心分歧
                </button>
              )}
            </div>
          </div>
        )}

        {/* ANSWER STOP: Complete AI Digest + Auto-Expanding Handoff to Full Answer Below */}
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
                {activeStop.answer.authorName || "知乎答主"}
                {activeStop.answer.authorBadgeText
                  ? ` · ${activeStop.answer.authorBadgeText}`
                  : ""}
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
                <div className="js-digest-box">
                  <span className="js-digest-badge">要点摘要</span>
                  <p className="js-digest-text">
                    {activeStop.comparison.answerDigest}
                  </p>
                </div>

                <div className="js-trail-controls">
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      className="js-btn js-btn-ghost"
                      onClick={() => goToStep(stepIdx - 1)}
                    >
                      <IconArrowLeft size={14} />
                      <span>上一步</span>
                    </button>
                  )}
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
                      ? "先记下，去出山路口 →"
                      : "先记下，继续往前走 →"}
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() =>
                      onSelectAnswerInStream(activeStop.answer.url, true)
                    }
                  >
                    展开完整原回答
                  </button>
                </div>

                {stageTryOpenUrl === activeStop.answer.url ? (
                  <div style={{ marginTop: 10 }}>
                    <InlineTryBox
                      key={`${activeStop.answer.url}:${thoughtVersion}`}
                      item={activeTryRecord}
                      loading={preparingTryUrl === activeStop.answer.url}
                      submitting={submittingTryUrl === activeStop.answer.url}
                      error={localTryError || tryError}
                      followupTurns={followupsMap[activeStop.answer.url] || []}
                      followupBusy={askingFollowupUrl === activeStop.answer.url}
                      followupError={followupError}
                      enableShortcuts={enableTryShortcuts}
                      onClose={() => setStageTryOpenUrl(null)}
                      onRetryPrepare={() => {
                        setLocalTryError("");
                        void onPrepareTry(activeStop.answer.url).catch((err) => {
                          setLocalTryError(
                            err instanceof Error
                              ? err.message
                              : "暂时无法生成小验证，请重试。",
                          );
                        });
                      }}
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
                      onAskFollowup={async (q) => {
                        setFollowupError("");
                        try {
                          await onAskFollowup(activeStop.answer.url, q);
                        } catch (err) {
                          setFollowupError(
                            err instanceof Error
                              ? err.message
                              : "追问暂未完成，请重试。",
                          );
                          throw err;
                        }
                      }}
                      onUpdateMyThought={(cue) => onOpenThoughtEditor(cue)}
                    />
                  </div>
                ) : (
                  <DiscrepancyFollowupBox
                    turns={followupsMap[activeStop.answer.url] || []}
                    busy={askingFollowupUrl === activeStop.answer.url}
                    error={followupError}
                    angleTag={activeStop.comparison.angleTag}
                    onAsk={async (q) => {
                      setFollowupError("");
                      try {
                        await onAskFollowup(activeStop.answer.url, q);
                      } catch (err) {
                        setFollowupError(
                          err instanceof Error
                            ? err.message
                            : "追问暂未完成，请重试。",
                        );
                        throw err;
                      }
                    }}
                    onOpenThoughtEditor={(cue) => onOpenThoughtEditor(cue)}
                  />
                )}
              </>
            ) : (
              <>
                <p className="js-trail-speech">
                  {activeStop.comparison.trailCue} — {activeStop.comparison.line}
                </p>
                <div className="js-digest-box">
                  <span className="js-digest-badge">要点摘要</span>
                  <p className="js-digest-text">
                    {activeStop.comparison.answerDigest}
                  </p>
                </div>
                <div className="js-trail-controls">
                  {stepIdx > 0 && (
                    <button
                      type="button"
                      className="js-btn js-btn-ghost"
                      onClick={() => goToStep(stepIdx - 1)}
                    >
                      <IconArrowLeft size={14} />
                      <span>上一步</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="js-btn js-btn-primary"
                    onClick={() => goToStep(stepIdx + 1)}
                  >
                    <span>
                      {stepIdx === stops.length - 2
                        ? "走到出山路口"
                        : "继续往前走"}
                    </span>
                    <IconArrowRight size={14} />
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() =>
                      onSelectAnswerInStream(activeStop.answer.url, true)
                    }
                  >
                    展开完整原回答
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {/* SUMMIT STOP: Strictly Factual Status + In-Place Chushan Results (D-047) */}
        {activeStop.kind === "summit" && (
          <div
            className={`js-trail-panel ${isBrightSummit ? "is-summit-panel" : "is-summit-mist"}`}
          >
            {isBrightSummit ? (
              <>
                <div className="js-summit-headline">
                  <strong>
                    {completedSpotlights > 0 && effectiveRevisionCount >= 2
                      ? `已完成 ${completedSpotlights} 处分歧推演，并修订了想法`
                      : completedSpotlights > 0
                        ? `已完成 ${completedSpotlights} 处分歧推演`
                        : "已留下修订后的新判断"}
                  </strong>
                  <span className="js-muted js-num">
                    浏览 {honesty.visitedAnswerCount}/{honesty.totalAnswerCount}
                    {completedSpotlights > 0
                      ? ` · 推演 ${completedSpotlights}`
                      : ""}
                    {effectiveRevisionCount >= 2
                      ? ` · 修订 ${effectiveRevisionCount - 1}`
                      : ""}
                  </span>
                </div>

                <div className="js-summit-grid">
                  <div className="js-summit-col">
                    <div className="js-row" style={{ justifyContent: "space-between", marginBottom: 4 }}>
                      <span className="js-label" style={{ marginBottom: 0 }}>
                        {effectiveRevisionCount >= 2 ? "你的想法演进" : "你当前的想法"}
                      </span>
                      {savingThought && (
                        <span className="js-muted" style={{ fontSize: 12 }}>
                          更新对照中……
                        </span>
                      )}
                    </div>
                    {revisions.length >= 2 ? (
                      <ThoughtDiffView
                        before={revisions[0].text}
                        after={effectiveThought}
                        revisionCount={effectiveRevisionCount}
                        compact
                      />
                    ) : (
                      <p className="js-summit-text">{effectiveThought}</p>
                    )}
                  </div>
                  {spotlightStops.length > 0 && (
                    <div className="js-summit-col">
                      <span className="js-label">山路上重点核对的分歧</span>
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

                {/* D-047 / D-051 In-Place Summit Chushan Feedback & Candidates */}
                {loadingChushan ? (
                  <div className="js-summit-chushan-inline">
                    <ThinkingSteps
                      steps={CHUSHAN_SEARCH_STEPS}
                      avatarSrc="/kanshan/laptop.gif"
                      avatarAlt="正在筛选相关知乎新问题"
                      compact
                    />
                  </div>
                ) : exploration.answerableStatus === "ready" &&
                  exploration.answerableCandidates.length > 0 ? (
                  <div className="js-summit-chushan-inline">
                    <div className="js-summit-chushan-head">
                      <span className="js-label" style={{ color: "var(--js-blue)", marginBottom: 0 }}>
                        不妨试着用现在的理解，答一道相通的新问题
                      </span>
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ fontSize: 12.5 }}
                        disabled={loadingChushan}
                        onClick={() => void onTriggerChushan(true)}
                      >
                        换一批
                      </button>
                    </div>
                    {exploration.activeInsight && (
                      <div className="js-chushan-lens-bar">
                        <span className="js-chushan-lens-kicker">本轮提炼视角</span>
                        <span>{exploration.activeInsight}</span>
                      </div>
                    )}
                    <div className="js-cand-list">
                      {exploration.answerableCandidates.map((cand) => {
                        const done = exploration.independentAttempts.find(
                          (a) => a.questionUrl === cand.url,
                        );
                        return (
                          <div key={cand.url} className="js-cand-row">
                            <div className="js-cand-info">
                              <h3>
                                {cand.title}
                                {done && (
                                  <span
                                    className="js-badge js-badge-green"
                                    style={{ marginLeft: 8, verticalAlign: "1px" }}
                                  >
                                    已试答
                                  </span>
                                )}
                              </h3>
                              {done && (
                                <p>
                                  {done.assistedByHint
                                    ? "已完成查看提示后试答"
                                    : "已完成独立试答"}
                                </p>
                              )}
                            </div>
                            <div className="js-row" style={{ gap: 10, flexShrink: 0 }}>
                              <a
                                className="js-link"
                                style={{ fontSize: 13.5 }}
                                href={cand.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                原问题 <IconExternal size={13} />
                              </a>
                              <button
                                type="button"
                                className="js-btn js-btn-primary"
                                onClick={() => onOpenChallenge(cand)}
                              >
                                {done ? "查看我的试答 →" : "不看答案，自己试答 →"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (exploration.answerableStatus === "empty" ||
                    exploration.answerableStatus === "insufficient" ||
                    exploration.answerableStatus === "error") &&
                  exploration.answerableNote ? (
                  <div className="js-summit-chushan-inline is-note">
                    <p className="js-insufficient-text">
                      {exploration.answerableNote}
                    </p>
                  </div>
                ) : null}

                <div className="js-trail-controls">
                  {(exploration.answerableStatus !== "ready" ||
                    exploration.answerableCandidates.length === 0) && (
                    <button
                      type="button"
                      className="js-btn js-btn-primary"
                      disabled={loadingChushan}
                      onClick={() => void onTriggerChushan()}
                    >
                      {loadingChushan
                        ? "正在筛选相关新问题……"
                        : exploration.answerableStatus === "idle"
                          ? "带着现在的想法，试答知乎新问题 →"
                          : "重新筛选相关新问题 →"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="js-btn js-btn-soft"
                    onClick={openSummitInlineEditor}
                  >
                    {summitEditing ? "正在修改想法" : "修改我的想法"}
                  </button>
                  <button
                    type="button"
                    className="js-btn js-btn-secondary"
                    disabled={savingCard}
                    onClick={() => void handleSaveThinkingCard()}
                  >
                    <IconImage size={14} />
                    <span>{savingCard ? "正在生成长图……" : "保存思考长图"}</span>
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() => goToStep(0)}
                  >
                    回到起点
                  </button>
                </div>

                {/* D-053 R004: In-Place Summit Thought Editor (no jumping back to top card!) */}
                {summitEditing && (
                  <form
                    className="js-summit-inline-editor"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitSummitInlineThought();
                    }}
                  >
                    <span className="js-label" style={{ marginBottom: 4 }}>
                      直接在这里修订你的想法（不会替你代写）
                    </span>
                    <textarea
                      className="js-textarea"
                      rows={3}
                      value={summitDraft}
                      onChange={(e) => setSummitDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          void submitSummitInlineThought();
                        } else if (e.key === "Escape") {
                          setSummitEditing(false);
                        }
                      }}
                      placeholder="走完这一程后，你会怎么重新表达自己的判断？"
                      autoFocus
                    />
                    {summitEditError && <p className="js-error">{summitEditError}</p>}
                    <div className="js-row" style={{ justifyContent: "space-between", gap: 8 }}>
                      <div className="js-row" style={{ gap: 8 }}>
                        <button
                          type="submit"
                          className="js-btn js-btn-primary"
                          disabled={summitDraft.trim().length < 2 || savingThought}
                        >
                          {savingThought ? "正在更新对照……" : "保存修订，重新对照"}
                        </button>
                        <button
                          type="button"
                          className="js-btn js-btn-ghost"
                          onClick={() => setSummitEditing(false)}
                        >
                          取消
                        </button>
                      </div>
                      {voiceAvailable && (
                        <VoiceThoughtButton
                          disabled={savingThought}
                          onTranscript={(text) =>
                            setSummitDraft((prev) =>
                              prev.trim() ? `${prev.trim()} ${text}` : text,
                            )
                          }
                        />
                      )}
                    </div>
                  </form>
                )}
              </>
            ) : (
              <>
                <div className="js-summit-headline">
                  <strong>山顶还蒙着一层薄雾</strong>
                </div>
                <p className="js-trail-speech" style={{ color: "var(--js-ink-2)" }}>
                  先在山路上试一处分歧，或直接在这里补充你的想法，晨光就会亮起来。
                </p>
                {loadingChushan ? (
                  <div className="js-summit-chushan-inline">
                    <div className="js-try-loading">
                      <img
                        src="/kanshan/laptop.gif"
                        alt="正在筛选相关知乎新问题"
                        className="js-kanshan-avatar-sm"
                      />
                      <span>正在从知乎筛选相关新问题……</span>
                    </div>
                  </div>
                ) : exploration.answerableStatus === "ready" &&
                  exploration.answerableCandidates.length > 0 ? (
                  <div className="js-summit-chushan-inline">
                    <div className="js-cand-list">
                      {exploration.answerableCandidates.map((cand) => {
                        const done = exploration.independentAttempts.some(
                          (a) => a.questionUrl === cand.url,
                        );
                        return (
                          <div key={cand.url} className="js-cand-row">
                            <div className="js-cand-info">
                              <h3>
                                {cand.title}
                                {done && (
                                  <span
                                    className="js-badge js-badge-green"
                                    style={{ marginLeft: 8, verticalAlign: "1px" }}
                                  >
                                    已试答
                                  </span>
                                )}
                              </h3>
                            </div>
                            <div className="js-row" style={{ gap: 10, flexShrink: 0 }}>
                              <a
                                className="js-link"
                                style={{ fontSize: 13.5 }}
                                href={cand.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                <span>原问题</span>
                                <IconExternal size={13} />
                              </a>
                              <button
                                type="button"
                                className="js-btn js-btn-primary"
                                onClick={() => onOpenChallenge(cand)}
                              >
                                {done ? "查看我的试答 →" : "不看答案，自己试答 →"}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : exploration.answerableNote &&
                  exploration.answerableStatus !== "idle" ? (
                  <div className="js-summit-chushan-inline is-note">
                    <p className="js-insufficient-text">
                      {exploration.answerableNote}
                    </p>
                  </div>
                ) : null}
                <div className="js-trail-controls">
                  {firstUnverifiedSpotlightIdx > 0 && (
                    <button
                      type="button"
                      className="js-btn js-btn-primary"
                      onClick={() => goToStep(firstUnverifiedSpotlightIdx)}
                    >
                      去看看山脊上的核心分歧 →
                    </button>
                  )}
                  <button
                    type="button"
                    className="js-btn js-btn-soft"
                    onClick={openSummitInlineEditor}
                  >
                    {summitEditing ? "正在补充想法" : "用自己的话补充想法"}
                  </button>
                  <button
                    type="button"
                    className="js-text-btn"
                    disabled={loadingChushan}
                    onClick={() => void onTriggerChushan()}
                  >
                    直接去看看相关新问题
                  </button>
                </div>
                {summitEditing && (
                  <form
                    className="js-summit-inline-editor"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitSummitInlineThought();
                    }}
                  >
                    <span className="js-label" style={{ marginBottom: 4 }}>
                      直接在这里补充或修订你的想法（不会替你代写）
                    </span>
                    <textarea
                      className="js-textarea"
                      rows={3}
                      value={summitDraft}
                      onChange={(e) => setSummitDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                          e.preventDefault();
                          void submitSummitInlineThought();
                        } else if (e.key === "Escape") {
                          setSummitEditing(false);
                        }
                      }}
                      placeholder="看过这些视角后，你的判断多了哪层前提或边界？"
                      autoFocus
                    />
                    {summitEditError && <p className="js-error">{summitEditError}</p>}
                    <div className="js-row" style={{ justifyContent: "space-between", gap: 8 }}>
                      <div className="js-row" style={{ gap: 8 }}>
                        <button
                          type="submit"
                          className="js-btn js-btn-primary"
                          disabled={summitDraft.trim().length < 2 || savingThought}
                        >
                          {savingThought ? "正在更新对照……" : "保存修订，重新对照"}
                        </button>
                        <button
                          type="button"
                          className="js-btn js-btn-ghost"
                          onClick={() => setSummitEditing(false)}
                        >
                          取消
                        </button>
                      </div>
                      {voiceAvailable && (
                        <VoiceThoughtButton
                          disabled={savingThought}
                          onTranscript={(text) =>
                            setSummitDraft((prev) =>
                              prev.trim() ? `${prev.trim()} ${text}` : text,
                            )
                          }
                        />
                      )}
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  computeStickyScrollTop,
  resolveReadingFocalAnswerUrl,
  type MeasuredAnswerCard,
} from "../../src/client/trail-sync";
import {
  findCurrentInlineTry,
  latestThoughtText,
  relationLabel,
  selectTrailAnswers,
  type AnswerableCandidate,
  type AnswerComparison,
  type LeverExploration,
} from "../../src/domain/lever";
import {
  cleanQuestionDetailDisplay,
  foldAtSentenceBoundary,
  formatReadableZhihuParagraphs,
} from "../../src/domain/thought-diff";
import DiscrepancyFollowupBox from "./DiscrepancyFollowupBox";
import {
  IconArrowLeft,
  IconArrowRight,
  IconClose,
  IconComment,
  IconCopy,
  IconExternal,
  IconMountain,
  IconSpark,
  IconUpvote,
} from "./Icons";
import InlineTryBox from "./InlineTryBox";
import MountainTrailStage, {
  type ActiveTrailStopInfo,
} from "./MountainTrailStage";
import ThinkingSteps from "./ThinkingSteps";
import ThoughtDiffView from "./ThoughtDiffView";
import VoiceThoughtButton from "./VoiceThoughtButton";

type AnswerFilter =
  | "all"
  | "spotlight"
  | AnswerComparison["relation"];

type Props = {
  exploration: LeverExploration;
  voiceAvailable: boolean;
  loadingAnswers: boolean;
  loadingMoreAnswers: boolean;
  savingThought: boolean;
  retryingComparisons: boolean;
  autoStartingTrail?: boolean;
  /** D-053 Leap 1: Real-time SSE streamed comparisons arriving while M4 is still running */
  streamComparisons?: AnswerComparison[];
  streamStatusLabel?: string | null;
  onCancelCompare?: () => void;
  preparingTryUrl: string | null;
  submittingTryUrl: string | null;
  askingFollowupUrl: string | null;
  loadingChushan: boolean;
  error: string;
  onBack: () => void;
  onLoadMoreAnswers: () => Promise<void>;
  onSaveThought: (text: string) => Promise<void>;
  onRetryComparisons: () => Promise<void>;
  onPrepareTry: (answerUrl: string) => Promise<void>;
  onPrefetchTry: (answerUrl: string) => void;
  onSubmitTryPredict: (answerUrl: string, selectedId: string) => Promise<void>;
  onSubmitTryRewrite: (answerUrl: string, rewriteText: string) => Promise<void>;
  onAskFollowup: (answerUrl: string, userQuestion: string) => Promise<void>;
  onLoadChushan: (refresh?: boolean) => Promise<void>;
  onPrefetchChushan?: () => void;
  onOpenChallenge: (candidate: AnswerableCandidate) => void;
  onNotify?: (message: string) => void;
};

const EXCERPT_FOLD_LEN = 520;

const THOUGHT_STARTERS = [
  "我直觉觉得，",
  "分情况看，关键取决于",
  "我不太确定，主要卡在",
];

const COMPARE_STEPS = [
  "读取真实知乎答主观点",
  "比对你的核心前提与盲点",
  "标出 1–2 处最值得推演的分歧",
];

const CHUSHAN_STEPS = [
  "提炼你亲笔写下的判断视角",
  "从知乎实时检索跨场景新问题",
  "核验并过滤历史已看问题",
];

export default function QuestionStreamPage({
  exploration,
  voiceAvailable,
  loadingAnswers,
  loadingMoreAnswers,
  savingThought,
  retryingComparisons,
  autoStartingTrail = false,
  streamComparisons = [],
  streamStatusLabel = null,
  onCancelCompare,
  preparingTryUrl,
  submittingTryUrl,
  askingFollowupUrl,
  loadingChushan,
  error,
  onBack,
  onLoadMoreAnswers,
  onSaveThought,
  onRetryComparisons,
  onPrepareTry,
  onPrefetchTry,
  onSubmitTryPredict,
  onSubmitTryRewrite,
  onAskFollowup,
  onLoadChushan,
  onPrefetchChushan,
  onOpenChallenge,
  onNotify,
}: Props) {
  const savedThought = latestThoughtText(exploration);
  const draftKey = `jinshan:thought:${exploration.id}`;

  const [editing, setEditing] = useState(!savedThought);
  const [draft, setDraft] = useState(savedThought);
  const [optimisticThought, setOptimisticThought] = useState<string | null>(null);
  const [showRevisions, setShowRevisions] = useState(false);
  const [openTryUrl, setOpenTryUrl] = useState<string | null>(null);
  const [tryError, setTryError] = useState("");
  const [followupError, setFollowupError] = useState<{
    url: string;
    message: string;
  } | null>(null);
  const [copiedThought, setCopiedThought] = useState(false);
  const [detailExpanded, setDetailExpanded] = useState(false);
  const [expandedAnswerUrls, setExpandedAnswerUrls] = useState<Record<string, boolean>>({});
  const [highlightedAnswerUrl, setHighlightedAnswerUrl] = useState<string | null>(null);
  const [reflectionCue, setReflectionCue] = useState<string | null>(null);
  const [answerFilter, setAnswerFilter] = useState<AnswerFilter>("all");
  const [focusStopRequest, setFocusStopRequest] = useState<{
    answerUrl: string;
    seq: number;
    source?: "click" | "scroll";
  } | null>(null);
  const [activeTrailStop, setActiveTrailStop] =
    useState<ActiveTrailStopInfo | null>(null);
  const [trailOutOfView, setTrailOutOfView] = useState(false);
  const [selectionQuote, setSelectionQuote] = useState<{
    answerUrl: string;
    quote: string;
  } | null>(null);
  const [followupPrefillByUrl, setFollowupPrefillByUrl] = useState<
    Record<string, { text: string; seq: number }>
  >({});

  const thoughtCardRef = useRef<HTMLElement | null>(null);
  const trailWrapRef = useRef<HTMLDivElement | null>(null);
  const streamHeaderRef = useRef<HTMLDivElement | null>(null);
  const thoughtInputRef = useRef<HTMLTextAreaElement | null>(null);
  const chushanRef = useRef<HTMLElement | null>(null);
  const answerRefs = useRef<Map<string, HTMLElement>>(new Map());
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const focusSeqRef = useRef(0);
  const prefillSeqRef = useRef(0);
  const programmaticScrollUntilRef = useRef<number>(0);
  const lastScrollSpyUrlRef = useRef<string | null>(null);

  // Sync when switching exploration IDs & restore unsaved local draft
  useEffect(() => {
    const serverThought = latestThoughtText(exploration);
    setOptimisticThought(null);
    setOpenTryUrl(null);
    setShowRevisions(false);
    setDetailExpanded(false);
    setTryError("");
    setExpandedAnswerUrls({});
    setHighlightedAnswerUrl(null);
    setReflectionCue(null);
    setAnswerFilter("all");
    setFollowupError(null);
    setSelectionQuote(null);
    setFollowupPrefillByUrl({});
    setActiveTrailStop(null);
    setTrailOutOfView(false);
    lastScrollSpyUrlRef.current = null;
    programmaticScrollUntilRef.current = 0;
    try {
      const localDraft = window.localStorage.getItem(draftKey);
      if (localDraft && localDraft !== serverThought) {
        setDraft(localDraft);
        setEditing(true);
        return;
      }
    } catch {}
    setDraft(serverThought);
    setEditing(!serverThought);
  }, [exploration.id, draftKey]);

  // Clear optimistic overlay once server confirms saved text
  useEffect(() => {
    if (optimisticThought && savedThought === optimisticThought) {
      setOptimisticThought(null);
    }
  }, [savedThought, optimisticThought]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    };
  }, []);

  const displayedThought = optimisticThought ?? savedThought;
  const revisions = exploration.thoughtRevisions || [];
  const thoughtVersion = revisions.length;
  const committedComparisons = exploration.answerComparisons || [];
  const isStreamingComparisons =
    savingThought || retryingComparisons || autoStartingTrail;
  // Live progressive SSE comparisons light up answer cards immediately while M4 streams;
  // switching immediately on Frame 0 avoids a frozen stale trail during thought revisions.
  const comparisons =
    !isStreamingComparisons && committedComparisons.length > 0
      ? committedComparisons
      : isStreamingComparisons
        ? streamComparisons
        : [];
  const inlineTries = exploration.inlineTries || [];
  const followupsMap = exploration.discrepancyFollowups || {};
  const completedTryCount = inlineTries.filter((t) => Boolean(t.completedAt)).length;
  const spotlightCount = comparisons.filter((c) => c.spotlight).length;
  const canShowChushan = Boolean(displayedThought) || completedTryCount > 0;
  const hasEnrichedAnswers = exploration.zhihuAnswers.some((a) => a.enrichedFromSearch);

  const comparisonByUrl = useMemo(
    () => new Map(comparisons.map((c) => [c.answerUrl, c])),
    [comparisons],
  );

  const trailUrlSet = useMemo(() => {
    const selected = selectTrailAnswers(exploration.zhihuAnswers, comparisons);
    return new Set(selected.map((s) => s.answer.url));
  }, [exploration.zhihuAnswers, comparisons]);

  const hasSplitLayout =
    (Boolean(displayedThought) || isStreamingComparisons) &&
    exploration.zhihuAnswers.length > 0;
  const hasActiveTrail =
    Boolean(displayedThought) &&
    committedComparisons.length > 0 &&
    !isStreamingComparisons;

  // Ordered stop metadata shared by Mobile Sticky Mini Ridge Bar
  const trailStopsMeta = useMemo(() => {
    if (!hasActiveTrail) return [];
    const selected = selectTrailAnswers(
      exploration.zhihuAnswers,
      committedComparisons,
    );
    return [
      { id: "start", kind: "start" as const, label: "起点", spotlight: false },
      ...selected.map((item) => ({
        id: item.answer.url,
        kind: "answer" as const,
        label:
          item.comparison.angleTag || relationLabel(item.comparison.relation),
        spotlight: item.comparison.spotlight,
      })),
      { id: "summit", kind: "summit" as const, label: "出山", spotlight: false },
    ];
  }, [hasActiveTrail, exploration.zhihuAnswers, committedComparisons]);

  const cleanedQuestionDetail = useMemo(
    () => cleanQuestionDetailDisplay(exploration.questionDetail),
    [exploration.questionDetail],
  );
  const foldedQuestionDetail = useMemo(
    () => foldAtSentenceBoundary(cleanedQuestionDetail.text, 260),
    [cleanedQuestionDetail.text],
  );
  const cleanedDetailSummary = useMemo(() => {
    if (!exploration.questionDetailSummary) return "";
    // Also clean any legacy saved summaries containing awkward mid-text "…… " splices
    return cleanQuestionDetailDisplay(
      exploration.questionDetailSummary.replace(/\s*……\s+/g, "\n"),
    ).text;
  }, [exploration.questionDetailSummary]);

  const filteredAnswers = useMemo(() => {
    if (answerFilter === "all" || comparisons.length === 0) {
      return exploration.zhihuAnswers;
    }
    return exploration.zhihuAnswers.filter((ans) => {
      const cmp = comparisonByUrl.get(ans.url);
      if (!cmp) return false;
      if (answerFilter === "spotlight") return cmp.spotlight;
      return cmp.relation === answerFilter;
    });
  }, [answerFilter, comparisonByUrl, comparisons.length, exploration.zhihuAnswers]);

  // Prevent empty-filter dead-end if thought revision alters comparison relations
  useEffect(() => {
    if (
      answerFilter !== "all" &&
      exploration.zhihuAnswers.length > 0 &&
      filteredAnswers.length === 0
    ) {
      setAnswerFilter("all");
    }
  }, [answerFilter, exploration.zhihuAnswers.length, filteredAnswers.length]);

  // Observe whether the full Mountain Trail card has scrolled above viewport (drives Mobile Sticky Ridge Bar)
  useEffect(() => {
    if (!hasActiveTrail || typeof IntersectionObserver === "undefined") {
      setTrailOutOfView(false);
      return;
    }
    const el = trailWrapRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        setTrailOutOfView(!entry.isIntersecting && entry.boundingClientRect.bottom < 72);
      },
      { rootMargin: "-64px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasActiveTrail, exploration.id]);

  // D-053 Leap 6: Passive rAF-throttled Answer Stream -> Mountain Trail scroll-spy (zero scroll-fighting!)
  useEffect(() => {
    if (!hasActiveTrail || typeof window === "undefined") return;
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (trailWrapRef.current) {
          const tRect = trailWrapRef.current.getBoundingClientRect();
          setTrailOutOfView(tRect.bottom < 76);
        }
        if (Date.now() < programmaticScrollUntilRef.current) return;
        const measured: MeasuredAnswerCard[] = [];
        for (const ans of filteredAnswers) {
          if (!trailUrlSet.has(ans.url)) continue;
          const el = answerRefs.current.get(ans.url);
          if (!el) continue;
          const rect = el.getBoundingClientRect();
          measured.push({ url: ans.url, top: rect.top, bottom: rect.bottom });
        }
        const focalY = window.innerWidth >= 1120 ? 180 : 196;
        const nextUrl = resolveReadingFocalAnswerUrl(
          measured,
          focalY,
          window.scrollY,
        );
        if (nextUrl && nextUrl !== lastScrollSpyUrlRef.current) {
          lastScrollSpyUrlRef.current = nextUrl;
          setFocusStopRequest({
            answerUrl: nextUrl,
            seq: ++focusSeqRef.current,
            source: "scroll",
          });
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [hasActiveTrail, filteredAnswers, trailUrlSet]);

  function focusTrailAnswer(answerUrl: string) {
    lastScrollSpyUrlRef.current = answerUrl;
    setFocusStopRequest({
      answerUrl,
      seq: ++focusSeqRef.current,
      source: "click",
    });
    // On desktop split-screen, the trail is already right beside you -> zero upward page jerk!
    if (typeof window === "undefined" || window.innerWidth < 1120) {
      programmaticScrollUntilRef.current = Date.now() + 900;
      trailWrapRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function handleActiveTrailStopChange(info: ActiveTrailStopInfo) {
    setActiveTrailStop(info);
    if (info.source !== "trail") return;
    lastScrollSpyUrlRef.current = info.answerUrl;
    // In desktop split-screen, walking Liu Kanshan smoothly aligns the matching right-hand Zhihu answer!
    if (typeof window !== "undefined" && window.innerWidth >= 1120) {
      if (info.kind === "answer" && info.answerUrl) {
        scrollToAnswer(info.answerUrl, false, false);
      } else if (info.kind === "start" && window.scrollY > 180) {
        programmaticScrollUntilRef.current = Date.now() + 750;
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    }
  }

  function jumpFromMobileStickyRidge(stopId: string) {
    const target = trailStopsMeta.find((s) => s.id === stopId);
    if (!target) return;
    setFocusStopRequest({
      answerUrl: stopId,
      seq: ++focusSeqRef.current,
      source: "click",
    });
    if (target.kind === "answer") {
      lastScrollSpyUrlRef.current = target.id;
      scrollToAnswer(target.id, false, true);
    } else {
      programmaticScrollUntilRef.current = Date.now() + 900;
      trailWrapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function handleFilterByRelationFromTrail(rel: AnswerComparison["relation"]) {
    setAnswerFilter(rel);
    const el = streamHeaderRef.current;
    if (!el || typeof window === "undefined") return;
    const topOffset = window.innerWidth >= 1120 ? 76 : 124;
    const targetY = Math.max(
      0,
      Math.round(el.getBoundingClientRect().top + window.scrollY - topOffset),
    );
    programmaticScrollUntilRef.current = Date.now() + 750;
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }

  function captureAnswerSelection(answerUrl: string, container: HTMLElement | null) {
    if (!container || typeof window === "undefined") return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed) {
      setSelectionQuote((cur) => (cur?.answerUrl === answerUrl ? null : cur));
      return;
    }
    const text = sel.toString().replace(/\s+/g, " ").trim();
    if (text.length < 6 || text.length > 96) {
      setSelectionQuote((cur) => (cur?.answerUrl === answerUrl ? null : cur));
      return;
    }
    const anchorIn = sel.anchorNode ? container.contains(sel.anchorNode) : false;
    const focusIn = sel.focusNode ? container.contains(sel.focusNode) : false;
    if (anchorIn && focusIn) {
      setSelectionQuote({ answerUrl, quote: text });
    }
  }

  function handleDraftChange(val: string) {
    setDraft(val);
    try {
      if (val.trim() && val.trim() !== savedThought) {
        window.localStorage.setItem(draftKey, val);
      } else {
        window.localStorage.removeItem(draftKey);
      }
    } catch {}
  }

  async function commitThoughtDirect(rawText: string) {
    const clean = rawText.trim();
    if (clean.length < 2 || savingThought) return;
    setOptimisticThought(clean);
    setDraft(clean);
    setReflectionCue(null);
    setEditing(false);
    try {
      await onSaveThought(clean);
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
    } catch (err) {
      setOptimisticThought(null);
      throw err;
    }
  }

  async function commitThought() {
    const clean = draft.trim();
    if (clean.length < 2 || savingThought) return;
    try {
      await commitThoughtDirect(clean);
    } catch {
      // Graceful rollback preserving user's exact text
      setEditing(true);
    }
  }

  // D-046 Zero AI Ghostwriting: never inject AI text into user's draft; show reflection prompt as quiet cue only
  function focusThoughtEditor(cue?: string | null) {
    setDraft(displayedThought || "");
    setReflectionCue(cue?.trim() || null);
    setEditing(true);
    thoughtCardRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    setTimeout(() => {
      const el = thoughtInputRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }, 220);
  }

  function scrollToAnswer(
    answerUrl: string,
    autoExpand = false,
    forceScroll = true,
  ) {
    if (autoExpand) {
      setExpandedAnswerUrls((prev) => ({ ...prev, [answerUrl]: true }));
    }
    const performScroll = () => {
      const el = answerRefs.current.get(answerUrl);
      if (!el) return;
      setHighlightedAnswerUrl(answerUrl);
      const rect = el.getBoundingClientRect();
      const isDesktopSplit =
        typeof window !== "undefined" && window.innerWidth >= 1120;
      const topOffset = isDesktopSplit ? 76 : 124;
      const targetY = forceScroll
        ? Math.max(0, Math.round(rect.top + window.scrollY - topOffset))
        : computeStickyScrollTop({
            cardTop: rect.top,
            cardBottom: rect.bottom,
            scrollY: window.scrollY,
            viewportHeight: window.innerHeight,
            topOffset,
          });
      if (targetY !== null) {
        programmaticScrollUntilRef.current = Date.now() + 900;
        window.scrollTo({ top: targetY, behavior: "smooth" });
      }
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      highlightTimerRef.current = setTimeout(() => {
        setHighlightedAnswerUrl((cur) => (cur === answerUrl ? null : cur));
      }, 2200);
    };
    // If an active perspective filter is hiding this answer, reset filter first so scroll always lands!
    const isVisible = filteredAnswers.some((a) => a.url === answerUrl);
    if (!isVisible && answerFilter !== "all") {
      setAnswerFilter("all");
      requestAnimationFrame(() => {
        requestAnimationFrame(performScroll);
      });
      return;
    }
    performScroll();
  }

  async function handleToggleTry(answerUrl: string) {
    setTryError("");
    if (openTryUrl === answerUrl) {
      setOpenTryUrl(null);
      return;
    }
    setOpenTryUrl(answerUrl);
    const exists = inlineTries.some(
      (t) =>
        t.answerUrl === answerUrl &&
        (t.thoughtVersion ?? 0) === revisions.length,
    );
    if (!exists) {
      try {
        await onPrepareTry(answerUrl);
      } catch (err) {
        setTryError(err instanceof Error ? err.message : "暂时无法生成小验证，请重试。");
      }
    }
  }

  async function handleCopyThought(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedThought(true);
      onNotify?.("已复制你的想法，可直接粘贴到知乎原帖");
      setTimeout(() => setCopiedThought(false), 1800);
    } catch {
      setCopiedThought(false);
    }
  }

  async function handleSummitTriggerChushan(refresh = false) {
    await onLoadChushan(refresh);
  }

  const activeMobileIdx = activeTrailStop
    ? Math.max(
        0,
        trailStopsMeta.findIndex((s) => s.id === activeTrailStop.stopId),
      )
    : 0;
  const activeMobileStop = trailStopsMeta[activeMobileIdx] || null;
  const prevMobileStop =
    activeMobileIdx > 0 ? trailStopsMeta[activeMobileIdx - 1] : null;
  const nextMobileStop =
    activeMobileIdx < trailStopsMeta.length - 1
      ? trailStopsMeta[activeMobileIdx + 1]
      : null;

  return (
    <div className={hasSplitLayout ? "js-split-page" : "js-single-col"}>
      {/* D-053 Leap 6: Mobile / Narrow-Screen Sticky Mini Ridge Bar (hidden >= 1120px via CSS) */}
      {hasActiveTrail && trailOutOfView && trailStopsMeta.length >= 3 && (
        <div
          className="js-sticky-ridge-bar"
          role="region"
          aria-label="随行进山步道"
        >
          <button
            type="button"
            className="js-sticky-ridge-step"
            aria-label="上一站"
            disabled={!prevMobileStop}
            onClick={() =>
              prevMobileStop && jumpFromMobileStickyRidge(prevMobileStop.id)
            }
          >
            <IconArrowLeft size={14} />
          </button>

          <div className="js-sticky-ridge-center">
            <div className="js-sticky-ridge-dots" aria-label="山路节点">
              {trailStopsMeta.map((st, idx) => {
                const isAct = idx === activeMobileIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    className={[
                      "js-sticky-dot-btn",
                      isAct ? "is-active" : "",
                      st.spotlight ? "is-spotlight" : "",
                      st.kind === "summit" ? "is-summit" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-label={`跳到${st.label}`}
                    title={st.label}
                    onClick={() => jumpFromMobileStickyRidge(st.id)}
                  />
                );
              })}
            </div>
            <button
              type="button"
              className="js-sticky-ridge-label"
              onClick={() => {
                programmaticScrollUntilRef.current = Date.now() + 900;
                trailWrapRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
            >
              <img
                src="/kanshan/idle.gif"
                alt=""
                aria-hidden="true"
                className="js-sticky-kanshan"
              />
              <span className="js-sticky-ridge-text">
                {activeMobileStop?.spotlight ? "核心分歧 · " : ""}
                {activeMobileStop?.label || "进山步道"}
              </span>
              <span className="js-sticky-ridge-return">看山路 ↑</span>
            </button>
          </div>

          <button
            type="button"
            className="js-sticky-ridge-step"
            aria-label="下一站"
            disabled={!nextMobileStop}
            onClick={() =>
              nextMobileStop && jumpFromMobileStickyRidge(nextMobileStop.id)
            }
          >
            <IconArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Top Question Header (Authentic Zhihu clean white card) */}
      <article className="js-card js-question-card">
        <div className="js-q-topbar">
          <button type="button" className="js-text-btn" onClick={onBack}>
            <IconArrowLeft size={14} />
            <span>返回逛知乎</span>
          </button>
          <div className="js-row" style={{ gap: 12 }}>
            {exploration.domainHint && (
              <span className="js-muted">{exploration.domainHint}</span>
            )}
            {exploration.questionUrl && (
              <a
                className="js-link"
                href={exploration.questionUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>查看知乎原问题</span>
                <IconExternal size={13} />
              </a>
            )}
          </div>
        </div>

        <h1 className="js-q-title">{exploration.questionTitle}</h1>

        {/* D-049 / D-053 R004: Clean complete-sentence Zhihu question background (zero mid-word cutoff or raw [图片]) */}
        {cleanedQuestionDetail.text && (
          <div className="js-q-detail">
            {cleanedDetailSummary &&
            !detailExpanded &&
            cleanedQuestionDetail.text.length > 260 ? (
              <>
                <div className="js-q-detail-body">
                  {formatReadableZhihuParagraphs(cleanedDetailSummary).map(
                    (para, idx) => (
                      <p key={idx}>
                        {idx === 0 && (
                          <span
                            className="js-pill"
                            style={{
                              marginRight: 6,
                              fontSize: 11,
                              padding: "1px 6px",
                              verticalAlign: "1px",
                            }}
                          >
                            背景提要
                          </span>
                        )}
                        {para}
                      </p>
                    ),
                  )}
                </div>
                <div className="js-q-detail-foot">
                  <button
                    type="button"
                    className="js-text-btn"
                    style={{ fontSize: 13 }}
                    onClick={() => setDetailExpanded(true)}
                  >
                    展开完整背景 ▾
                  </button>
                  {cleanedQuestionDetail.truncatedBySource &&
                    exploration.questionUrl && (
                      <a
                        className="js-link"
                        style={{ fontSize: 12.5 }}
                        href={exploration.questionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>去知乎看完整问题描述</span>
                        <IconExternal size={12} />
                      </a>
                    )}
                </div>
              </>
            ) : (
              <>
                <div className="js-q-detail-body">
                  {formatReadableZhihuParagraphs(
                    foldedQuestionDetail.folded && !detailExpanded
                      ? foldedQuestionDetail.preview
                      : foldedQuestionDetail.full,
                  ).map((para, idx) => (
                    <p key={idx}>{para}</p>
                  ))}
                </div>
                {(foldedQuestionDetail.folded ||
                  (cleanedDetailSummary &&
                    cleanedQuestionDetail.text.length > 260) ||
                  (cleanedQuestionDetail.truncatedBySource &&
                    exploration.questionUrl)) && (
                  <div className="js-q-detail-foot">
                    {(foldedQuestionDetail.folded ||
                      (cleanedDetailSummary &&
                        cleanedQuestionDetail.text.length > 260)) && (
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ fontSize: 13 }}
                        onClick={() => setDetailExpanded((v) => !v)}
                      >
                        {detailExpanded
                          ? cleanedDetailSummary
                            ? "返回背景提要 ▴"
                            : "收起背景 ▴"
                          : "展开完整背景 ▾"}
                      </button>
                    )}
                    {cleanedQuestionDetail.truncatedBySource &&
                      exploration.questionUrl && (
                        <a
                          className="js-link"
                          style={{ fontSize: 12.5 }}
                          href={exploration.questionUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>知乎热榜仅提供开头提要 · 查看完整背景</span>
                          <IconExternal size={12} />
                        </a>
                      )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* P0-2 Strict Provenance: Free user questions explicitly label related Zhihu discussions */}
        {!exploration.questionUrl && exploration.relatedQuestionUrl && (
          <div className="js-related-ribbon">
            <span>相关知乎讨论：</span>
            <a
              className="js-link"
              href={exploration.relatedQuestionUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span>{exploration.relatedQuestionTitle || "查看讨论"}</span>
              <IconExternal size={13} />
            </a>
          </div>
        )}
      </article>

      {/* D-053 Leap 6 / R004: Lockstep Zero-Bounce Split Workbench (stays split during edits & streaming!) */}
      <div className={hasSplitLayout ? "js-split-stage" : "js-stack-stage"}>
        <div className={hasSplitLayout ? "js-split-left" : "js-stack-block"}>
          {/* ONE Continuously Evolving Personal Thought (我的想法) */}
      <section
        ref={thoughtCardRef}
        className="js-card js-thought-card"
        aria-label="我的想法"
      >
        <div className="js-thought-head">
          <span className="js-thought-title">
            <span className="js-dot-blue" aria-hidden="true" />
            我的想法
          </span>
          <div className="js-row" style={{ gap: 10 }}>
            {(savingThought || retryingComparisons) && (
              <span className="js-muted">正在把回答铺成进山步道……</span>
            )}
            {!editing && revisions.length >= 2 && (
              <button
                type="button"
                className="js-text-btn js-num"
                onClick={() => setShowRevisions((v) => !v)}
              >
                {showRevisions
                  ? "收起演进"
                  : `已修订 ${revisions.length - 1} 次`}
              </button>
            )}
            {!editing && displayedThought && (
              <button
                type="button"
                className="js-btn js-btn-soft"
                style={{ minHeight: 34, padding: "0 12px", fontSize: 13.5 }}
                onClick={() => {
                  setDraft(displayedThought);
                  setEditing(true);
                }}
              >
                修改想法
              </button>
            )}
          </div>
        </div>

        {editing ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void commitThought();
            }}
          >
            {reflectionCue && (
              <div className="js-editor-cue">
                <span>刚才留给你的反问：{reflectionCue}</span>
                <button
                  type="button"
                  className="js-text-btn"
                  style={{ fontSize: 12.5 }}
                  onClick={() => setReflectionCue(null)}
                >
                  关闭
                </button>
              </div>
            )}

            <textarea
              ref={thoughtInputRef}
              id="my-thought-input"
              className="js-textarea"
              rows={displayedThought ? 3 : 2}
              value={draft}
              onChange={(e) => handleDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void commitThought();
                } else if (e.key === "Escape" && savedThought) {
                  setDraft(savedThought);
                  setEditing(false);
                }
              }}
              placeholder="先写一句你的想法……（几句话就够，不用写完整回答）"
            />

            {/* Zero-friction human posture stems when blank (never AI ghostwriting) */}
            {!savedThought && !draft.trim() && (
              <div className="js-hints-row" style={{ marginTop: 8 }}>
                {THOUGHT_STARTERS.map((stem) => (
                  <button
                    key={stem}
                    type="button"
                    className="js-hint-chip"
                    onClick={() => {
                      handleDraftChange(stem);
                      requestAnimationFrame(() => {
                        const el = thoughtInputRef.current;
                        if (!el) return;
                        el.focus();
                        el.setSelectionRange(stem.length, stem.length);
                      });
                    }}
                  >
                    {stem}
                  </button>
                ))}
              </div>
            )}

            {error && <p className="js-error">{error}</p>}

            <div className="js-row" style={{ marginTop: 10, justifyContent: "space-between" }}>
              <div className="js-row" style={{ gap: 8 }}>
                <button
                  type="submit"
                  className="js-btn js-btn-primary"
                  disabled={draft.trim().length < 2 || savingThought}
                >
                  {savedThought ? "保存更新，重新对照" : "记下想法，铺开进山步道"}
                </button>
                {savedThought && (
                  <button
                    type="button"
                    className="js-btn js-btn-ghost"
                    onClick={() => {
                      setDraft(savedThought);
                      setEditing(false);
                    }}
                  >
                    取消
                  </button>
                )}
              </div>
              {voiceAvailable && (
                <VoiceThoughtButton
                  disabled={savingThought}
                  onTranscript={(text) => {
                    const next = draft.trim() ? `${draft.trim()} ${text}` : text;
                    handleDraftChange(next);
                  }}
                />
              )}
            </div>
          </form>
        ) : (
          <>
            <p className="js-thought-body">{displayedThought}</p>
            {showRevisions && revisions.length >= 2 && (
              <div className="js-revisions-box">
                <ThoughtDiffView
                  before={revisions[0].text}
                  after={revisions[revisions.length - 1].text}
                  revisionCount={revisions.length}
                  revisions={revisions}
                />
              </div>
            )}
            {exploration.questionUrl && (
              <div className="js-row" style={{ gap: 14 }}>
                <button
                  type="button"
                  className="js-text-btn"
                  onClick={() => void handleCopyThought(displayedThought)}
                >
                  <IconCopy size={13} />
                  <span>{copiedThought ? "已复制我的想法" : "复制我的想法"}</span>
                </button>
                <a
                  className="js-link"
                  href={exploration.questionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>自愿去知乎原帖写回答</span>
                  <IconExternal size={13} />
                </a>
              </div>
            )}
          </>
        )}
      </section>

      {/* D-045 / D-053 R004: Honest Retry / Resume Trail Banner (covers BOTH provider failures & post-cancel dead-end) */}
      {!isStreamingComparisons &&
        savedThought &&
        (Boolean(exploration.comparisonsError) ||
          (exploration.zhihuAnswers.length > 0 &&
            committedComparisons.length === 0)) && (
          <div
            className={`js-card js-retry-banner ${exploration.comparisonsError ? "" : "is-calm"}`}
            role="status"
          >
            <span className="js-muted">
              {exploration.comparisonsError ||
                "你的想法已保存，随时可以铺开进山步道，与知乎回答逐条对照。"}
            </span>
            <button
              type="button"
              className={`js-btn ${exploration.comparisonsError ? "js-btn-soft" : "js-btn-primary"}`}
              style={{ minHeight: 34, padding: "0 14px", fontSize: 13.5 }}
              disabled={retryingComparisons}
              onClick={() => void onRetryComparisons()}
            >
              {retryingComparisons
                ? "正在铺开进山步道……"
                : exploration.comparisonsError
                  ? "重新生成观点对照"
                  : "铺开进山步道"}
            </button>
          </div>
        )}

      {/* Live Stepped + Streaming Progress while Mountain Trail is preparing right after thought save */}
      {isStreamingComparisons && (
        <section className="js-card js-trail-loading" aria-busy="true">
          <ThinkingSteps
            steps={COMPARE_STEPS}
            avatarSrc="/kanshan/walk.gif"
            avatarAlt="刘看山正在整理山路"
            activeLabel={
              streamComparisons.length > 0
                ? `已实时点亮 ${streamComparisons.length} / ${Math.min(7, exploration.zhihuAnswers.length)} 条回答对照，正在收束山路概览…`
                : streamStatusLabel
            }
            onCancel={onCancelCompare}
            cancelLabel="停止等待"
          />
        </section>
      )}

      {/* D-045 / D-048 / D-051 Dual-Track Interactive Animated 「刘看山进山步道」 */}
      {hasActiveTrail && (
        <div ref={trailWrapRef}>
          <MountainTrailStage
            exploration={exploration}
            displayedThought={displayedThought}
            savingThought={savingThought || retryingComparisons}
            voiceAvailable={voiceAvailable}
            enableTryShortcuts={!openTryUrl}
            focusStopRequest={focusStopRequest}
            preparingTryUrl={preparingTryUrl}
            submittingTryUrl={submittingTryUrl}
            askingFollowupUrl={askingFollowupUrl}
            loadingChushan={loadingChushan}
            tryError={tryError}
            onSelectAnswerInStream={scrollToAnswer}
            onActiveStopChange={handleActiveTrailStopChange}
            onPrepareTry={onPrepareTry}
            onPrefetchTry={onPrefetchTry}
            onSubmitTryPredict={onSubmitTryPredict}
            onSubmitTryRewrite={onSubmitTryRewrite}
            onAskFollowup={onAskFollowup}
            onSaveThought={commitThoughtDirect}
            onOpenThoughtEditor={focusThoughtEditor}
            onTriggerChushan={handleSummitTriggerChushan}
            onPrefetchChushan={onPrefetchChushan}
            onOpenChallenge={onOpenChallenge}
            onFilterByRelation={handleFilterByRelationFromTrail}
            onNotify={onNotify}
          />
        </div>
      )}
        </div>

        <div className={hasSplitLayout ? "js-split-right" : "js-stack-block"}>
          {/* Authentic Zhihu Answer Stream (Always Freely Readable, Zero Coercion) */}
      <div ref={streamHeaderRef} className="js-stream-header">
        <h2 className="js-num">
          {exploration.questionUrl ? "知乎回答" : "相关知乎回答"}
          {exploration.zhihuAnswers.length > 0 &&
            ` · ${exploration.zhihuAnswers.length} 条`}
        </h2>
        <span className="js-muted">
          {hasEnrichedAnswers ? "公开精选片段" : "公开摘要"}
        </span>
      </div>

      {/* Perspective Filter Bar (appears once comparisons arrive) */}
      {comparisons.length >= 2 && (
        <div className="js-filter-bar js-num" role="tablist" aria-label="按观点关系筛选回答">
          {(
            [
              { key: "all" as const, label: `全部 (${exploration.zhihuAnswers.length})` },
              ...(spotlightCount > 0
                ? [{ key: "spotlight" as const, label: `核心分歧 (${spotlightCount})` }]
                : []),
              ...(["contrasts", "adds_premise", "deepens", "supports"] as const)
                .map((rel) => ({
                  key: rel,
                  count: comparisons.filter((c) => c.relation === rel).length,
                }))
                .filter((item) => item.count > 0)
                .map((item) => ({
                  key: item.key,
                  label: `${relationLabel(item.key)} (${item.count})`,
                })),
            ]
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={answerFilter === tab.key}
              className={`js-filter-pill ${answerFilter === tab.key ? "is-active" : ""}`}
              onClick={() => setAnswerFilter(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {loadingAnswers && exploration.zhihuAnswers.length === 0 ? (
        <>
          <div className="js-card js-skeleton-card" aria-busy="true">
            <div className="js-skel js-skel-w40" />
            <div className="js-skel js-skel-w90" />
            <div className="js-skel js-skel-w60" />
          </div>
          <div className="js-card js-skeleton-card" aria-hidden="true">
            <div className="js-skel js-skel-w40" />
            <div className="js-skel js-skel-w90" />
          </div>
        </>
      ) : exploration.zhihuAnswers.length === 0 ? (
        <section className="js-card js-answer-card">
          <p className="js-muted">{exploration.zhihuAnswersNote}</p>
        </section>
      ) : (
        <div className="js-feed-col">
          {filteredAnswers.map((ans) => {
            const cmp = comparisonByUrl.get(ans.url);
            const tryRecord = findCurrentInlineTry(
              inlineTries,
              ans.url,
              thoughtVersion,
            );
            const isOpen = openTryUrl === ans.url;
            const isTried = Boolean(tryRecord?.completedAt);
            const isSpotlight = Boolean(cmp?.spotlight);
            const foldedAnswer = foldAtSentenceBoundary(ans.summary, EXCERPT_FOLD_LEN);
            const isLong = foldedAnswer.folded;
            const isExpanded = Boolean(expandedAnswerUrls[ans.url]);
            const visibleBody =
              isLong && !isExpanded ? foldedAnswer.preview : foldedAnswer.full;

            return (
              <article
                key={ans.url}
                ref={(el) => {
                  if (el) answerRefs.current.set(ans.url, el);
                  else answerRefs.current.delete(ans.url);
                }}
                className={[
                  "js-card",
                  "js-answer-card",
                  isSpotlight ? "is-spotlight-answer" : "",
                  activeTrailStop?.answerUrl === ans.url ? "is-trail-synced" : "",
                  highlightedAnswerUrl === ans.url ? "is-highlighted" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                <div className="js-answer-top js-num">
                  <div className="js-answer-author-row">
                    <span className="js-answer-author">
                      {ans.authorName || "知乎答主"}
                    </span>
                    {ans.authorBadgeText && (
                      <span className="js-author-badge">{ans.authorBadgeText}</span>
                    )}
                    {ans.voteUpCount ? (
                      <span className="js-vote-pill">
                        <IconUpvote size={11} />
                        <span>{ans.voteUpCount} 赞同</span>
                      </span>
                    ) : null}
                    {ans.commentCount ? (
                      <span className="js-meta-stat">
                        <IconComment size={12} />
                        <span>{ans.commentCount}</span>
                      </span>
                    ) : null}
                    {activeTrailStop?.answerUrl === ans.url && (
                      <span className="js-synced-pill">当前对照</span>
                    )}
                    {isSpotlight && (
                      <span className="js-spotlight-pill">核心分歧点</span>
                    )}
                  </div>
                  <div className="js-row" style={{ gap: 10 }}>
                    {cmp && displayedThought && trailUrlSet.has(ans.url) && (
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ fontSize: 12.5 }}
                        onClick={() => focusTrailAnswer(ans.url)}
                      >
                        <IconMountain size={13} />
                        <span>步道定位</span>
                      </button>
                    )}
                    <a
                      className="js-link"
                      href={ans.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <span>查看原回答</span>
                      <IconExternal size={13} />
                    </a>
                  </div>
                </div>

                <div
                  className="js-answer-text"
                  onMouseUp={(e) => captureAnswerSelection(ans.url, e.currentTarget)}
                  onKeyUp={(e) => captureAnswerSelection(ans.url, e.currentTarget)}
                >
                  {formatReadableZhihuParagraphs(visibleBody).map((para, pIdx) => (
                    <p key={pIdx} className="js-answer-para">
                      {para}
                    </p>
                  ))}
                  {isLong && (
                    <button
                      type="button"
                      className="js-text-btn js-expand-btn"
                      onClick={() =>
                        setExpandedAnswerUrls((prev) => ({
                          ...prev,
                          [ans.url]: !prev[ans.url],
                        }))
                      }
                    >
                      {isExpanded ? "收起片段 ▴" : "展开完整片段 ▾"}
                    </button>
                  )}
                </div>

                {/* D-053 Leap 3: Active Reading Text-Selection Inquiry Bar (D-046 zero draft injection!) */}
                {selectionQuote?.answerUrl === ans.url && (
                  <div className="js-selection-bar" role="region" aria-label="划词追问操作">
                    <span className="js-selection-quote">
                      选中：「{selectionQuote.quote.slice(0, 28)}
                      {selectionQuote.quote.length > 28 ? "…" : ""}」
                    </span>
                    <div className="js-row" style={{ gap: 6 }}>
                      {displayedThought && (
                        <button
                          type="button"
                          className="js-selection-btn is-primary"
                          onClick={() => {
                            const q = selectionQuote.quote.slice(0, 56);
                            if (openTryUrl === ans.url && !isTried) {
                              setOpenTryUrl(null);
                            }
                            setFollowupPrefillByUrl((prev) => ({
                              ...prev,
                              [ans.url]: {
                                text: `关于「${q}」，这在什么条件下才成立？`,
                                seq: ++prefillSeqRef.current,
                              },
                            }));
                            setSelectionQuote(null);
                          }}
                        >
                          <IconSpark size={12} />
                          <span>追问这句</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="js-selection-btn"
                        onClick={() => {
                          const q = selectionQuote.quote.slice(0, 64);
                          setSelectionQuote(null);
                          focusThoughtEditor(
                            `回应答主原话：「${q}」—— 你怎么看这个前提？`,
                          );
                        }}
                      >
                        设为思考参考
                      </button>
                      <button
                        type="button"
                        className="js-nav-clear-btn"
                        aria-label="关闭划词工具栏"
                        onClick={() => setSelectionQuote(null)}
                      >
                        <IconClose size={12} />
                      </button>
                    </div>
                  </div>
                )}

                {ans.commentSnippets && ans.commentSnippets.length > 0 && (
                  <div className="js-comment-box">
                    <span className="js-comment-kicker">精选评论</span>
                    <span>
                      {ans.commentSnippets
                        .slice(0, 2)
                        .map((c) => `“${c}”`)
                        .join(" · ")}
                    </span>
                  </div>
                )}

                {/* D-045 De-Noised Comparison & Spotlight Practice Entry */}
                {cmp && isSpotlight ? (
                  <div className="js-spotlight-callout">
                    <div className="js-spotlight-callout-head">
                      <span className={`js-compare-badge is-${cmp.relation}`}>
                        {relationLabel(cmp.relation)} · {cmp.angleTag}
                      </span>
                      <span className="js-spotlight-line">{cmp.line}</span>
                    </div>
                    {cmp.tensionQuestion && (
                      <p className="js-spotlight-question">
                        {cmp.tensionQuestion}
                      </p>
                    )}
                    <div className="js-answer-actions">
                      <button
                        type="button"
                        className={`js-btn ${isTried ? "js-btn-secondary" : "js-btn-primary"}`}
                        style={{ minHeight: 38, padding: "0 16px", fontSize: 14 }}
                        aria-expanded={isOpen}
                        onClick={() => void handleToggleTry(ans.url)}
                      >
                        {isOpen
                          ? "收起试一下"
                          : isTried
                            ? "已验证 · 回看结果"
                            : "进山试一下"}
                      </button>
                    </div>
                  </div>
                ) : cmp ? (
                  <div className={`js-compare-strip is-${cmp.relation}`}>
                    <span className="js-compare-badge">
                      {relationLabel(cmp.relation)}
                    </span>
                    <span style={{ flex: 1 }}>{cmp.line}</span>
                    {isTried && (
                      <button
                        type="button"
                        className="js-text-btn"
                        style={{ fontSize: 13 }}
                        onClick={() => void handleToggleTry(ans.url)}
                      >
                        {isOpen ? "收起" : "回看结果"}
                      </button>
                    )}
                  </div>
                ) : null}

                {isOpen && (
                  <InlineTryBox
                    key={`${ans.url}:${thoughtVersion}`}
                    item={tryRecord}
                    loading={preparingTryUrl === ans.url}
                    submitting={submittingTryUrl === ans.url}
                    error={tryError}
                    followupTurns={followupsMap[ans.url] || []}
                    followupBusy={askingFollowupUrl === ans.url}
                    followupError={
                      followupError?.url === ans.url ? followupError.message : ""
                    }
                    followupPrefill={followupPrefillByUrl[ans.url] || null}
                    onClose={() => setOpenTryUrl(null)}
                    onRetryPrepare={() => {
                      setTryError("");
                      void onPrepareTry(ans.url).catch((err) => {
                        setTryError(
                          err instanceof Error
                            ? err.message
                            : "暂时无法生成小验证，请重试。",
                        );
                      });
                    }}
                    onSubmitPredict={async (selectedId) => {
                      setTryError("");
                      try {
                        await onSubmitTryPredict(ans.url, selectedId);
                      } catch (err) {
                        setTryError(
                          err instanceof Error ? err.message : "提交未完成，请重试。",
                        );
                      }
                    }}
                    onSubmitRewrite={async (rewriteText) => {
                      setTryError("");
                      try {
                        await onSubmitTryRewrite(ans.url, rewriteText);
                      } catch (err) {
                        setTryError(
                          err instanceof Error ? err.message : "提交未完成，请重试。",
                        );
                      }
                    }}
                    onAskFollowup={async (q) => {
                      setFollowupError(null);
                      try {
                        await onAskFollowup(ans.url, q);
                      } catch (err) {
                        setFollowupError({
                          url: ans.url,
                          message:
                            err instanceof Error ? err.message : "追问暂未完成，请重试。",
                        });
                        throw err;
                      }
                    }}
                    onUpdateMyThought={focusThoughtEditor}
                  />
                )}

                {/* D-053 Leap 3: Universal Socratic Follow-up on ANY Answer Card in the Stream */}
                {!isOpen && displayedThought && (
                  <DiscrepancyFollowupBox
                    turns={followupsMap[ans.url] || []}
                    busy={askingFollowupUrl === ans.url}
                    error={
                      followupError?.url === ans.url ? followupError.message : ""
                    }
                    angleTag={cmp?.angleTag}
                    triggerLabel={
                      cmp?.angleTag
                        ? `对「${cmp.angleTag}」追问一句`
                        : "对这条回答追问一句"
                    }
                    prefillRequest={followupPrefillByUrl[ans.url] || null}
                    onAsk={async (q) => {
                      setFollowupError(null);
                      try {
                        await onAskFollowup(ans.url, q);
                      } catch (err) {
                        setFollowupError({
                          url: ans.url,
                          message:
                            err instanceof Error ? err.message : "追问暂未完成，请重试。",
                        });
                        throw err;
                      }
                    }}
                    onOpenThoughtEditor={focusThoughtEditor}
                  />
                )}
              </article>
            );
          })}

          {!exploration.answersIsEnd && exploration.answersNextOffset != null && (
            <button
              type="button"
              className="js-btn js-btn-secondary"
              style={{ alignSelf: "center" }}
              disabled={loadingMoreAnswers}
              onClick={() => void onLoadMoreAnswers()}
            >
              {loadingMoreAnswers ? "正在加载并对照更多回答……" : "加载更多知乎回答"}
            </button>
          )}
        </div>
      )}

      {/* Natural Bottom Graduation: 「出山试试 · 现在，轮到你回答了」 */}
      {canShowChushan && (
        <section
          ref={chushanRef}
          className="js-card js-chushan-card"
          aria-label="出山试试"
        >
          <div className="js-chushan-head">
            <img
              src="/kanshan/wave.gif"
              alt="刘看山邀请你出山试试"
              className="js-kanshan-avatar"
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2>出山试试 · 带着现在的想法去试答</h2>
            </div>
            {exploration.answerableStatus === "ready" &&
              exploration.answerableCandidates.length > 0 && (
                <button
                  type="button"
                  className="js-text-btn"
                  style={{ fontSize: 13 }}
                  disabled={loadingChushan}
                  onClick={() => void onLoadChushan(true)}
                >
                  换一批
                </button>
              )}
          </div>

          {exploration.activeInsight &&
            exploration.answerableStatus === "ready" && (
              <div className="js-chushan-lens-bar">
                <span className="js-chushan-lens-kicker">本轮提炼视角</span>
                <span>{exploration.activeInsight}</span>
              </div>
            )}

          {loadingChushan ? (
            <ThinkingSteps
              steps={CHUSHAN_STEPS}
              avatarSrc="/kanshan/laptop.gif"
              avatarAlt="正在寻找新问题"
              compact
            />
          ) : exploration.answerableStatus === "ready" &&
            exploration.answerableCandidates.length > 0 ? (
            <div className="js-cand-list">
              {exploration.answerableCandidates.map((cand) => {
                const done = exploration.independentAttempts.find(
                  (a) => a.questionUrl === cand.url,
                );
                return (
                  <div key={cand.url} className="js-cand-row">
                    <div className="js-cand-info">
                      <h3>{cand.title}</h3>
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
          ) : exploration.answerableStatus === "insufficient" ? (
            <div className="js-insufficient-box">
              <p className="js-insufficient-text">
                {exploration.answerableNote ||
                  "目前还只有初步直觉，先挑山路上标出的分歧点试一下，或补充你的判断依据，再出山匹配会更准。"}
              </p>
              <div className="js-row" style={{ gap: 10 }}>
                {spotlightCount > 0 && (
                  <button
                    type="button"
                    className="js-btn js-btn-soft"
                    onClick={() => {
                      const firstSpot = comparisons.find((c) => c.spotlight);
                      if (firstSpot) scrollToAnswer(firstSpot.answerUrl);
                    }}
                  >
                    先去试一下核心分歧点
                  </button>
                )}
                <button
                  type="button"
                  className="js-btn js-btn-secondary"
                  onClick={() => focusThoughtEditor(null)}
                >
                  补充我的想法
                </button>
              </div>
            </div>
          ) : (
            <div className="js-row">
              <button
                type="button"
                className="js-btn js-btn-primary"
                onClick={() => void onLoadChushan()}
              >
                {exploration.answerableStatus === "idle"
                  ? "找一道我现在能回答的知乎新问题"
                  : "重新找找看"}
              </button>
              {exploration.answerableNote && (
                <span className="js-muted">{exploration.answerableNote}</span>
              )}
            </div>
          )}
        </section>
      )}
        </div>
      </div>
    </div>
  );
}

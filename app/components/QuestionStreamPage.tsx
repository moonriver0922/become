"use client";

import { useEffect, useRef, useState } from "react";
import {
  latestThoughtText,
  relationLabel,
  type AnswerableCandidate,
  type LeverExploration,
} from "../../src/domain/lever";
import InlineTryBox from "./InlineTryBox";
import MountainTrailStage from "./MountainTrailStage";

type Props = {
  exploration: LeverExploration;
  loadingAnswers: boolean;
  loadingMoreAnswers: boolean;
  savingThought: boolean;
  retryingComparisons: boolean;
  preparingTryUrl: string | null;
  submittingTryUrl: string | null;
  loadingChushan: boolean;
  error: string;
  onBack: () => void;
  onLoadMoreAnswers: () => Promise<void>;
  onSaveThought: (text: string) => Promise<void>;
  onRetryComparisons: () => Promise<void>;
  onPrepareTry: (answerUrl: string) => Promise<void>;
  onSubmitTryPredict: (answerUrl: string, selectedId: string) => Promise<void>;
  onSubmitTryRewrite: (answerUrl: string, rewriteText: string) => Promise<void>;
  onLoadChushan: () => Promise<void>;
  onOpenChallenge: (candidate: AnswerableCandidate) => void;
};

const EXCERPT_FOLD_LEN = 520;

export default function QuestionStreamPage({
  exploration,
  loadingAnswers,
  loadingMoreAnswers,
  savingThought,
  retryingComparisons,
  preparingTryUrl,
  submittingTryUrl,
  loadingChushan,
  error,
  onBack,
  onLoadMoreAnswers,
  onSaveThought,
  onRetryComparisons,
  onPrepareTry,
  onSubmitTryPredict,
  onSubmitTryRewrite,
  onLoadChushan,
  onOpenChallenge,
}: Props) {
  const savedThought = latestThoughtText(exploration);
  const draftKey = `jinshan:thought:${exploration.id}`;

  const [editing, setEditing] = useState(!savedThought);
  const [draft, setDraft] = useState(savedThought);
  const [optimisticThought, setOptimisticThought] = useState<string | null>(null);
  const [showRevisions, setShowRevisions] = useState(false);
  const [openTryUrl, setOpenTryUrl] = useState<string | null>(null);
  const [tryError, setTryError] = useState("");
  const [copiedThought, setCopiedThought] = useState(false);
  const [detailExpanded, setDetailExpanded] = useState(false);
  const [expandedAnswerUrls, setExpandedAnswerUrls] = useState<Record<string, boolean>>({});
  const [highlightedAnswerUrl, setHighlightedAnswerUrl] = useState<string | null>(null);
  const [reflectionCue, setReflectionCue] = useState<string | null>(null);

  const thoughtCardRef = useRef<HTMLElement | null>(null);
  const thoughtInputRef = useRef<HTMLTextAreaElement | null>(null);
  const chushanRef = useRef<HTMLElement | null>(null);
  const answerRefs = useRef<Map<string, HTMLElement>>(new Map());
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  const comparisons = exploration.answerComparisons || [];
  const inlineTries = exploration.inlineTries || [];
  const completedTryCount = inlineTries.filter((t) => Boolean(t.completedAt)).length;
  const spotlightCount = comparisons.filter((c) => c.spotlight).length;
  const canShowChushan = Boolean(displayedThought) || completedTryCount > 0;
  const hasEnrichedAnswers = exploration.zhihuAnswers.some((a) => a.enrichedFromSearch);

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

  async function commitThought() {
    const clean = draft.trim();
    if (clean.length < 2 || savingThought) return;
    // Optimistic UI: immediately pin user's thought with 0ms perceived latency
    setOptimisticThought(clean);
    setEditing(false);
    try {
      await onSaveThought(clean);
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
    } catch {
      // Graceful rollback preserving user's exact text
      setOptimisticThought(null);
      setEditing(true);
    }
  }

  // D-046 Zero AI Ghostwriting: never inject AI text into user's draft; show reflection prompt as quiet cue only
  function focusThoughtEditor(cue?: string | null) {
    setDraft(displayedThought || "");
    setReflectionCue(cue?.trim() || null);
    setEditing(true);
    thoughtCardRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => {
      const el = thoughtInputRef.current;
      if (!el) return;
      el.focus();
      const len = el.value.length;
      el.setSelectionRange(len, len);
    }, 260);
  }

  function scrollToAnswer(answerUrl: string, autoExpand = false) {
    if (autoExpand) {
      setExpandedAnswerUrls((prev) => ({ ...prev, [answerUrl]: true }));
    }
    const el = answerRefs.current.get(answerUrl);
    if (!el) return;
    setHighlightedAnswerUrl(answerUrl);
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedAnswerUrl((cur) => (cur === answerUrl ? null : cur));
    }, 2400);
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
      setTimeout(() => setCopiedThought(false), 1800);
    } catch {
      setCopiedThought(false);
    }
  }

  async function handleSummitTriggerChushan() {
    await onLoadChushan();
  }

  return (
    <div className="js-single-col">
      {/* Top Question Header (Authentic Zhihu clean white card) */}
      <article className="js-card js-question-card">
        <div className="js-q-topbar">
          <button type="button" className="js-text-btn" onClick={onBack}>
            ← 返回逛知乎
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
                查看知乎原问题 <span className="js-arrow">↗</span>
              </a>
            )}
          </div>
        </div>

        <h1 className="js-q-title">{exploration.questionTitle}</h1>

        {/* D-049: Optional official Zhihu question background (with 300-char AI brief for long details) */}
        {exploration.questionDetail && (
          <div className="js-q-detail">
            {exploration.questionDetailSummary && !detailExpanded ? (
              <>
                <p>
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
                  {exploration.questionDetailSummary}
                </p>
                <button
                  type="button"
                  className="js-text-btn"
                  style={{ fontSize: 13, marginTop: 4 }}
                  onClick={() => setDetailExpanded(true)}
                >
                  查看原背景 ▾
                </button>
              </>
            ) : (
              <>
                <p
                  className={
                    detailExpanded || exploration.questionDetail.length <= 260
                      ? ""
                      : "is-clamped"
                  }
                >
                  {exploration.questionDetail}
                </p>
                {(exploration.questionDetailSummary ||
                  exploration.questionDetail.length > 260) && (
                  <button
                    type="button"
                    className="js-text-btn"
                    style={{ fontSize: 13, marginTop: 4 }}
                    onClick={() => setDetailExpanded((v) => !v)}
                  >
                    {detailExpanded
                      ? exploration.questionDetailSummary
                        ? "返回背景提要 ▴"
                        : "收起背景 ▴"
                      : "展开全部背景 ▾"}
                  </button>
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
              {exploration.relatedQuestionTitle || "查看讨论"}{" "}
              <span className="js-arrow">↗</span>
            </a>
          </div>
        )}
      </article>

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
              placeholder="先写一句你的想法……"
            />

            {error && <p className="js-error">{error}</p>}

            <div className="js-row" style={{ marginTop: 10 }}>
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
          </form>
        ) : (
          <>
            <p className="js-thought-body">{displayedThought}</p>
            {showRevisions && revisions.length >= 2 && (
              <div className="js-revisions-box">
                <div className="js-rev-item">
                  <div className="js-rev-meta">最初的想法</div>
                  <div>{revisions[0].text}</div>
                </div>
                <div className="js-rev-item">
                  <div className="js-rev-meta">现在的想法</div>
                  <div style={{ color: "var(--js-ink)", fontWeight: 500 }}>
                    {revisions[revisions.length - 1].text}
                  </div>
                </div>
              </div>
            )}
            {exploration.questionUrl && (
              <div className="js-row" style={{ gap: 14 }}>
                <button
                  type="button"
                  className="js-text-btn"
                  onClick={() => void handleCopyThought(displayedThought)}
                >
                  {copiedThought ? "已复制我的想法" : "复制我的想法"}
                </button>
                <a
                  className="js-link"
                  href={exploration.questionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  自愿去知乎原帖写回答 <span className="js-arrow">↗</span>
                </a>
              </div>
            )}
          </>
        )}
      </section>

      {/* Stale-Comparison Honest Retry Banner (D-045 consistency fix) */}
      {!savingThought && exploration.comparisonsError && savedThought && (
        <div className="js-card js-retry-banner" role="status">
          <span className="js-muted">{exploration.comparisonsError}</span>
          <button
            type="button"
            className="js-btn js-btn-soft"
            style={{ minHeight: 34, padding: "0 12px", fontSize: 13.5 }}
            disabled={retryingComparisons}
            onClick={() => void onRetryComparisons()}
          >
            {retryingComparisons ? "正在重新对照……" : "重新生成观点对照"}
          </button>
        </div>
      )}

      {/* Loading Shimmer while Mountain Trail is preparing right after thought save */}
      {(savingThought || retryingComparisons) && comparisons.length === 0 && (
        <section className="js-card js-trail-loading" aria-busy="true">
          <img
            src="/kanshan/walk.gif"
            alt="刘看山正在整理山路"
            className="js-kanshan-avatar-sm"
          />
          <strong>刘看山正在对照知乎回答，挑出值得推演的分歧……</strong>
        </section>
      )}

      {/* D-045 / D-048 Dual-Track Interactive Animated 「刘看山进山步道」 */}
      {displayedThought && comparisons.length > 0 && (
        <MountainTrailStage
          exploration={exploration}
          displayedThought={displayedThought}
          savingThought={savingThought || retryingComparisons}
          preparingTryUrl={preparingTryUrl}
          submittingTryUrl={submittingTryUrl}
          loadingChushan={loadingChushan}
          tryError={tryError}
          onSelectAnswerInStream={scrollToAnswer}
          onPrepareTry={onPrepareTry}
          onSubmitTryPredict={onSubmitTryPredict}
          onSubmitTryRewrite={onSubmitTryRewrite}
          onOpenThoughtEditor={focusThoughtEditor}
          onTriggerChushan={handleSummitTriggerChushan}
          onOpenChallenge={onOpenChallenge}
        />
      )}

      {/* Authentic Zhihu Answer Stream (Always Freely Readable, Zero Coercion) */}
      <div className="js-stream-header">
        <h2 className="js-num">
          {exploration.questionUrl ? "知乎回答" : "相关知乎回答"}
          {exploration.zhihuAnswers.length > 0 &&
            ` · ${exploration.zhihuAnswers.length} 条`}
        </h2>
        <span className="js-muted">
          {hasEnrichedAnswers ? "公开精选片段" : "公开摘要"}
        </span>
      </div>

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
          {exploration.zhihuAnswers.map((ans, idx) => {
            const cmp = comparisons.find((c) => c.answerUrl === ans.url);
            const tryRecord =
              inlineTries.find((t) => t.answerUrl === ans.url) || null;
            const isOpen = openTryUrl === ans.url;
            const isTried = Boolean(tryRecord?.completedAt);
            const isSpotlight = Boolean(cmp?.spotlight);
            const isLong = ans.summary.length > EXCERPT_FOLD_LEN;
            const isExpanded = Boolean(expandedAnswerUrls[ans.url]);
            const visibleBody =
              isLong && !isExpanded
                ? `${ans.summary.slice(0, EXCERPT_FOLD_LEN)}……`
                : ans.summary;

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
                    {ans.voteUpCount ? (
                      <span className="js-vote-pill">
                        ▲ {ans.voteUpCount} 赞同
                      </span>
                    ) : null}
                    {isSpotlight && (
                      <span className="js-spotlight-pill">核心分歧点</span>
                    )}
                  </div>
                  <a
                    className="js-link"
                    href={ans.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    查看原回答 <span className="js-arrow">↗</span>
                  </a>
                </div>

                <div className="js-answer-text">
                  {visibleBody.split("\n").map((para, pIdx) => (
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

                {ans.commentSnippets && ans.commentSnippets.length > 0 && (
                  <div className="js-comment-box">
                    <span className="js-comment-kicker">精选评论</span>
                    <span>“{ans.commentSnippets[0]}”</span>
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
                    item={tryRecord}
                    loading={preparingTryUrl === ans.url}
                    submitting={submittingTryUrl === ans.url}
                    error={tryError}
                    onClose={() => setOpenTryUrl(null)}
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
                    onUpdateMyThought={focusThoughtEditor}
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
            <div>
              <h2>出山试试 · 带着现在的想法去试答</h2>
            </div>
          </div>

          {loadingChushan ? (
            <div className="js-try-loading">
              <img
                src="/kanshan/laptop.gif"
                alt="正在寻找新问题"
                className="js-kanshan-avatar-sm"
              />
              <span>正在从知乎筛选核心机制相通的新问题……</span>
            </div>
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
                        原问题 <span className="js-arrow">↗</span>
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
                    先去试一下核心分歧点 ↑
                  </button>
                )}
                <button
                  type="button"
                  className="js-btn js-btn-secondary"
                  onClick={() => focusThoughtEditor(null)}
                >
                  补充我的想法 ↑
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
  );
}

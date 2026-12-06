"use client";

import { useEffect, useRef, useState } from "react";
import {
  latestThoughtText,
  relationLabel,
  type AnswerableCandidate,
  type LeverExploration,
} from "../../src/domain/lever";
import InlineTryBox from "./InlineTryBox";

type Props = {
  exploration: LeverExploration;
  starterHints: string[];
  loadingAnswers: boolean;
  loadingMoreAnswers: boolean;
  savingThought: boolean;
  preparingTryUrl: string | null;
  submittingTryUrl: string | null;
  loadingChushan: boolean;
  error: string;
  onBack: () => void;
  onLoadMoreAnswers: () => Promise<void>;
  onSaveThought: (text: string) => Promise<void>;
  onPrepareTry: (answerUrl: string) => Promise<void>;
  onSubmitTryPredict: (answerUrl: string, selectedId: string) => Promise<void>;
  onSubmitTryRewrite: (answerUrl: string, rewriteText: string) => Promise<void>;
  onLoadChushan: () => Promise<void>;
  onOpenChallenge: (candidate: AnswerableCandidate) => void;
};

export default function QuestionStreamPage({
  exploration,
  starterHints,
  loadingAnswers,
  loadingMoreAnswers,
  savingThought,
  preparingTryUrl,
  submittingTryUrl,
  loadingChushan,
  error,
  onBack,
  onLoadMoreAnswers,
  onSaveThought,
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

  const thoughtCardRef = useRef<HTMLElement | null>(null);
  const thoughtInputRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync when switching exploration IDs & restore unsaved local draft
  useEffect(() => {
    const serverThought = latestThoughtText(exploration);
    setOptimisticThought(null);
    setOpenTryUrl(null);
    setShowRevisions(false);
    setTryError("");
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

  const displayedThought = optimisticThought ?? savedThought;
  const revisions = exploration.thoughtRevisions || [];
  const comparisons = exploration.answerComparisons || [];
  const inlineTries = exploration.inlineTries || [];
  const completedTryCount = inlineTries.filter((t) => Boolean(t.completedAt)).length;
  const canShowChushan = Boolean(displayedThought) || completedTryCount > 0;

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

  function focusThoughtEditor() {
    setDraft(displayedThought || "");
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

  async function handleToggleTry(answerUrl: string) {
    setTryError("");
    if (openTryUrl === answerUrl) {
      setOpenTryUrl(null);
      return;
    }
    setOpenTryUrl(answerUrl);
    const exists = inlineTries.some((t) => t.answerUrl === answerUrl);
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
              {exploration.relatedQuestionTitle || "查看讨论"} <span className="js-arrow">↗</span>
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
            {savingThought && (
              <span className="js-muted">正在与下方回答对照……</span>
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
            {!savedThought && starterHints.length > 0 && (
              <div className="js-hints-row" style={{ marginBottom: 10 }}>
                {starterHints.map((hint, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="js-hint-chip"
                    onClick={() => handleDraftChange(hint)}
                  >
                    {hint}
                  </button>
                ))}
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
              placeholder="看别人怎么说之前，先留一句你的想法？（也可以直接往下看回答）"
            />

            {error && <p className="js-error">{error}</p>}

            <div className="js-row" style={{ marginTop: 10 }}>
              <button
                type="submit"
                className="js-btn js-btn-primary"
                disabled={draft.trim().length < 2 || savingThought}
              >
                {savedThought ? "保存更新" : "记下想法，和回答对照"}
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

      {/* Authentic Zhihu Answer Stream */}
      <div className="js-stream-header">
        <h2 className="js-num">
          {exploration.questionUrl ? "知乎回答" : "相关知乎回答"}
          {exploration.zhihuAnswers.length > 0 &&
            ` · ${exploration.zhihuAnswers.length} 条`}
        </h2>
        <span className="js-muted">公开回答摘要，不等同于全文</span>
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
            const tryRecord = inlineTries.find((t) => t.answerUrl === ans.url) || null;
            const isOpen = openTryUrl === ans.url;
            const isTried = Boolean(tryRecord?.completedAt);

            return (
              <article key={ans.url} className="js-card js-answer-card">
                <div className="js-answer-top js-num">
                  <span>
                    {ans.authorName || `知乎回答 ${idx + 1}`}
                    {ans.voteUpCount ? ` · ${ans.voteUpCount} 赞同` : ""}
                  </span>
                  <a
                    className="js-link"
                    href={ans.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    查看原回答 <span className="js-arrow">↗</span>
                  </a>
                </div>

                <p className="js-answer-text">{ans.summary}</p>

                {/* Crisp 1-Line Comparison with User's Own Thought */}
                {cmp && (
                  <div className={`js-compare-strip is-${cmp.relation}`}>
                    <span className="js-compare-badge">
                      {relationLabel(cmp.relation)}
                    </span>
                    <span>{cmp.line}</span>
                  </div>
                )}

                <div className="js-answer-actions">
                  <button
                    type="button"
                    className={`js-btn ${isTried ? "js-btn-secondary" : "js-btn-soft"}`}
                    style={{ minHeight: 38, padding: "0 14px", fontSize: 14 }}
                    aria-expanded={isOpen}
                    onClick={() => void handleToggleTry(ans.url)}
                  >
                    {isOpen
                      ? "收起试一下"
                      : isTried
                        ? "已试过 · 回看结果"
                        : "进山试一下"}
                  </button>
                </div>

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
              {loadingMoreAnswers ? "正在加载更多回答……" : "加载更多知乎回答"}
            </button>
          )}
        </div>
      )}

      {/* Natural Bottom Graduation: 「出山试试 · 现在，轮到你回答了」 */}
      {canShowChushan && (
        <section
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
              <h2>出山试试 · 轮到你回答了</h2>
              <p>
                带着你刚才的想法，看看知乎上有没有另一道真实问题，现在的你已经能自己回答。
              </p>
            </div>
          </div>

          {loadingChushan ? (
            <div className="js-try-loading">
              <img
                src="/kanshan/laptop.gif"
                alt="正在寻找新问题"
                className="js-kanshan-avatar-sm"
              />
              <span>正在从知乎为你寻找适合独立回答的新问题……</span>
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
                      <p>
                        {done
                          ? "已完成独立试答"
                          : "不展示他人回答与提示，看看自己的理解能走多远"}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="js-btn js-btn-primary"
                      onClick={() => onOpenChallenge(cand)}
                    >
                      {done ? "查看我的试答 →" : "不看答案，自己试答 →"}
                    </button>
                  </div>
                );
              })}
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

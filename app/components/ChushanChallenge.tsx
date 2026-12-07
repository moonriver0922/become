"use client";

import { useEffect, useMemo, useState } from "react";
import {
  attemptVerdictLabel,
  type AnswerableCandidate,
  type ChushanRevealedEntry,
  type IndependentAttempt,
} from "../../src/domain/lever";
import {
  foldAtSentenceBoundary,
  formatReadableZhihuParagraphs,
  highlightVerbatimSpans,
} from "../../src/domain/thought-diff";
import {
  IconArrowLeft,
  IconArrowRight,
  IconComment,
  IconCopy,
  IconExternal,
  IconMountain,
  IconUpvote,
} from "./Icons";
import ThinkingSteps from "./ThinkingSteps";
import VoiceThoughtButton from "./VoiceThoughtButton";

type Props = {
  originQuestion: string;
  demonstratedInsight: string;
  candidate: AnswerableCandidate;
  existingAttempt: IndependentAttempt | null;
  revealedCommunity?: ChushanRevealedEntry | null;
  initialHintOpened?: boolean;
  voiceAvailable: boolean;
  busy: boolean;
  revealingCommunity: boolean;
  error: string;
  onBack: () => void;
  onHintOpened?: () => void;
  onSubmit: (userAnswer: string, assistedByHint: boolean) => Promise<void>;
  onRevealCommunity: () => Promise<void>;
  onContinueAsNewMountain: (seedThought?: string) => Promise<void>;
  onNotify?: (message: string) => void;
};

const REVIEW_STEPS = [
  "逐字对照你写下的原话",
  "检验核心判断是否站得住",
  "提炼还可再补的一层视角",
];

export default function ChushanChallenge({
  originQuestion,
  demonstratedInsight,
  candidate,
  existingAttempt,
  revealedCommunity = null,
  initialHintOpened = false,
  voiceAvailable,
  busy,
  revealingCommunity,
  error,
  onBack,
  onHintOpened,
  onSubmit,
  onRevealCommunity,
  onContinueAsNewMountain,
  onNotify,
}: Props) {
  const storageKey = `jinshan:attempt:${candidate.url}`;
  const [draft, setDraft] = useState(existingAttempt?.userAnswer || "");
  const [hintOpened, setHintOpened] = useState(
    Boolean(existingAttempt?.assistedByHint || initialHintOpened),
  );
  const [copied, setCopied] = useState(false);
  const [polishOpen, setPolishOpen] = useState(false);
  const [polishText, setPolishText] = useState(existingAttempt?.userAnswer || "");
  const [revealError, setRevealError] = useState("");
  const [continuing, setContinuing] = useState(false);
  const [expandedRevealUrls, setExpandedRevealUrls] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (initialHintOpened || existingAttempt?.assistedByHint) {
      setHintOpened(true);
    }
  }, [initialHintOpened, existingAttempt?.assistedByHint]);

  useEffect(() => {
    if (existingAttempt) {
      setDraft(existingAttempt.userAnswer);
      setPolishText(existingAttempt.userAnswer);
      return;
    }
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setDraft(saved);
    } catch {}
  }, [existingAttempt, storageKey]);

  const highlightedAnswerSpans = useMemo(() => {
    if (!existingAttempt) return [];
    return highlightVerbatimSpans(
      existingAttempt.userAnswer,
      existingAttempt.quotedUserText,
    );
  }, [existingAttempt]);

  function updateDraft(val: string) {
    setDraft(val);
    try {
      if (val.trim()) window.localStorage.setItem(storageKey, val);
      else window.localStorage.removeItem(storageKey);
    } catch {}
  }

  async function handleSubmit() {
    const clean = draft.trim();
    if (clean.length < 6 || busy) return;
    try {
      await onSubmit(clean, hintOpened);
      // Clear local draft ONLY after server confirms submission saved (zero essay loss on failure!)
      try {
        window.localStorage.removeItem(storageKey);
      } catch {}
    } catch {
      // Error banner is displayed by workspace; draft remains safely persisted in localStorage
    }
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify?.("已复制你的回答，可直接去知乎原帖发布");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function handleReveal() {
    setRevealError("");
    try {
      await onRevealCommunity();
    } catch (err) {
      setRevealError(
        err instanceof Error ? err.message : "暂时无法拉取原帖真实回答，请重试。",
      );
    }
  }

  async function handleContinueMountain() {
    if (continuing) return;
    setContinuing(true);
    try {
      const seedThought =
        (polishOpen && polishText.trim().length >= 6
          ? polishText.trim()
          : existingAttempt?.userAnswer?.trim()) || undefined;
      await onContinueAsNewMountain(seedThought);
    } finally {
      setContinuing(false);
    }
  }

  return (
    <div className="js-single-col">
      <div className="js-q-topbar">
        <button type="button" className="js-text-btn" onClick={onBack}>
          <IconArrowLeft size={14} />
          <span>回到刚才的问题</span>
        </button>
        <div className="js-row" style={{ gap: 12 }}>
          <a
            className="js-link"
            href={candidate.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>知乎原问题</span>
            <IconExternal size={13} />
          </a>
          <span className="js-badge">出山独立试答</span>
        </div>
      </div>

      <article className="js-card js-challenge-card">
        <h1 className="js-q-title">{candidate.title}</h1>

        {/* P0-3 / D-048: Collapsed by default; opening persists server-side via mark_hint_opened */}
        <details
          className="js-spoiler-toggle"
          onToggle={(e) => {
            if ((e.currentTarget as HTMLDetailsElement).open) {
              if (!hintOpened) {
                setHintOpened(true);
                onHintOpened?.();
              }
            }
          }}
        >
          <summary>
            {hintOpened ? "推荐缘由（已查看提示）" : "查看推荐缘由"}
          </summary>
          <div className="js-spoiler-body">
            <div>
              <strong>来源问题：</strong>
              {originQuestion}
            </div>
            <div>
              <strong>你刚才形成的一点理解：</strong>
              {demonstratedInsight}
            </div>
            <div>
              <strong>关联线索：</strong>
              {candidate.reason}
            </div>
          </div>
        </details>

        {!existingAttempt ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSubmit();
            }}
          >
            <textarea
              id="chushan-answer-input"
              className="js-textarea js-challenge-sheet"
              rows={7}
              value={draft}
              onChange={(e) => updateDraft(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  e.preventDefault();
                  void handleSubmit();
                }
              }}
              placeholder="先不看别人怎么说，试着用你自己的话回答这个问题……"
              disabled={busy}
              autoFocus
            />
            {busy && (
              <div style={{ marginTop: 12 }}>
                <ThinkingSteps
                  steps={REVIEW_STEPS}
                  avatarSrc="/kanshan/laptop.gif"
                  avatarAlt="正在审阅你的试答"
                  compact
                />
              </div>
            )}
            {error && <p className="js-error">{error}</p>}
            <div className="js-challenge-footer">
              <div className="js-row" style={{ gap: 10 }}>
                <button
                  type="submit"
                  className="js-btn js-btn-primary"
                  disabled={busy || draft.trim().length < 6}
                >
                  {busy ? "正在审阅……" : "提交试答"}
                </button>
                <span className="js-muted js-num" style={{ fontSize: 13 }}>
                  {draft.trim().length} 字
                  {draft.trim().length < 6 ? "（至少 6 字）" : ""}
                </span>
              </div>
              {voiceAvailable && (
                <VoiceThoughtButton
                  disabled={busy}
                  onTranscript={(text) => {
                    const next = draft.trim() ? `${draft.trim()} ${text}` : text;
                    updateDraft(next);
                  }}
                />
              )}
            </div>
          </form>
        ) : (
          <>
            {/* Original frozen independent attempt with inline verbatim quote highlights */}
            <div className="js-footprint-thought">
              <div
                className="js-row"
                style={{ justifyContent: "space-between", marginBottom: 6 }}
              >
                <span className="js-label" style={{ marginBottom: 0 }}>
                  {existingAttempt.assistedByHint
                    ? "你的查看提示后试答"
                    : "你的独立试答"}
                </span>
                {existingAttempt.quotedUserText.length > 0 && (
                  <span className="js-muted" style={{ fontSize: 12 }}>
                    蓝底为下方反馈逐字引用的原话
                  </span>
                )}
              </div>
              <p className="js-challenge-answer-render">
                {highlightedAnswerSpans.map((span, idx) =>
                  span.highlighted ? (
                    <mark key={idx} className="js-verbatim-mark">
                      {span.text}
                    </mark>
                  ) : (
                    <span key={idx}>{span.text}</span>
                  ),
                )}
              </p>
            </div>

            <div className="js-feedback-box">
              <div className="js-row" style={{ gap: 8 }}>
                <span className="js-badge js-badge-green">
                  {attemptVerdictLabel(existingAttempt.verdict)}
                </span>
                <span className="js-badge">
                  {existingAttempt.assistedByHint ? "查看提示后试答" : "独立试答"}
                </span>
              </div>
              <strong style={{ fontSize: 17 }}>
                {existingAttempt.feedbackHeadline}
              </strong>

              {existingAttempt.quotedUserText.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span className="js-label">引用自你的原话</span>
                  {existingAttempt.quotedUserText.map((q, idx) => (
                    <blockquote key={idx} className="js-quote-line">
                      “{q}”
                    </blockquote>
                  ))}
                </div>
              )}

              <div className="js-feedback-cols">
                <div>
                  <span className="js-label">站得住的地方</span>
                  <p>{existingAttempt.whatWorked}</p>
                </div>
                <div>
                  <span className="js-label">还可以再补一层</span>
                  <p>{existingAttempt.nextRefinement}</p>
                </div>
              </div>
            </div>

            {/* Optional user-owned polish drawer before copying to Zhihu (never alters frozen attempt) */}
            {polishOpen && (
              <div className="js-polish-drawer">
                <div className="js-row" style={{ justifyContent: "space-between" }}>
                  <span className="js-label" style={{ marginBottom: 0 }}>
                    按建议微调后复制到知乎（不改变上方原始试答记录）
                  </span>
                  <button
                    type="button"
                    className="js-text-btn"
                    style={{ fontSize: 12.5 }}
                    onClick={() => setPolishOpen(false)}
                  >
                    收起
                  </button>
                </div>
                <textarea
                  className="js-textarea"
                  rows={5}
                  value={polishText}
                  onChange={(e) => setPolishText(e.target.value)}
                />
              </div>
            )}

            <div
              className="js-row"
              style={{
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--js-border)",
                gap: 10,
              }}
            >
              <div className="js-row" style={{ gap: 8 }}>
                <button
                  type="button"
                  className="js-btn js-btn-secondary"
                  onClick={() =>
                    void handleCopy(
                      polishOpen ? polishText : existingAttempt.userAnswer,
                    )
                  }
                >
                  <IconCopy size={14} />
                  <span>{copied ? "已复制我的回答" : "复制我的回答"}</span>
                </button>
                {!polishOpen && (
                  <button
                    type="button"
                    className="js-text-btn"
                    onClick={() => {
                      setPolishText(existingAttempt.userAnswer);
                      setPolishOpen(true);
                    }}
                  >
                    微调后再复制
                  </button>
                )}
              </div>
              <a
                className="js-btn js-btn-primary"
                href={candidate.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>去知乎原帖参与讨论</span>
                <IconExternal size={14} />
              </a>
            </div>
          </>
        )}
      </article>

      {/* D-051 Climax: Post-Submission Spoiler-Gated Community Reveal & Infinite Mountain Chain */}
      {existingAttempt && (
        <section
          className="js-card js-reveal-section"
          aria-label="知乎原帖真实回答对照"
        >
          <div className="js-reveal-head">
            <div>
              <h2 className="js-reveal-title">
                已交卷 · 看看知乎原帖里大家怎么答
              </h2>
              <p className="js-muted" style={{ fontSize: 13.5, margin: "4px 0 0" }}>
                只在你独立提交试答后才解锁社区回答，方便对照你抓住了什么、还有哪层可延展。
              </p>
            </div>
            <div className="js-row" style={{ gap: 8 }}>
              {!revealedCommunity && (
                <button
                  type="button"
                  className="js-btn js-btn-soft"
                  disabled={revealingCommunity}
                  onClick={() => void handleReveal()}
                >
                  {revealingCommunity ? "正在拉取原帖回答……" : "揭晓知乎真实回答"}
                </button>
              )}
              <button
                type="button"
                className="js-btn js-btn-secondary"
                disabled={continuing}
                onClick={() => void handleContinueMountain()}
              >
                <IconMountain size={14} />
                <span>{continuing ? "正在开启……" : "顺着这题继续进山"}</span>
                <IconArrowRight size={14} />
              </button>
            </div>
          </div>

          {revealError && <p className="js-error">{revealError}</p>}

          {revealedCommunity && (
            <div className="js-reveal-list">
              {revealedCommunity.answers.length > 0 ? (
                revealedCommunity.answers.map((ans) => {
                  const foldedReveal = foldAtSentenceBoundary(ans.summary, 360);
                  const visibleRevealText =
                    foldedReveal.folded && !expandedRevealUrls[ans.url]
                      ? foldedReveal.preview
                      : foldedReveal.full;
                  return (
                  <article key={ans.url} className="js-reveal-item">
                    <div className="js-answer-top js-num">
                      <div className="js-answer-author-row">
                        <span className="js-answer-author">
                          {ans.authorName || "知乎答主"}
                        </span>
                        {ans.authorBadgeText && (
                          <span className="js-author-badge">
                            {ans.authorBadgeText}
                          </span>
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
                      </div>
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
                    <div className="js-reveal-body">
                      {formatReadableZhihuParagraphs(visibleRevealText).map((para, pIdx) => (
                        <p key={pIdx} className="js-answer-para">
                          {para}
                        </p>
                      ))}
                    </div>
                    {foldedReveal.folded && (
                      <button
                        type="button"
                        className="js-text-btn js-expand-btn"
                        onClick={() =>
                          setExpandedRevealUrls((prev) => ({
                            ...prev,
                            [ans.url]: !prev[ans.url],
                          }))
                        }
                      >
                        {expandedRevealUrls[ans.url]
                          ? "收起片段 ▴"
                          : "展开完整片段 ▾"}
                      </button>
                    )}
                    {ans.commentSnippets && ans.commentSnippets.length > 0 && (
                      <div className="js-comment-box">
                        <span className="js-comment-kicker">精选评论</span>
                        <span>“{ans.commentSnippets[0]}”</span>
                      </div>
                    )}
                  </article>
                  );
                })
              ) : (
                <p className="js-muted" style={{ margin: 0 }}>
                  {revealedCommunity.note || "当前暂未拉取到这道题的公开回答摘要，可直接点击右上角查看知乎原问题。"}
                </p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

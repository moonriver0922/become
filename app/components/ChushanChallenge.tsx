"use client";

import { useEffect, useState } from "react";
import {
  attemptVerdictLabel,
  type AnswerableCandidate,
  type IndependentAttempt,
} from "../../src/domain/lever";

type Props = {
  originQuestion: string;
  demonstratedInsight: string;
  candidate: AnswerableCandidate;
  existingAttempt: IndependentAttempt | null;
  initialHintOpened?: boolean;
  busy: boolean;
  error: string;
  onBack: () => void;
  onHintOpened?: () => void;
  onSubmit: (userAnswer: string, assistedByHint: boolean) => Promise<void>;
};

export default function ChushanChallenge({
  originQuestion,
  demonstratedInsight,
  candidate,
  existingAttempt,
  initialHintOpened = false,
  busy,
  error,
  onBack,
  onHintOpened,
  onSubmit,
}: Props) {
  const storageKey = `jinshan:attempt:${candidate.url}`;
  const [draft, setDraft] = useState(existingAttempt?.userAnswer || "");
  const [hintOpened, setHintOpened] = useState(
    Boolean(existingAttempt?.assistedByHint || initialHintOpened),
  );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialHintOpened || existingAttempt?.assistedByHint) {
      setHintOpened(true);
    }
  }, [initialHintOpened, existingAttempt?.assistedByHint]);

  // Restore local draft if not yet submitted
  useEffect(() => {
    if (existingAttempt) {
      setDraft(existingAttempt.userAnswer);
      return;
    }
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) setDraft(saved);
    } catch {}
  }, [existingAttempt, storageKey]);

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
    await onSubmit(clean, hintOpened);
    try {
      window.localStorage.removeItem(storageKey);
    } catch {}
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="js-single-col">
      <div className="js-q-topbar">
        <button type="button" className="js-text-btn" onClick={onBack}>
          ← 回到刚才的问题
        </button>
        <div className="js-row" style={{ gap: 12 }}>
          <a
            className="js-link"
            href={candidate.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            知乎原问题 <span className="js-arrow">↗</span>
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
                  {draft.trim().length} 字{draft.trim().length < 6 ? "（至少 6 字）" : ""}
                </span>
              </div>
            </div>
          </form>
        ) : (
          <>
            <div className="js-footprint-thought">
              <span className="js-label" style={{ marginBottom: 6 }}>
                {existingAttempt.assistedByHint ? "你的查看提示后试答" : "你的独立试答"}
              </span>
              {existingAttempt.userAnswer}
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

            <div
              className="js-row"
              style={{
                justifyContent: "space-between",
                paddingTop: 12,
                borderTop: "1px solid var(--js-border)",
              }}
            >
              <button
                type="button"
                className="js-btn js-btn-secondary"
                onClick={() => void handleCopy(existingAttempt.userAnswer)}
              >
                {copied ? "已复制我的回答" : "复制我的回答"}
              </button>
              <a
                className="js-btn js-btn-primary"
                href={candidate.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                去知乎原帖参与讨论 <span className="js-arrow">↗</span>
              </a>
            </div>
          </>
        )}
      </article>
    </div>
  );
}

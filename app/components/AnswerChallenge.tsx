"use client";

import { useState } from "react";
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
  busy: boolean;
  error: string;
  onBack: () => void;
  onSubmit: (userAnswer: string) => Promise<void>;
};

export default function AnswerChallenge({
  originQuestion,
  demonstratedInsight,
  candidate,
  existingAttempt,
  busy,
  error,
  onBack,
  onSubmit,
}: Props) {
  const [draft, setDraft] = useState(existingAttempt?.userAnswer || "");
  const [copied, setCopied] = useState(false);

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="lv-shell lv-challenge-shell">
      <div className="lv-topbar-row">
        <button type="button" className="lv-text-btn" onClick={onBack}>
          ← 回到刚才的探索
        </button>
        <span className="lv-subtle-tag">独立试答空间 · 已隐藏他人回答与提示</span>
      </div>

      <section className="lv-insight-ribbon" aria-label="你刚才形成的理解">
        <span className="lv-eyebrow">你刚才从「{originQuestion}」形成的理解</span>
        <p>{demonstratedInsight}</p>
      </section>

      <article className="lv-card lv-challenge-card">
        <span className="lv-eyebrow lv-eyebrow-accent">现在，轮到你回答了</span>
        <h1 className="lv-question-title">{candidate.title}</h1>
        <p className="lv-muted-note">{candidate.reason}</p>

        {!existingAttempt ? (
          <form
            className="lv-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (!draft.trim() || busy) return;
              await onSubmit(draft.trim());
            }}
          >
            <label className="lv-field-label" htmlFor="independent-answer-input">
              先不看别人的答案，试着用你自己的理解回答这个问题
            </label>
            <textarea
              id="independent-answer-input"
              className="lv-textarea"
              rows={6}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="不必追求完整标准，写出你现在能想到的关键逻辑、前提或判断……"
              disabled={busy}
            />
            {error && <p className="lv-error">{error}</p>}
            <div className="lv-actions-row">
              <button
                type="submit"
                className="lv-btn lv-btn-primary"
                disabled={busy || draft.trim().length < 6}
              >
                {busy ? "正在审阅你的回答……" : "提交我的试答"}
              </button>
              <span className="lv-inline-hint">
                你的回答仅保存在本地，不会自动发布到知乎。
              </span>
            </div>
          </form>
        ) : (
          <div className="lv-attempt-result">
            <div className="lv-user-answer-box">
              <span className="lv-small-label">你的独立回答</span>
              <p className="lv-user-prose">{existingAttempt.userAnswer}</p>
            </div>

            <div className="lv-feedback-panel">
              <div className="lv-feedback-head">
                <span className={`lv-pill lv-pill-${existingAttempt.verdict}`}>
                  {attemptVerdictLabel(existingAttempt.verdict)}
                </span>
                <h2>{existingAttempt.feedbackHeadline}</h2>
              </div>

              {existingAttempt.quotedUserText.length > 0 && (
                <div className="lv-quotes-box">
                  <span className="lv-small-label">引用自你的原话</span>
                  {existingAttempt.quotedUserText.map((q, i) => (
                    <blockquote key={i} className="lv-quote">
                      “{q}”
                    </blockquote>
                  ))}
                </div>
              )}

              <div className="lv-feedback-grid">
                <div>
                  <span className="lv-small-label">站得住的地方</span>
                  <p>{existingAttempt.whatWorked}</p>
                </div>
                <div>
                  <span className="lv-small-label">还可以再打磨的一处</span>
                  <p>{existingAttempt.nextRefinement}</p>
                </div>
              </div>
            </div>

            <div className="lv-zhihu-exit-bar">
              <div>
                <strong>愿意把这份思考带回知乎吗？</strong>
                <p className="lv-muted-note">
                  这是你自己写下的理解。你可以复制文字，自愿前往原帖看看别人的讨论或写下回答。
                </p>
              </div>
              <div className="lv-actions-row">
                <button
                  type="button"
                  className="lv-btn lv-btn-secondary"
                  onClick={() => handleCopy(existingAttempt.userAnswer)}
                >
                  {copied ? "已复制我的回答" : "复制我的回答"}
                </button>
                <a
                  className="lv-btn lv-btn-primary"
                  href={candidate.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  去知乎原帖参与讨论 ↗
                </a>
              </div>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}

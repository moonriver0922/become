"use client";

import { useState } from "react";
import type { InlineTryRecord } from "../../src/domain/lever";

type Props = {
  item: InlineTryRecord | null;
  loading: boolean;
  submitting: boolean;
  error: string;
  onClose: () => void;
  onSubmitPredict: (selectedId: string) => Promise<void>;
  onSubmitRewrite: (rewriteText: string) => Promise<void>;
  onUpdateMyThought: () => void;
};

export default function InlineTryBox({
  item,
  loading,
  submitting,
  error,
  onClose,
  onSubmitPredict,
  onSubmitRewrite,
  onUpdateMyThought,
}: Props) {
  const [pickedId, setPickedId] = useState<string | null>(
    item?.userSelectedId || null,
  );
  const [rewrite, setRewrite] = useState(item?.userRewrite || "");

  if (loading && !item) {
    return (
      <div className="js-try-box" aria-live="polite">
        <div className="js-try-loading">
          <img
            src="/kanshan/laptop.gif"
            alt="刘看山正在准备"
            className="js-kanshan-avatar-sm"
          />
          <span>正在结合这条回答准备一个小验证……</span>
        </div>
      </div>
    );
  }

  if (!item) return null;

  const isDone = Boolean(item.completedAt);

  return (
    <div className="js-try-box" aria-live="polite">
      <div className="js-try-head">
        <span className="js-try-tag">进山试一下</span>
        <button type="button" className="js-text-btn" onClick={onClose}>
          收起
        </button>
      </div>

      <p className="js-try-prompt">{item.prompt}</p>

      {/* P0-1 Predict-Before-Reveal Mode */}
      {item.mode === "predict_verify" && item.options && (
        <>
          <div className="js-try-options" role="radiogroup" aria-label="选出你的预测">
            {item.options.map((opt) => {
              const active = (isDone ? item.userSelectedId : pickedId) === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={isDone || submitting}
                  className={`js-try-option ${active ? "is-selected" : ""}`}
                  onClick={() => setPickedId(opt.id)}
                >
                  <span className="js-radio" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {!isDone && (
            <div className="js-row">
              <button
                type="button"
                className="js-btn js-btn-primary"
                disabled={!pickedId || submitting}
                onClick={() => pickedId && void onSubmitPredict(pickedId)}
              >
                {submitting ? "正在对照……" : "看看结果"}
              </button>
            </div>
          )}
        </>
      )}

      {/* P0-1 Quick-Rewrite-Before-Feedback Mode */}
      {item.mode === "quick_rewrite" && (
        <>
          {item.originalSnippet && (
            <div className="js-try-snippet">{item.originalSnippet}</div>
          )}
          {!isDone ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (rewrite.trim().length < 4 || submitting) return;
                void onSubmitRewrite(rewrite.trim());
              }}
            >
              <textarea
                className="js-textarea"
                rows={2}
                value={rewrite}
                onChange={(e) => setRewrite(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    e.preventDefault();
                    if (rewrite.trim().length >= 4 && !submitting) {
                      void onSubmitRewrite(rewrite.trim());
                    }
                  }
                }}
                placeholder={item.placeholder || "按你的方式改写一句……"}
                disabled={submitting}
              />
              <div className="js-row" style={{ marginTop: 10 }}>
                <button
                  type="submit"
                  className="js-btn js-btn-primary"
                  disabled={rewrite.trim().length < 4 || submitting}
                >
                  {submitting ? "正在对照……" : "对照一下"}
                </button>
              </div>
            </form>
          ) : (
            item.userRewrite && (
              <div className="js-try-snippet">
                <span className="js-label" style={{ marginBottom: 4 }}>
                  你的改写
                </span>
                {item.userRewrite}
              </div>
            )
          )}
        </>
      )}

      {error && <p className="js-error">{error}</p>}

      {/* Outcome revealed ONLY AFTER user commits prediction or rewrite */}
      {isDone && item.revealedOutcome && (
        <div className="js-try-reveal">
          <strong>{item.revealedOutcome}</strong>
          <p>{item.revealedExplanation}</p>
          {item.boundaryNote && <p className="js-muted">{item.boundaryNote}</p>}
          <div className="js-row" style={{ marginTop: 8 }}>
            <button
              type="button"
              className="js-btn js-btn-soft"
              onClick={onUpdateMyThought}
            >
              顺手更新我的想法 ↑
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

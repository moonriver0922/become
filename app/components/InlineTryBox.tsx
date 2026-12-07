"use client";

import { useEffect, useState } from "react";
import type {
  DiscrepancyFollowupTurn,
  InlineTryRecord,
} from "../../src/domain/lever";
import DiscrepancyFollowupBox from "./DiscrepancyFollowupBox";
import ThinkingSteps from "./ThinkingSteps";

type Props = {
  item: InlineTryRecord | null;
  loading: boolean;
  submitting: boolean;
  error: string;
  followupTurns?: DiscrepancyFollowupTurn[];
  followupBusy?: boolean;
  followupError?: string;
  followupPrefill?: { text: string; seq: number } | null;
  enableShortcuts?: boolean;
  onClose: () => void;
  onRetryPrepare?: () => void;
  onSubmitPredict: (selectedId: string) => Promise<void>;
  onSubmitRewrite: (rewriteText: string) => Promise<void>;
  onAskFollowup?: (question: string) => Promise<void>;
  onUpdateMyThought: (reflectionCue?: string | null) => void;
};

const TRY_PREP_STEPS = [
  "提取你的原前提与答主的新条件",
  "构造 15 秒条件推演卡片",
];

function stanceMeta(stance?: "hold" | "qualify" | "flip" | "unsure"): {
  tag: string;
  tone: string;
} | null {
  switch (stance) {
    case "hold":
      return { tag: "原判断成立", tone: "is-hold" };
    case "qualify":
      return { tag: "需补前提", tone: "is-qualify" };
    case "flip":
      return { tag: "结论会反转", tone: "is-flip" };
    case "unsure":
      return { tag: "先保留", tone: "is-unsure" };
    default:
      return null;
  }
}

function pulseHaptic() {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }
  } catch {}
}

export default function InlineTryBox({
  item,
  loading,
  submitting,
  error,
  followupTurns = [],
  followupBusy = false,
  followupError = "",
  followupPrefill = null,
  enableShortcuts = true,
  onClose,
  onRetryPrepare,
  onSubmitPredict,
  onSubmitRewrite,
  onAskFollowup,
  onUpdateMyThought,
}: Props) {
  const [pickedId, setPickedId] = useState<string | null>(
    item?.userSelectedId || null,
  );
  const [rewrite, setRewrite] = useState(item?.userRewrite || "");

  const isDone = Boolean(item?.completedAt);

  // D-053 Leap 2: Keyboard shortcuts 1/2/3 to pick option & Enter to commit when not typing
  useEffect(() => {
    if (
      !enableShortcuts ||
      !item ||
      item.mode !== "predict_verify" ||
      !item.options ||
      isDone ||
      submitting
    ) {
      return;
    }
    const opts = item.options;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }
      if (e.key === "1" || e.key === "2" || e.key === "3") {
        const idx = Number(e.key) - 1;
        if (opts[idx]) {
          e.preventDefault();
          setPickedId(opts[idx].id);
        }
      } else if (e.key === "Enter" && pickedId) {
        e.preventDefault();
        pulseHaptic();
        void onSubmitPredict(pickedId);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [enableShortcuts, item, isDone, submitting, pickedId, onSubmitPredict]);

  if (loading && !item) {
    return (
      <div className="js-try-box" aria-live="polite">
        <ThinkingSteps
          steps={TRY_PREP_STEPS}
          avatarSrc="/kanshan/laptop.gif"
          avatarAlt="刘看山正在准备"
          compact
        />
      </div>
    );
  }

  if (!item) {
    if (!error) return null;
    return (
      <div className="js-try-box" role="alert" aria-live="polite">
        <div className="js-try-head">
          <span className="js-try-tag">进山试一下</span>
          <button type="button" className="js-text-btn" onClick={onClose}>
            收起
          </button>
        </div>
        <p className="js-error" style={{ margin: "2px 0 8px" }}>
          {error}
        </p>
        {onRetryPrepare && (
          <div className="js-row">
            <button
              type="button"
              className="js-btn js-btn-soft"
              style={{ minHeight: 34, padding: "0 14px", fontSize: 13.5 }}
              onClick={onRetryPrepare}
            >
              重新生成推演卡片
            </button>
          </div>
        )}
      </div>
    );
  }

  const counterfactualEntries =
    isDone &&
    item.mode === "predict_verify" &&
    item.options &&
    item.postCommitReveals
      ? item.options
          .filter(
            (opt) =>
              opt.id !== item.userSelectedId &&
              Boolean(item.postCommitReveals?.[opt.id]),
          )
          .map((opt) => ({
            option: opt,
            reveal: item.postCommitReveals![opt.id],
          }))
      : [];

  return (
    <div className="js-try-box" aria-live="polite">
      <div className="js-try-head">
        <div className="js-row" style={{ gap: 8 }}>
          <span className="js-try-tag">进山试一下</span>
          {item.sourceAngleTag && (
            <span className="js-try-angle">{item.sourceAngleTag}</span>
          )}
        </div>
        <button type="button" className="js-text-btn" onClick={onClose}>
          收起
        </button>
      </div>

      {/* Visual Premise × Condition Stress-Test Strip */}
      {item.mode === "predict_verify" &&
        item.userPremise &&
        item.shiftCondition && (
          <div className="js-tension-bar" aria-label="条件变量对照">
            <div className="js-tension-cell">
              <span className="js-tension-kicker">你的原前提</span>
              <span className="js-tension-val">{item.userPremise}</span>
            </div>
            <span className="js-tension-x" aria-hidden="true">
              ×
            </span>
            <div className="js-tension-cell is-shift">
              <span className="js-tension-kicker">答主抛出的新条件</span>
              <span className="js-tension-val">{item.shiftCondition}</span>
            </div>
          </div>
        )}

      {item.mode === "quick_rewrite" && item.focusGap && (
        <div className="js-focus-gap-bar">
          <span className="js-tension-kicker">本句易漏前提</span>
          <span>{item.focusGap}</span>
        </div>
      )}

      <p className="js-try-prompt">{item.prompt}</p>

      {/* P0-1 Predict-Before-Reveal Mode with Tactile Stance Cards */}
      {item.mode === "predict_verify" && item.options && (
        <>
          <div className="js-try-options" role="radiogroup" aria-label="选出你的预判">
            {item.options.map((opt, idx) => {
              const active = (isDone ? item.userSelectedId : pickedId) === opt.id;
              const meta = stanceMeta(opt.stance);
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
                  <span className="js-try-option-body">
                    <span className="js-try-option-label">{opt.label}</span>
                    {meta && (
                      <span className={`js-stance-chip ${meta.tone}`}>
                        {meta.tag}
                      </span>
                    )}
                    {!isDone && (
                      <kbd className="js-kbd-mini" aria-hidden="true">
                        {idx + 1}
                      </kbd>
                    )}
                  </span>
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
                onClick={() => {
                  if (!pickedId) return;
                  pulseHaptic();
                  void onSubmitPredict(pickedId);
                }}
              >
                {submitting ? "正在推演……" : "锁定判断，看推演结果"}
              </button>
              <span className="js-muted" style={{ fontSize: 12.5 }}>
                先做预判，再看条件变化会带来什么
              </span>
            </div>
          )}
        </>
      )}

      {/* P0-1 Quick-Rewrite-Before-Feedback Mode */}
      {item.mode === "quick_rewrite" && (
        <>
          {item.originalSnippet && (
            <div className="js-try-snippet">
              <span className="js-label" style={{ marginBottom: 4 }}>
                原句片段
              </span>
              {item.originalSnippet}
            </div>
          )}
          {!isDone ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (rewrite.trim().length < 4 || submitting) return;
                pulseHaptic();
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
                      pulseHaptic();
                      void onSubmitRewrite(rewrite.trim());
                    }
                  }
                }}
                placeholder={item.placeholder || "按你的方式补全或改写一句……"}
                disabled={submitting}
              />
              <div className="js-row" style={{ marginTop: 10 }}>
                <button
                  type="submit"
                  className="js-btn js-btn-primary"
                  disabled={rewrite.trim().length < 4 || submitting}
                >
                  {submitting ? "正在对照……" : "提交改写，看看变化"}
                </button>
              </div>
            </form>
          ) : (
            item.userRewrite && (
              <div className="js-try-snippet is-after">
                <span className="js-label" style={{ marginBottom: 4 }}>
                  你的补全与改写
                </span>
                {item.userRewrite}
              </div>
            )
          )}
        </>
      )}

      {error && <p className="js-error">{error}</p>}

      {/* D-046 Zero AI Ghostwriting + D-051 Bounded Socratic Follow-up */}
      {isDone && item.revealedOutcome && (
        <div className="js-try-reveal">
          <strong>{item.revealedOutcome}</strong>
          <p>{item.revealedExplanation}</p>
          {item.boundaryNote && <p className="js-muted">{item.boundaryNote}</p>}
          {item.revealedReflectionPrompt && (
            <p className="js-reflection-prompt">
              <span className="js-reflection-kicker">留给你的反问</span>
              {item.revealedReflectionPrompt}
            </p>
          )}
          <div className="js-row" style={{ marginTop: 8, gap: 10 }}>
            <button
              type="button"
              className="js-btn js-btn-soft"
              onClick={() =>
                onUpdateMyThought(item.revealedReflectionPrompt || null)
              }
            >
              去修改我的想法
            </button>
            <span className="js-muted" style={{ fontSize: 12.5 }}>
              不会替你代写，保留你自己的原话
            </span>
          </div>

          {/* D-053 Leap 2: Zero-Cost Post-Commit Counterfactual Explorer (100% P0-1 gated!) */}
          {counterfactualEntries.length > 0 && (
            <details className="js-counterfactual-drawer">
              <summary className="js-counterfactual-summary">
                对比看看：如果刚才选了另外 {counterfactualEntries.length} 个判断会怎样？
              </summary>
              <div className="js-counterfactual-list">
                {counterfactualEntries.map(({ option, reveal }) => {
                  const meta = stanceMeta(option.stance);
                  return (
                    <div key={option.id} className="js-counterfactual-item">
                      <div className="js-counterfactual-item-head">
                        <span className="js-counterfactual-opt">{option.label}</span>
                        {meta && (
                          <span className={`js-stance-chip ${meta.tone}`}>
                            {meta.tag}
                          </span>
                        )}
                      </div>
                      <strong className="js-counterfactual-outcome">
                        {reveal.outcome}
                      </strong>
                      <p className="js-counterfactual-exp">{reveal.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </details>
          )}

          {onAskFollowup && (
            <DiscrepancyFollowupBox
              turns={followupTurns}
              busy={followupBusy}
              error={followupError}
              angleTag={item.sourceAngleTag}
              prefillRequest={followupPrefill}
              onAsk={onAskFollowup}
              onOpenThoughtEditor={onUpdateMyThought}
            />
          )}
        </div>
      )}
    </div>
  );
}

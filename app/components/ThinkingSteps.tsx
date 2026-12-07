"use client";

import { useEffect, useState } from "react";

type Props = {
  steps: string[];
  avatarSrc?: string;
  avatarAlt?: string;
  intervalMs?: number;
  compact?: boolean;
  /** Live real-time status line (e.g. SSE stream progress) overriding static timer step */
  activeLabel?: string | null;
  /** Optional cancel button handler (e.g. abort live streaming comparison) */
  onCancel?: () => void;
  cancelLabel?: string;
};

/**
 * Calm, transparent stepped progress indicator shown during real LLM/Zhihu
 * processing so wait states communicate real progress without anxiety.
 */
export default function ThinkingSteps({
  steps,
  avatarSrc,
  avatarAlt = "刘看山正在整理",
  intervalMs = 3600,
  compact = false,
  activeLabel = null,
  onCancel,
  cancelLabel = "停止等待",
}: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setStepIndex(0);
    setElapsedSec(0);
    const clock = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    const stepTimer =
      steps.length > 1
        ? setInterval(() => {
            setStepIndex((cur) => (cur < steps.length - 1 ? cur + 1 : cur));
          }, intervalMs)
        : null;
    return () => {
      clearInterval(clock);
      if (stepTimer) clearInterval(stepTimer);
    };
  }, [steps, intervalMs]);

  return (
    <div
      className={`js-thinking-steps ${compact ? "is-compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      {avatarSrc && (
        <img
          src={avatarSrc}
          alt={avatarAlt}
          className={compact ? "js-kanshan-avatar-xs" : "js-kanshan-avatar-sm"}
        />
      )}
      <div className="js-thinking-body">
        <div className="js-thinking-active">
          <span className="js-thinking-pulse" aria-hidden="true" />
          <strong>{activeLabel || steps[stepIndex] || steps[0]}</strong>
          {elapsedSec >= 2 && (
            <span className="js-thinking-elapsed js-num">
              已思考 {elapsedSec}s
            </span>
          )}
          {onCancel && (
            <button
              type="button"
              className="js-text-btn js-cancel-stream-btn"
              onClick={onCancel}
            >
              {cancelLabel}
            </button>
          )}
        </div>
        {steps.length > 1 && (
          <div className="js-thinking-track" aria-hidden="true">
            {steps.map((label, idx) => (
              <span
                key={label}
                className={`js-thinking-chip ${
                  idx < stepIndex
                    ? "is-done"
                    : idx === stepIndex
                      ? "is-current"
                      : ""
                }`}
              >
                {label}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

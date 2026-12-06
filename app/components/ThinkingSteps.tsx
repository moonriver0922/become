"use client";

import { useEffect, useState } from "react";

type Props = {
  steps: string[];
  avatarSrc?: string;
  avatarAlt?: string;
  intervalMs?: number;
  compact?: boolean;
};

/**
 * Calm, transparent stepped progress indicator shown during real LLM/Zhihu
 * processing so wait states communicate real progress without anxiety.
 */
export default function ThinkingSteps({
  steps,
  avatarSrc,
  avatarAlt = "刘看山正在整理",
  intervalMs = 2400,
  compact = false,
}: Props) {
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    setStepIndex(0);
    if (steps.length <= 1) return;
    const timer = setInterval(() => {
      setStepIndex((cur) => (cur < steps.length - 1 ? cur + 1 : cur));
    }, intervalMs);
    return () => clearInterval(timer);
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
          <strong>{steps[stepIndex] || steps[0]}</strong>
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

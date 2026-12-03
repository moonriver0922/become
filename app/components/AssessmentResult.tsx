"use client";
import type { QuantizedFeedback } from "../../src/domain/assessment-feedback";
import HighlightedText from "./HighlightedText";

export default function AssessmentResult({
  quantized,
  eligible,
  recognized = false,
  nextAction,
}: {
  quantized: QuantizedFeedback;
  eligible: boolean;
  recognized?: boolean;
  nextAction?: string;
  expression?: string;
}) {
  const statusBadge = eligible
    ? "已通过检验"
    : recognized
      ? "已辨识"
      : quantized.tierLabel;
  return (
    <div className="quantized-result">
      <div className={"score-hero tier-" + quantized.tier} role="status">
        <div
          className="score-dial score-ratio-dial"
          aria-label={`核心要点 ${quantized.metCount} / ${quantized.totalCount}`}
        >
          <span className="score-number">
            {quantized.metCount}/{quantized.totalCount}
          </span>
          <span className="score-unit">要点</span>
        </div>
        <div className="score-summary">
          <div className="score-tags">
            <span
              className={
                "tier-badge " +
                (eligible
                  ? "tier-mastered"
                  : recognized
                    ? "tier-recognized"
                    : "tier-" + quantized.tier)
              }
            >
              {statusBadge}
            </span>
          </div>
          <h2>{quantized.headline}</h2>
          <p>{quantized.summaryCopy}</p>
        </div>
      </div>

      <div className="diff-grid">
        <div className="diff-col diff-good">
          <div className="diff-col-head">
            <span className="diff-dot good">✓</span>
            <strong>到位的地方（{quantized.strengths.length}）</strong>
          </div>
          {quantized.strengths.length === 0 ? (
            <p className="diff-empty">这次还没踩中关键点，先看右侧缺口。</p>
          ) : (
            <ul className="diff-list">
              {quantized.strengths.map((c) => (
                <li key={c.id} className="diff-item good">
                  <div className="diff-title">
                    <HighlightedText text={c.description} />
                  </div>
                  {c.quote && (
                    <blockquote className="diff-quote">
                      原话：「{c.quote}」
                    </blockquote>
                  )}
                  <p className="diff-note">
                    <HighlightedText text={c.feedback} />
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="diff-col diff-gap">
          <div className="diff-col-head">
            <span className="diff-dot gap">!</span>
            <strong>漏掉或偏了的地方（{quantized.gaps.length}）</strong>
          </div>
          {quantized.gaps.length === 0 ? (
            <p className="diff-empty">关键要点都站住了。</p>
          ) : (
            <ul className="diff-list">
              {quantized.gaps.map((c) => (
                <li key={c.id} className="diff-item gap">
                  <div className="diff-title">
                    <HighlightedText text={c.description} />
                  </div>
                  <p className="diff-note">
                    <HighlightedText text={c.feedback} />
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {nextAction && (
        <div className="result-next-tip">
          <p>
            <HighlightedText text={nextAction} />
          </p>
        </div>
      )}
    </div>
  );
}

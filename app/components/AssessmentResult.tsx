"use client";
import type { QuantizedFeedback } from "../../src/domain/assessment-feedback";
import HighlightedText from "./HighlightedText";

export default function AssessmentResult({
  quantized,
  eligible,
  recognized = false,
  nextAction,
  expression,
}: {
  quantized: QuantizedFeedback;
  eligible: boolean;
  recognized?: boolean;
  nextAction?: string;
  expression?: string;
}) {
  return (
    <div className="quantized-result">
      <div className={"score-hero tier-" + quantized.tier} role="status">
        <div className="score-dial" aria-label={`本次完成度 ${quantized.score}%`}>
          <span className="score-number">{quantized.score}</span>
          <span className="score-unit">%</span>
        </div>
        <div className="score-summary">
          <div className="score-tags">
            <span className={"tier-badge tier-" + quantized.tier}>
              {quantized.tierLabel}
            </span>
            <span className="score-ratio">
              核心要点 {quantized.metCount} / {quantized.totalCount}
            </span>
            {eligible ? (
              <span className="tier-badge tier-mastered">
                已通过检验 · 计入 Lv 晋升与回访
              </span>
            ) : recognized ? (
              <span className="tier-badge tier-recognized">
                已辨识 · 补写原话可升级为「已通过检验」
              </span>
            ) : null}
          </div>
          <h2>{quantized.headline}</h2>
          <p>{quantized.summaryCopy}</p>
          <div className="score-bar" aria-hidden="true">
            <span style={{ width: `${quantized.score}%` }} />
          </div>
        </div>
      </div>

      <div className="diff-grid">
        <div className="diff-col diff-good">
          <div className="diff-col-head">
            <span className="diff-dot good">✓</span>
            <strong>回答到位的地方（{quantized.strengths.length}）</strong>
          </div>
          {quantized.strengths.length === 0 ? (
            <p className="diff-empty">
              这次还没踩中关键得分点，先看右侧标出的核心偏差。
            </p>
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
            <p className="diff-empty">
              关键维度全部过关，没有明显漏洞。
            </p>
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

      {(nextAction || expression) && (
        <div className="result-next-tip">
          {nextAction && (
            <p>
              <strong>下一步：</strong>
              <HighlightedText text={nextAction} />
            </p>
          )}
          {expression && (
            <p className="expression-tip">
              <strong>表达参考：</strong>
              <HighlightedText text={expression} />
            </p>
          )}
        </div>
      )}
    </div>
  );
}

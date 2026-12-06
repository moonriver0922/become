"use client";

import { useEffect, useState } from "react";
import {
  growthKindLabel,
  type AnswerableCandidate,
  type LeverExploration,
  type LeverStarter,
} from "../../src/domain/lever";

type Props = {
  exploration: LeverExploration;
  starterHints: string[];
  busyAction: string | null;
  error: string;
  onBack: () => void;
  onSubmitBefore: (beforeText: string, beforeUnsure: boolean) => Promise<void>;
  onSubmitAfter: (payload: {
    actionSelectedId: string | null;
    actionExploredIds: string[];
    actionNote: string;
    afterText: string;
  }) => Promise<void>;
  onLoadAnswerable: () => Promise<void>;
  onOpenChallenge: (candidate: AnswerableCandidate) => void;
  onAskFollowUp: (question: string) => Promise<void>;
  starters?: LeverStarter[];
};

export default function PracticeCanvas({
  exploration,
  starterHints,
  busyAction,
  error,
  onBack,
  onSubmitBefore,
  onSubmitAfter,
  onLoadAnswerable,
  onOpenChallenge,
  onAskFollowUp,
}: Props) {
  const [beforeDraft, setBeforeDraft] = useState(exploration.beforeText || "");
  const [selectedId, setSelectedId] = useState<string | null>(
    exploration.actionSelectedId,
  );
  const [exploredIds, setExploredIds] = useState<string[]>(
    exploration.actionExploredIds || [],
  );
  const [actionNote, setActionNote] = useState(exploration.actionNote || "");
  const [afterDraft, setAfterDraft] = useState(exploration.afterText || "");
  const [followUpDraft, setFollowUpDraft] = useState("");
  const [copiedAfter, setCopiedAfter] = useState(false);

  // Synchronize local form state cleanly when switching explorations
  useEffect(() => {
    setBeforeDraft(exploration.beforeText || "");
    setSelectedId(exploration.actionSelectedId);
    setExploredIds(exploration.actionExploredIds || []);
    setActionNote(exploration.actionNote || "");
    setAfterDraft(exploration.afterText || "");
    setFollowUpDraft("");
  }, [exploration.id, exploration.stage, exploration.actionSelectedId]);

  const practice = exploration.prepared?.practice || null;
  const review = exploration.review;
  const isBusy = Boolean(busyAction);

  function handleSelectCondition(condId: string) {
    setSelectedId(condId);
    setExploredIds((prev) => (prev.includes(condId) ? prev : [...prev, condId]));
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedAfter(true);
      setTimeout(() => setCopiedAfter(false), 2000);
    } catch {
      setCopiedAfter(false);
    }
  }

  const activeCondition =
    practice?.mode === "condition_compare"
      ? practice.conditions.find((c) => c.id === selectedId) ||
        practice.conditions[0]
      : null;

  return (
    <div className="lv-shell lv-practice-shell">
      <div className="lv-topbar-row">
        <button type="button" className="lv-text-btn" onClick={onBack}>
          ← 返回首页
        </button>
        <div className="lv-topbar-meta">
          {exploration.domainHint && (
            <span className="lv-subtle-tag">{exploration.domainHint}</span>
          )}
          {exploration.questionUrl && (
            <a
              className="lv-ext-link"
              href={exploration.questionUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              查看知乎原帖 ↗
            </a>
          )}
        </div>
      </div>

      <header className="lv-question-header">
        <span className="lv-eyebrow">
          {exploration.questionUrl ? "知乎真实问题" : "你提出的问题"}
        </span>
        <h1 className="lv-question-title">{exploration.questionTitle}</h1>
      </header>

      {/* BLOCK 1: BEFORE */}
      {exploration.stage === "before" ? (
        <section className="lv-card lv-stage-card" aria-label="你的初始判断">
          <div className="lv-stage-label">Before · 你怎么看？</div>
          <p className="lv-stage-lead">
            在看别人的观点之前，先凭直觉写一句你现在的想法。不必准确，有想法或不确定都可以直接开始。
          </p>

          {starterHints.length > 0 && (
            <div className="lv-hint-chips" aria-label="常见初始直觉参考">
              {starterHints.map((hint, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="lv-chip"
                  disabled={isBusy}
                  onClick={() => setBeforeDraft(hint)}
                >
                  {hint}
                </button>
              ))}
            </div>
          )}

          <form
            className="lv-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (isBusy || !beforeDraft.trim()) return;
              await onSubmitBefore(beforeDraft.trim(), false);
            }}
          >
            <textarea
              id="before-judgment-input"
              className="lv-textarea"
              rows={3}
              value={beforeDraft}
              onChange={(e) => setBeforeDraft(e.target.value)}
              placeholder="比如：我直觉觉得……因为……"
              disabled={isBusy}
            />
            {error && <p className="lv-error">{error}</p>}
            <div className="lv-actions-row">
              <button
                type="submit"
                className="lv-btn lv-btn-primary"
                disabled={isBusy || !beforeDraft.trim()}
              >
                {busyAction === "submit_before"
                  ? "正在结合知乎讨论准备微实践……"
                  : "带着我的判断开始"}
              </button>
              <button
                type="button"
                className="lv-btn lv-btn-ghost"
                disabled={isBusy}
                onClick={() => onSubmitBefore("", true)}
              >
                暂时不确定，直接看看
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="lv-before-anchor" aria-label="你最初的判断">
          <div className="lv-anchor-row">
            <span className="lv-small-label">Before · 你最初的判断</span>
            <p className="lv-anchor-text">{exploration.beforeText}</p>
          </div>
          {exploration.prepared?.beforeReading && (
            <p className="lv-ack-line">
              {exploration.prepared.beforeReading.acknowledgment}
            </p>
          )}
        </section>
      )}

      {/* DIRECT FACT BYPASS (Bottom Line #2: Never practice for practice's sake) */}
      {exploration.stage === "direct_fact" && exploration.prepared && (
        <section className="lv-card lv-stage-card">
          <div className="lv-stage-label">直接解答</div>
          <p className="lv-direct-answer">{exploration.prepared.directAnswer}</p>
          {exploration.prepared.factBoundaryNote && (
            <p className="lv-muted-note">{exploration.prepared.factBoundaryNote}</p>
          )}
          {exploration.zhihuAnswers.length > 0 && (
            <div className="lv-zhihu-raw-list">
              <span className="lv-small-label">相关知乎讨论摘要</span>
              {exploration.zhihuAnswers.map((a, idx) => (
                <div key={idx} className="lv-zhihu-snippet-item">
                  <p>{a.summary}</p>
                  <a href={a.url} target="_blank" rel="noopener noreferrer">
                    查看原回答 ↗
                  </a>
                </div>
              ))}
            </div>
          )}
          <div className="lv-actions-row">
            <button type="button" className="lv-btn lv-btn-primary" onClick={onBack}>
              换一个值得深入实践的问题
            </button>
          </div>
        </section>
      )}

      {/* BLOCK 2: ZHIHU THINKING + MICRO PRACTICE (ACTION) */}
      {(exploration.stage === "action" || exploration.stage === "reviewed") &&
        practice && (
          <section className="lv-card lv-stage-card" aria-label="知乎讨论与微实践">
            {/* Traceable Zhihu perspectives woven directly before/into practice */}
            {exploration.prepared && exploration.prepared.zhihuAngles.length > 0 ? (
              <div className="lv-zhihu-block">
                <div className="lv-block-header">
                  <span className="lv-stage-label">知乎上的真实思考</span>
                  <span className="lv-inline-hint">
                    摘自公开回答摘要，不等同于全文；社区观点未必绝对正确
                  </span>
                </div>
                <div className="lv-angles-grid">
                  {exploration.prepared.zhihuAngles.map((angle, idx) => (
                    <div key={idx} className="lv-angle-card">
                      <div className="lv-angle-head">
                        <strong>{angle.angleTitle}</strong>
                        <a
                          href={angle.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="lv-ext-link-sm"
                        >
                          原回答 ↗
                        </a>
                      </div>
                      <p className="lv-angle-claim">{angle.coreClaim}</p>
                      <p className="lv-angle-premise">
                        <span>隐含前提：</span>
                        {angle.hiddenPremise}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : exploration.zhihuAnswers.length > 0 ? (
              <div className="lv-zhihu-block">
                <div className="lv-block-header">
                  <span className="lv-stage-label">知乎上的真实讨论摘要</span>
                  <span className="lv-inline-hint">{exploration.zhihuAnswersNote}</span>
                </div>
                <div className="lv-zhihu-raw-list">
                  {exploration.zhihuAnswers.map((a, idx) => (
                    <div key={idx} className="lv-zhihu-snippet-item">
                      <p>{a.summary}</p>
                      <a href={a.url} target="_blank" rel="noopener noreferrer">
                        查看原回答 ↗
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="lv-muted-note">{exploration.zhihuAnswersNote}</p>
            )}

            <hr className="lv-divider" />

            {/* Standardized Interaction Canvas */}
            <div className="lv-action-block">
              <div className="lv-stage-label lv-stage-label-accent">
                Action · 亲自试一次
              </div>
              <h2 className="lv-practice-title">{practice.title}</h2>
              <p className="lv-practice-setup">{practice.setup}</p>
              <p className="lv-zhihu-link-note">{practice.connectionToZhihu}</p>

              {/* MODE A: CONDITION / PREMISE COMPARE */}
              {practice.mode === "condition_compare" && (
                <div className="lv-condition-lab">
                  <div className="lv-cond-tabs" role="tablist" aria-label="切换条件">
                    {practice.conditions.map((cond) => {
                      const isActive = activeCondition?.id === cond.id;
                      const isSeen = exploredIds.includes(cond.id);
                      return (
                        <button
                          key={cond.id}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`lv-cond-tab ${isActive ? "is-active" : ""} ${isSeen ? "is-seen" : ""}`}
                          onClick={() => handleSelectCondition(cond.id)}
                        >
                          <span>{cond.label}</span>
                          {isSeen && <span className="lv-cond-dot" aria-hidden="true">·</span>}
                        </button>
                      );
                    })}
                  </div>
                  {activeCondition && (
                    <div className="lv-cond-panel" role="tabpanel">
                      <div className="lv-cond-row">
                        <span className="lv-small-label">当前条件</span>
                        <p>{activeCondition.condition}</p>
                      </div>
                      <div className="lv-cond-row">
                        <span className="lv-small-label">会发生什么</span>
                        <p className="lv-cond-outcome">{activeCondition.result}</p>
                      </div>
                      <div className="lv-cond-row lv-cond-takeaway">
                        <span className="lv-small-label">值得注意的变化</span>
                        <p>{activeCondition.takeaway}</p>
                      </div>
                    </div>
                  )}
                  <p className="lv-inline-hint">
                    已切换查看 {Math.max(exploredIds.length, activeCondition ? 1 : 0)} /{" "}
                    {practice.conditions.length} 种条件，试着多点几个对比看看。
                  </p>
                </div>
              )}

              {/* MODE B: TEXT REWRITE */}
              {practice.mode === "text_rewrite" && (
                <div className="lv-rewrite-lab">
                  <div className="lv-snippet-box">
                    <span className="lv-small-label">待改写的片段</span>
                    <p>{practice.originalText}</p>
                  </div>
                  <p className="lv-inline-hint">观察线索：{practice.focusHint}</p>
                </div>
              )}

              {/* MODE C: SCENARIO JUDGE */}
              {practice.mode === "scenario_judge" && (
                <div className="lv-scenario-lab">
                  <div className="lv-snippet-box">
                    <span className="lv-small-label">具体情境</span>
                    <p>{practice.scenario}</p>
                  </div>
                  <div className="lv-option-list" role="radiogroup" aria-label="你的判断">
                    {practice.options.map((opt) => {
                      const active = selectedId === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          disabled={exploration.stage === "reviewed"}
                          className={`lv-option-card ${active ? "is-active" : ""}`}
                          onClick={() => handleSelectCondition(opt.id)}
                        >
                          <span className="lv-radio-dot" aria-hidden="true" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* User's Action Note / Rewrite / Finding */}
              {exploration.stage === "action" ? (
                <div className="lv-sub-field">
                  <label className="lv-field-label" htmlFor="action-note-input">
                    {practice.actionPrompt}
                  </label>
                  <textarea
                    id="action-note-input"
                    className="lv-textarea"
                    rows={3}
                    value={actionNote}
                    onChange={(e) => setActionNote(e.target.value)}
                    placeholder={practice.actionPlaceholder}
                    disabled={isBusy}
                  />
                </div>
              ) : (
                exploration.actionNote && (
                  <div className="lv-saved-action">
                    <span className="lv-small-label">你的实践记录</span>
                    <p>{exploration.actionNote}</p>
                  </div>
                )
              )}

              {exploration.prepared?.factBoundaryNote && (
                <p className="lv-boundary-footnote">
                  事实与边界说明：{exploration.prepared.factBoundaryNote}
                </p>
              )}
            </div>
          </section>
        )}

      {/* BLOCK 3: AFTER (WRITE OWN UNDERSTANDING) */}
      {exploration.stage === "action" && practice && (
        <section className="lv-card lv-stage-card" aria-label="形成你的理解">
          <div className="lv-stage-label">After · 现在，你怎么理解这个问题？</div>
          <p className="lv-stage-lead">
            试着合上上面的说法，用你自己的 2–4 句话重新回答最初的这个问题。AI 只会基于你的原话给出反馈，不会替你代写答案。
          </p>
          <form
            className="lv-form"
            onSubmit={async (e) => {
              e.preventDefault();
              if (isBusy || afterDraft.trim().length < 4) return;
              await onSubmitAfter({
                actionSelectedId: selectedId,
                actionExploredIds: exploredIds,
                actionNote: actionNote.trim(),
                afterText: afterDraft.trim(),
              });
            }}
          >
            <textarea
              id="after-understanding-input"
              className="lv-textarea"
              rows={4}
              value={afterDraft}
              onChange={(e) => setAfterDraft(e.target.value)}
              placeholder={`回到原问题「${exploration.questionTitle}」，你现在会怎么解释？`}
              disabled={isBusy}
            />
            {error && <p className="lv-error">{error}</p>}
            <div className="lv-actions-row">
              <button
                type="submit"
                className="lv-btn lv-btn-primary"
                disabled={isBusy || afterDraft.trim().length < 4}
              >
                {busyAction === "submit_after"
                  ? "正在整理你的理解变化……"
                  : "提交我的理解"}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* BLOCK 4: REVIEWED BEFORE -> ACTION -> AFTER + SIGNATURE HIGHLIGHT */}
      {exploration.stage === "reviewed" && review && (
        <>
          <section className="lv-card lv-review-card" aria-label="本次认知变化">
            <div className="lv-feedback-head">
              <span className={`lv-pill lv-pill-${review.growthKind}`}>
                {growthKindLabel(review.growthKind)}
              </span>
              <h2>{review.growthHeadline}</h2>
            </div>

            <div className="lv-baa-grid">
              <div className="lv-baa-item">
                <span className="lv-small-label">Before · 原来的我</span>
                <p>{exploration.beforeText}</p>
              </div>
              <div className="lv-baa-item">
                <span className="lv-small-label">Action · 我刚才试了什么</span>
                <p>
                  {exploration.actionNote ||
                    (practice
                      ? `围绕「${practice.title}」完成了条件对比与思考。`
                      : "完成了本轮微实践。")}
                </p>
              </div>
              <div className="lv-baa-item lv-baa-after">
                <span className="lv-small-label">After · 现在的我</span>
                <p>{exploration.afterText}</p>
              </div>
            </div>

            {review.quotedUserText.length > 0 && (
              <div className="lv-quotes-box">
                <span className="lv-small-label">引用自你的原话</span>
                {review.quotedUserText.map((q, i) => (
                  <blockquote key={i} className="lv-quote">
                    “{q}”
                  </blockquote>
                ))}
              </div>
            )}

            <div className="lv-feedback-grid">
              <div>
                <span className="lv-small-label">这次理解最扎实的地方</span>
                <p>{review.whatHoldsUp}</p>
              </div>
              <div>
                <span className="lv-small-label">还可以留意的一个边界</span>
                <p>{review.boundaryToWatch}</p>
              </div>
            </div>

            <div className="lv-review-footer-actions">
              <button
                type="button"
                className="lv-btn lv-btn-ghost"
                onClick={() => copyText(exploration.afterText)}
              >
                {copiedAfter ? "已复制我的理解" : "复制我自己的回答"}
              </button>
              {exploration.questionUrl && (
                <a
                  className="lv-text-link"
                  href={exploration.questionUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  自愿去知乎原帖参与讨论 ↗
                </a>
              )}
            </div>
          </section>

          {/* SIGNATURE HIGHLIGHT: NOW IT'S YOUR TURN TO ANSWER */}
          <section
            className="lv-highlight-card"
            aria-label="现在，轮到你回答了"
          >
            <div className="lv-highlight-head">
              <span className="lv-eyebrow lv-eyebrow-accent">
                基于你刚展现的理解 · 能力推荐
              </span>
              <h2>现在，轮到你回答了。</h2>
              <p className="lv-highlight-insight">
                <span>你刚才形成的理解：</span>
                {review.demonstratedInsight}
              </p>
            </div>

            {busyAction === "load_answerable" ? (
              <p className="lv-loading-line">
                正在从知乎实时寻找你可以独立尝试回答的新问题……
              </p>
            ) : exploration.answerableStatus === "ready" &&
              exploration.answerableCandidates.length > 0 ? (
              <div className="lv-candidate-list">
                <p className="lv-muted-note">{exploration.answerableNote}</p>
                {exploration.answerableCandidates.map((cand) => {
                  const done = exploration.independentAttempts.find(
                    (a) => a.questionUrl === cand.url,
                  );
                  return (
                    <div key={cand.url} className="lv-candidate-item">
                      <div className="lv-candidate-body">
                        <span className="lv-small-label">知乎真实问题</span>
                        <h3>{cand.title}</h3>
                        <p className="lv-candidate-reason">{cand.reason}</p>
                      </div>
                      <div className="lv-candidate-cta">
                        <button
                          type="button"
                          className="lv-btn lv-btn-primary"
                          onClick={() => onOpenChallenge(cand)}
                        >
                          {done ? "查看我的试答 →" : "试着自己回答 →"}
                        </button>
                        <span className="lv-inline-hint">
                          {done
                            ? "已完成独立试答"
                            : "不展示他人答案，先看看自己能走多远"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="lv-candidate-empty">
                <p className="lv-muted-note">
                  {exploration.answerableNote ||
                    "点击下方按钮，从知乎为你寻找一个现在可以试着独立回答的新问题。"}
                </p>
                <button
                  type="button"
                  className="lv-btn lv-btn-secondary"
                  disabled={isBusy}
                  onClick={onLoadAnswerable}
                >
                  {exploration.answerableStatus === "idle"
                    ? "寻找我现在能回答的知乎问题"
                    : "重新检索一次"}
                </button>
              </div>
            )}
          </section>

          {/* NATURAL FOLLOW-UP */}
          <section className="lv-card lv-followup-card" aria-label="自然追问">
            <span className="lv-small-label">如果此刻冒出了新的疑问，可以接着往下问</span>
            {review.followUpSuggestions.length > 0 && (
              <div className="lv-hint-chips">
                {review.followUpSuggestions.map((s, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="lv-chip"
                    disabled={isBusy}
                    onClick={() => onAskFollowUp(s)}
                  >
                    {s} →
                  </button>
                ))}
              </div>
            )}
            <form
              className="lv-inline-form"
              onSubmit={async (e) => {
                e.preventDefault();
                if (isBusy || !followUpDraft.trim()) return;
                await onAskFollowUp(followUpDraft.trim());
              }}
            >
              <input
                type="text"
                className="lv-input"
                value={followUpDraft}
                onChange={(e) => setFollowUpDraft(e.target.value)}
                placeholder="输入你接着想弄懂的新问题……"
                disabled={isBusy}
              />
              <button
                type="submit"
                className="lv-btn lv-btn-secondary"
                disabled={isBusy || !followUpDraft.trim()}
              >
                继续追问
              </button>
            </form>
          </section>
        </>
      )}
    </div>
  );
}

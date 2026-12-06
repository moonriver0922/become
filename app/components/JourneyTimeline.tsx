"use client";

import {
  attemptVerdictLabel,
  growthKindLabel,
  type LeverExploration,
} from "../../src/domain/lever";

type Props = {
  explorations: LeverExploration[];
  onBack: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

function formatDate(ts: number): string {
  try {
    return new Date(ts).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function JourneyTimeline({
  explorations,
  onBack,
  onOpen,
  onDelete,
}: Props) {
  const reviewedCount = explorations.filter((e) => e.stage === "reviewed").length;
  const attemptCount = explorations.reduce(
    (sum, e) => sum + e.independentAttempts.length,
    0,
  );

  return (
    <div className="lv-shell lv-journey-shell">
      <div className="lv-topbar-row">
        <button type="button" className="lv-text-btn" onClick={onBack}>
          ← 回到首页
        </button>
      </div>

      <header className="lv-journey-header">
        <h1>我的探索</h1>
        <p className="lv-muted-note">
          真实记录你思考过的问题、发生过的理解变化，以及你尝试独立回答过的新问题。
        </p>
        <div className="lv-stats-strip">
          <span>
            <strong>{explorations.length}</strong> 个探索过的问题
          </span>
          <span>
            <strong>{reviewedCount}</strong> 次完成理解转化
          </span>
          <span>
            <strong>{attemptCount}</strong> 次独立试答新问题
          </span>
        </div>
      </header>

      {explorations.length === 0 ? (
        <section className="lv-card lv-empty-state">
          <p>还没有留下记录。</p>
          <p className="lv-muted-note">
            回到首页选一个你真正好奇的知乎问题，完成第一次微实践后，你的前后思考变化会安静地沉淀在这里。
          </p>
          <button type="button" className="lv-btn lv-btn-primary" onClick={onBack}>
            从一次好奇开始
          </button>
        </section>
      ) : (
        <div className="lv-timeline-list">
          {explorations.map((exp) => (
            <article key={exp.id} className="lv-card lv-timeline-card">
              <div className="lv-timeline-meta">
                <span>{formatDate(exp.updatedAt)}</span>
                {exp.domainHint && <span>· {exp.domainHint}</span>}
                {exp.review && (
                  <span className={`lv-pill lv-pill-${exp.review.growthKind}`}>
                    {growthKindLabel(exp.review.growthKind)}
                  </span>
                )}
                {exp.stage === "before" && (
                  <span className="lv-subtle-tag">待写初始判断</span>
                )}
                {exp.stage === "action" && (
                  <span className="lv-subtle-tag">实践进行中</span>
                )}
                {exp.stage === "direct_fact" && (
                  <span className="lv-subtle-tag">直接解答</span>
                )}
              </div>

              <h2 className="lv-timeline-title">{exp.questionTitle}</h2>

              {exp.stage === "direct_fact" && exp.prepared?.directAnswer ? (
                <div className="lv-timeline-diff">
                  <div>
                    <span className="lv-small-label">直接解答</span>
                    <p>{exp.prepared.directAnswer}</p>
                  </div>
                </div>
              ) : (
                exp.beforeText && (
                  <div className="lv-timeline-diff">
                    <div>
                      <span className="lv-small-label">Before</span>
                      <p>{exp.beforeText}</p>
                    </div>
                    {exp.afterText && (
                      <div>
                        <span className="lv-small-label">After</span>
                        <p>{exp.afterText}</p>
                      </div>
                    )}
                  </div>
                )
              )}

              {exp.independentAttempts.length > 0 && (
                <div className="lv-timeline-attempts">
                  <span className="lv-small-label">
                    独立试答过的真实知乎问题（{exp.independentAttempts.length}）
                  </span>
                  {exp.independentAttempts.map((att) => (
                    <div key={att.id} className="lv-timeline-attempt-row">
                      <span>{att.questionTitle}</span>
                      <span className="lv-inline-hint">
                        {attemptVerdictLabel(att.verdict)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="lv-timeline-actions">
                <button
                  type="button"
                  className="lv-btn lv-btn-secondary"
                  onClick={() => onOpen(exp.id)}
                >
                  {exp.stage === "reviewed"
                    ? "回看完整记录"
                    : exp.stage === "direct_fact"
                      ? "查看解答"
                      : "继续这次探索"}
                </button>
                {exp.questionUrl && (
                  <a
                    className="lv-text-link"
                    href={exp.questionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    知乎原帖 ↗
                  </a>
                )}
                <button
                  type="button"
                  className="lv-text-btn lv-danger-link"
                  onClick={() => onDelete(exp.id)}
                >
                  删除
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

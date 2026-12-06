"use client";

import {
  attemptVerdictLabel,
  latestThoughtText,
  type LeverExploration,
} from "../../src/domain/lever";

type Props = {
  explorations: LeverExploration[];
  onBack: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => Promise<void>;
};

function fmtTime(ts: number): string {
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

export default function FootprintView({
  explorations,
  onBack,
  onOpen,
  onDelete,
}: Props) {
  const withThought = explorations.filter((e) => Boolean(latestThoughtText(e))).length;
  const totalTries = explorations.reduce(
    (n, e) => n + (e.inlineTries || []).filter((t) => Boolean(t.completedAt)).length,
    0,
  );
  const totalAttempts = explorations.reduce(
    (n, e) => n + e.independentAttempts.length,
    0,
  );

  return (
    <div className="js-single-col">
      <div className="js-q-topbar">
        <button type="button" className="js-text-btn" onClick={onBack}>
          ← 返回知乎广场
        </button>
      </div>

      <section className="js-card js-question-card">
        <h1 className="js-q-title">我的足迹</h1>
        <div className="js-row js-num" style={{ gap: 18 }}>
          <span className="js-muted">
            <strong style={{ color: "var(--js-ink)" }}>{withThought}</strong> 份我的想法
          </span>
          <span className="js-muted">
            <strong style={{ color: "var(--js-ink)" }}>{totalTries}</strong> 次进山试一下
          </span>
          <span className="js-muted">
            <strong style={{ color: "var(--js-ink)" }}>{totalAttempts}</strong> 次出山试答
          </span>
        </div>
      </section>

      {explorations.length === 0 ? (
        <section
          className="js-card js-question-card"
          style={{ alignItems: "center", textAlign: "center", padding: "36px 24px" }}
        >
          <img
            src="/kanshan/idle.gif"
            alt="刘看山"
            className="js-kanshan-avatar"
          />
          <p style={{ margin: "6px 0 0", fontWeight: 600 }}>还没有留下足迹</p>
          <p className="js-muted">
            去逛一个你好奇的知乎问题，留下一句自己的想法，它会安静地存在这里。
          </p>
          <button
            type="button"
            className="js-btn js-btn-primary"
            style={{ marginTop: 8 }}
            onClick={onBack}
          >
            去看看问题
          </button>
        </section>
      ) : (
        explorations.map((exp) => {
          const thought = latestThoughtText(exp);
          const revs = exp.thoughtRevisions || [];
          const tryCount = (exp.inlineTries || []).filter((t) =>
            Boolean(t.completedAt),
          ).length;

          return (
            <article key={exp.id} className="js-card js-footprint-card">
              <div className="js-row js-num" style={{ gap: 8 }}>
                <span className="js-muted">{fmtTime(exp.updatedAt)}</span>
                {exp.domainHint && <span className="js-muted">· {exp.domainHint}</span>}
                {revs.length >= 2 && (
                  <span className="js-badge">已修订 {revs.length - 1} 次</span>
                )}
                {tryCount > 0 && (
                  <span className="js-badge js-badge-green">
                    进山验证 {tryCount} 次
                  </span>
                )}
              </div>

              <h2>{exp.questionTitle}</h2>

              {thought && (
                <div className="js-footprint-thought">
                  <span className="js-label" style={{ marginBottom: 4 }}>
                    我的想法
                  </span>
                  {thought}
                </div>
              )}

              {exp.independentAttempts.length > 0 && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <span className="js-label">出山试答过的知乎新问题</span>
                  {exp.independentAttempts.map((att) => (
                    <div
                      key={att.id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "var(--js-blue-soft)",
                        fontSize: 14,
                        display: "flex",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 8,
                      }}
                    >
                      <strong>{att.questionTitle}</strong>
                      <span className="js-muted">
                        {att.assistedByHint ? "查看提示后试答" : "独立试答"} ·{" "}
                        {attemptVerdictLabel(att.verdict)}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="js-row" style={{ gap: 14, paddingTop: 4 }}>
                <button
                  type="button"
                  className="js-btn js-btn-secondary"
                  onClick={() => onOpen(exp.id)}
                >
                  打开继续看
                </button>
                {exp.questionUrl && (
                  <a
                    className="js-link"
                    href={exp.questionUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    知乎原问题 <span className="js-arrow">↗</span>
                  </a>
                )}
                <button
                  type="button"
                  className="js-text-btn"
                  style={{ marginLeft: "auto" }}
                  onClick={() => void onDelete(exp.id)}
                >
                  删除
                </button>
              </div>
            </article>
          );
        })
      )}
    </div>
  );
}

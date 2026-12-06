"use client";

import { useState } from "react";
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
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState("");

  const withThought = explorations.filter((e) => Boolean(latestThoughtText(e))).length;
  const totalTries = explorations.reduce(
    (n, e) => n + (e.inlineTries || []).filter((t) => Boolean(t.completedAt)).length,
    0,
  );
  const totalAttempts = explorations.reduce(
    (n, e) => n + e.independentAttempts.length,
    0,
  );

  async function handleDelete(id: string) {
    if (deletingId) return;
    setDeletingId(id);
    setDeleteError("");
    try {
      await onDelete(id);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "删除暂未完成，请重试。",
      );
    } finally {
      setDeletingId((cur) => (cur === id ? null : cur));
    }
  }

  return (
    <div className="js-single-col">
      <div className="js-q-topbar">
        <button type="button" className="js-text-btn" onClick={onBack}>
          ← 返回逛知乎
        </button>
      </div>

      <section className="js-card js-footprint-hero">
        <div className="js-footprint-hero-top">
          <div>
            <h1 className="js-q-title">我的足迹</h1>
            <p className="js-muted" style={{ margin: "4px 0 0", fontSize: 14 }}>
              记录你每一次停下来写下的真实判断、推演与出山试答。
            </p>
          </div>
          <img
            src="/kanshan/idle.gif"
            alt="刘看山"
            className="js-kanshan-avatar-sm"
          />
        </div>

        <div className="js-stat-grid js-num">
          <div className="js-stat-tile">
            <span className="js-stat-num">{withThought}</span>
            <span className="js-stat-label">份个人想法</span>
          </div>
          <div className="js-stat-tile">
            <span className="js-stat-num">{totalTries}</span>
            <span className="js-stat-label">次分歧推演</span>
          </div>
          <div className="js-stat-tile">
            <span className="js-stat-num">{totalAttempts}</span>
            <span className="js-stat-label">次出山试答</span>
          </div>
        </div>
      </section>

      {deleteError && <p className="js-error">{deleteError}</p>}

      {explorations.length === 0 ? (
        <section
          className="js-card js-question-card"
          style={{ alignItems: "center", textAlign: "center", padding: "40px 24px" }}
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
            去逛知乎热榜
          </button>
        </section>
      ) : (
        <div className="js-timeline">
          {explorations.map((exp) => {
            const thought = latestThoughtText(exp);
            const revs = exp.thoughtRevisions || [];
            const tryCount = (exp.inlineTries || []).filter((t) =>
              Boolean(t.completedAt),
            ).length;
            const isDeleting = deletingId === exp.id;

            return (
              <div key={exp.id} className="js-timeline-item">
                <span className="js-timeline-dot" aria-hidden="true" />
                <article className="js-card js-footprint-card">
                  <div className="js-row js-num" style={{ gap: 8 }}>
                    <span className="js-muted" style={{ fontSize: 13 }}>
                      {fmtTime(exp.updatedAt)}
                    </span>
                    {exp.domainHint && (
                      <span className="js-muted" style={{ fontSize: 13 }}>
                        · {exp.domainHint}
                      </span>
                    )}
                    {revs.length >= 2 && (
                      <span className="js-badge">已修订 {revs.length - 1} 次</span>
                    )}
                    {tryCount > 0 && (
                      <span className="js-badge js-badge-green">
                        分歧推演 {tryCount} 次
                      </span>
                    )}
                  </div>

                  <h2>{exp.questionTitle}</h2>

                  {thought && (
                    <div className="js-footprint-thought">
                      {revs.length >= 2 ? (
                        <div className="js-footprint-diff">
                          <div>
                            <span className="js-label" style={{ marginBottom: 3 }}>
                              最初的想法
                            </span>
                            <p className="js-footprint-old">{revs[0].text}</p>
                          </div>
                          <div>
                            <span
                              className="js-label"
                              style={{ marginBottom: 3, color: "var(--js-blue)" }}
                            >
                              修订后的想法
                            </span>
                            <p className="js-footprint-new">{thought}</p>
                          </div>
                        </div>
                      ) : (
                        <>
                          <span className="js-label" style={{ marginBottom: 4 }}>
                            我的想法
                          </span>
                          {thought}
                        </>
                      )}
                    </div>
                  )}

                  {exp.independentAttempts.length > 0 && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                      <span className="js-label">出山试答过的知乎新问题</span>
                      {exp.independentAttempts.map((att) => (
                        <div key={att.id} className="js-footprint-attempt">
                          <strong>{att.questionTitle}</strong>
                          <span className="js-muted" style={{ fontSize: 13 }}>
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
                      style={{ minHeight: 36, padding: "0 14px", fontSize: 14 }}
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
                      disabled={isDeleting}
                      onClick={() => void handleDelete(exp.id)}
                    >
                      {isDeleting ? "删除中……" : "删除"}
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

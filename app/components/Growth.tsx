"use client";
import type { State, Run } from "./types";
const date = (n: number) =>
  new Date(n).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
export default function Growth({
  state,
  run,
  open,
  busy,
}: {
  state: State;
  run: Run;
  open: (id: string) => void;
  busy: boolean;
}) {
  const evidence = state.sessions.flatMap((s) => s.evidence);
  return (
    <section>
      <div className="section-heading">
        <div>
          <span className="eyebrow">慢慢积累</span>
          <h1>我的成长</h1>
        </div>
        <span className="pill">
          {evidence.filter((e) => e.kind === "Independent").length} 次独立应用 ·{" "}
          {evidence.filter((e) => e.kind === "Retained").length} 次延迟验证
        </span>
      </div>
      {state.sessions.length === 0 && (
        <div className="panel empty">从一次探索开始，这里会留下你的尝试。</div>
      )}
      <div className="session-list">
        {state.sessions.map((s) => (
          <article className="panel" key={s.id}>
            <div className="row">
              <div>
                <p className="caption">
                  {date(s.createdAt)}
                  {s.mode === "recall" ? " · 延迟回访" : ""}
                </p>
                <h2>{s.plan?.title || s.topic}</h2>
                <p className="subtle">{s.plan?.goal}</p>
              </div>
              <button className="secondary" onClick={() => open(s.id)}>
                继续查看
              </button>
            </div>
            {s.needsConsolidation && (
              <p className="subtle">回访发现需要巩固，可以再练一次。</p>
            )}
            {s.recalls
              .filter((r) => !r.completedAt)
              .map((r) => (
                <div className="recall row" key={r.id}>
                  <span>
                    {r.dueAt > Date.now()
                      ? `${date(r.dueAt)} 后再试一次`
                      : "可以做一次延迟回访了"}
                  </span>
                  <button
                    className="text-button"
                    disabled={busy || r.dueAt > Date.now()}
                    onClick={() => void run("recall", s.id, { recallId: r.id })}
                  >
                    {r.activeSessionId ? "继续回访" : "开始回访"}
                  </button>
                </div>
              ))}
            <details>
              <summary>记录与管理</summary>
              <p className="caption">
                {s.attempts.length} 次原始作答 · {s.evidence.length} 条能力证据
              </p>
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() => {
                  if (confirm("删除这次学习及其回访记录？此操作无法撤销。"))
                    void run("delete", s.id);
                }}
              >
                删除这次学习
              </button>
            </details>
          </article>
        ))}
      </div>
      {state.legacy.sessions.length > 0 && (
        <details className="panel legacy">
          <summary>
            早期试用记录（只读 · {state.legacy.sessions.length} 次）
          </summary>
          <p className="caption">保留原始内容与当时的评估。</p>
          {state.legacy.sessions.map((s) => (
            <details key={s.id}>
              <summary>{s.interest}</summary>
              {state.legacy.attempts
                .filter((a) => a.sessionId === s.id)
                .map((a) => (
                  <div key={a.id}>
                    <p className="prose">{a.answer.explanation}</p>
                    <p className="subtle">
                      {a.assessment?.summary || "尚未完成评估"}
                    </p>
                  </div>
                ))}
            </details>
          ))}
        </details>
      )}
    </section>
  );
}

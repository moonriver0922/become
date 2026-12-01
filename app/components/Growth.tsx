"use client";
import type { State, Run } from "./types";

const date = (n: number) =>
  new Date(n).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const TIER_TEXT: Record<string, string> = {
  unseen: "待探索",
  guided: "已获透镜",
  independent: "独立验证",
  retained: "隔天已内化",
};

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
  const progress = state.progress;
  const independentCount = evidence.filter(
    (e) => e.kind === "Independent",
  ).length;
  const retainedCount = evidence.filter((e) => e.kind === "Retained").length;

  return (
    <section>
      <div className="section-heading">
        <div>
          <span className="eyebrow">慢慢积累 · 看得见的判断力</span>
          <h1>我的成长</h1>
        </div>
        <span className="pill">
          {progress?.stats.lenses || 0} 张思维透镜 · {independentCount} 次独立应用 ·{" "}
          {retainedCount} 次延迟验证
        </span>
      </div>

      {progress && progress.nodes.length > 0 && (
        <div className="panel capability-map">
          <div className="row">
            <div>
              <span className="eyebrow">认知能力脉络图 · 股票与企业估值</span>
              <h2>从表象到本质的 4 块判断力拼图</h2>
            </div>
            <span className="caption">
              状态完全由不可变作答证据派生，删除记录会自动重算
            </span>
          </div>
          <div className="node-chain">
            {progress.nodes.map((node, i) => (
              <div
                key={node.id}
                className={
                  "node-step " +
                  node.status +
                  (node.needsConsolidation ? " consolidate" : "")
                }
              >
                <div className="node-step-head">
                  <span className="node-index">{i + 1}</span>
                  <span className="pill node-badge">
                    {node.needsConsolidation
                      ? "待巩固"
                      : TIER_TEXT[node.status] || "待探索"}
                  </span>
                </div>
                <strong>{node.name}</strong>
                <p className="caption">
                  {node.hookHeadline || node.lensPreview || "权威源绑定节点"}
                </p>
                {node.missingPrerequisites.length > 0 &&
                  node.status === "unseen" && (
                    <p className="caption">
                      前置建议：{node.missingPrerequisites.join("、")}
                    </p>
                  )}
                <div className="node-step-actions">
                  {node.dueRecall ? (
                    <button
                      className="secondary"
                      disabled={busy || !state.config.configured}
                      onClick={() =>
                        void run("recall", node.dueRecall!.sessionId, {
                          recallId: node.dueRecall!.recallId,
                        })
                      }
                    >
                      24h 回访
                    </button>
                  ) : (
                    <button
                      className="text-button"
                      disabled={busy || !state.config.configured}
                      onClick={() =>
                        void run("create", null, {
                          nodeId: node.id,
                          instantStart: true,
                          ...(node.zhihuHook?.url
                            ? { questionUrl: node.zhihuHook.url }
                            : {}),
                          preferences: { minutes: 10, depth: "practical" },
                        })
                      }
                    >
                      {node.status === "unseen"
                        ? "开始探索 →"
                        : node.needsConsolidation
                          ? "重新巩固 →"
                          : "再练新场景 →"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {progress && progress.lensDeck.length > 0 && (
        <div className="panel lens-deck-section">
          <span className="eyebrow">我的思维透镜卡册</span>
          <h2>随时翻看的底层判断抓手（{progress.lensDeck.length}）</h2>
          <div className="lens-grid">
            {progress.lensDeck.map((item) => (
              <article className="lens-card" key={item.id}>
                <div className="row">
                  <strong>{item.lens.title}</strong>
                  <span className="caption">{date(item.collectedAt)}</span>
                </div>
                <p className="lens-principle">{item.lens.corePrinciple}</p>
                <div className="lens-compare">
                  <div>
                    <span className="caption">直觉误区</span>
                    <p>{item.lens.trap}</p>
                  </div>
                  <div>
                    <span className="caption">底层真相</span>
                    <p>{item.lens.truth}</p>
                  </div>
                </div>
                <ul className="lens-checks">
                  {item.lens.checkpoints.map((cp, idx) => (
                    <li key={idx}>{cp}</li>
                  ))}
                </ul>
                <div className="row">
                  {item.originQuestion ? (
                    <a
                      className="caption"
                      href={item.originQuestion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      关联知乎原题 ↗
                    </a>
                  ) : (
                    <span className="caption">{item.topic}</span>
                  )}
                  <button
                    className="text-button"
                    onClick={() => open(item.sessionId)}
                  >
                    回到该次探索
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {state.sessions.length === 0 && (
        <div className="panel empty">
          从首页挑一个你好奇的知乎问题开始，这里会留下你的思维透镜、能力证据与回答草稿。
        </div>
      )}

      {state.sessions.length > 0 && (
        <div className="session-list">
          <span className="eyebrow">探索档案、24 小时回访与知乎草稿</span>
          {state.sessions.map((s) => {
            const latestDraft = [...s.attempts]
              .reverse()
              .find((a) => a.contribution.text.trim())?.contribution;
            return (
              <article className="panel" key={s.id}>
                <div className="row">
                  <div>
                    <p className="caption">
                      {date(s.createdAt)}
                      {s.mode === "recall" ? " · 延迟回访" : ""}
                      {s.mentalLens ? ` · 透镜「${s.mentalLens.title}」` : ""}
                    </p>
                    <h2>{s.plan?.title || s.topic}</h2>
                    <p className="subtle">{s.plan?.goal}</p>
                    {s.originQuestion && (
                      <a
                        className="caption"
                        href={s.originQuestion.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        知乎源题：{s.originQuestion.title} ↗
                      </a>
                    )}
                  </div>
                  <button className="secondary" onClick={() => open(s.id)}>
                    继续查看
                  </button>
                </div>
                {s.needsConsolidation && (
                  <p className="subtle">回访发现需要巩固，可以再练一次。</p>
                )}
                {latestDraft && (
                  <div className="draft-preview">
                    <span className="caption">
                      已保存知乎见解草稿
                      {latestDraft.copiedAt
                        ? ` · 已于 ${date(latestDraft.copiedAt)} 复制`
                        : ""}
                    </span>
                    <p className="prose">{latestDraft.text.slice(0, 140)}{latestDraft.text.length > 140 ? "…" : ""}</p>
                  </div>
                )}
                {s.recalls
                  .filter((r) => !r.completedAt)
                  .map((r) => (
                    <div className="recall row" key={r.id}>
                      <span>
                        {r.dueAt > Date.now()
                          ? `${date(r.dueAt)} 后可做 24 小时延迟回访`
                          : "已满 24 小时，可以做一次延迟回访了"}
                      </span>
                      <button
                        className="text-button"
                        disabled={busy || r.dueAt > Date.now()}
                        onClick={() =>
                          void run("recall", s.id, { recallId: r.id })
                        }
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
                      if (
                        confirm("删除这次学习及其回访记录？此操作无法撤销。")
                      )
                        void run("delete", s.id);
                    }}
                  >
                    删除这次学习
                  </button>
                </details>
              </article>
            );
          })}
        </div>
      )}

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

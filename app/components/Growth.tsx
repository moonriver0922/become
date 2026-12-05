"use client";
import FinanceAtlas from "./FinanceAtlas";
import { PersonalPathMap } from "./ExplorationPath";
import type { State, Run } from "./types";
import HighlightedText from "./HighlightedText";

const date = (n: number) =>
  new Date(n).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const TIER_TEXT: Record<string, string> = {
  unseen: "未开始",
  guided: "已学机制",
  recognized: "已辨识",
  independent: "已通过检验",
  retained: "隔日已稳固",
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
  const cards=Object.values(state.lessonNotes || {}).filter(n=>n.collected).length;
  const evidence = state.sessions.flatMap((s) => s.evidence);
  const progress = state.progress;
  const independentCount = evidence.filter(
    (e) => e.kind === "Independent",
  ).length;
  const retainedCount = evidence.filter((e) => e.kind === "Retained").length;

  return (
    <section>
      <div className="section-heading">
        <h1>我的成长</h1>
        <span className="pill">
          {Math.max(cards,progress?.stats.lenses || 0)} 张本课结论卡 · {independentCount} 次已通过检验 ·{" "}
          {retainedCount} 次隔日稳固
        </span>
      </div>

      {state.financeMap && <FinanceAtlas state={state} open={open} run={run} busy={busy}/>}
      <details className="legacy-growth"><summary>查看旧版成长记录与结论卡</summary>
      <PersonalPathMap paths={state.explorationPaths} sessions={state.sessions} open={open}/>
      {progress && progress.nodes.length > 0 && (
        <div className="panel capability-map">
          <div className="row capability-map-head">
            <div>
              <span className="eyebrow">
                {progress.levelProfile.title} · 已通过检验{" "}
                {progress.levelProfile.verifiedTotal}/{progress.nodes.length}
              </span>
              <h2>认知能力脉络图</h2>
            </div>
            <span className="pill status-pill">
              Lv.{progress.levelProfile.current} / Lv.4
            </span>
          </div>
          <p className="subtle capability-rule">
            {progress.levelProfile.terminologyRule}{" "}
            {progress.levelProfile.nextMilestoneText}
          </p>

          <div className="level-ladder-groups">
            {progress.levelProfile.levels.map((lv) => {
              const groupNodes = progress.nodes.filter(
                (n) => (n.level ?? 2) === lv.level,
              );
              if (groupNodes.length === 0) return null;
              return (
                <section
                  key={lv.level}
                  className={
                    "level-group-section" +
                    (lv.level === progress.levelProfile.current
                      ? " active-level"
                      : "")
                  }
                >
                  <div className="level-group-head">
                    <div>
                      <span className={"stage-pill level-" + lv.level}>
                        {lv.title}
                      </span>
                      <span className="level-group-sub">{lv.subtitle}</span>
                    </div>
                    <span className="level-group-count">
                      已通过 {lv.verifiedCount} / {lv.totalNodes}
                    </span>
                  </div>
                  <div className="node-chain">
                    {groupNodes.map((node) => (
                      <div
                        key={node.id}
                        className={
                          "node-step " +
                          node.status +
                          (node.needsConsolidation ? " consolidate" : "")
                        }
                      >
                        <div className="node-step-head">
                          {node.domainTag ? (
                            <span className="domain-tag-chip">
                              {node.domainTag}
                            </span>
                          ) : (
                            <span
                              className={"stage-pill level-" + (node.level ?? 2)}
                            >
                              {`Lv.${lv.level}`}
                            </span>
                          )}
                          <span className="pill node-badge">
                            {node.needsConsolidation
                              ? "需巩固"
                              : TIER_TEXT[node.status] || "未开始"}
                          </span>
                        </div>
                        <strong>{node.name}</strong>
                        {node.hookHeadline && (
                          <p className="node-desc">{node.hookHeadline}</p>
                        )}
                        {node.readingBrief && (
                          <details className="node-brief-toggle">
                            <summary>延伸短文</summary>
                            <p className="node-brief-lead">
                              {node.readingBrief.lead}
                            </p>
                            <p className="node-brief-takeaway">
                              {node.readingBrief.takeaway}
                            </p>
                          </details>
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
                                  : "换新场景 →"}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {progress && progress.cognitiveTrails.length > 0 && (
        <div className="panel cognitive-archive-section">
          <div className="row">
            <div>
              <span className="eyebrow">三层沉淀 · 从最初直觉到验证后的判断</span>
              <h2>认知演变档案（{progress.cognitiveTrails.length}）</h2>
            </div>
          </div>
          <div className="cognitive-trail-list">
            {progress.cognitiveTrails.map((trail) => (
              <article className="trail-card" key={trail.id}>
                <div className="row trail-card-head">
                  <div>
                    <strong>{trail.topic}</strong>
                    <span className="trail-date">{date(trail.updatedAt)}</span>
                  </div>
                  <button
                    className="text-button"
                    onClick={() => open(trail.sessionId)}
                  >
                    回看 →
                  </button>
                </div>
                <div className="trail-layers">
                  <div className="trail-layer">
                    <span className="trail-tag">01 问题与信源</span>
                    {trail.sourceAnchor?.url ? (
                      <a
                        className="trail-link"
                        href={trail.sourceAnchor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {trail.sourceAnchor.title} ↗
                      </a>
                    ) : (
                      <p>{trail.sourceAnchor?.title || trail.topic}</p>
                    )}
                  </div>
                  <div className="trail-layer">
                    <span className="trail-tag">02 最初直觉</span>
                    <p>{trail.initialIntuition}</p>
                  </div>
                  <div className="trail-layer">
                    <span className="trail-tag">03 校准理解与检验</span>
                    {trail.calibratedPrinciple ? (
                      <p>
                        <strong>{trail.calibratedPrinciple.title}：</strong>
                        <HighlightedText
                          text={trail.calibratedPrinciple.corePrinciple}
                        />
                      </p>
                    ) : (
                      <p className="subtle">尚未完成概念校准</p>
                    )}
                    {trail.verification && (
                      <div className="trail-verification">
                        <span
                          className={
                            "pill " +
                            (trail.verification.eligible ? "status-pill" : "")
                          }
                        >
                          {trail.verification.tierLabel} ·{" "}
                          {trail.verification.metCount}/
                          {trail.verification.totalCount} 要点
                        </span>
                        {trail.verification.stance && (
                          <span className="trail-stance">
                            {trail.verification.stance}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {progress && progress.lensDeck.length > 0 && (
        <div className="panel lens-deck-section">
          <h2>本课结论卡（{progress.lensDeck.length}）</h2>
          <div className="lens-grid">
            {progress.lensDeck.map((item) => (
              <article className="lens-card" key={item.id}>
                <div className="row">
                  <strong className="lens-title">{item.lens.title}</strong>
                  <button
                    className="text-button"
                    onClick={() => open(item.sessionId)}
                  >
                    回看 →
                  </button>
                </div>
                <p className="lens-principle">
                  <HighlightedText text={item.lens.corePrinciple} />
                </p>
                <div className="lens-compare">
                  <div className="compare-trap">
                    <span className="compare-label trap">常见误判</span>
                    <p>
                      <HighlightedText text={item.lens.trap} />
                    </p>
                  </div>
                  <div className="compare-truth">
                    <span className="compare-label truth">实际机制</span>
                    <p>
                      <HighlightedText text={item.lens.truth} />
                    </p>
                  </div>
                </div>
                <ul className="lens-checks">
                  {item.lens.checkpoints.map((cp, idx) => (
                    <li key={idx}>
                      <HighlightedText text={cp} />
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      )}

      {state.sessions.length === 0 && (
        <div className="panel empty">
          从首页挑一个现实问题开始，这里会沉淀你的本课结论卡、认知演变档案与回答草稿。
        </div>
      )}

      {state.sessions.length > 0 && (
        <div className="session-list">
          {state.sessions.map((s) => {
            const latestDraft = [...s.attempts]
              .reverse()
              .find((a) => a.contribution.text.trim())?.contribution;
            return (
              <article className="panel" key={s.id}>
                <div className="row">
                  <div>
                    <h2>{s.plan?.title || s.topic}</h2>
                    <p className="subtle">
                      {date(s.createdAt)}
                      {s.mode === "recall" ? " · 延迟回访" : ""}
                      {s.mentalLens ? ` · ${s.mentalLens.title}` : ""}
                    </p>
                  </div>
                  <button className="secondary" onClick={() => open(s.id)}>
                    查看
                  </button>
                </div>
                {s.needsConsolidation && (
                  <p className="subtle">回访有波动，建议再练一次巩固。</p>
                )}
                {latestDraft && (
                  <div className="draft-preview">
                    <strong>
                      {s.originQuestion || s.targetQuestion
                        ? "知乎草稿"
                        : "回复草稿"}
                    </strong>
                    <p className="prose">
                      {latestDraft.text.slice(0, 140)}
                      {latestDraft.text.length > 140 ? "…" : ""}
                    </p>
                  </div>
                )}
                {s.recalls
                  .filter((r) => !r.completedAt)
                  .map((r) => (
                    <div className="recall row" key={r.id}>
                      <span>
                        {r.dueAt > Date.now()
                          ? `${date(r.dueAt)} 后解锁 24 小时回访`
                          : "已满 24 小时，可以开始回访"}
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
                  <summary>管理记录</summary>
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
      </details>
    </section>
  );
}

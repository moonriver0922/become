"use client";
import ConceptGraph from "./ConceptGraph";
import { learningPaths } from "../../src/domains/finance/framework";
import { useState } from "react";
import type { State, Run } from "./types";
const date = (value: number) => new Date(value).toLocaleDateString("zh-CN");
export default function FinanceAtlas({
  state,
  open,
  run,
  busy,
}: {
  state: State;
  run: Run;
  busy: boolean;
  open: (id: string) => void;
}) {
  const domains = state.financeMap;
  const latest = state.sessions[0];
  const home = domains.find((d) =>
    d.concepts.some((c) => c.units.some((u) => u.id === latest?.nodeId)),
  );
  const [selected, select] = useState(home?.id || domains[0].id);
  const [showTrail, setShowTrail] = useState<string | null>(null);
  const region = domains.find((d) => d.id === selected) || domains[0];
  const trails = state.sessions.filter(
    (s) =>
      s.continuationFromId &&
      state.sessions.some((p) => p.id === s.continuationFromId),
  );
  const ids = new Set(region.concepts.flatMap((c) => c.units.map((u) => u.id)));
  const history = state.sessions.filter((s) => s.nodeId && ids.has(s.nodeId));
  const pending = state.sessions.filter((s) => !s.nodeId);
  const all = region.concepts.flatMap((c) =>
    c.units.flatMap((u) => u.objectives),
  );
  return (
    <section className="finance-atlas">
      <div className="atlas-heading">
        <div>
          <h2>我的知识世界</h2>
          <span className="subtle atlas-sub">金融学 · 7 大领域 · 点击节点查看与回看原课</span>
        </div>
        {latest && (
          <button className="text-button" onClick={() => open(latest.id)}>
            最近的问题 · {latest.topic}
          </button>
        )}
      </div>
      <ConceptGraph state={state} open={open} run={run} busy={busy}/>
      <details><summary>查看领域、目标与证据清单</summary>
      <h3>我的问题怎样连起来</h3>
      {!trails.length && (
        <p className="subtle">
          在实践中留下一个追问，就能从这里找回当时的判断。
        </p>
      )}
      {trails.map((s) => {
        const path = state.explorationPaths?.[s.id] || s.continuation;
        if (!path) return null;
        const parent = state.sessions.find((p) => p.id === path.fromId)!;
        const linkCriterion =
          parent.nodeId === "FIN-PROFIT" && s.nodeId === "FIN-BALANCE-WC"
            ? "WC-O1"
            : parent.nodeId === "FIN-PROFIT" && s.nodeId === "FIN-LIQUIDITY-DUE"
              ? "DUE-O1"
              : parent.nodeId === "FIN-DISCOUNT" && s.nodeId === "FIN-DURATION"
                ? "DUR-O1"
                : null;
        const proof =
          linkCriterion &&
          domains
            .flatMap((d) =>
              d.concepts.flatMap((c) => c.units.flatMap((u) => u.objectives)),
            )
            .find((o) => o.id === linkCriterion)
            ?.proofs.find((p) => p.sessionId === s.id);
        return (
          <article className="atlas-route" key={s.id}>
            <button
              aria-expanded={showTrail === s.id}
              onClick={() => setShowTrail(showTrail === s.id ? null : s.id)}
            >
              <span className="route-stop">
                <small>起点</small>
                {parent.topic}
              </span>
              <span className="route-line" aria-hidden="true">
                →
              </span>
              <span className="route-stop">
                <small>追问</small>
                {path.followUp}
              </span>
              <small>{proof ? "已独立说明联系" : "亲自探索过"}</small>
            </button>
            {showTrail === s.id && (
              <div>
                <p>当时的判断</p>
                <blockquote>{path.judgment || "当时未留下判断"}</blockquote>
                {proof && <blockquote>{proof.quote}</blockquote>}
                <button className="text-button" onClick={() => open(parent.id)}>
                  回到起点
                </button>
                <button className="text-button" onClick={() => open(s.id)}>
                  打开这次追问
                </button>
              </div>
            )}
          </article>
        );
      })}
      <div className="atlas-paths">
        {learningPaths.map((path) => (
          <div key={path.title}>
            <h3>{path.title}</h3>
            <div className="editorial-path">
              {path.steps.map((step) => {
                const location = domains.find((d) =>
                  d.concepts.some((c) => c.units.some((u) => u.id === step.id)),
                );
                return (
                  <button
                    className="text-button"
                    key={step.id}
                    aria-label={step.label}
                    onClick={() => location && select(location.id)}
                  >
                    {step.label}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <nav aria-label="按金融领域查看" className="atlas-domains">
        {domains.map((d) => {
          const objectives = d.concepts.flatMap((c) =>
            c.units.flatMap((u) => u.objectives),
          );
          return (
            <button
              type="button"
              key={d.id}
              aria-pressed={d.id === region.id}
              onClick={() => select(d.id)}
            >
              <strong>{d.name}</strong>
              <small>
                {objectives.filter((o) => o.proofs.length).length} /{" "}
                {objectives.length} 个目标独立通过
              </small>
            </button>
          );
        })}
      </nav>
      <div className="atlas-region" aria-live="polite">
        <h3>{region.name}</h3>
        <p>
          {all.length} 个已开放目标中，
          {all.filter((o) => o.proofs.length).length} 个独立通过
        </p>
        {region.concepts.map((c) => (
          <details key={c.id} className="atlas-concept">
            <summary>
              {c.title}
              <small>
                {c.units.length
                  ? c.units.length + " 个可练习主题"
                  : "已收录方向 · 待补资料"}
              </small>
            </summary>
            {c.units.map((u) => (
              <section key={u.id}>
                <h4>{u.title}</h4>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() =>
                    void run("create", null, {
                      nodeId: u.id,
                      instantStart: true,
                    })
                  }
                >
                  进入这项目标练习 →
                </button>
                <ul>
                  {u.objectives.map((o) => (
                    <li key={o.id}>
                      <p>{o.label}</p>
                      <small>
                        {o.needsReview ? "待巩固 · " : ""}
                        {o.proofs.some((p) => p.kind === "Retained")
                          ? "隔日已稳固"
                          : o.proofs.length
                            ? "已独立说明"
                            : o.practised
                              ? "练习过这个主题"
                              : "可练习"}
                      </small>
                      {o.proofs.slice(0, 2).map((p) => (
                        <blockquote key={p.sessionId + p.at + p.kind}>
                          {p.quote}
                          <button
                            className="text-button"
                            onClick={() => open(p.sessionId)}
                          >
                            {date(p.at)} · 查看作答
                          </button>
                        </blockquote>
                      ))}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </details>
        ))}
        {history.map((s) => (
          <button key={s.id} className="text-button" onClick={() => open(s.id)}>
            {s.topic} ↗
          </button>
        ))}
      </div>
      {!!pending.length && (
        <details>
          <summary>框架外的探索 · {pending.length}</summary>
          {pending.map((s) => (
            <p key={s.id}>
              <button className="text-button" onClick={() => open(s.id)}>
                {s.topic}
              </button>
            </p>
          ))}
        </details>
      )}
      </details>
    </section>
  );
}

"use client";
import { useEffect, useRef, useState } from "react";
import { learningPaths } from "../../src/domains/finance/framework";
import type { State, Run } from "./types";

const timestamp = (at: number) =>
  new Date(at).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
function locationKey() {
  return new URLSearchParams(window.location.hash.slice(1)).get("map") || "";
}
export default function ConceptGraph({
  state,
  open,
  run,
  busy,
}: {
  state: State;
  open: (id: string) => void;
  run: Run;
  busy: boolean;
}) {
  const domains = state.financeMap;
  const concepts = domains.flatMap((d) =>
    d.concepts.map((c) => ({ ...c, domain: d.id })),
  );
  const locate = (unit: string | null) =>
    concepts.find((c) => c.units.some((u) => u.id === unit));
  const recent = state.sessions.find((s) => locate(s.nodeId));
  const [selection, setSelection] = useState(""),
    [expanded, setExpanded] = useState(false);
  const origin = useRef<HTMLButtonElement | null>(null);
  const panel = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const restore = () => {
      setSelection(locationKey());
      setExpanded(false);
    };
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, []);
  function select(key: string, button?: HTMLButtonElement) {
    if (button) origin.current = button;
    setSelection(key);
    setExpanded(false);
    window.location.hash = "map=" + encodeURIComponent(key);
  }
  const allEdges = state.sessions.flatMap((child) => {
    const path = state.explorationPaths?.[child.id] || child.continuation;
    const parent = path && state.sessions.find((s) => s.id === path.fromId);
    const from = parent && locate(parent.nodeId),
      to = locate(child.nodeId);
    if (!path || !parent || !from || !to) return [];
    // Strong edges require the quote binding for this precise pair.
    const bankProof =
      from.id === "deposits" && to.id === "settlement"
        ? to.units
            .flatMap((u) => u.objectives)
            .find((o) => o.id === "BS-O2")
            ?.proofs.find((p) => p.sessionId === child.id)?.quote
        : null;
    const proof =
      bankProof ||
      (from.id === "accrual" &&
      to.id === "working-capital" &&
      child.nodeId === "FIN-BALANCE-WC"
        ? child.connectionQuote
        : null);
    return [{ id: "trail-" + child.id, parent, child, path, from, to, proof }];
  });
  const edge = allEdges.find((e) => e.id === selection);
  const node = concepts.find((c) => c.id === selection);
  const domain =
    domains.find(
      (d) => d.id === (node?.domain || edge?.from.domain || selection),
    ) ||
    domains.find((d) => d.id === locate(recent?.nodeId || null)?.domain) ||
    domains[0];
  const history = state.sessions
    .filter((s) => node && locate(s.nodeId)?.id === node.id)
    .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
  const proofs =
    node?.units.flatMap((u) => u.objectives.flatMap((o) => o.proofs)) || [];
  function dismiss() {
    select(domain.id);
    requestAnimationFrame(() => origin.current?.focus());
  }
  useEffect(() => {
    if (node || edge) panel.current?.focus({ preventScroll: true });
  }, [selection, node?.id, edge?.id]);
  const point = (i: number) => ({
    x: 50 + 38 * Math.cos(-Math.PI / 2 + (2 * Math.PI * i) / 7),
    y: 50 + 36 * Math.sin(-Math.PI / 2 + (2 * Math.PI * i) / 7),
  });
  const localEdges = allEdges.filter(
    (e) => e.from.domain === domain.id || e.to.domain === domain.id,
  );
  const catalog = learningPaths
    .flatMap((p) =>
      p.steps
        .slice(1)
        .map((s, i) => ({ from: locate(p.steps[i].id), to: locate(s.id) })),
    )
    .filter(
      (e) =>
        e.from &&
        e.to &&
        e.from.id !== e.to.id &&
        (e.from.domain === domain.id || e.to.domain === domain.id),
    );
  const localIds = [
    ...new Set([
      ...domain.concepts.map((c) => c.id),
      ...catalog.flatMap((e) => [e.from!.id, e.to!.id]),
      ...localEdges.flatMap((e) => [e.from.id, e.to.id]),
    ]),
  ];
  const positions = new Map(
    localIds.map((id, i) => [
      id,
      { x: i % 2 === 0 ? 24 : 76, y: 28 + Math.floor(i / 2) * 70 },
    ]),
  );
  const height = Math.ceil(localIds.length / 2) * 70;
  const external = state.sessions.filter((s) => !locate(s.nodeId));
  return (
    <section className="concept-graph" aria-label="金融知识图谱">
      <div className="graph-spaces">
        <div className="domain-wheel" aria-label="七个金融领域">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {domains.map((d, i) => (
              <line
                key={d.id}
                x1="50"
                y1="50"
                x2={point(i).x}
                y2={point(i).y}
              />
            ))}
          </svg>
          <strong className="wheel-center">金融知识</strong>
          {domains.map((d, i) => (
            <button
              key={d.id}
              className="wheel-button"
              style={{ left: point(i).x + "%", top: point(i).y + "%" }}
              aria-pressed={d.id === domain.id}
              onClick={(e) => select(d.id, e.currentTarget)}
            >
              {d.name}
            </button>
          ))}
        </div>
        <div className="graph-neighborhood">
          <h3>{domain.name}</h3>
          <div className="graph-field" style={{ height }}>
            <svg
              width="100%"
              height={height}
              viewBox={`0 0 100 ${height}`}
              preserveAspectRatio="none"
              aria-label="概念关系"
            >
              {catalog.map((e, i) => {
                const a = positions.get(e.from!.id)!,
                  b = positions.get(e.to!.id)!;
                return (
                  <line
                    key={i}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    className="catalog-line"
                  />
                );
              })}
              {localEdges.map((e, i) => {
                const a = positions.get(e.from.id)!,
                  b = positions.get(e.to.id)!;
                const d =
                  e.from.id === e.to.id
                    ? `M ${a.x} ${a.y} c 22 -46 22 46 0 0`
                    : `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + 12 + (i % 3) * 8} ${b.x} ${b.y}`;
                return (
                  <g
                    key={e.id}
                    role="button"
                    tabIndex={0}
                    aria-label={e.from.title + "到" + e.to.title + "的学习记录"}
                    onClick={() => select(e.id)}
                    onKeyDown={(ev) => {
                      if (ev.key === "Enter" || ev.key === " ") {
                        ev.preventDefault();
                        select(e.id);
                      }
                    }}
                  >
                    <path
                      d={d}
                      vectorEffect="non-scaling-stroke"
                      fill="none"
                      className={e.proof ? "proved-line" : "walked-line"}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth={14}
                      vectorEffect="non-scaling-stroke"
                      style={{ pointerEvents: "stroke", cursor: "pointer" }}
                    />
                  </g>
                );
              })}
            </svg>
            {localIds.map((id) => {
              const c = concepts.find((c) => c.id === id)!,
                p = positions.get(id)!,
                visit = state.sessions.some((s) => locate(s.nodeId)?.id === id);
              return (
                <button
                  key={id}
                  style={{ left: p.x + "%", top: p.y }}
                  className={"concept-button" + (visit ? " visited" : "")}
                  aria-label={c.title}
                  aria-pressed={node?.id === id}
                  onClick={(e) => select(c.id, e.currentTarget)}
                >
                  {c.title}
                  <small>
                    {visit
                      ? "有学习记录"
                      : c.units.length
                        ? "可练习"
                        : "待补资料"}
                  </small>
                </button>
              );
            })}
          </div>
          {localEdges.map((e) => (
            <button
              className="edge-button"
              key={e.id}
              onClick={(ev) => select(e.id, ev.currentTarget)}
            >
              {e.from.id === e.to.id
                ? "同一概念的追问"
                : e.from.title + " → " + e.to.title}{" "}
              · {e.proof ? "已独立说明" : "亲自探索过"}
            </button>
          ))}
        </div>
      </div>
      {(node || edge) && (
        <aside
          className="node-record"
          tabIndex={-1}
          ref={panel}
          aria-label="节点学习记录"
          onKeyDown={(e) => {
            if (e.key === "Escape") dismiss();
          }}
        >
          <button className="node-dismiss text-button" onClick={dismiss}>
            收起
          </button>
          {node && (
            <>
              <h3>{node.title}</h3>
              {!history.length && (
                <p>
                  {node.units.length
                    ? "还没有这项概念的学习记录。"
                    : "这个方向还在补充资料。"}
                </p>
              )}
              {(expanded ? history : history.slice(0, 3)).map((s) => {
                const proof = proofs.find((p) => p.sessionId === s.id);
                return (
                  <button
                    key={s.id}
                    className="lesson-record"
                    onClick={() => open(s.id)}
                  >
                    <strong>{s.topic}</strong>
                    <small>
                      {timestamp(s.createdAt)} ·{" "}
                      {proof
                        ? "已独立说明"
                        : s.closedRound || state.lessonNotes?.[s.id]?.closed
                          ? "已收尾"
                          : s.hasSavedJudgment
                            ? "留下过判断"
                            : "已到访"}
                      {node.units.some(
                        (u) =>
                          u.id === s.nodeId &&
                          u.objectives.some((o) => o.needsReview),
                      )
                        ? " · 待巩固"
                        : ""}
                    </small>
                    <span>
                      {proof?.quote ||
                        state.lessonNotes?.[s.id]?.judgment ||
                        s.closedRound?.judgment ||
                        s.judgmentHistory.at(-1)?.text ||
                        s.diagnosis}
                    </span>
                    <b>打开原课 ↗</b>
                  </button>
                );
              })}
              {!expanded && history.length > 3 && (
                <button onClick={() => setExpanded(true)}>
                  查看更早的课（{history.length - 3}）
                </button>
              )}
              {!history.length &&
                node.units.map((u) => (
                  <button
                    key={u.id}
                    disabled={busy}
                    onClick={() =>
                      void run("create", null, {
                        nodeId: u.id,
                        instantStart: true,
                      })
                    }
                  >
                    {u.title} · 开始练习
                  </button>
                ))}
            </>
          )}
          {edge && (
            <>
              <h3>
                {edge.from.title} → {edge.to.title}
              </h3>
              <p>{edge.parent.topic}</p>
              <blockquote>{edge.path.judgment}</blockquote>
              <p>{edge.path.followUp}</p>
              {edge.proof && <blockquote>{edge.proof}</blockquote>}
              <button onClick={() => open(edge.parent.id)}>打开起点原课</button>
              <button onClick={() => open(edge.child.id)}>打开追问原课</button>
            </>
          )}
        </aside>
      )}
      {!!external.length && (
        <details>
          <summary>其他探索（{external.length}）</summary>
          {external.map((s) => (
            <button
              className="lesson-record"
              key={s.id}
              onClick={() => open(s.id)}
            >
              {s.topic} · {timestamp(s.createdAt)}
            </button>
          ))}
        </details>
      )}
    </section>
  );
}

"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { learningPaths } from "../../src/domains/finance/framework";
import type { State, Run } from "./types";

type DomainPalette = {
  short: string;
  auraFill: string;
  auraStroke: string;
  label: string;
  // 5-tier fill from unexplored (0) to mastered (4)
  fills: [string, string, string, string, string];
  strokes: [string, string, string, string, string];
  textOnDeep: string;
};

export const DOMAIN_PALETTES: Record<string, DomainPalette> = {
  accounts: {
    short: "会计与报表",
    auraFill: "rgba(38, 102, 74, 0.065)",
    auraStroke: "rgba(38, 102, 74, 0.16)",
    label: "#23573f",
    fills: ["#edf4ef", "#cfe2d6", "#7eb197", "#3d7c5e", "#1d5139"],
    strokes: ["#b5cabd", "#6d9d85", "#427e62", "#265d43", "#153d2a"],
    textOnDeep: "#ffffff",
  },
  money: {
    short: "货币与银行",
    auraFill: "rgba(42, 78, 118, 0.065)",
    auraStroke: "rgba(42, 78, 118, 0.16)",
    label: "#284c73",
    fills: ["#eef3f8", "#ccdbe9", "#7fa3c7", "#43709c", "#22466a"],
    strokes: ["#b5c8db", "#7598bc", "#4a76a1", "#2b557d", "#183552"],
    textOnDeep: "#ffffff",
  },
  quant: {
    short: "数量基础",
    auraFill: "rgba(92, 73, 122, 0.065)",
    auraStroke: "rgba(92, 73, 122, 0.16)",
    label: "#534170",
    fills: ["#f2eff7", "#dad2e8", "#a493c2", "#715d96", "#4b396d"],
    strokes: ["#c6bdd6", "#9584b3", "#6d5a90", "#513f73", "#382854"],
    textOnDeep: "#ffffff",
  },
  markets: {
    short: "市场与估值",
    auraFill: "rgba(154, 113, 46, 0.075)",
    auraStroke: "rgba(154, 113, 46, 0.18)",
    label: "#845d20",
    fills: ["#f8f3e9", "#e9dbb8", "#cca86a", "#a47a35", "#765319"],
    strokes: ["#d9caa6", "#c4a369", "#9e7736", "#7a581f", "#573d11"],
    textOnDeep: "#ffffff",
  },
  corporate: {
    short: "公司金融",
    auraFill: "rgba(138, 76, 56, 0.068)",
    auraStroke: "rgba(138, 76, 56, 0.16)",
    label: "#7f4330",
    fills: ["#f7efec", "#e6cdc4", "#c69280", "#9e5e49", "#743b28"],
    strokes: ["#d8bfb6", "#be8d7c", "#9a5f4c", "#784230", "#562c1e"],
    textOnDeep: "#ffffff",
  },
  risk: {
    short: "组合与风险",
    auraFill: "rgba(38, 96, 102, 0.065)",
    auraStroke: "rgba(38, 96, 102, 0.16)",
    label: "#235960",
    fills: ["#edf5f6", "#c8dfe2", "#7ab0b6", "#3d7f86", "#1d5258"],
    strokes: ["#b3cdd0", "#6da1a8", "#417e85", "#255e65", "#153d42"],
    textOnDeep: "#ffffff",
  },
  household: {
    short: "家庭金融",
    auraFill: "rgba(92, 106, 52, 0.068)",
    auraStroke: "rgba(92, 106, 52, 0.16)",
    label: "#53622b",
    fills: ["#f3f6eb", "#d9e2c3", "#a2b475", "#6f8341", "#4b5a23"],
    strokes: ["#c4cfac", "#97a96c", "#6d8041", "#516129", "#374419"],
    textOnDeep: "#ffffff",
  },
};

type AuraBox = {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  labelY: number;
  zoom: [number, number, number, number];
};

const DOMAIN_AURAS: Record<string, AuraBox> = {
  accounts: {
    cx: 262,
    cy: 158,
    rx: 236,
    ry: 120,
    labelY: 54,
    zoom: [8, 18, 510, 286],
  },
  money: {
    cx: 735,
    cy: 154,
    rx: 196,
    ry: 116,
    labelY: 54,
    zoom: [515, 18, 435, 280],
  },
  quant: {
    cx: 175,
    cy: 356,
    rx: 146,
    ry: 74,
    labelY: 298,
    zoom: [10, 266, 340, 200],
  },
  markets: {
    cx: 486,
    cy: 356,
    rx: 164,
    ry: 84,
    labelY: 290,
    zoom: [300, 256, 375, 214],
  },
  corporate: {
    cx: 806,
    cy: 356,
    rx: 138,
    ry: 84,
    labelY: 290,
    zoom: [646, 256, 310, 214],
  },
  household: {
    cx: 256,
    cy: 540,
    rx: 224,
    ry: 96,
    labelY: 462,
    zoom: [14, 428, 485, 224],
  },
  risk: {
    cx: 706,
    cy: 540,
    rx: 224,
    ry: 96,
    labelY: 462,
    zoom: [462, 428, 488, 224],
  },
};

const CONCEPT_COORDS: Record<string, { x: number; y: number }> = {
  // accounts
  accrual: { x: 118, y: 132 },
  "working-capital": { x: 262, y: 112 },
  earnings: { x: 402, y: 132 },
  liquidity: { x: 186, y: 212 },
  statements: { x: 344, y: 212 },
  // money
  deposits: { x: 642, y: 122 },
  settlement: { x: 822, y: 122 },
  exchange: { x: 646, y: 206 },
  transmission: { x: 824, y: 206 },
  // quant
  time: { x: 118, y: 360 },
  uncertainty: { x: 236, y: 360 },
  // markets
  bonds: { x: 386, y: 358 },
  valuation: { x: 494, y: 334 },
  derivatives: { x: 582, y: 390 },
  // corporate
  capital: { x: 744, y: 334 },
  payout: { x: 868, y: 334 },
  projects: { x: 806, y: 398 },
  // household
  credit: { x: 120, y: 514 },
  purchasing: { x: 268, y: 514 },
  budget: { x: 182, y: 586 },
  insurance: { x: 360, y: 582 },
  // risk
  sensitivity: { x: 576, y: 514 },
  correlation: { x: 734, y: 514 },
  fees: { x: 630, y: 586 },
  hedges: { x: 820, y: 582 },
};

const FULL_VIEWBOX: [number, number, number, number] = [0, 0, 960, 650];

const timestamp = (at: number) =>
  new Date(at).toLocaleString("zh-CN", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

function locationKey() {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.hash.slice(1)).get("map") || "";
}

export type MasteryTier = 0 | 1 | 2 | 3 | 4;

export function conceptMasteryTier(input: {
  totalObjectives: number;
  provedObjectives: number;
  retainedObjectives: number;
  sessionCount: number;
  hasJudgment: boolean;
}): MasteryTier {
  if (
    input.retainedObjectives > 0 ||
    (input.totalObjectives > 0 &&
      input.provedObjectives >= input.totalObjectives)
  ) {
    return 4;
  }
  if (input.provedObjectives > 0) return 3;
  if (input.hasJudgment || input.sessionCount >= 2) return 2;
  if (input.sessionCount > 0) return 1;
  return 0;
}

const TIER_LABELS: Record<MasteryTier, string> = {
  0: "未探索",
  1: "已到访",
  2: "已留下判断",
  3: "部分目标独立证成",
  4: "已独立掌握",
};

function curveBetween(
  a: { x: number; y: number },
  b: { x: number; y: number },
  bend = 22,
) {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  // Gentle perpendicular offset so cross-domain paths feel organic
  const nx = (-dy / len) * bend;
  const ny = (dx / len) * bend;
  return `M ${a.x} ${a.y} Q ${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${b.x} ${b.y}`;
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
  const concepts = useMemo(
    () =>
      domains.flatMap((d) =>
        d.concepts.map((c, idx) => ({
          ...c,
          domain: d.id,
          domainName: d.name,
          idxInDomain: idx,
        })),
      ),
    [domains],
  );

  const locate = (unit: string | null) =>
    concepts.find((c) => c.units.some((u) => u.id === unit));

  const [selection, setSelection] = useState("");
  const [focusDomain, setFocusDomain] = useState<string>("all");
  const [expanded, setExpanded] = useState(false);
  const origin = useRef<SVGElement | HTMLButtonElement | null>(null);
  const panel = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const restore = () => {
      const k = locationKey();
      setSelection(k);
      setExpanded(false);
      if (domains.some((d) => d.id === k)) {
        setFocusDomain(k);
      }
    };
    restore();
    window.addEventListener("hashchange", restore);
    return () => window.removeEventListener("hashchange", restore);
  }, [domains]);

  function select(key: string, trigger?: SVGElement | HTMLButtonElement | null) {
    if (trigger) origin.current = trigger;
    setSelection(key);
    setExpanded(false);
    if (typeof window !== "undefined") {
      window.location.hash = "map=" + encodeURIComponent(key);
    }
  }

  function dismiss() {
    setSelection("");
    setExpanded(false);
    if (typeof window !== "undefined") {
      window.location.hash = "map=";
    }
    requestAnimationFrame(() => origin.current?.focus());
  }

  // Compute position for every concept (with safe fallback inside its domain aura)
  const positions = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const c of concepts) {
      const preset = CONCEPT_COORDS[c.id];
      if (preset) {
        map.set(c.id, preset);
      } else {
        const aura = DOMAIN_AURAS[c.domain] || { cx: 480, cy: 360, rx: 120, ry: 80 };
        const angle = (c.idxInDomain / 4) * Math.PI * 2;
        map.set(c.id, {
          x: Math.round(aura.cx + Math.cos(angle) * (aura.rx * 0.5)),
          y: Math.round(aura.cy + Math.sin(angle) * (aura.ry * 0.5)),
        });
      }
    }
    return map;
  }, [concepts]);

  // Compute rich objective-level mastery metrics per concept directly from finance-progress.ts
  const metricsByConcept = useMemo(() => {
    const map = new Map<
      string,
      {
        history: State["sessions"];
        totalObjectives: number;
        provedObjectives: number;
        retainedObjectives: number;
        needsReview: boolean;
        deepDiveCount: number;
        hasJudgment: boolean;
        tier: MasteryTier;
        radius: number;
      }
    >();
    for (const c of concepts) {
      const history = state.sessions
        .filter((s) => locate(s.nodeId)?.id === c.id)
        .sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
      const allObjectives = c.units.flatMap((u) => u.objectives);
      const totalObjectives = allObjectives.length;
      const provedObjectives = allObjectives.filter(
        (o) => o.proofs.length > 0,
      ).length;
      const retainedObjectives = allObjectives.filter((o) =>
        o.proofs.some((p) => p.kind === "Retained"),
      ).length;
      const needsReview = allObjectives.some((o) => o.needsReview);
      const hasJudgment = history.some(
        (s) =>
          s.hasSavedJudgment ||
          Boolean(s.closedRound) ||
          Boolean(s.collectedRoundAt) ||
          Boolean(state.lessonNotes?.[s.id]?.closed),
      );
      const deepDiveCount = history.filter((child) => {
        const path = state.explorationPaths?.[child.id] || child.continuation;
        const parent = path && state.sessions.find((x) => x.id === path.fromId);
        return Boolean(parent && locate(parent.nodeId)?.id === c.id);
      }).length;
      const tier = conceptMasteryTier({
        totalObjectives,
        provedObjectives,
        retainedObjectives,
        sessionCount: history.length,
        hasJudgment,
      });
      const baseRadii: Record<MasteryTier, number> = {
        0: 14,
        1: 17,
        2: history.length >= 3 ? 22 : 20,
        3: 23,
        4: 26,
      };
      map.set(c.id, {
        history,
        totalObjectives,
        provedObjectives,
        retainedObjectives,
        needsReview,
        deepDiveCount,
        hasJudgment,
        tier,
        radius: baseRadii[tier],
      });
    }
    return map;
  }, [concepts, state.sessions, state.lessonNotes, state.explorationPaths]);

  // Build individual transitions, filtering out same-concept self-loops (D-041: no self-loops!)
  // and merging cross-concept transitions by canonical pair.
  type TransitionItem = {
    id: string;
    parent: State["sessions"][number];
    child: State["sessions"][number];
    path: NonNullable<State["sessions"][number]["continuation"]>;
    from: (typeof concepts)[number];
    to: (typeof concepts)[number];
    proof: string | null;
  };
  type MergedEdge = {
    id: string;
    a: (typeof concepts)[number];
    b: (typeof concepts)[number];
    items: TransitionItem[];
    hasProof: boolean;
  };

  const mergedEdges = useMemo(() => {
    const raw: TransitionItem[] = state.sessions.flatMap((child) => {
      const path = state.explorationPaths?.[child.id] || child.continuation;
      const parent = path && state.sessions.find((s) => s.id === path.fromId);
      const from = parent && locate(parent.nodeId);
      const to = locate(child.nodeId);
      // Skip self-loops: same-concept deepening is expressed by node depth & history count
      if (!path || !parent || !from || !to || from.id === to.id) return [];
      const bankProof =
        from.id === "deposits" && to.id === "settlement"
          ? to.units
              .flatMap((u) => u.objectives)
              .find((o) => o.id === "BS-O2")
              ?.proofs.find((p) => p.sessionId === child.id)?.quote || null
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
    const groups = new Map<string, MergedEdge>();
    for (const item of raw) {
      const pairIds = [item.from.id, item.to.id].sort();
      const key = "edge-" + pairIds[0] + "--" + pairIds[1];
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(item);
        if (item.proof) existing.hasProof = true;
      } else {
        groups.set(key, {
          id: key,
          a: item.from,
          b: item.to,
          items: [item],
          hasProof: Boolean(item.proof),
        });
      }
    }
    return [...groups.values()];
  }, [state.sessions, state.explorationPaths, concepts]);

  // Curated catalog backbone edges (deduplicated, excluding self-loops and already-walked pairs)
  const catalogEdges = useMemo(() => {
    const walkedPairs = new Set(mergedEdges.map((e) => e.id));
    const seen = new Set<string>();
    const out: Array<{
      id: string;
      from: (typeof concepts)[number];
      to: (typeof concepts)[number];
    }> = [];
    for (const p of learningPaths) {
      for (let i = 1; i < p.steps.length; i++) {
        const from = locate(p.steps[i - 1].id);
        const to = locate(p.steps[i].id);
        if (!from || !to || from.id === to.id) continue;
        const pairKey = "edge-" + [from.id, to.id].sort().join("--");
        if (seen.has(pairKey) || walkedPairs.has(pairKey)) continue;
        seen.add(pairKey);
        out.push({ id: "cat-" + pairKey, from, to });
      }
    }
    return out;
  }, [concepts, mergedEdges]);

  const selectedEdge = mergedEdges.find(
    (e) => e.id === selection || e.items.some((it) => it.id === selection),
  );
  const selectedNode = concepts.find((c) => c.id === selection);

  useEffect(() => {
    if (selectedNode || selectedEdge) {
      panel.current?.focus({ preventScroll: true });
    }
  }, [selection, selectedNode?.id, selectedEdge?.id]);

  // Active neighborhood for subtle focus dimming when a node or edge is selected
  const activeConceptIds = useMemo(() => {
    if (!selectedNode && !selectedEdge) return null;
    const set = new Set<string>();
    if (selectedNode) {
      set.add(selectedNode.id);
      for (const e of mergedEdges) {
        if (e.a.id === selectedNode.id) set.add(e.b.id);
        if (e.b.id === selectedNode.id) set.add(e.a.id);
      }
      for (const c of catalogEdges) {
        if (c.from.id === selectedNode.id) set.add(c.to.id);
        if (c.to.id === selectedNode.id) set.add(c.from.id);
      }
    }
    if (selectedEdge) {
      set.add(selectedEdge.a.id);
      set.add(selectedEdge.b.id);
    }
    return set;
  }, [selectedNode, selectedEdge, mergedEdges, catalogEdges]);

  const vb =
    focusDomain !== "all" && DOMAIN_AURAS[focusDomain]
      ? DOMAIN_AURAS[focusDomain].zoom
      : FULL_VIEWBOX;

  const selectedMetrics = selectedNode
    ? metricsByConcept.get(selectedNode.id)
    : undefined;
  const selectedProofs =
    selectedNode?.units.flatMap((u) => u.objectives.flatMap((o) => o.proofs)) ||
    [];
  const external = state.sessions.filter((s) => !locate(s.nodeId));

  return (
    <section
      className="constellation-world"
      aria-label="我的知识世界 · 金融知识星图"
    >
      <div className="constellation-toolbar">
        <div
          className="constellation-domain-chips"
          role="tablist"
          aria-label="按金融领域缩放视图"
        >
          <button
            type="button"
            role="tab"
            aria-selected={focusDomain === "all"}
            className={
              "domain-chip" + (focusDomain === "all" ? " active" : "")
            }
            onClick={() => setFocusDomain("all")}
          >
            全部 7 大领域
          </button>
          {domains.map((d) => {
            const pal = DOMAIN_PALETTES[d.id] || DOMAIN_PALETTES.accounts;
            return (
              <button
                key={d.id}
                type="button"
                role="tab"
                aria-selected={focusDomain === d.id}
                className={
                  "domain-chip" + (focusDomain === d.id ? " active" : "")
                }
                onClick={() => setFocusDomain(d.id)}
              >
                <span
                  className="domain-chip-dot"
                  style={{ background: pal.fills[3] }}
                  aria-hidden="true"
                />
                {pal.short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="constellation-stage">
        <svg
          className="constellation-svg"
          viewBox={vb.join(" ")}
          role="img"
          aria-label="个人金融知识星图，颜色由浅入深反映独立掌握证据，点击圆点或连线查看历史原课"
        >
          {/* Layer 1: Soft translucent domain aura clouds */}
          {domains.map((d) => {
            const aura = DOMAIN_AURAS[d.id];
            const pal = DOMAIN_PALETTES[d.id] || DOMAIN_PALETTES.accounts;
            if (!aura) return null;
            const dimmed =
              focusDomain !== "all" && focusDomain !== d.id;
            return (
              <g
                key={d.id}
                className={"domain-aura" + (dimmed ? " is-dim" : "")}
              >
                <ellipse
                  cx={aura.cx}
                  cy={aura.cy}
                  rx={aura.rx}
                  ry={aura.ry}
                  fill={pal.auraFill}
                  stroke={pal.auraStroke}
                  strokeWidth={1.2}
                  strokeDasharray="4 4"
                />
                <text
                  x={aura.cx}
                  y={aura.labelY}
                  textAnchor="middle"
                  fill={pal.label}
                  className="domain-aura-label"
                >
                  {pal.short}
                </text>
              </g>
            );
          })}

          {/* Layer 2: Curated unwalked catalog backbone paths (pale dashed curves) */}
          {catalogEdges.map((e) => {
            const a = positions.get(e.from.id)!;
            const b = positions.get(e.to.id)!;
            const isDim =
              activeConceptIds !== null &&
              (!activeConceptIds.has(e.from.id) ||
                !activeConceptIds.has(e.to.id));
            return (
              <path
                key={e.id}
                d={curveBetween(a, b, 16)}
                fill="none"
                className={"constellation-catalog-edge" + (isDim ? " is-dim" : "")}
              />
            );
          })}

          {/* Layer 3: Merged personally walked & independently proved cross-concept edges */}
          {mergedEdges.map((edge, idx) => {
            const a = positions.get(edge.a.id)!;
            const b = positions.get(edge.b.id)!;
            const pal =
              DOMAIN_PALETTES[edge.b.domain] || DOMAIN_PALETTES.accounts;
            const isSelected = selectedEdge?.id === edge.id;
            const isDim =
              activeConceptIds !== null &&
              !isSelected &&
              (!activeConceptIds.has(edge.a.id) ||
                !activeConceptIds.has(edge.b.id));
            const strokeW = edge.hasProof
              ? 4.2
              : Math.min(3.4, 2.2 + (edge.items.length - 1) * 0.45);
            const pathD = curveBetween(a, b, idx % 2 === 0 ? 22 : -22);
            return (
              <g
                key={edge.id}
                role="button"
                tabIndex={0}
                className={
                  "constellation-edge-group" +
                  (isSelected ? " is-selected" : "") +
                  (isDim ? " is-dim" : "")
                }
                aria-label={`${edge.a.title}与${edge.b.title}之间的 ${edge.items.length} 次跨概念探索${edge.hasProof ? "（已独立说明）" : ""}`}
                onClick={(ev) => select(edge.id, ev.currentTarget)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    select(edge.id, ev.currentTarget);
                  }
                }}
              >
                <path
                  d={pathD}
                  fill="none"
                  stroke={edge.hasProof ? pal.fills[4] : pal.fills[3]}
                  strokeWidth={strokeW}
                  strokeLinecap="round"
                  className={
                    edge.hasProof
                      ? "constellation-edge-proved"
                      : "constellation-edge-walked"
                  }
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={18}
                  style={{ cursor: "pointer" }}
                />
              </g>
            );
          })}

          {/* Layer 4: Organic circular concept nodes with real objective-level mastery encoding */}
          {concepts.map((c) => {
            const pos = positions.get(c.id)!;
            const pal = DOMAIN_PALETTES[c.domain] || DOMAIN_PALETTES.accounts;
            const m = metricsByConcept.get(c.id)!;
            const isSelected = selectedNode?.id === c.id;
            const isDim =
              activeConceptIds !== null && !activeConceptIds.has(c.id);
            const isGap = c.units.length === 0;
            const r = m.radius;
            const ringR = r + 4.5;
            const ringCircum = 2 * Math.PI * ringR;
            const proofRatio =
              m.totalObjectives > 0 ? m.provedObjectives / m.totalObjectives : 0;
            const showArc =
              m.totalObjectives > 0 &&
              m.provedObjectives > 0 &&
              m.provedObjectives < m.totalObjectives;

            return (
              <g
                key={c.id}
                role="button"
                tabIndex={0}
                data-concept={c.id}
                data-domain={c.domain}
                data-tier={m.tier}
                data-needs-review={m.needsReview ? "true" : "false"}
                className={
                  "constellation-node" +
                  (isSelected ? " is-selected" : "") +
                  (isDim ? " is-dim" : "") +
                  (isGap ? " is-gap" : "")
                }
                aria-label={`${c.title}（${pal.short} · ${TIER_LABELS[m.tier]}${m.totalObjectives ? ` · ${m.provedObjectives}/${m.totalObjectives} 目标已独立证成` : " · 待补资料"}${m.needsReview ? " · 待巩固" : ""}${m.history.length ? ` · ${m.history.length} 次学习` : ""}）`}
                aria-pressed={isSelected}
                onClick={(ev) => select(c.id, ev.currentTarget)}
                onKeyDown={(ev) => {
                  if (ev.key === "Enter" || ev.key === " ") {
                    ev.preventDefault();
                    select(c.id, ev.currentTarget);
                  }
                }}
              >
                {/* Invisible generous hit area for touch & mouse */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={Math.max(28, r + 8)}
                  fill="transparent"
                />
                {/* Selection glow halo */}
                {isSelected && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r + 8}
                    fill="none"
                    stroke={pal.strokes[4]}
                    strokeWidth={2}
                    opacity={0.55}
                  />
                )}
                {/* Needs-review subtle amber dashed outer ring */}
                {m.needsReview && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r + 6.5}
                    fill="none"
                    stroke="#c98528"
                    strokeWidth={2}
                    strokeDasharray="4 3"
                  />
                )}
                {/* Retained mastery double halo */}
                {m.retainedObjectives > 0 && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r + 4.5}
                    fill="none"
                    stroke={pal.strokes[4]}
                    strokeWidth={1.6}
                    opacity={0.75}
                  />
                )}
                {/* Partial objective coverage arc */}
                {showArc && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={ringR}
                    fill="none"
                    stroke={pal.fills[4]}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeDasharray={`${(ringCircum * proofRatio).toFixed(1)} ${ringCircum.toFixed(1)}`}
                    transform={`rotate(-90 ${pos.x} ${pos.y})`}
                  />
                )}
                {/* Primary circular concept star */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r}
                  fill={isGap ? "#f7f6f1" : pal.fills[m.tier]}
                  stroke={isGap ? "#c8c9c2" : pal.strokes[m.tier]}
                  strokeWidth={m.tier >= 3 ? 2 : 1.5}
                  strokeDasharray={m.tier === 0 ? "3 3" : undefined}
                />
                {/* Subtle inner dot for mastered nodes */}
                {m.tier === 4 && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={4}
                    fill={pal.textOnDeep}
                    opacity={0.85}
                  />
                )}
                {/* Count badge for multi-round deepening (replaces cluttered self-loops) */}
                {m.history.length >= 2 && (
                  <g transform={`translate(${pos.x + r * 0.78}, ${pos.y - r * 0.72})`}>
                    <circle
                      r={9.5}
                      fill="#ffffff"
                      stroke={pal.strokes[Math.max(2, m.tier) as MasteryTier]}
                      strokeWidth={1.4}
                    />
                    <text
                      y={3.5}
                      textAnchor="middle"
                      fill={pal.label}
                      className="node-count-text"
                    >
                      {m.history.length}
                    </text>
                  </g>
                )}
                {/* Concept title */}
                <text
                  x={pos.x}
                  y={pos.y + r + 16}
                  textAnchor="middle"
                  className={
                    "constellation-node-label" +
                    (m.tier >= 2 ? " is-active" : "") +
                    (isGap ? " is-gap" : "")
                  }
                >
                  {c.title}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Contextual compact popover card (anchored on desktop, bottom sheet on mobile) */}
        {(selectedNode || selectedEdge) && (
          <aside
            className="constellation-card"
            tabIndex={-1}
            ref={panel}
            aria-label="节点学习记录"
            onKeyDown={(e) => {
              if (e.key === "Escape") dismiss();
            }}
          >
            <div className="constellation-card-head">
              {selectedNode && (
                <div className="constellation-card-title">
                  <span
                    className="constellation-domain-tag"
                    style={{
                      color:
                        (
                          DOMAIN_PALETTES[selectedNode.domain] ||
                          DOMAIN_PALETTES.accounts
                        ).label,
                      background: (
                        DOMAIN_PALETTES[selectedNode.domain] ||
                        DOMAIN_PALETTES.accounts
                      ).fills[0],
                    }}
                  >
                    {
                      (
                        DOMAIN_PALETTES[selectedNode.domain] ||
                        DOMAIN_PALETTES.accounts
                      ).short
                    }
                  </span>
                  <h3>{selectedNode.title}</h3>
                </div>
              )}
              {selectedEdge && (
                <div className="constellation-card-title">
                  <span className="constellation-domain-tag">跨概念探索</span>
                  <h3>
                    {selectedEdge.a.title} ↔ {selectedEdge.b.title}
                  </h3>
                </div>
              )}
              <button
                type="button"
                className="node-dismiss text-button"
                onClick={dismiss}
              >
                收起
              </button>
            </div>

            {selectedNode && selectedMetrics && (
              <>
                <p className="constellation-evidence-line">
                  <span>{TIER_LABELS[selectedMetrics.tier]}</span>
                  {selectedMetrics.totalObjectives > 0 && (
                    <span>
                      · 独立证成 {selectedMetrics.provedObjectives}/
                      {selectedMetrics.totalObjectives} 目标
                    </span>
                  )}
                  {selectedMetrics.deepDiveCount > 0 && (
                    <span>· 节点内深入 {selectedMetrics.deepDiveCount} 次</span>
                  )}
                  {selectedMetrics.needsReview && (
                    <span className="needs-review-tag">· 待巩固</span>
                  )}
                </p>

                {selectedMetrics.history.length === 0 ? (
                  <p className="subtle">
                    {selectedNode.units.length
                      ? "还没有这个概念的学习记录，可以从下面的入口直接开始。"
                      : "这个方向已纳入金融地图，权威资料与实践案例正在补充中。"}
                  </p>
                ) : (
                  <div className="constellation-lesson-list">
                    {(expanded
                      ? selectedMetrics.history
                      : selectedMetrics.history.slice(0, 3)
                    ).map((s) => {
                      const proof = selectedProofs.find(
                        (p) => p.sessionId === s.id,
                      );
                      return (
                        <button
                          key={s.id}
                          type="button"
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
                          </small>
                          <span>
                            {proof?.quote ||
                              state.lessonNotes?.[s.id]?.judgment ||
                              s.closedRound?.judgment ||
                              s.judgmentHistory.at(-1)?.text ||
                              s.diagnosis ||
                              "点击打开当时的原课记录"}
                          </span>
                          <b>打开原课 ↗</b>
                        </button>
                      );
                    })}
                    {selectedMetrics.history.length > 3 && (
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => setExpanded((v) => !v)}
                      >
                        {expanded
                          ? "只看最近 3 次"
                          : `查看全部 ${selectedMetrics.history.length} 次记录`}
                      </button>
                    )}
                  </div>
                )}

                {selectedNode.units.length > 0 && (
                  <div className="constellation-card-actions">
                    {selectedNode.units.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        className="secondary"
                        disabled={busy}
                        onClick={() =>
                          void run("create", null, {
                            nodeId: u.id,
                            instantStart: true,
                          })
                        }
                      >
                        进入「{u.title}」→
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {selectedEdge && (
              <div className="constellation-edge-list">
                <p className="subtle">
                  共记录 {selectedEdge.items.length} 次跨概念探索
                  {selectedEdge.hasProof ? "（含独立证成依据）" : ""}
                </p>
                {selectedEdge.items.map((item) => (
                  <div className="constellation-edge-item" key={item.id}>
                    <p className="edge-step-label">
                      从「{item.from.title}」追问到「{item.to.title}」
                    </p>
                    <p className="edge-q">{item.path.followUp}</p>
                    {item.path.judgment && (
                      <blockquote>{item.path.judgment}</blockquote>
                    )}
                    {item.proof && (
                      <p className="edge-proof-line">
                        已独立说明 · {item.proof}
                      </p>
                    )}
                    <div className="actions">
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => open(item.parent.id)}
                      >
                        打开起点课 ↗
                      </button>
                      <button
                        type="button"
                        className="text-button"
                        onClick={() => open(item.child.id)}
                      >
                        打开追问课 ↗
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Calm visual legend explaining color depth & outer halos */}
      <div className="constellation-legend" aria-label="图谱视觉图例">
        <span className="legend-scale">
          <i className="legend-dot d0" />
          未探索
          <i className="legend-dot d1" />
          已留判断
          <i className="legend-dot d2" />
          部分证成
          <i className="legend-dot d3" />
          独立掌握
        </span>
        <span className="legend-sep">·</span>
        <span>由浅入深，反映真实独立掌握证据</span>
        <span className="legend-sep">·</span>
        <span className="legend-review">
          <i className="legend-ring-review" />
          待巩固
        </span>
      </div>

      {/* Neutral history list for out-of-framework free explorations */}
      {external.length > 0 && (
        <details className="external-explorations">
          <summary>金融框架外的自由探索（{external.length}）</summary>
          {external.map((s) => (
            <button
              key={s.id}
              type="button"
              className="lesson-record"
              onClick={() => open(s.id)}
            >
              <strong>{s.topic}</strong>
              <small>{timestamp(s.createdAt)}</small>
              <span>
                {state.lessonNotes?.[s.id]?.judgment ||
                  s.closedRound?.judgment ||
                  s.diagnosis}
              </span>
              <b>打开原课 ↗</b>
            </button>
          ))}
        </details>
      )}
    </section>
  );
}

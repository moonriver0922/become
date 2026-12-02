"use client";
import { useState } from "react";

export type LeveragePoint = {
  day: number;
  underlying: number;
  leveraged: number;
};

export function simulateLeveragePath(
  shockPct: number,
  rounds: number,
  exactReturnToPar = false,
  leverage = 2,
): LeveragePoint[] {
  const drop = shockPct / 100;
  const rebound = exactReturnToPar ? drop / (1 - drop) : drop;
  const points: LeveragePoint[] = [{ day: 0, underlying: 100, leveraged: 100 }];
  let u = 100;
  let l = 100;
  for (let r = 0; r < rounds; r++) {
    u = u * (1 - drop);
    l = Math.max(0, l * (1 - drop * leverage));
    points.push({
      day: r * 2 + 1,
      underlying: Math.round(u * 10) / 10,
      leveraged: Math.round(l * 10) / 10,
    });
    u = u * (1 + rebound);
    l = Math.max(0, l * (1 + rebound * leverage));
    points.push({
      day: r * 2 + 2,
      underlying: Math.round(u * 10) / 10,
      leveraged: Math.round(l * 10) / 10,
    });
  }
  return points;
}

export type CashTimingMode = "cash" | "credit90" | "overdue";

export type CashTimingResult = {
  label: string;
  revenue: number;
  netProfit: number;
  operatingCash: number;
  receivables: number;
  note: string;
};

export function simulateCashTiming(mode: CashTimingMode): CashTimingResult {
  if (mode === "cash") {
    return {
      label: "现款结清",
      revenue: 1000,
      netProfit: 400,
      operatingCash: 400,
      receivables: 0,
      note: "货款当季全额到账，利润表净利润与经营现金流完全一致（均为 +400 万）。",
    };
  }
  if (mode === "overdue") {
    return {
      label: "逾期仅回款 20%",
      revenue: 1000,
      netProfit: -400,
      operatingCash: -400,
      receivables: 0,
      note: "下游违约后仅收回 200 万，前期确认的 800 万应收账款计提坏账，利润与现金双双转负。",
    };
  }
  return {
    label: "90 天账期",
    revenue: 1000,
    netProfit: 400,
    operatingCash: -600,
    receivables: 1000,
    note: "订单交付即确认 +400 万净利润，但 600 万采购与人工已现付，银行现金流为 -600 万。",
  };
}

export function LeveragePathExplorer() {
  const [shock, setShock] = useState<5 | 10 | 20>(10);
  const [rounds, setRounds] = useState<1 | 2 | 4 | 6>(1);
  const [exactPar, setExactPar] = useState(false);

  const pts = simulateLeveragePath(shock, rounds, exactPar, 2);
  const last = pts[pts.length - 1];
  const minVal = Math.min(
    40,
    Math.floor(Math.min(...pts.map((p) => Math.min(p.underlying, p.leveraged))) / 10) * 10 - 5,
  );
  const maxVal = 108;
  const W = 520;
  const H = 190;
  const padL = 42;
  const padR = 52;
  const padT = 18;
  const padB = 28;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const xFor = (day: number) =>
    padL + (day / Math.max(1, pts.length - 1)) * plotW;
  const yFor = (val: number) =>
    padT + ((maxVal - val) / (maxVal - minVal)) * plotH;

  const uLine = pts.map((p) => `${xFor(p.day).toFixed(1)},${yFor(p.underlying).toFixed(1)}`).join(" ");
  const lLine = pts.map((p) => `${xFor(p.day).toFixed(1)},${yFor(p.leveraged).toFixed(1)}`).join(" ");
  const ticks = [100, 80, 60, 40].filter((t) => t >= minVal);

  const uDelta = (last.underlying - 100).toFixed(1);
  const lDelta = (last.leveraged - 100).toFixed(1);
  const dragGap = (last.underlying - last.leveraged).toFixed(1);

  return (
    <div className="explorer-box" role="region" aria-label="单日两倍杠杆波动交互模拟">
      <div className="explorer-header">
        <span className="explorer-title">交互推演 · 拨动波幅与轮次，观察单日复位损耗</span>
        <div className="explorer-legend">
          <span className="legend-item">
            <i className="legend-swatch swatch-u" /> 标的指数
          </span>
          <span className="legend-item">
            <i className="legend-swatch swatch-l" /> 单日 2x 净值
          </span>
        </div>
      </div>

      <div className="explorer-controls">
        <div className="control-group">
          <span className="control-label">单日波幅</span>
          {([5, 10, 20] as const).map((v) => (
            <button
              key={v}
              type="button"
              className={"explorer-btn " + (shock === v ? "active" : "")}
              onClick={() => setShock(v)}
            >
              ±{v}%
            </button>
          ))}
        </div>
        <div className="control-group">
          <span className="control-label">震荡轮次</span>
          {([1, 2, 4, 6] as const).map((r) => (
            <button
              key={r}
              type="button"
              className={"explorer-btn " + (rounds === r ? "active" : "")}
              onClick={() => setRounds(r)}
            >
              {r} 轮
            </button>
          ))}
        </div>
        <button
          type="button"
          className={"explorer-btn " + (exactPar ? "active" : "")}
          onClick={() => setExactPar((v) => !v)}
        >
          {exactPar ? "✓ 标的精确回 100" : "让标的回到 100"}
        </button>
      </div>

      <div className="explorer-svg-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="explorer-svg"
          role="img"
          aria-label={`经过${rounds}轮±${shock}%震荡后，标的净值${last.underlying}，单日两倍净值${last.leveraged}`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1={padL}
                y1={yFor(t)}
                x2={W - padR}
                y2={yFor(t)}
                stroke={t === 100 ? "#b8c4b4" : "#e5ebe1"}
                strokeDasharray={t === 100 ? "3 3" : undefined}
                strokeWidth="1"
              />
              <text
                x={padL - 8}
                y={yFor(t) + 4}
                textAnchor="end"
                fontSize="11"
                fill="#6b7a71"
              >
                {t}
              </text>
            </g>
          ))}
          <polyline
            fill="none"
            stroke="#6a7f73"
            strokeWidth="2"
            strokeDasharray="5 4"
            points={uLine}
          />
          <polyline
            fill="none"
            stroke="#9d4230"
            strokeWidth="2.5"
            points={lLine}
          />
          {pts.map((p) => (
            <g key={p.day}>
              <circle
                cx={xFor(p.day)}
                cy={yFor(p.underlying)}
                r="2.8"
                fill="#6a7f73"
              />
              <circle
                cx={xFor(p.day)}
                cy={yFor(p.leveraged)}
                r="3.2"
                fill="#9d4230"
              />
            </g>
          ))}
          <text
            x={xFor(last.day) + 7}
            y={yFor(last.underlying) + 3}
            fontSize="12"
            fontWeight="600"
            fill="#4d6156"
          >
            {last.underlying.toFixed(1)}
          </text>
          <text
            x={xFor(last.day) + 7}
            y={Math.min(H - padB + 4, yFor(last.leveraged) + 12)}
            fontSize="12"
            fontWeight="700"
            fill="#9d4230"
          >
            {last.leveraged.toFixed(1)}
          </text>
          <text x={padL} y={H - 6} fontSize="11" fill="#7c8a81">
            第 0 日
          </text>
          <text x={W - padR} y={H - 6} textAnchor="end" fontSize="11" fill="#7c8a81">
            第 {last.day} 日
          </text>
        </svg>
      </div>

      <p className="explorer-readout">
        {rounds} 轮 ±{shock}%{exactPar ? "（每轮精确回到 100）" : ""} 后：标的{" "}
        <strong>{last.underlying.toFixed(1)}</strong>（{Number(uDelta) >= 0 ? "+" : ""}
        {uDelta}%），单日 2x 净值{" "}
        <strong className="readout-neg">{last.leveraged.toFixed(1)}</strong>（{lDelta}%），
        两者净值差 <strong>{dragGap}</strong>。
      </p>
    </div>
  );
}

export function CashTimingExplorer() {
  const [mode, setMode] = useState<CashTimingMode>("credit90");
  const data = simulateCashTiming(mode);
  const W = 520;
  const H = 132;
  const labelW = 108;
  const maxAbs = 1000;
  const zeroX = labelW + 170;
  const scale = 150 / maxAbs;

  const rows = [
    { name: "本季账面净利润", val: data.netProfit },
    { name: "经营活动现金流", val: data.operatingCash },
    { name: "期末应收账款", val: data.receivables },
  ];

  return (
    <div className="explorer-box" role="region" aria-label="利润表与现金流量表时间差模拟">
      <div className="explorer-header">
        <span className="explorer-title">交互对照 · 同一笔 1,000 万订单（成本现付 600 万）</span>
      </div>
      <div className="explorer-controls">
        {(
          [
            ["cash", "现款结清"],
            ["credit90", "90 天账期"],
            ["overdue", "逾期仅回款 20%"],
          ] as [CashTimingMode, string][]
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={"explorer-btn " + (mode === k ? "active" : "")}
            onClick={() => setMode(k)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="explorer-svg-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="explorer-svg"
          role="img"
          aria-label={`${data.label}：账面净利润${data.netProfit}万，经营活动现金流${data.operatingCash}万`}
        >
          <line
            x1={zeroX}
            y1={10}
            x2={zeroX}
            y2={H - 12}
            stroke="#b8c4b4"
            strokeWidth="1.2"
          />
          {rows.map((r, idx) => {
            const y = 20 + idx * 36;
            const barW = Math.abs(r.val) * scale;
            const x = r.val >= 0 ? zeroX : zeroX - barW;
            const fill =
              r.name === "期末应收账款"
                ? "#8b7a52"
                : r.val >= 0
                  ? "#2e5c44"
                  : "#9d4230";
            const textX = r.val >= 0 ? x + barW + 8 : x - 8;
            return (
              <g key={r.name}>
                <text x={0} y={y + 15} fontSize="12" fill="#3a4c42">
                  {r.name}
                </text>
                {barW > 0 && (
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={20}
                    rx={4}
                    fill={fill}
                  />
                )}
                <text
                  x={textX}
                  y={y + 15}
                  textAnchor={r.val >= 0 ? "start" : "end"}
                  fontSize="12"
                  fontWeight="600"
                  fill={fill}
                >
                  {r.val > 0 ? `+${r.val}` : r.val} 万
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="explorer-readout">{data.note}</p>
    </div>
  );
}

export default function ConceptExplorer({ nodeId }: { nodeId?: string | null }) {
  if (nodeId === "FIN-LEVERAGE") return <LeveragePathExplorer />;
  if (nodeId === "FIN-PROFIT") return <CashTimingExplorer />;
  return null;
}

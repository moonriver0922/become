"use client";
import { useEffect, useState } from "react";

type PersonalCalcProps = {
  onPersonalSummary?: (summary: string) => void;
};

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

function clampNum(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function LeveragePathExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [shock, setShock] = useState<number>(10);
  const [rounds, setRounds] = useState<number>(1);
  const [exactPar, setExactPar] = useState(false);
  const [leverage, setLeverage] = useState<2 | 3>(2);
  const [showCustom, setShowCustom] = useState(false);

  const safeShock = clampNum(shock, 0, 30, 10);
  const safeRounds = Math.round(clampNum(rounds, 1, 10, 1));
  const pts = simulateLeveragePath(safeShock, safeRounds, exactPar, leverage);
  const last = pts[pts.length - 1];
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `${leverage} 倍杠杆，单日波幅 ±${safeShock}% × ${safeRounds} 轮 → 标的 ${last.underlying.toFixed(1)}，杠杆净值 ${last.leveraged.toFixed(1)}`,
    );
  }, [showCustom, onPersonalSummary, leverage, safeShock, safeRounds, last.underlying, last.leveraged]);
  const minVal = Math.min(
    40,
    Math.floor(Math.min(...pts.map((p) => Math.min(p.underlying, p.leveraged))) / 10) * 10 - 5,
  );
  const maxVal = Math.max(
    108,
    Math.ceil(Math.max(...pts.map((p) => Math.max(p.underlying, p.leveraged))) / 10) * 10 + 5,
  );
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
    padT + ((maxVal - val) / Math.max(1, maxVal - minVal)) * plotH;

  const uLine = pts.map((p) => `${xFor(p.day).toFixed(1)},${yFor(p.underlying).toFixed(1)}`).join(" ");
  const lLine = pts.map((p) => `${xFor(p.day).toFixed(1)},${yFor(p.leveraged).toFixed(1)}`).join(" ");
  const ticks = [100, 80, 60, 40].filter((t) => t >= minVal && t <= maxVal);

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
            <i className="legend-swatch swatch-l" /> 单日 {leverage}x 净值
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
              className={"explorer-btn " + (safeShock === v ? "active" : "")}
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
              className={"explorer-btn " + (safeRounds === r ? "active" : "")}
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
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>

      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            单日波幅 (%)
            <input
              type="number"
              min={1}
              max={30}
              step={1}
              value={shock}
              onChange={(e) => setShock(Number(e.target.value))}
            />
          </label>
          <label>
            震荡轮次
            <input
              type="number"
              min={1}
              max={10}
              step={1}
              value={rounds}
              onChange={(e) => setRounds(Number(e.target.value))}
            />
          </label>
          <div className="control-group">
            <span className="control-label">倍数</span>
            {([2, 3] as const).map((m) => (
              <button
                key={m}
                type="button"
                className={"explorer-btn " + (leverage === m ? "active" : "")}
                onClick={() => setLeverage(m)}
              >
                {m}x{m === 3 ? " (如 TQQQ)" : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="explorer-svg-wrap">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="explorer-svg"
          role="img"
          aria-label={`经过${safeRounds}轮±${safeShock}%震荡后，标的净值${last.underlying}，单日${leverage}倍净值${last.leveraged}`}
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
        {safeRounds} 轮 ±{safeShock}%{exactPar ? "（每轮精确回到 100）" : ""} 后：标的{" "}
        <strong>{last.underlying.toFixed(1)}</strong>（{Number(uDelta) >= 0 ? "+" : ""}
        {uDelta}%），单日 {leverage}x 净值{" "}
        <strong className="readout-neg">{last.leveraged.toFixed(1)}</strong>（{lDelta}%），
        两者净值差 <strong>{dragGap}</strong>。
      </p>
      <p className={"explorer-mission" + (safeShock >= 20 && exactPar && safeRounds >= 4 ? " done" : "")}>
        {safeShock >= 20 && exactPar && safeRounds >= 4
          ? `✓ 已亲手验证：标的纹丝不动停在 100，${safeRounds} 轮剧烈震荡已把单日 ${leverage}x 净值磨到只剩 ${last.leveraged.toFixed(1)}。`
          : "动手试一下：把波幅切到 ±20%、点开「让标的回到 100」、拨到 4 轮，观察标的原地踏步时杠杆净值还剩多少。"}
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
      <p className={"explorer-mission" + (mode === "overdue" ? " done" : "")}>
        {mode === "overdue"
          ? "✓ 已亲手验证：账期一旦演变成逾期，前期账面 +400 万利润瞬间被坏账吞噬为 -400 万实亏。"
          : "动手试一下：点「逾期仅回款 20%」，看账面赚的 400 万如何在客户违约后瞬间反转为亏损。"}
      </p>
    </div>
  );
}

export function simulatePurchasingPower(
  nominalPct: number,
  inflationPct: number,
  years: number,
  principalWan = 10,
) {
  const r = nominalPct / 100;
  const inf = inflationPct / 100;
  const pts: { year: number; nominal: number; real: number }[] = [];
  for (let y = 0; y <= years; y++) {
    const nominal = principalWan * Math.pow(1 + r, y);
    const real = nominal / Math.pow(1 + inf, y);
    pts.push({
      year: y,
      nominal: Math.round(nominal * 100) / 100,
      real: Math.round(real * 100) / 100,
    });
  }
  return pts;
}

export function simulateBondPrice(
  couponPct: number,
  marketRatePct: number,
  years: number,
): number {
  const c = couponPct;
  const y = marketRatePct / 100;
  if (y <= 0) return Math.round((100 + c * years) * 10) / 10;
  let pv = 0;
  for (let t = 1; t <= years; t++) {
    pv += c / Math.pow(1 + y, t);
  }
  pv += 100 / Math.pow(1 + y, years);
  return Math.round(pv * 10) / 10;
}

export function simulateInstallmentIrr(
  monthlyFeePct: number,
  months: number,
  principal = 12000,
): {
  nominalAnnualPct: number;
  effectiveAprPct: number;
  compoundEarPct: number;
  totalFeeOn12k: number;
  totalFee: number;
  monthlyPayment: number;
} {
  const safePrincipal = clampNum(principal, 500, 10_000_000, 12000);
  const safeMonths = Math.round(clampNum(months, 2, 120, 12));
  const safeFeePct = clampNum(monthlyFeePct, 0, 5, 0.5);
  const feeRate = safeFeePct / 100;
  if (feeRate === 0) {
    return {
      nominalAnnualPct: 0,
      effectiveAprPct: 0,
      compoundEarPct: 0,
      totalFeeOn12k: 0,
      totalFee: 0,
      monthlyPayment: Math.round(safePrincipal / safeMonths),
    };
  }
  const monthlyPayment = safePrincipal / safeMonths + safePrincipal * feeRate;
  // Solve monthly rate r via binary search: sum_{t=1..months} pmt/(1+r)^t = principal
  let lo = 0;
  let hi = 0.5;
  for (let i = 0; i < 48; i++) {
    const mid = (lo + hi) / 2;
    let pv = 0;
    for (let t = 1; t <= safeMonths; t++) {
      pv += monthlyPayment / Math.pow(1 + mid, t);
    }
    if (pv > safePrincipal) lo = mid;
    else hi = mid;
  }
  const monthlyR = (lo + hi) / 2;
  // Standard PBOC/CFPB disclosure APR = monthly IRR * 12 (matches 10.9% for 0.5%/mo x 12)
  const aprPct = Math.round(monthlyR * 12 * 1000) / 10;
  // Monthly compounded EAR = (1 + monthly IRR)^12 - 1 (11.5% for 0.5%/mo x 12)
  const compoundEarPct = Math.round((Math.pow(1 + monthlyR, 12) - 1) * 1000) / 10;
  const totalFee = Math.round(safePrincipal * feeRate * safeMonths);
  return {
    nominalAnnualPct: Math.round(safeFeePct * 12 * 10) / 10,
    effectiveAprPct: aprPct,
    compoundEarPct,
    totalFeeOn12k: totalFee,
    totalFee,
    monthlyPayment: Math.round(monthlyPayment),
  };
}

export function simulateFxCarry(
  usdRatePct: number,
  fxChangePct: number,
  spreadPct = 0.4,
  principalRmb = 100000,
): { homeNetPct: number; finalRmbOn100k: number; finalRmb: number } {
  const gross = (1 + usdRatePct / 100) * (1 + fxChangePct / 100) - spreadPct / 100;
  const netPct = (gross - 1) * 100;
  const finalRmb = Math.round(principalRmb * gross);
  return {
    homeNetPct: Math.round(netPct * 100) / 100,
    finalRmbOn100k: finalRmb,
    finalRmb,
  };
}

export function simulateFeeDrag(
  grossReturnPct: number,
  years: number,
  principalWan = 10,
  highFeePct = 1.5,
  lowFeePct = 0.15,
) {
  const lowEnd =
    principalWan * Math.pow(1 + (grossReturnPct - lowFeePct) / 100, years);
  const highEnd =
    principalWan * Math.pow(1 + (grossReturnPct - highFeePct) / 100, years);
  return {
    lowEnd: Math.round(lowEnd * 10) / 10,
    highEnd: Math.round(highEnd * 10) / 10,
    dragGap: Math.round((lowEnd - highEnd) * 10) / 10,
  };
}

export function simulateEpsDilution(
  profitGrowthPct: number,
  shareGrowthPct: number,
) {
  const baseEps = 1.0;
  const nextEps =
    (baseEps * (1 + profitGrowthPct / 100)) / (1 + shareGrowthPct / 100);
  const epsChangePct = ((nextEps - baseEps) / baseEps) * 100;
  return {
    baseEps,
    nextEps: Math.round(nextEps * 100) / 100,
    epsChangePct: Math.round(epsChangePct * 10) / 10,
  };
}

export function RealPurchasingPowerExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [principalWan, setPrincipalWan] = useState<number>(10);
  const [nominalRate, setNominalRate] = useState<number>(2);
  const [inflation, setInflation] = useState<number>(3);
  const [years, setYears] = useState<number>(10);
  const [showCustom, setShowCustom] = useState(false);

  const safePrincipal = clampNum(principalWan, 1, 1000, 10);
  const safeNom = clampNum(nominalRate, 0, 15, 2);
  const safeInf = clampNum(inflation, 0, 15, 3);
  const safeYears = Math.round(clampNum(years, 1, 40, 10));

  const pts = simulatePurchasingPower(safeNom, safeInf, safeYears, safePrincipal);
  const last = pts[pts.length - 1];
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `${safePrincipal} 万元存 ${safeNom}%、通胀 ${safeInf}% × ${safeYears} 年 → 账面 ${last.nominal.toFixed(2)} 万，真实购买力 ${last.real.toFixed(2)} 万`,
    );
  }, [showCustom, onPersonalSummary, safePrincipal, safeNom, safeInf, safeYears, last.nominal, last.real]);
  const W = 520;
  const H = 176;
  const padL = 48;
  const padR = 58;
  const padT = 18;
  const padB = 26;
  const allVals = pts.flatMap((p) => [p.nominal, p.real, safePrincipal]);
  const maxVal = Math.max(...allVals) * 1.08 + 0.5;
  const minVal = Math.max(0, Math.min(...allVals) * 0.9 - 0.5);
  const xFor = (y: number) => padL + (y / safeYears) * (W - padL - padR);
  const yFor = (v: number) =>
    padT + ((maxVal - v) / Math.max(0.5, maxVal - minVal)) * (H - padT - padB);
  const nomLine = pts.map((p) => `${xFor(p.year).toFixed(1)},${yFor(p.nominal).toFixed(1)}`).join(" ");
  const realLine = pts.map((p) => `${xFor(p.year).toFixed(1)},${yFor(p.real).toFixed(1)}`).join(" ");

  return (
    <div className="explorer-box" role="region" aria-label="名义存款余额与真实购买力推演">
      <div className="explorer-header">
        <span className="explorer-title">
          交互推演 · {safePrincipal} 万元存 {safeNom}% 定期，对比不同通胀与年限
        </span>
        <div className="explorer-legend">
          <span className="legend-item"><i className="legend-swatch swatch-u" /> 账面余额</span>
          <span className="legend-item"><i className="legend-swatch swatch-l" /> 实际购买力</span>
        </div>
      </div>
      <div className="explorer-controls">
        <div className="control-group">
          <span className="control-label">年通胀率</span>
          {([2, 3, 4] as const).map((inf) => (
            <button
              key={inf}
              type="button"
              className={"explorer-btn " + (safeInf === inf ? "active" : "")}
              onClick={() => setInflation(inf)}
            >
              {inf}%
            </button>
          ))}
        </div>
        <div className="control-group">
          <span className="control-label">持有年限</span>
          {([5, 10, 20] as const).map((y) => (
            <button
              key={y}
              type="button"
              className={"explorer-btn " + (safeYears === y ? "active" : "")}
              onClick={() => setYears(y)}
            >
              {y} 年
            </button>
          ))}
        </div>
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>
      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            存款本金 (万)
            <input
              type="number"
              min={1}
              max={1000}
              step={1}
              value={principalWan}
              onChange={(e) => setPrincipalWan(Number(e.target.value))}
            />
          </label>
          <label>
            名义利率 (%)
            <input
              type="number"
              min={0}
              max={15}
              step={0.1}
              value={nominalRate}
              onChange={(e) => setNominalRate(Number(e.target.value))}
            />
          </label>
          <label>
            年通胀率 (%)
            <input
              type="number"
              min={0}
              max={15}
              step={0.1}
              value={inflation}
              onChange={(e) => setInflation(Number(e.target.value))}
            />
          </label>
          <label>
            年限
            <input
              type="number"
              min={1}
              max={40}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`通胀${safeInf}%下${safeYears}年后名义余额${last.nominal}万，真实购买力${last.real}万`}>
          <line x1={padL} y1={yFor(safePrincipal)} x2={W - padR} y2={yFor(safePrincipal)} stroke="#b8c4b4" strokeDasharray="3 3" strokeWidth="1" />
          <text x={padL - 8} y={yFor(safePrincipal) + 4} textAnchor="end" fontSize="11" fill="#6b7a71">{safePrincipal}万</text>
          <polyline fill="none" stroke="#6a7f73" strokeWidth="2" strokeDasharray="5 4" points={nomLine} />
          <polyline fill="none" stroke="#9d4230" strokeWidth="2.5" points={realLine} />
          <text x={xFor(safeYears) + 6} y={yFor(last.nominal) + 4} fontSize="11.5" fontWeight="600" fill="#4d6156">{last.nominal}万</text>
          <text x={xFor(safeYears) + 6} y={yFor(last.real) + 4} fontSize="11.5" fontWeight="700" fill="#9d4230">{last.real}万</text>
          <text x={padL} y={H - 6} fontSize="11" fill="#7c8a81">第 0 年</text>
          <text x={W - padR} y={H - 6} textAnchor="end" fontSize="11" fill="#7c8a81">第 {safeYears} 年</text>
        </svg>
      </div>
      <p className="explorer-readout">
        存 {safeYears} 年后：账面涨至 <strong>{last.nominal} 万</strong>，但按 {safeInf}% 年通胀折算，真实购买力仅相当于今天的{" "}
        <strong className={last.real < safePrincipal ? "readout-neg" : ""}>{last.real} 万</strong>。
      </p>
      <p className={"explorer-mission" + (safeInf >= 4 && safeYears >= 20 ? " done" : "")}>
        {safeInf >= 4 && safeYears >= 20
          ? `✓ 已亲手验证：${safeYears} 年后账面余额涨到 ${last.nominal} 万，但真实购买力只剩今天的 ${last.real} 万。`
          : "动手试一下：切到「4% 通胀 + 20 年」，看账面余额与真实购买力如何拉出巨大剪刀差。"}
      </p>
    </div>
  );
}

export function BondPriceRateExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [couponRate, setCouponRate] = useState<number>(3);
  const [marketRate, setMarketRate] = useState<number>(4);
  const [longYears, setLongYears] = useState<number>(10);
  const [showCustom, setShowCustom] = useState(false);

  const safeCoupon = clampNum(couponRate, 0, 10, 3);
  const safeMarket = clampNum(marketRate, 0, 12, 4);
  const safeLongY = Math.round(clampNum(longYears, 3, 30, 10));

  const shortPrice = simulateBondPrice(safeCoupon, safeMarket, 2);
  const longPrice = simulateBondPrice(safeCoupon, safeMarket, safeLongY);
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `票息 ${safeCoupon}%、市场利率 ${safeMarket}% → 2 年旧债市价 ${shortPrice.toFixed(1)} 元，${safeLongY} 年旧债市价 ${longPrice.toFixed(1)} 元`,
    );
  }, [showCustom, onPersonalSummary, safeCoupon, safeMarket, safeLongY, shortPrice, longPrice]);
  const W = 520;
  const H = 112;
  const labelW = 142;
  const maxBarVal = Math.max(120, shortPrice, longPrice);
  const scale = 280 / maxBarVal;
  const rows = [
    { name: `2 年期 ${safeCoupon}% 旧国债`, val: shortPrice },
    { name: `${safeLongY} 年期 ${safeCoupon}% 旧国债`, val: longPrice },
  ];

  return (
    <div className="explorer-box" role="region" aria-label="市场利率与存量债券市价反向模拟">
      <div className="explorer-header">
        <span className="explorer-title">交互推演 · 拨动市场新发利率，看 {safeCoupon}% 旧国债的市价变化</span>
      </div>
      <div className="explorer-controls">
        <span className="control-label">市场利率</span>
        {([2, 3, 4, 5] as const).map((rate) => (
          <button
            key={rate}
            type="button"
            className={"explorer-btn " + (safeMarket === rate ? "active" : "")}
            onClick={() => setMarketRate(rate)}
          >
            {rate}%{rate === safeCoupon ? "（平价）" : ""}
          </button>
        ))}
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>
      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            旧债票面利率 (%)
            <input
              type="number"
              min={0.5}
              max={10}
              step={0.25}
              value={couponRate}
              onChange={(e) => setCouponRate(Number(e.target.value))}
            />
          </label>
          <label>
            当前市场利率 (%)
            <input
              type="number"
              min={0.5}
              max={12}
              step={0.25}
              value={marketRate}
              onChange={(e) => setMarketRate(Number(e.target.value))}
            />
          </label>
          <label>
            长债剩余年限
            <input
              type="number"
              min={3}
              max={30}
              step={1}
              value={longYears}
              onChange={(e) => setLongYears(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`市场利率${safeMarket}%时，2年期旧债${shortPrice}元，${safeLongY}年期旧债${longPrice}元`}>
          <line x1={labelW + 100 * scale} y1={8} x2={labelW + 100 * scale} y2={H - 10} stroke="#b8c4b4" strokeDasharray="3 3" strokeWidth="1.2" />
          <text x={labelW + 100 * scale} y={H - 1} textAnchor="middle" fontSize="10.5" fill="#7c8a81">面值 100</text>
          {rows.map((r, idx) => {
            const y = 18 + idx * 40;
            const fill = r.val < 100 ? "#9d4230" : r.val > 100 ? "#2e5c44" : "#6a7f73";
            const barW = Math.min(300, Math.max(20, r.val * scale));
            return (
              <g key={r.name}>
                <text x={0} y={y + 15} fontSize="12" fill="#3a4c42">{r.name}</text>
                <rect x={labelW} y={y} width={barW} height={20} rx={4} fill={fill} />
                <text x={labelW + barW + 8} y={y + 15} fontSize="12" fontWeight="600" fill={fill}>
                  {r.val.toFixed(1)} 元
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="explorer-readout">
        市场利率变动至 <strong>{safeMarket}%</strong>：2 年期旧债市价{" "}
        <strong>{shortPrice.toFixed(1)} 元</strong>，{safeLongY} 年期旧债市价{" "}
        <strong className={longPrice < 100 ? "readout-neg" : ""}>{longPrice.toFixed(1)} 元</strong>
        （久期越长，利率敏感度越高）。
      </p>
      <p className={"explorer-mission" + (safeMarket >= 5 ? " done" : "")}>
        {safeMarket >= 5
          ? `✓ 已亲手验证：利率升至 ${safeMarket}% 时，零违约的 ${safeLongY} 年旧国债市价跌至 ${longPrice.toFixed(1)} 元——这正是 2023 年硅谷银行巨额浮亏的数学根源。`
          : "动手试一下：把市场利率调到 5%，对比 2 年期与 10 年期旧国债各自的市价跌幅。"}
      </p>
    </div>
  );
}

export function AprVsIrrExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [monthlyFee, setMonthlyFee] = useState<number>(0.5);
  const [months, setMonths] = useState<number>(12);
  const [principal, setPrincipal] = useState<number>(12000);
  const [showCustom, setShowCustom] = useState(false);

  const safeFee = clampNum(monthlyFee, 0, 3, 0.5);
  const safeMonths = Math.round(clampNum(months, 2, 60, 12));
  const safePrincipal = Math.round(clampNum(principal, 500, 1_000_000, 12000));
  const res = simulateInstallmentIrr(safeFee, safeMonths, safePrincipal);
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `本金 ${safePrincipal.toLocaleString("zh-CN")} 元分 ${safeMonths} 期、月费率 ${safeFee}% → 真实年化 APR ${res.effectiveAprPct}%（总手续费 ${res.totalFee.toLocaleString("zh-CN")} 元，每期还 ${res.monthlyPayment.toLocaleString("zh-CN")} 元）`,
    );
  }, [showCustom, onPersonalSummary, safePrincipal, safeMonths, safeFee, res.effectiveAprPct, res.totalFee, res.monthlyPayment]);
  const W = 520;
  const H = 104;
  const labelW = 136;
  const maxPct = Math.max(20, res.effectiveAprPct + 2);
  const scale = 290 / maxPct;

  return (
    <div className="explorer-box" role="region" aria-label="分期名义年费率与真实有效年化利率对照">
      <div className="explorer-header">
        <span className="explorer-title">
          交互对照 · {safeMonths} 期等额还本分期：宣传费率 vs 真实年化 APR（IRR 口径）
        </span>
      </div>
      <div className="explorer-controls">
        <span className="control-label">标称月费率</span>
        {([0, 0.3, 0.5, 0.8] as const).map((f) => (
          <button
            key={f}
            type="button"
            className={"explorer-btn " + (safeFee === f ? "active" : "")}
            onClick={() => setMonthlyFee(f)}
          >
            {f === 0 ? "0%（免息）" : `${f}% / 月`}
          </button>
        ))}
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>
      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            分期本金 (元)
            <input
              type="number"
              min={500}
              max={1000000}
              step={1000}
              value={principal}
              onChange={(e) => setPrincipal(Number(e.target.value))}
            />
          </label>
          <label>
            分期期数 (月)
            <input
              type="number"
              min={2}
              max={60}
              step={1}
              value={months}
              onChange={(e) => setMonths(Number(e.target.value))}
            />
          </label>
          <label>
            月费率 (%)
            <input
              type="number"
              min={0}
              max={3}
              step={0.05}
              value={monthlyFee}
              onChange={(e) => setMonthlyFee(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`月费率${safeFee}%名义年化${res.nominalAnnualPct}%，真实年化${res.effectiveAprPct}%`}>
          <text x={0} y={33} fontSize="12" fill="#3a4c42">宣传名义年费率</text>
          <rect x={labelW} y={18} width={res.nominalAnnualPct === 0 ? 4 : Math.max(8, res.nominalAnnualPct * scale)} height={20} rx={4} fill="#6a7f73" />
          <text x={labelW + (res.nominalAnnualPct === 0 ? 4 : Math.max(8, res.nominalAnnualPct * scale)) + 8} y={33} fontSize="12" fontWeight="600" fill="#4d6156">{res.nominalAnnualPct}%</text>
          <text x={0} y={73} fontSize="12" fill="#3a4c42">真实年化 APR</text>
          <rect x={labelW} y={58} width={res.effectiveAprPct === 0 ? 4 : Math.max(8, res.effectiveAprPct * scale)} height={20} rx={4} fill={res.effectiveAprPct === 0 ? "#2e5c44" : "#9d4230"} />
          <text x={labelW + (res.effectiveAprPct === 0 ? 4 : Math.max(8, res.effectiveAprPct * scale)) + 8} y={73} fontSize="12" fontWeight="700" fill={res.effectiveAprPct === 0 ? "#2e5c44" : "#9d4230"}>{res.effectiveAprPct}%</text>
        </svg>
      </div>
      <p className="explorer-readout">
        {safeFee === 0 ? (
          <>
            月费率 <strong>0%</strong> 对应真实年化 <strong>APR = 0%</strong>（借{" "}
            {safePrincipal.toLocaleString("zh-CN")} 元分 {safeMonths} 期，每月还 {res.monthlyPayment.toLocaleString("zh-CN")} 元，总手续费 0 元）；若遇「真免息」，只需反查商品标价是否提前加价或捆绑服务费。
          </>
        ) : (
          <>
            月费率 {safeFee}% 看似年化 <strong>{res.nominalAnnualPct}%</strong>，按央行披露口径（月 IRR × 12）折算，真实年化{" "}
            <strong className="readout-neg">APR 达 {res.effectiveAprPct}%</strong>
            （计入月复利 EAR 约 {res.compoundEarPct}%；借{" "}
            {safePrincipal.toLocaleString("zh-CN")} 元分 {safeMonths} 期，每月还 {res.monthlyPayment.toLocaleString("zh-CN")} 元，总手续费{" "}
            {res.totalFee.toLocaleString("zh-CN")} 元）。
          </>
        )}
      </p>
      <p className={"explorer-mission" + (safeFee >= 0.8 ? " done" : "")}>
        {safeFee >= 0.8
          ? `✓ 已亲手验证：标称月费率 ${safeFee}%（看似 ${res.nominalAnnualPct}%），真实年化 APR 已达 ${res.effectiveAprPct}%（月复利 EAR ${res.compoundEarPct}%）。`
          : "动手试一下：把月费率切到 0.8%，或输入 0% 验证免息、代入自己的账单报价。"}
      </p>
    </div>
  );
}

export function FxCarryExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [fxMove, setFxMove] = useState<number>(-5);
  const [usdRate, setUsdRate] = useState<number>(4.5);
  const [spread, setSpread] = useState<number>(0.4);
  const [principalWan, setPrincipalWan] = useState<number>(10);
  const [showCustom, setShowCustom] = useState(false);

  const safeFx = clampNum(fxMove, -20, 20, -5);
  const safeUsd = clampNum(usdRate, 0, 12, 4.5);
  const safeSpread = clampNum(spread, 0, 3, 0.4);
  const safePrincipal = clampNum(principalWan, 1, 500, 10);
  const res = simulateFxCarry(safeUsd, safeFx, safeSpread, safePrincipal * 10000);
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `${safePrincipal} 万元换汇存 ${safeUsd}%、汇率变动 ${safeFx >= 0 ? "+" : ""}${safeFx}%（点差 ${safeSpread}%）→ 折回人民币净回报 ${res.homeNetPct >= 0 ? "+" : ""}${res.homeNetPct}%`,
    );
  }, [showCustom, onPersonalSummary, safePrincipal, safeUsd, safeFx, safeSpread, res.homeNetPct]);
  const W = 520;
  const H = 104;
  const labelW = 136;
  const zeroX = labelW + 150;
  const maxAbs = Math.max(8, Math.abs(res.homeNetPct) + 1);
  const scale = 125 / maxAbs;
  const rows = [
    { name: "国内 1 年定存参照", val: 1.8 },
    { name: "换汇外币定存净回报", val: res.homeNetPct },
  ];

  return (
    <div className="explorer-box" role="region" aria-label="美元定存利差与汇率波动本币回报对照">
      <div className="explorer-header">
        <span className="explorer-title">
          交互推演 · 外币定存 {safeUsd}%（扣 {safeSpread}% 双边点差），拨动一年汇率变化
        </span>
      </div>
      <div className="explorer-controls">
        <span className="control-label">一年汇率变动</span>
        {([2, 0, -3, -5] as const).map((m) => (
          <button
            key={m}
            type="button"
            className={"explorer-btn " + (safeFx === m ? "active" : "")}
            onClick={() => setFxMove(m)}
          >
            {m > 0 ? `+${m}%` : `${m}%`}
          </button>
        ))}
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>
      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            换汇本金 (万)
            <input
              type="number"
              min={1}
              max={500}
              step={1}
              value={principalWan}
              onChange={(e) => setPrincipalWan(Number(e.target.value))}
            />
          </label>
          <label>
            外币年利率 (%)
            <input
              type="number"
              min={0}
              max={12}
              step={0.1}
              value={usdRate}
              onChange={(e) => setUsdRate(Number(e.target.value))}
            />
          </label>
          <label>
            汇率变动 (%)
            <input
              type="number"
              min={-20}
              max={20}
              step={0.5}
              value={fxMove}
              onChange={(e) => setFxMove(Number(e.target.value))}
            />
          </label>
          <label>
            双边点差 (%)
            <input
              type="number"
              min={0}
              max={3}
              step={0.1}
              value={spread}
              onChange={(e) => setSpread(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`汇率变动${safeFx}%时本币净回报${res.homeNetPct}%`}>
          <line x1={zeroX} y1={10} x2={zeroX} y2={H - 10} stroke="#b8c4b4" strokeWidth="1.2" />
          {rows.map((r, idx) => {
            const y = 18 + idx * 40;
            const w = Math.min(130, Math.abs(r.val) * scale);
            const x = r.val >= 0 ? zeroX : zeroX - w;
            const fill = r.val < 0 ? "#9d4230" : idx === 0 ? "#6a7f73" : "#2e5c44";
            return (
              <g key={r.name}>
                <text x={0} y={y + 15} fontSize="12" fill="#3a4c42">{r.name}</text>
                {w > 0 && <rect x={x} y={y} width={w} height={20} rx={4} fill={fill} />}
                <text
                  x={r.val >= 0 ? x + w + 8 : x - 8}
                  y={y + 15}
                  textAnchor={r.val >= 0 ? "start" : "end"}
                  fontSize="12"
                  fontWeight="600"
                  fill={fill}
                >
                  {r.val > 0 ? `+${r.val}%` : `${r.val}%`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      <p className="explorer-readout">
        {safePrincipal} 万人民币换汇存 1 年（汇率变动 {safeFx > 0 ? `+${safeFx}%` : `${safeFx}%`}）：换回人民币约{" "}
        <strong className={res.homeNetPct < 1.8 ? "readout-neg" : ""}>
          {(res.finalRmb / 10000).toFixed(2)} 万
        </strong>
        （本币净回报 {res.homeNetPct > 0 ? `+${res.homeNetPct}%` : `${res.homeNetPct}%`}）。
      </p>
    </div>
  );
}

export function FeeDragExplorer({ onPersonalSummary }: PersonalCalcProps = {}) {
  const [years, setYears] = useState<number>(20);
  const [principalWan, setPrincipalWan] = useState<number>(10);
  const [grossReturn, setGrossReturn] = useState<number>(8);
  const [highFee, setHighFee] = useState<number>(1.5);
  const [showCustom, setShowCustom] = useState(false);

  const safeYears = Math.round(clampNum(years, 1, 40, 20));
  const safePrincipal = clampNum(principalWan, 1, 1000, 10);
  const safeGross = clampNum(grossReturn, 0, 20, 8);
  const safeHighFee = clampNum(highFee, 0, 4, 1.5);
  const res = simulateFeeDrag(safeGross, safeYears, safePrincipal, safeHighFee, 0.15);
  useEffect(() => {
    if (!showCustom || !onPersonalSummary) return;
    onPersonalSummary(
      `${safePrincipal} 万元持有 ${safeYears} 年（毛回报 ${safeGross}%），0.15% 指数 vs ${safeHighFee}% 主动终值相差 ${res.dragGap.toFixed(1)} 万元`,
    );
  }, [showCustom, onPersonalSummary, safePrincipal, safeYears, safeGross, safeHighFee, res.dragGap]);
  const W = 520;
  const H = 104;
  const labelW = 148;
  const maxVal = Math.max(res.lowEnd, 20);
  const scale = 270 / maxVal;

  return (
    <div className="explorer-box" role="region" aria-label="基金费率长期复利拖累模拟">
      <div className="explorer-header">
        <span className="explorer-title">
          交互推演 · {safePrincipal} 万元同享 {safeGross}% 毛年化，比较 0.15% 与 {safeHighFee}% 年费终值
        </span>
      </div>
      <div className="explorer-controls">
        <span className="control-label">持有年限</span>
        {([5, 10, 20, 30] as const).map((y) => (
          <button
            key={y}
            type="button"
            className={"explorer-btn " + (safeYears === y ? "active" : "")}
            onClick={() => setYears(y)}
          >
            {y} 年
          </button>
        ))}
        <button
          type="button"
          className={"explorer-custom-toggle " + (showCustom ? "active" : "")}
          onClick={() => setShowCustom((v) => !v)}
        >
          {showCustom ? "收起自定义" : "换成我的真实数字算一下"}
        </button>
      </div>
      {showCustom && (
        <div className="explorer-custom-row">
          <label>
            投入本金 (万)
            <input
              type="number"
              min={1}
              max={1000}
              step={1}
              value={principalWan}
              onChange={(e) => setPrincipalWan(Number(e.target.value))}
            />
          </label>
          <label>
            预期毛年化 (%)
            <input
              type="number"
              min={1}
              max={20}
              step={0.5}
              value={grossReturn}
              onChange={(e) => setGrossReturn(Number(e.target.value))}
            />
          </label>
          <label>
            对比基金年费 (%)
            <input
              type="number"
              min={0.2}
              max={4}
              step={0.05}
              value={highFee}
              onChange={(e) => setHighFee(Number(e.target.value))}
            />
          </label>
          <label>
            年限
            <input
              type="number"
              min={1}
              max={40}
              step={1}
              value={years}
              onChange={(e) => setYears(Number(e.target.value))}
            />
          </label>
        </div>
      )}
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`持有${safeYears}年低费率终值${res.lowEnd}万，高费率终值${res.highEnd}万`}>
          <text x={0} y={33} fontSize="12" fill="#3a4c42">0.15% 低费率宽基</text>
          <rect x={labelW} y={18} width={Math.max(8, res.lowEnd * scale)} height={20} rx={4} fill="#2e5c44" />
          <text x={labelW + Math.max(8, res.lowEnd * scale) + 8} y={33} fontSize="12" fontWeight="600" fill="#2e5c44">{res.lowEnd} 万</text>
          <text x={0} y={73} fontSize="12" fill="#3a4c42">{safeHighFee}% 高费率基金</text>
          <rect x={labelW} y={58} width={Math.max(8, res.highEnd * scale)} height={20} rx={4} fill="#9d4230" />
          <text x={labelW + Math.max(8, res.highEnd * scale) + 8} y={73} fontSize="12" fontWeight="600" fill="#9d4230">{res.highEnd} 万</text>
        </svg>
      </div>
      <p className="explorer-readout">
        持有 {safeYears} 年，仅每年 {(safeHighFee - 0.15).toFixed(2)}% 的确定性费率差就拉开了{" "}
        <strong className="readout-neg">{res.dragGap} 万元</strong> 期末净资产差距。
      </p>
      <p className={"explorer-mission" + (safeYears >= 30 ? " done" : "")}>
        {safeYears >= 30
          ? `✓ 已亲手验证：${safeYears} 年复利下，确定性费率差吞噬了 ${res.dragGap} 万元期末净资产。`
          : "动手试一下：把持有年限拉到 30 年，或代入自己的持仓金额与基金年费率测算。"}
      </p>
    </div>
  );
}

export function MarketCapExplorer() {
  const [split, setSplit] = useState<1 | 4>(1);
  const softPrice = 200 / split;
  const softShares = 2 * split;
  const W = 520;
  const H = 104;
  const labelW = 148;
  const scale = 0.085;

  return (
    <div className="explorer-box" role="region" aria-label="每股价格与总市值对照推演">
      <div className="explorer-header">
        <span className="explorer-title">交互对照 · 单股标价 vs 公司整体市值（股价 × 总股本）</span>
      </div>
      <div className="explorer-controls">
        <button type="button" className={"explorer-btn " + (split === 1 ? "active" : "")} onClick={() => setSplit(1)}>
          拆股前（200 元 × 2 亿股）
        </button>
        <button type="button" className={"explorer-btn " + (split === 4 ? "active" : "")} onClick={() => setSplit(4)}>
          1 拆 4 后（50 元 × 8 亿股）
        </button>
      </div>
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label="大型银行总市值3000亿对比软件公司总市值400亿">
          <text x={0} y={33} fontSize="12" fill="#3a4c42">银行股（10元 × 300亿）</text>
          <rect x={labelW} y={18} width={3000 * scale} height={20} rx={4} fill="#2e5c44" />
          <text x={labelW + 3000 * scale + 8} y={33} fontSize="12" fontWeight="600" fill="#2e5c44">3,000 亿</text>
          <text x={0} y={73} fontSize="12" fill="#3a4c42">软件股（{softPrice}元 × {softShares}亿）</text>
          <rect x={labelW} y={58} width={400 * scale} height={20} rx={4} fill="#6a7f73" />
          <text x={labelW + 400 * scale + 8} y={73} fontSize="12" fontWeight="600" fill="#4d6156">400 亿</text>
        </svg>
      </div>
      <p className="explorer-readout">
        即便软件股 1 拆 4 让股价从 200 元降到 50 元，公司总市值仍是 <strong>400 亿</strong>，仅为 10 元银行股（<strong>3,000 亿</strong>）的约 1/7。
      </p>
    </div>
  );
}

export function EpsDilutionExplorer() {
  const [shareGrowth, setShareGrowth] = useState<0 | 20 | 50>(50);
  const res = simulateEpsDilution(20, shareGrowth);
  const W = 520;
  const H = 104;
  const labelW = 148;
  const scale = 180;

  return (
    <div className="explorer-box" role="region" aria-label="增发股本对每股收益EPS摊薄推演">
      <div className="explorer-header">
        <span className="explorer-title">交互推演 · 公司总利润增长 +20%，拨动同期新股增发比例</span>
      </div>
      <div className="explorer-controls">
        <span className="control-label">股本扩张</span>
        {([0, 20, 50] as const).map((g) => (
          <button
            key={g}
            type="button"
            className={"explorer-btn " + (shareGrowth === g ? "active" : "")}
            onClick={() => setShareGrowth(g)}
          >
            {g === 0 ? "不增发 (0%)" : `增发 +${g}%`}
          </button>
        ))}
      </div>
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`股本扩张${shareGrowth}%后每股收益变为${res.nextEps}元`}>
          <text x={0} y={33} fontSize="12" fill="#3a4c42">扩张前每股收益 EPS</text>
          <rect x={labelW} y={18} width={res.baseEps * scale} height={20} rx={4} fill="#6a7f73" />
          <text x={labelW + res.baseEps * scale + 8} y={33} fontSize="12" fontWeight="600" fill="#4d6156">{res.baseEps.toFixed(2)} 元</text>
          <text x={0} y={73} fontSize="12" fill="#3a4c42">增发后每股收益 EPS</text>
          <rect x={labelW} y={58} width={res.nextEps * scale} height={20} rx={4} fill={res.nextEps < 1 ? "#9d4230" : "#2e5c44"} />
          <text x={labelW + res.nextEps * scale + 8} y={73} fontSize="12" fontWeight="700" fill={res.nextEps < 1 ? "#9d4230" : "#2e5c44"}>
            {res.nextEps.toFixed(2)} 元（{res.epsChangePct > 0 ? `+${res.epsChangePct}%` : `${res.epsChangePct}%`}）
          </text>
        </svg>
      </div>
      <p className="explorer-readout">
        利润总额增长 +20%，当股本同步扩张 +{shareGrowth}% 时，每股收益变为{" "}
        <strong className={res.nextEps < 1 ? "readout-neg" : ""}>{res.nextEps.toFixed(2)} 元</strong>。
      </p>
    </div>
  );
}

export function CyclicalPeExplorer() {
  const [phase, setPhase] = useState<"peak" | "normal" | "trough">("peak");
  const phases = {
    peak: { label: "景气顶峰（运价暴涨）", eps: 4.0, price: 20, pe: 5.0, note: "盈利冲上阶段峰值，把市盈率压低到 5 倍；市场已在预期明年回落。" },
    normal: { label: "景气回落常态", eps: 0.8, price: 16, pe: 20.0, note: "盈利回归常态后，即便股价已跌去 20%，市盈率反从 5 倍跳升至 20 倍。" },
    trough: { label: "行业低谷（微利）", eps: 0.25, price: 12, pe: 48.0, note: "低谷期盈利极薄导致 P/E 高达 48 倍，此时单纯嫌 PE 高容易看反周期位置。" },
  };
  const d = phases[phase];
  const W = 520;
  const H = 104;
  const labelW = 136;

  return (
    <div className="explorer-box" role="region" aria-label="周期股盈利波动与市盈率反转模拟">
      <div className="explorer-header">
        <span className="explorer-title">交互推演 · 切换周期位置，看市盈率分母如何制造低估值错觉</span>
      </div>
      <div className="explorer-controls">
        {(
          [
            ["peak", "景气顶峰"],
            ["normal", "常态盈利"],
            ["trough", "行业低谷"],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={"explorer-btn " + (phase === k ? "active" : "")}
            onClick={() => setPhase(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="explorer-svg-wrap">
        <svg viewBox={`0 0 ${W} ${H}`} className="explorer-svg" role="img" aria-label={`${d.label}：每股收益${d.eps}元，市盈率${d.pe}倍`}>
          <text x={0} y={33} fontSize="12" fill="#3a4c42">当期每股收益 EPS</text>
          <rect x={labelW} y={18} width={Math.max(12, d.eps * 62)} height={20} rx={4} fill="#2e5c44" />
          <text x={labelW + Math.max(12, d.eps * 62) + 8} y={33} fontSize="12" fontWeight="600" fill="#2e5c44">{d.eps.toFixed(2)} 元</text>
          <text x={0} y={73} fontSize="12" fill="#3a4c42">表面市盈率 P/E</text>
          <rect x={labelW} y={58} width={Math.min(280, d.pe * 5.6)} height={20} rx={4} fill={phase === "peak" ? "#9d4230" : "#6a7f73"} />
          <text x={labelW + Math.min(280, d.pe * 5.6) + 8} y={73} fontSize="12" fontWeight="700" fill={phase === "peak" ? "#9d4230" : "#4d6156"}>
            {d.pe.toFixed(1)} 倍（股价 {d.price} 元）
          </text>
        </svg>
      </div>
      <p className="explorer-readout">{d.note}</p>
      <p className={"explorer-mission" + (phase === "normal" ? " done" : "")}>
        {phase === "normal"
          ? "✓ 已亲手验证：盈利回归常态后，即便股价已跌去 20%，市盈率反从 5 倍跃升至 20 倍。"
          : "动手试一下：从「景气顶峰」切换到「常态盈利」，观察股价下跌时 P/E 为何反而飙升 4 倍。"}
      </p>
    </div>
  );
}

export const HAS_CONCEPT_EXPLORER = new Set([
  "FIN-LEVERAGE",
  "FIN-PROFIT",
  "FIN-INFLATION",
  "FIN-BOND-RATE",
  "FIN-APR-IRR",
  "FIN-FX-CARRY",
  "FIN-INDEX-FEE",
  "FIN-OWNERSHIP",
  "FIN-EPS",
  "FIN-PE",
]);

export default function ConceptExplorer({
  nodeId,
  onPersonalSummary,
}: {
  nodeId?: string | null;
  onPersonalSummary?: (summary: string) => void;
}) {
  if (nodeId === "FIN-LEVERAGE")
    return <LeveragePathExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-PROFIT") return <CashTimingExplorer />;
  if (nodeId === "FIN-INFLATION")
    return <RealPurchasingPowerExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-BOND-RATE")
    return <BondPriceRateExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-APR-IRR")
    return <AprVsIrrExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-FX-CARRY")
    return <FxCarryExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-INDEX-FEE")
    return <FeeDragExplorer onPersonalSummary={onPersonalSummary} />;
  if (nodeId === "FIN-OWNERSHIP") return <MarketCapExplorer />;
  if (nodeId === "FIN-EPS") return <EpsDilutionExplorer />;
  if (nodeId === "FIN-PE") return <CyclicalPeExplorer />;
  return null;
}

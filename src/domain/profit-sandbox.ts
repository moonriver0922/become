export type ProfitSandboxMode = "credit_90d" | "default_200" | "prepay_500";
export type ProfitIntuitionPosture = "cash_blind" | "lag_aware" | "open";

// Lightweight entry-routing heuristic for FIN-PROFIT Beat 1 -> Beat 2 starting posture.
// Intentionally transparent and bounded (not a general semantic NLU path engine);
// guards negation prefixes (e.g., "不够发" must never match "够发").
export function detectProfitIntuitionPosture(
  diagnosis: string,
): ProfitIntuitionPosture {
  const clean = diagnosis.trim();
  if (!clean || clean === "先让我动手试一下") return "open";
  const mentionsCashGap =
    /少了\s*600|缺\s*600|现金[流]?(?:不足|紧张|缺|少|为负|不够)|不够发|发不出|发不了|没钱发|没到账|未到账|没回款|未回款|应收账款|90\s*天账期|垫付|资金链/.test(
      clean,
    );
  const assumesCashFine =
    /(?<![不没未难别非])(?:够发|没问题|不难|足够|应该够)|早晚会到|早晚到账/.test(
      clean,
    );
  if (mentionsCashGap && !assumesCashFine) return "lag_aware";
  if (assumesCashFine || /赚了\s*400/.test(clean)) return "cash_blind";
  return "open";
}

export type ThreeStatementDelta = {
  incomeStatementDeltaWan: number;
  incomeStatementNote: string;
  cashFlowDeltaWan: number;
  cashFlowNote: string;
  receivablesDeltaWan: number;
  cashAssetDeltaWan: number;
  inventoryPrepayDeltaWan: number;
  contractLiabilityDeltaWan: number;
  equityDeltaWan: number;
  assetsNetDeltaWan: number;
  liabilitiesAndEquityDeltaWan: number;
  assumptionNote: string;
};

export type ProfitSandboxState = {
  mode: ProfitSandboxMode;
  modeLabel: string;
  revenueWan: number;
  paidCostWan: number;
  collectedWan: number;
  accrualProfitWan: number;
  netCashFlowWan: number;
  receivablesWan: number;
  prepaymentLiabilityWan: number;
  badDebtWriteoffWan: number;
  paymentTermsLabel: string;
  footnote: string;
  threeStatements: ThreeStatementDelta;
};

const MODEL_ASSUMPTION_NOTE =
  "以上为单笔业务的简化增量模型，假设交付成本已全部费用化，暂不考虑税费、期初余额及其他交易与分配事项。";

export function simulateProfitSandbox(
  collectedWan: number,
  mode: ProfitSandboxMode = "credit_90d",
): ProfitSandboxState {
  if (mode === "default_200") {
    const collected = 200;
    const revenue = 1000;
    const paidCost = 600;
    const writeoff = revenue - collected;
    const netResult = revenue - paidCost - writeoff; // -400
    const cashDelta = collected - paidCost; // -400
    return {
      mode,
      modeLabel: "反例：客户违约仅回款 200 万",
      revenueWan: revenue,
      paidCostWan: paidCost,
      collectedWan: collected,
      accrualProfitWan: netResult,
      netCashFlowWan: cashDelta,
      receivablesWan: 0,
      prepaymentLiabilityWan: 0,
      badDebtWriteoffWan: writeoff,
      paymentTermsLabel: "到期违约（计提坏账减值 800 万）",
      footnote:
        "简化示例：确认 800 万坏账减值计入减值确认当期损益（不自动改写历史期间利润），该笔交易全周期累计净损益与净现金流同为 -400 万。",
      threeStatements: {
        incomeStatementDeltaWan: netResult,
        incomeStatementNote: "全周期累计损益（含减值当期确认 800 万坏账损失）",
        cashFlowDeltaWan: cashDelta,
        cashFlowNote: "该笔业务累计净现金流（实收 200 万 − 已付 600 万）",
        receivablesDeltaWan: 0,
        cashAssetDeltaWan: cashDelta,
        inventoryPrepayDeltaWan: 0,
        contractLiabilityDeltaWan: 0,
        equityDeltaWan: netResult,
        assetsNetDeltaWan: cashDelta,
        liabilitiesAndEquityDeltaWan: netResult,
        assumptionNote: MODEL_ASSUMPTION_NOTE,
      },
    };
  }

  if (mode === "prepay_500") {
    const collected = 500;
    const paidCost = 200;
    const cashDelta = collected - paidCost; // +300
    return {
      mode,
      modeLabel: "反例：签约先收 500 万预付款（尚未发货）",
      revenueWan: 0,
      paidCostWan: paidCost,
      collectedWan: collected,
      accrualProfitWan: 0,
      netCashFlowWan: cashDelta,
      receivablesWan: 0,
      prepaymentLiabilityWan: collected,
      badDebtWriteoffWan: 0,
      paymentTermsLabel: "预收货款（交付前计入合同负债）",
      footnote:
        "简化示例：尚未交付履约时，预收款确认为合同负债而非收入，简化业务利润为 0 万，但现金及现金等价物净流入 +300 万。",
      threeStatements: {
        incomeStatementDeltaWan: 0,
        incomeStatementNote: "尚未履约交付，暂不确认收入与利润",
        cashFlowDeltaWan: cashDelta,
        cashFlowNote: "该笔业务累计净现金流（预收 500 万 − 备料已付 200 万）",
        receivablesDeltaWan: 0,
        cashAssetDeltaWan: cashDelta,
        inventoryPrepayDeltaWan: paidCost,
        contractLiabilityDeltaWan: collected,
        equityDeltaWan: 0,
        assetsNetDeltaWan: cashDelta + paidCost, // +500
        liabilitiesAndEquityDeltaWan: collected, // +500
        assumptionNote:
          "以上为未交付预收款的简化增量模型：已付 200 万暂记为存货/预付备料，暂不考虑税费及其他交易。",
      },
    };
  }

  const safeCollected = Math.max(0, Math.min(1000, Math.round(collectedWan)));
  const revenue = 1000;
  const paidCost = 600;
  const profit = revenue - paidCost; // +400
  const cashDelta = safeCollected - paidCost; // -600 .. +400
  const receivables = revenue - safeCollected; // 1000 .. 0
  return {
    mode: "credit_90d",
    modeLabel: "90 天账期订单",
    revenueWan: revenue,
    paidCostWan: paidCost,
    collectedWan: safeCollected,
    accrualProfitWan: profit,
    netCashFlowWan: cashDelta,
    receivablesWan: receivables,
    prepaymentLiabilityWan: 0,
    badDebtWriteoffWan: 0,
    paymentTermsLabel: "90 天",
    footnote:
      "简化示例：仅考虑本笔订单的收入确认、收款与已付成本；实际偿付能力还需结合期初现金余额、近期刚性付款与融资渠道。",
    threeStatements: {
      incomeStatementDeltaWan: profit,
      incomeStatementNote: "简化业务利润（1,000 万收入 − 600 万成本）",
      cashFlowDeltaWan: cashDelta,
      cashFlowNote: `该笔业务累计净现金流（已收 ${safeCollected.toLocaleString("zh-CN")} 万 − 已付 600 万）`,
      receivablesDeltaWan: receivables,
      cashAssetDeltaWan: cashDelta,
      inventoryPrepayDeltaWan: 0,
      contractLiabilityDeltaWan: 0,
      equityDeltaWan: profit,
      assetsNetDeltaWan: receivables + cashDelta, // Always +400
      liabilitiesAndEquityDeltaWan: profit, // Always +400
      assumptionNote: MODEL_ASSUMPTION_NOTE,
    },
  };
}

export function formatSignedWan(value: number): string {
  if (value > 0) return `+${value.toLocaleString("zh-CN")} 万`;
  if (value < 0) return `${value.toLocaleString("zh-CN")} 万`;
  return "0 万";
}

export function profitSandboxSummary(state: ProfitSandboxState): string {
  if (state.mode === "default_200") {
    return `反例（客户违约仅回款 200 万，确认坏账减值 800 万）：全周期累计损益 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}`;
  }
  if (state.mode === "prepay_500") {
    return `反例（未发货先收 500 万预付款、备料已付 200 万）：简化业务利润 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}，合同负债 +500 万`;
  }
  return `90 天账期订单（确认收入 1,000 万、已付成本 600 万、客户已付 ${state.collectedWan} 万）：简化业务利润 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}，应收账款 +${state.receivablesWan} 万`;
}

export function profitSandboxNudge(
  state: ProfitSandboxState,
  hasDragged: boolean,
  posture: ProfitIntuitionPosture = "open",
): string {
  if (state.mode === "default_200") {
    return posture === "lag_aware"
      ? "你第一反应就抓住了利润和回款的时间差，直接跳过基础演示看更棘手的局面：如果客户到期违约只回款 200 万，减值确认后利润和现金为什么会一起掉到 -400 万？拍板发薪前你必须核查哪几项？"
      : "如果客户到期违约只回款 200 万，计提 800 万坏账减值会影响减值当期损益，全周期累计净损益与净现金流一起跌到 -400 万。回到发薪决策，你现在会把哪一项列进必查清单？";
  }
  if (state.mode === "prepay_500") {
    return "反过来看：还没发货就先收到 500 万预付款，钱先在现金流里多出 +300 万，但按权责发生制利润表记为 0 万、负债端多了 500 万合同负债。这说明利润表和现金流量表各自在衡量什么？";
  }
  if (!hasDragged) {
    return posture === "cash_blind"
      ? "眼下利润表记着 +400 万，但现金已经先流出 600 万，应收账款挂着 +1,000 万。试着向右拖动「客户当前已支付」，观察三张表里哪些数字不动、哪些跟着变。"
      : "向右拖动「客户当前已支付」，观察利润表、现金流量表和资产负债表里的应收账款各自怎么联动，再把你的经营判断写进下方。";
  }
  if (state.collectedWan < 600) {
    return `客户已付 ${state.collectedWan} 万，现金缺口收窄到了 ${formatSignedWan(state.netCashFlowWan)}，应收账款降为 +${state.receivablesWan} 万，但利润表始终停在 +400 万。为了周五能正常发薪，你现在最需要核查哪几项？`;
  }
  if (state.collectedWan === 600) {
    return "客户回款到 600 万，现金流刚好打平（0 万），仍有 400 万挂在应收账款里。回想周五发薪的场景，为什么只看利润表很容易做出错误拍板？";
  }
  return `回款推进到 ${state.collectedWan} 万后，净现金流终于转正为 ${formatSignedWan(state.netCashFlowWan)}。可以把你的判断写进下方，顺手点「拿判断去审知乎高赞」对照真实讨论。`;
}

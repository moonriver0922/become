export type ProfitSandboxMode = "credit_90d" | "default_200" | "prepay_500";
export type ProfitIntuitionPosture = "cash_blind" | "lag_aware" | "open";

export function detectProfitIntuitionPosture(
  diagnosis: string,
): ProfitIntuitionPosture {
  const clean = diagnosis.trim();
  if (!clean || clean === "先让我动手试一下") return "open";
  const mentionsCashGap =
    /少了\s*600|缺\s*600|现金[流]?(?:不足|紧张|缺|少|为负|不够)|没到账|未到账|没回款|未回款|应收账款|90\s*天账期|垫付|资金链|发不出/.test(
      clean,
    );
  const assumesCashFine =
    /够发|没问题|不难|足够|早晚会到|早晚到账|应该够/.test(clean);
  if (mentionsCashGap && !assumesCashFine) return "lag_aware";
  if (assumesCashFine || /赚了\s*400/.test(clean)) return "cash_blind";
  return "open";
}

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
};

export function simulateProfitSandbox(
  collectedWan: number,
  mode: ProfitSandboxMode = "credit_90d",
): ProfitSandboxState {
  if (mode === "default_200") {
    const collected = 200;
    const revenue = 1000;
    const paidCost = 600;
    const writeoff = revenue - collected;
    return {
      mode,
      modeLabel: "反例：客户违约仅回款 200 万",
      revenueWan: revenue,
      paidCostWan: paidCost,
      collectedWan: collected,
      accrualProfitWan: revenue - paidCost - writeoff, // -400
      netCashFlowWan: collected - paidCost, // -400
      receivablesWan: 0,
      prepaymentLiabilityWan: 0,
      badDebtWriteoffWan: writeoff,
      paymentTermsLabel: "到期违约（计提坏账 800 万）",
      footnote: "简化示例：确认 800 万坏账后，前期账面利润随之转负，利润与现金同为 -400 万。",
    };
  }

  if (mode === "prepay_500") {
    const collected = 500;
    const paidCost = 200;
    return {
      mode,
      modeLabel: "反例：签约先收 500 万预付款（尚未发货）",
      revenueWan: 0,
      paidCostWan: paidCost,
      collectedWan: collected,
      accrualProfitWan: 0,
      netCashFlowWan: collected - paidCost, // +300
      receivablesWan: 0,
      prepaymentLiabilityWan: collected,
      badDebtWriteoffWan: 0,
      paymentTermsLabel: "预收货款（交付前计入合同负债）",
      footnote: "简化示例：尚未交付履约时，预收款不能确认为收入，账面利润为 0 万，但银行已净流入 +300 万。",
    };
  }

  const safeCollected = Math.max(0, Math.min(1000, Math.round(collectedWan)));
  const revenue = 1000;
  const paidCost = 600;
  return {
    mode: "credit_90d",
    modeLabel: "90 天账期订单",
    revenueWan: revenue,
    paidCostWan: paidCost,
    collectedWan: safeCollected,
    accrualProfitWan: revenue - paidCost, // Always +400 regardless of collection
    netCashFlowWan: safeCollected - paidCost, // Swings -600 .. +400
    receivablesWan: revenue - safeCollected,
    prepaymentLiabilityWan: 0,
    badDebtWriteoffWan: 0,
    paymentTermsLabel: "90 天",
    footnote: "简化示例，仅考虑上述收入、收款和已付成本。",
  };
}

export function formatSignedWan(value: number): string {
  if (value > 0) return `+${value.toLocaleString("zh-CN")} 万`;
  if (value < 0) return `${value.toLocaleString("zh-CN")} 万`;
  return "0 万";
}

export function profitSandboxSummary(state: ProfitSandboxState): string {
  if (state.mode === "default_200") {
    return `反例（客户违约仅回款 200 万，坏账 800 万）：账面利润 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}`;
  }
  if (state.mode === "prepay_500") {
    return `反例（未发货先收 500 万预付款、已付备料 200 万）：账面利润 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}`;
  }
  return `90 天账期订单（确认收入 1,000 万、已付成本 600 万、客户已付 ${state.collectedWan} 万）：账面利润 ${formatSignedWan(state.accrualProfitWan)}，净现金流 ${formatSignedWan(state.netCashFlowWan)}，应收账款 ${state.receivablesWan} 万`;
}

export function profitSandboxNudge(
  state: ProfitSandboxState,
  hasDragged: boolean,
  posture: ProfitIntuitionPosture = "open",
): string {
  if (state.mode === "default_200") {
    return posture === "lag_aware"
      ? "你第一反应就抓住了利润和回款的时间差，直接跳过基础演示看更棘手的局面：如果客户到期违约只回款 200 万，利润和现金为什么会一起掉到 -400 万？拍板发薪前你必须核查哪几项？"
      : "客户违约后，之前挂在账上的 800 万应收账款变成了坏账。对比刚才的 90 天账期，利润和现金这次为什么一起掉到了 -400 万？";
  }
  if (state.mode === "prepay_500") {
    return "这次公司还没发货，但已经先收到 500 万预付款。盯着利润和现金流这两个数：银行多出了 300 万，为什么利润表上还是 0？";
  }
  if (!hasDragged) {
    return posture === "cash_blind"
      ? "账面利润确实写着 +400 万，但周五发工资要动用的是银行现金。试着拖动上方「客户当前已支付」滑杆，看看在客户真正打款前，公司手上到底多了 400 万还是少了 600 万？"
      : "周五就要发工资，试着拖动上方「客户当前已支付」滑杆：观察账面利润和净现金流哪一个在变、哪一个纹丝不动，找出真正卡住发薪的地方。";
  }
  if (state.collectedWan === 0) {
    return "客户还没付一分钱时，账面利润依然是 +400 万，但银行账户已经净流出了 600 万。结合周五发薪的任务，把你找出的卡点和待核查项写进下方「我的判断」。";
  }
  if (state.collectedWan < 600) {
    return `客户已付 ${state.collectedWan} 万，现金缺口收窄到了 ${state.netCashFlowWan} 万，但账面利润始终停在 +400 万。为了周五能正常发薪，你现在最需要核查哪几项？`;
  }
  if (state.collectedWan < 1000) {
    return `回款过 600 万后，净现金流开始转正（${formatSignedWan(state.netCashFlowWan)}），但还有 ${state.receivablesWan} 万压在应收账款里。如果客户拖着不付甚至违约呢？`;
  }
  return "1,000 万全额到账时，净现金流才终于追上 +400 万的账面利润。现在把你对经营卡点与核查清单的判断记在下面，也可以拿去审一下知乎原帖里的高赞观点。";
}

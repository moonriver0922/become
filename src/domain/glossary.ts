export type GlossaryEntry = {
  id: string;
  term: string;
  en: string;
  aliases: string[];
  brief: string;
  example: string;
  wikiUrl: string;
  wikiLabel?: string;
};

const wiki = (slug: string) =>
  `https://zh.wikipedia.org/wiki/${encodeURIComponent(slug)}`;

export const GLOSSARY_ENTRIES: GlossaryEntry[] = [
  {id:"inventory",term:"存货",en:"Inventory",aliases:["库存"],brief:"企业持有以备出售或用于生产的商品和材料。",example:"例如批发商库房里尚未售出的商品。",wikiUrl:wiki("存货")},
  {
    id: "daily-reset",
    term: "单日复位",
    en: "Daily Reset / Rebalancing",
    aliases: ["每日复位", "单日复位（Daily Reset）", "单日杠杆", "日内复位"],
    brief: "杠杆或反向 ETF 每个交易日收盘后按当日最新净值重新调整仓位，使次日维持固定倍数敞口。",
    example: "例：100 元跌 20% 剩 80 元后，次日按 80 元重算 2 倍仓位，哪怕次日涨 20% 也只能回到 96 元。",
    wikiUrl: wiki("杠杆型ETF"),
  },
  {
    id: "volatility-drag",
    term: "波动率损耗",
    en: "Volatility Drag / Compounding Decay",
    aliases: ["复利衰减", "路径损耗", "震荡损耗", "波动率拖累"],
    brief: "资产在大幅上下震荡中，下跌缩小了后续反弹的本金基数，导致复利终值低于直觉预期，杠杆会将其平方级放大。",
    example: "例：标的先跌 20% 再涨 25% 刚好回本，但单日 2 倍杠杆经历先跌 40% 再涨 50% 只剩 90%。",
    wikiUrl: wiki("波动率"),
  },
  {
    id: "leveraged-etf",
    term: "杠杆 ETF",
    en: "Leveraged ETF",
    aliases: ["两倍杠杆", "2 倍杠杆", "三倍杠杆", "TQQQ", "7709"],
    brief: "通过期货、掉期等衍生品在单一交易日内放大标的指数涨跌幅的交易所交易基金，属于短期战术工具。",
    example: "例：2022 年纳指 100（QQQ）下跌约 33%，但三倍日杠杆 TQQQ 跌幅扩大至约 79%。",
    wikiUrl: wiki("杠杆型ETF"),
  },
  {
    id: "market-cap",
    term: "总市值",
    en: "Market Capitalization",
    aliases: ["市值", "公司总市值", "整体市值"],
    brief: "股票市场对一家公司全部股权的整体定价，等于当前每股价格乘以总股本。",
    example: "例：股价 10 元 × 300 亿股 = 3,000 亿市值，远大于股价 200 元 × 2 亿股 = 400 亿市值。",
    wikiUrl: wiki("市值"),
  },
  {
    id: "ownership-share",
    term: "所有权份额",
    en: "Equity Ownership Share",
    aliases: ["股权份额", "普通股", "股本", "总股本"],
    brief: "每一股普通股代表公司净资产与未来收益的一份权益切片，具体占比取决于总股本基数。",
    example: "例：同样持有 1 万股，在总股本 100 万股公司里占 1%，在 100 亿股公司里仅占百万分之一。",
    wikiUrl: wiki("普通股"),
  },
  {
    id: "stock-split",
    term: "拆股",
    en: "Stock Split",
    aliases: ["股票分割", "合股"],
    brief: "公司按固定比例把每股拆成更多股、同时按同比例调低每股价格，公司总市值与股东持股比例保持不变。",
    example: "例：苹果在 2020 年 8 月执行 1 拆 4，股东手里的股数乘 4、每股价格除以 4，持仓总值不变。",
    wikiUrl: wiki("股票分割"),
  },
  {
    id: "real-interest-rate",
    term: "实际利率",
    en: "Real Interest Rate",
    aliases: ["真实利率", "实际回报", "负实际利率", "费雪效应"],
    brief: "剔除通货膨胀影响后的真实购买力增长率，精确公式为 (1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1。",
    example: "例：存款名义利率 r = 2%、通胀率 π = 3% 时，实际利率为 1.02 ÷ 1.03 - 1 ≈ -0.97%。",
    wikiUrl: wiki("实际利率"),
  },
  {
    id: "purchasing-power",
    term: "真实购买力",
    en: "Purchasing Power",
    aliases: ["购买力", "通货膨胀", "通胀", "货币幻觉"],
    brief: "单位货币实际能买到的商品与服务数量；物价持续上涨会削弱货币购买力，即便账面金额不变。",
    example: "例：年通胀 3% 下，今天 10 万元对应的生活商品，十年后需要约 13.44 万元才能买齐。",
    wikiUrl: wiki("购买力"),
  },
  {
    id: "bond-price-rate",
    term: "利率风险",
    en: "Interest Rate Risk",
    aliases: ["市价下跌", "折价交易", "反向变动", "债券价格"],
    brief: "固定票息债券的二级市场交易价格与市场利率反向变动：市场利率升，低票息老债必须折价出售。",
    example: "例：新国债给 4% 利息时，手里每年只给 3% 的 10 年老国债市价会折价至约 91.9 元。",
    wikiUrl: wiki("债券"),
  },
  {
    id: "duration",
    term: "久期",
    en: "Duration",
    aliases: ["组合久期", "长久期", "久期错配"],
    brief: "衡量债券或债基价格对市场利率变动敏感度的指标（近似对应加权回本年限）：久期越长，利率变动引发的价格波动越大。",
    example: "例：久期约 8 年的债券组合，市场利率上行 1% 时，市价大致回撤接近 8%。",
    wikiUrl: wiki("存续期间"),
  },
  {
    id: "accrual-accounting",
    term: "权责发生制",
    en: "Accrual Basis Accounting",
    aliases: ["权责发生制原则", "赊销", "账期"],
    brief: "企业在交付商品或提供服务、确立收款权利时即确认收入与利润，而不论现金是否已经到账。",
    example: "例：年底发出一笔 1,000 万、90 天账期订单，当年利润表即确认收入与利润，但现金流仍为负。",
    wikiUrl: wiki("权责发生制"),
  },
  {
    id: "operating-cash-flow",
    term: "经营现金流",
    en: "Operating Cash Flow (OCF)",
    aliases: ["经营活动现金流", "经营现金净流入", "现金流", "现金流量表"],
    brief: "企业主营业务在报告期内真正收进银行账户的现金减去支付给供应商、员工和税费后的现金净额。",
    example: "例：利润表净赚 400 万，但客户欠款 1,000 万且采购已现付 600 万，当季经营现金流为 -600 万。",
    wikiUrl: wiki("现金流量表"),
  },
  {
    id: "accounts-receivable",
    term: "应收账款",
    en: "Accounts Receivable",
    aliases: ["应收账款周转", "坏账", "负营运资本"],
    brief: "企业已交付商品或服务、但客户尚未支付的欠款；若账期拉长或客户违约，应收账款可能转为坏账亏损。",
    example: "例：1,000 万应收账款若仅收回 200 万，其余 800 万需计提减值直接冲减利润。",
    wikiUrl: wiki("应收账款"),
  },
  {
    id: "net-profit",
    term: "净利润",
    en: "Net Income / Net Profit",
    aliases: ["归母净利润", "账面利润", "利润表"],
    brief: "营业收入扣除成本、运营费用、利息和所得税后的账面盈余，反映盈利能力但不等同于到手现金。",
    example: "例：营收 1,000 万扣除 600 万成本费用后的 400 万是净利润，是否落袋还须查现金流量表。",
    wikiUrl: wiki("净利润"),
  },
  {
    id: "irr",
    term: "IRR",
    en: "Internal Rate of Return",
    aliases: ["内部收益率", "IRR/APR", "有效年化利率", "APR", "名义费率", "单利", "复利", "复利年化"],
    brief: "把每一笔流入与流出按真实发生时间折现后算出的真实复利年化收益率或资金成本。",
    example: "例：12 期分期按初始全额收「月费率 0.5%」（看似年化 6%），因每月归还本金，真实年化 IRR 约 10.9%。",
    wikiUrl: wiki("内部收益率"),
  },
  {
    id: "carry-trade",
    term: "汇率敞口",
    en: "Currency Exposure / Carry Trade",
    aliases: ["汇率波动", "套息交易", "购汇结汇点差", "外币利息 + 汇率涨跌 - 换汇点差"],
    brief: "以本币衡量外币资产收益时暴露的汇率变动风险；套息交易靠借低息货币买高息货币赚利差，最怕汇率反向急跌。",
    example: "例：美元定存利息 4.5%，但一年内美元兑人民币若跌 5%，换回人民币反而出现本币亏损。",
    wikiUrl: wiki("套息交易"),
  },
  {
    id: "eps",
    term: "每股收益",
    en: "Earnings Per Share (EPS)",
    aliases: ["EPS", "基本每股收益", "稀释每股收益"],
    brief: "归属于普通股股东的当期净利润除以期间加权平均发行在外的普通股股数，衡量每一股分摊到的盈利。",
    example: "例：总利润从 1 亿涨到 1.2 亿（+20%），但股本从 1 亿股增发到 1.5 亿股（+50%），EPS 反从 1.00 元降至 0.80 元。",
    wikiUrl: wiki("每股收益"),
  },
  {
    id: "share-dilution",
    term: "股本摊薄",
    en: "Stock Dilution",
    aliases: ["增发摊薄", "加权平均普通股", "换股并购", "稀释"],
    brief: "公司增发新股、换股收购或发放期权导致总股本增加，若新增盈利赶不上股本增速，原股东每股盈利与持股比例被稀释。",
    example: "例：定增新股使总股本扩大 50%，原股东持股比例缩至原来的 2/3，每股盈利须靠利润增长超 50% 才能不降。",
    wikiUrl: wiki("股权稀释"),
  },
  {
    id: "ex-dividend",
    term: "除息",
    en: "Ex-Dividend",
    aliases: ["除权除息", "填权", "现金分红"],
    brief: "公司派发现金红利当天，股票参考价同步扣减每股分红额；分红是把公司账上现金转移给股东，而非凭空多出的利息。",
    example: "例：20 元股票每股派息 1 元，除息日参考价下调为 19 元，19 元股票 + 1 元现金总值仍为 20 元。",
    wikiUrl: wiki("除息"),
  },
  {
    id: "dividend-yield",
    term: "历史股息率",
    en: "Dividend Yield",
    aliases: ["股息率", "派息率", "股息陷阱"],
    brief: "过去一年每股分红除以当前股价的比率。当股价因经营恶化暴跌时，历史股息率会被动飙升，形成高息陷阱。",
    example: "例：AT&T 2022 年前静态股息率超 7%，但因负债沉重最终在剥离华纳媒体时将年分红砍去近半。",
    wikiUrl: wiki("股息收益率"),
  },
  {
    id: "free-cash-flow",
    term: "自由现金流",
    en: "Free Cash Flow (FCF)",
    aliases: ["自由现金流（FCF）"],
    brief: "经营活动现金流减去维持与扩张业务所需的资本开支后，企业真正可自由用于分红、回购或还债的剩余现金。",
    example: "例：若企业长期分红总额大于自由现金流，说明分红在吃老本或靠举债维持，难以持久。",
    wikiUrl: wiki("自由现金流"),
  },
  {
    id: "expense-ratio",
    term: "费率拖累",
    en: "Expense Ratio / Fee Drag",
    aliases: ["费率差", "费率表", "复利拖累", "复利增长", "每日按净资产", "管理费"],
    brief: "基金按日从净资产中计提的管理费、托管费与销售服务费，无论盈亏均扣除，长期复利下会显著削减终值。",
    example: "例：10 万元同享 8% 毛年化 20 年，0.15% 与 1.50% 年费对应的期末净资产相差超过 10 万元。",
    wikiUrl: wiki("指数基金"),
  },
  {
    id: "pe-ratio",
    term: "市盈率",
    en: "Price-to-Earnings Ratio (P/E)",
    aliases: ["PE", "P/E", "周期高点", "静态市盈率", "TTM", "盈利倍数"],
    brief: "当前每股价格除以每股收益（EPS），直观反映按当前盈利水平收回买价需要多少年，强依赖盈利的可持续性。",
    example: "例：中远海控 2022 年净利峰值过千亿时 PE 仅约 2 倍，2023 年运价回落净利大降后 PE 反而升至更高水平。",
    wikiUrl: wiki("市盈率"),
  },
  {
    id: "correlation",
    term: "相关性",
    en: "Asset Correlation",
    aliases: ["低相关性", "大类资产", "系统性风险", "非系统性风险", "再平衡"],
    brief: "衡量两类资产涨跌同步程度的统计指标（范围 -1 到 +1）：相关性接近 +1 时同涨同跌，多买几只也无法真正分散波动。",
    example: "例：同时买 5 只不同基金公司的芯片与 AI 主题基金，相关性常高于 0.85，下跌时几乎同步回撤。",
    wikiUrl: wiki("投资组合理论"),
  },
  {
    id: "compound-interest",
    term: "复利侵蚀",
    en: "Compounding",
    aliases: ["复利", "复利效应", "本金占用时间"],
    brief: "每一期的收益或损耗都会计入下一期本金继续滚动，使微小年化差异在十年以上时间维度被指数级拉大。",
    example: "例：每年少 1.35% 费率或负 1% 实际利率，1 年几乎无感，20 年累积差异可达本金的 20%–100%。",
    wikiUrl: wiki("复利"),
  },
];

function normalizeKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[（(][^）)]*[）)]/g, "")
    .replace(/\s+/g, "");
}

const INDEX = new Map<string, GlossaryEntry>();
for (const entry of GLOSSARY_ENTRIES) {
  INDEX.set(normalizeKey(entry.term), entry);
  for (const alias of entry.aliases) {
    INDEX.set(normalizeKey(alias), entry);
  }
}

export function lookupGlossaryTerm(raw: string): GlossaryEntry | null {
  const exact = INDEX.get(normalizeKey(raw));
  if (exact) return exact;
  const cleaned = normalizeKey(raw);
  if (cleaned.length < 2) return null;
  for (const entry of GLOSSARY_ENTRIES) {
    const keys = [entry.term, ...entry.aliases].map(normalizeKey);
    if (keys.some((k) => k.length >= 2 && (cleaned.includes(k) || k.includes(cleaned)))) {
      return entry;
    }
  }
  return null;
}

export function extractGlossaryTerms(texts: string[], limit = 5): GlossaryEntry[] {
  const found: GlossaryEntry[] = [];
  const seen = new Set<string>();
  const joined = texts.join("\n");
  // First prioritize explicit 【...】 terms
  const matches = joined.matchAll(/【([^【】]{1,28})】/g);
  for (const m of matches) {
    const entry = lookupGlossaryTerm(m[1]);
    if (entry && !seen.has(entry.id)) {
      seen.add(entry.id);
      found.push(entry);
      if (found.length >= limit) return found;
    }
  }
  // Fall back to direct term hits in prose if fewer than limit
  for (const entry of GLOSSARY_ENTRIES) {
    if (seen.has(entry.id)) continue;
    if (joined.includes(entry.term)) {
      seen.add(entry.id);
      found.push(entry);
      if (found.length >= limit) break;
    }
  }
  return found;
}

const exactTerms = new Map(
  GLOSSARY_ENTRIES.flatMap((entry) =>
    [entry.term, ...(entry.term === "存货" ? ["库存"] : [])]
      .filter((label) => label.length >= 2)
      .map((label) => [label, entry] as const),
  ),
);
const escapedTerms = [...exactTerms.keys()]
  .sort((a, b) => b.length - a.length)
  .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const textTokens = new RegExp(
  "(【[^【】]{1,28}】|" + escapedTerms.join("|") + ")",
  "g",
);
export function glossaryTokens(text: string) {
  return text.split(textTokens);
}
export function exactGlossary(label: string) {
  return exactTerms.get(label);
}

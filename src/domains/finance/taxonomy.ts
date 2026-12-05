// Top-Down Finance Knowledge Taxonomy, Typed Knowledge Relations & Zhihu Bidirectional Mapping (D-036 v1.1).
// IMPORTANT LEGAL BOUNDARY: External textbook coordinates (OpenStax / CFA) are strictly human-consulted
// bibliography pointers. Zero textbook prose, excerpts, or diagrams are ingested into runtime LLM context.

export type FinancePillarId =
  | "corporate-finance"
  | "valuation-value"
  | "markets-instruments"
  | "risk-decisions";

export type KnowledgeRelationType =
  | "prerequisite"
  | "extension"
  | "application";

export type ModuleCoverageStatus = "active" | "planned_next" | "planned_hub";

export type FinancePillar = {
  id: FinancePillarId;
  code: string;
  title: string;
  coreQuestion: string;
  capabilityGoal: string;
};

export type KnowledgeRelationEdge = {
  type: KnowledgeRelationType;
  targetId: string;
  targetTitle: string;
  targetStatus: ModuleCoverageStatus;
  bridgePrompt: string;
  zhihuTitle?: string;
  zhihuUrl?: string;
};

export type FinanceTaxonomyModule = {
  id: string;
  pillarId: FinancePillarId;
  status: ModuleCoverageStatus;
  formalConceptZh: string;
  formalConceptEn: string;
  coreQuestion: string;
  capabilityGoal: string;
  bibliographyCoordinate: string;
  primaryZhihu?: {
    title: string;
    url: string;
  };
  secondaryZhihu?: Array<{
    title: string;
    url: string;
  }>;
  relations: KnowledgeRelationEdge[];
};

export const RELATION_LABELS: Record<KnowledgeRelationType, string> = {
  prerequisite: "前置知识",
  extension: "原理延伸",
  application: "跨场景应用",
};

export const FINANCE_PILLARS: FinancePillar[] = [
  {
    id: "corporate-finance",
    code: "01",
    title: "企业与财务",
    coreQuestion: "企业如何经营、盈利和维持运转？",
    capabilityGoal: "初步阅读企业三张财务报表，判断盈利质量、资金周转与短期偿付能力。",
  },
  {
    id: "valuation-value",
    code: "02",
    title: "资产与价值",
    coreQuestion: "一个资产为什么值这个价格？",
    capabilityGoal: "辨别盈利口径、估值倍数与派息背后的真实价值前提。",
  },
  {
    id: "markets-instruments",
    code: "03",
    title: "市场与工具",
    coreQuestion: "金融工具如何运作，价格如何形成？",
    capabilityGoal: "理解利率定价、杠杆单日复位与长期费率复利摩擦。",
  },
  {
    id: "risk-decisions",
    code: "04",
    title: "风险与决策",
    coreQuestion: "如何在不确定性下进行金融判断？",
    capabilityGoal: "在通胀、真实借贷利率、跨境汇率与资产相关性下做清醒决策。",
  },
];

// Honest v1 MVP coverage registry: 12 active runtime nodes + 4 explicitly labeled planned structural bridges.
// Does NOT claim to be a complete Finance curriculum; Pillar 01 is the first continuous problem-network focus.
export const FINANCE_TAXONOMY_MODULES: FinanceTaxonomyModule[] = [
  {
    id: "FIN-OWNERSHIP",
    pillarId: "corporate-finance",
    status: "active",
    formalConceptZh: "股权所有权与总市值",
    formalConceptEn: "Equity Ownership & Market Capitalization",
    coreQuestion: "为什么市值更高的公司，单股股价反而可能更低？",
    capabilityGoal: "区分每股价格与整体股权体量，不被绝对股价高低误导。",
    bibliographyCoordinate: "OpenStax Principles of Finance Ch.2 & Ch.11 · CFA Equity",
    primaryZhihu: {
      title: "为什么市值高的公司反而股价低？",
      url: "https://www.zhihu.com/question/412200071",
    },
    secondaryZhihu: [
      {
        title: "公司市值与股价之间有什么关系？为什么有这些关系？",
        url: "https://www.zhihu.com/question/477347222",
      },
    ],
    relations: [
      {
        type: "extension",
        targetId: "FIN-PROFIT",
        targetTitle: "权责发生制与现金流",
        targetStatus: "active",
        bridgePrompt: "看清股权体量之后，账面赚到的利润何时才变成真正可支配的现金？",
        zhihuTitle: "净利润较高，为何现金流却表现不佳？",
        zhihuUrl: "https://www.zhihu.com/question/1920461239680739034",
      },
      {
        type: "extension",
        targetId: "FIN-EPS",
        targetTitle: "每股收益与股本摊薄",
        targetStatus: "active",
        bridgePrompt: "股本扩大时，摊到每一股上的利润会怎样变化？",
      },
    ],
  },
  {
    id: "FIN-PROFIT",
    pillarId: "corporate-finance",
    status: "active",
    formalConceptZh: "权责发生制与现金流",
    formalConceptEn: "Accrual Accounting & Cash Flows",
    coreQuestion: "为什么一家公司赚了钱，却可能发不出工资？",
    capabilityGoal: "分清权责发生制利润与现金及现金等价物流动，结合三表与偿付边界做经营判断。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.4 & Ch.5 · CFA Level I FSA",
    primaryZhihu: {
      title: "净利润较高，为何现金流却表现不佳？",
      url: "https://www.zhihu.com/question/1920461239680739034",
    },
    secondaryZhihu: [
      {
        title: "如何从净利润调节为经营活动现金流？",
        url: "https://www.zhihu.com/question/1905940826376372372",
      },
    ],
    relations: [
      {
        type: "extension",
        targetId: "FIN-BALANCE-WC",
        targetTitle: "营运资本与现金转换周期",
        targetStatus: "planned_next",
        bridgePrompt: "如果利润没变成现金，钱究竟压在了应收账款还是存货里？",
        zhihuTitle: "如何从净利润调节为经营活动现金流？",
        zhihuUrl: "https://www.zhihu.com/question/1905940826376372372",
      },
      {
        type: "application",
        targetId: "FIN-DIVIDEND-TRAP",
        targetTitle: "高股息派息可持续性",
        targetStatus: "active",
        bridgePrompt: "行情页写着高股息，背后的自由现金流真的撑得住长期分红吗？",
        zhihuTitle: "普通人靠高股息股票吃分红养老，现实可行吗？",
        zhihuUrl: "https://www.zhihu.com/question/2089280469854581151",
      },
      {
        type: "prerequisite",
        targetId: "FIN-OWNERSHIP",
        targetTitle: "股权所有权与总市值",
        targetStatus: "active",
        bridgePrompt: "回到起点：股东持有的到底是对公司哪部分权益的索取权？",
        zhihuTitle: "为什么市值高的公司反而股价低？",
        zhihuUrl: "https://www.zhihu.com/question/412200071",
      },
    ],
  },
  {
    id: "FIN-BALANCE-WC",
    pillarId: "corporate-finance",
    status: "planned_next",
    formalConceptZh: "营运资本与现金转换周期",
    formalConceptEn: "Working Capital & Cash Conversion Cycle",
    coreQuestion: "为什么一家业务快速扩张的企业，反而可能越来越缺钱？",
    capabilityGoal: "追踪资金在应收账款、存货与应付账款之间的占压与周转节奏。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.5, Ch.6 & Ch.19 · CFA FSA",
    primaryZhihu: {
      title: "如何从净利润调节为经营活动现金流？",
      url: "https://www.zhihu.com/question/1905940826376372372",
    },
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-PROFIT",
        targetTitle: "权责发生制与现金流",
        targetStatus: "active",
        bridgePrompt: "先弄清利润确认与现金收付的时间差。",
        zhihuTitle: "净利润较高，为何现金流却表现不佳？",
        zhihuUrl: "https://www.zhihu.com/question/1920461239680739034",
      },
      {
        type: "extension",
        targetId: "FIN-SOLVENCY-QUALITY",
        targetTitle: "盈利质量与三表偿付综合判断",
        targetStatus: "planned_next",
        bridgePrompt: "如果现金流很重要，为什么也不能只靠现金流判断一家公司好坏？",
      },
    ],
  },
  {
    id: "FIN-SOLVENCY-QUALITY",
    pillarId: "corporate-finance",
    status: "planned_next",
    formalConceptZh: "盈利质量与三表偿付判断",
    formalConceptEn: "Earnings Quality, CapEx & Short-Term Liquidity",
    coreQuestion: "为什么不能只通过现金流判断一家公司的好坏？",
    capabilityGoal: "联合利润表、现金流量表与资产负债表评估盈利质量、资本支出与短期偿债能力。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.5, Ch.6 & Ch.18 · CFA FSA",
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-BALANCE-WC",
        targetTitle: "营运资本与现金转换周期",
        targetStatus: "planned_next",
        bridgePrompt: "先追踪经营过程中的资金周转。",
      },
    ],
  },
  {
    id: "FIN-TVM",
    pillarId: "valuation-value",
    status: "planned_hub",
    formalConceptZh: "货币时间价值与折现",
    formalConceptEn: "Time Value of Money & Discounting",
    coreQuestion: "为什么今天手里的 100 万，不等于五年后才能拿到的 100 万？",
    capabilityGoal: "用折现与复利统一比较不同时间点的现金流价值。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.7–9 · CFA Quantitative Methods",
    relations: [
      {
        type: "application",
        targetId: "FIN-BOND-RATE",
        targetTitle: "利率风险与债券定价",
        targetStatus: "active",
        bridgePrompt: "折现率上升时，未来固定票息债券的现值为何会下跌？",
        zhihuTitle:
          "请问可否通俗易懂的讲一下，债券基金的涨跌和什么有关系么？低风险的债券基金有可能损失本金么？",
        zhihuUrl: "https://www.zhihu.com/question/429046614",
      },
    ],
  },
  {
    id: "FIN-EPS",
    pillarId: "valuation-value",
    status: "active",
    formalConceptZh: "每股收益与股本摊薄",
    formalConceptEn: "Earnings Per Share (EPS) & Dilution",
    coreQuestion: "公司净利润大涨，为什么摊到每股上的收益却没怎么涨？",
    capabilityGoal: "核对普通股加权平均股本与摊薄效应，避免只看总利润增幅。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.5 & Ch.11 · CFA FSA (IAS 33)",
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-PROFIT",
        targetTitle: "权责发生制与现金流",
        targetStatus: "active",
        bridgePrompt: "先审视净利润本身的质量与现金含金量。",
        zhihuTitle: "净利润较高，为何现金流却表现不佳？",
        zhihuUrl: "https://www.zhihu.com/question/1920461239680739034",
      },
      {
        type: "extension",
        targetId: "FIN-PE",
        targetTitle: "市盈率与周期估值陷阱",
        targetStatus: "active",
        bridgePrompt: "拿每股价格除以每股收益，低市盈率就一定便宜吗？",
        zhihuTitle: "PE 几乎是最常见的估值手段，但哪些行业根本不适合用 PE 估值？为什么？",
        zhihuUrl: "https://www.zhihu.com/question/1948394179483886989",
      },
    ],
  },
  {
    id: "FIN-PE",
    pillarId: "valuation-value",
    status: "active",
    formalConceptZh: "市盈率与周期估值陷阱",
    formalConceptEn: "P/E Multiple & Cyclical Value Traps",
    coreQuestion: "市盈率不到 3 倍的股票，为什么有时候反而是最危险的？",
    capabilityGoal: "识别周期高点盈利、基本面恶化与口径失真导致的低估值幻觉。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.6 & Ch.11 · CFA Equity",
    primaryZhihu: {
      title: "PE 几乎是最常见的估值手段，但哪些行业根本不适合用 PE 估值？为什么？",
      url: "https://www.zhihu.com/question/1948394179483886989",
    },
    secondaryZhihu: [
      {
        title: "如果买入市盈率足够低，分红率足够高的股票，并长期持有，是不是能做到稳赚不赔？",
        url: "https://www.zhihu.com/question/2076955063067620627",
      },
    ],
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-EPS",
        targetTitle: "每股收益与股本摊薄",
        targetStatus: "active",
        bridgePrompt: "先核清市盈率分母 EPS 的计算口径。",
      },
      {
        type: "application",
        targetId: "FIN-DIVERSIFY",
        targetTitle: "资产相关性与组合分散",
        targetStatus: "active",
        bridgePrompt: "单只低估值个股可能踩雷，分散持有就能自动消除风险吗？",
        zhihuTitle: "在股市中，集中投资，还是分散投资哪个更可靠？",
        zhihuUrl: "https://www.zhihu.com/question/2091545901735076277",
      },
    ],
  },
  {
    id: "FIN-DIVIDEND-TRAP",
    pillarId: "valuation-value",
    status: "active",
    formalConceptZh: "股利、除息与派息可持续性",
    formalConceptEn: "Dividends, Ex-Dividend Adjustment & Payout Sustainability",
    coreQuestion: "行情页写着股息率 8%，买进去靠分红养老靠谱吗？",
    capabilityGoal: "分清除权除息机制、历史股息率滞后性与自由现金流对分红的支撑边界。",
    bibliographyCoordinate: "OpenStax Principles of Finance Ch.11 · CFA Equity",
    primaryZhihu: {
      title: "普通人靠高股息股票吃分红养老，现实可行吗？",
      url: "https://www.zhihu.com/question/2089280469854581151",
    },
    secondaryZhihu: [
      {
        title: "靠高股息股票吃利息，真的适合普通人吗？",
        url: "https://www.zhihu.com/question/2085172189242844834",
      },
    ],
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-PROFIT",
        targetTitle: "权责发生制与现金流",
        targetStatus: "active",
        bridgePrompt: "高分红离不开真实经营现金流，而不是账面利润数字。",
        zhihuTitle: "净利润较高，为何现金流却表现不佳？",
        zhihuUrl: "https://www.zhihu.com/question/1920461239680739034",
      },
      {
        type: "application",
        targetId: "FIN-PE",
        targetTitle: "市盈率与周期估值陷阱",
        targetStatus: "active",
        bridgePrompt: "周期顶部常同时出现低 PE 与高历史股息率，如何识别？",
        zhihuTitle: "如果买入市盈率足够低，分红率足够高的股票，并长期持有，是不是能做到稳赚不赔？",
        zhihuUrl: "https://www.zhihu.com/question/2076955063067620627",
      },
    ],
  },
  {
    id: "FIN-BOND-RATE",
    pillarId: "markets-instruments",
    status: "active",
    formalConceptZh: "利率风险与债券定价",
    formalConceptEn: "Interest Rate Risk & Bond Valuation",
    coreQuestion: "没有发生任何违约，低风险债券基金为什么还是亏钱了？",
    capabilityGoal: "理解市场利率与存量债券价格的反向关系，以及久期对波动幅度的放大效应。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.10 & Ch.12 · CFA Fixed Income",
    primaryZhihu: {
      title:
        "请问可否通俗易懂的讲一下，债券基金的涨跌和什么有关系么？低风险的债券基金有可能损失本金么？",
      url: "https://www.zhihu.com/question/429046614",
    },
    secondaryZhihu: [
      {
        title: "买了债基，去年赚了一点，今年一直在跌，今年债基怎么跌的这么厉害？",
        url: "https://www.zhihu.com/question/13568758900",
      },
    ],
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-TVM",
        targetTitle: "货币时间价值与折现",
        targetStatus: "planned_hub",
        bridgePrompt: "理解债券价格对利率敏感的底层折现逻辑。",
      },
      {
        type: "application",
        targetId: "FIN-DIVERSIFY",
        targetTitle: "资产相关性与组合分散",
        targetStatus: "active",
        bridgePrompt: "当股债在不同通胀周期下同涨同跌时，组合分散会怎样变化？",
        zhihuTitle: "在股市中，集中投资，还是分散投资哪个更可靠？",
        zhihuUrl: "https://www.zhihu.com/question/2091545901735076277",
      },
    ],
  },
  {
    id: "FIN-LEVERAGE",
    pillarId: "markets-instruments",
    status: "active",
    formalConceptZh: "杠杆 ETP 单日复位与波动损耗",
    formalConceptEn: "Daily Reset Leverage & Volatility Drag",
    coreQuestion: "标的指数来回震荡回到原点，两倍杠杆 ETF 为什么却缩水了？",
    capabilityGoal: "算清每日复位复利路径损耗，分清短期战术工具与长期持有工具的边界。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.12 & Ch.15 · CFA Portfolio",
    relations: [
      {
        type: "application",
        targetId: "FIN-INDEX-FEE",
        targetTitle: "基金费率与复利拖累",
        targetStatus: "active",
        bridgePrompt: "除了震荡损耗，长期持有基金还存在哪些容易被忽略的复利摩擦？",
        zhihuTitle: "主动型基金和指数基金有什么区别？",
        zhihuUrl: "https://www.zhihu.com/question/1909843112479659814",
      },
    ],
  },
  {
    id: "FIN-INDEX-FEE",
    pillarId: "markets-instruments",
    status: "active",
    formalConceptZh: "基金费率与复利拖累",
    formalConceptEn: "Expense Ratios & Compounding Fee Drag",
    coreQuestion: "每年多扣 1.5% 的管理费，二三十年后对最终资产影响有多大？",
    capabilityGoal: "量化年化费率在长期复利中的累积侵蚀，区分显性申购费与持续运作费率。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.12 & Ch.15 · CFA Portfolio",
    primaryZhihu: {
      title: "主动型基金和指数基金有什么区别？",
      url: "https://www.zhihu.com/question/1909843112479659814",
    },
    secondaryZhihu: [
      {
        title: "指数基金和主动型基金你选哪个？",
        url: "https://www.zhihu.com/question/4514344926",
      },
    ],
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-INFLATION",
        targetTitle: "通胀与费雪实际利率",
        targetStatus: "active",
        bridgePrompt: "把费率摩擦与通胀侵蚀合起来看，真实到手复利还剩多少？",
        zhihuTitle: "为什么很多人拼命存钱，却越存越穷，这个悖论的底层是什么？",
        zhihuUrl: "https://www.zhihu.com/question/2041616947498963589",
      },
    ],
  },
  {
    id: "FIN-INFLATION",
    pillarId: "risk-decisions",
    status: "active",
    formalConceptZh: "通胀、真实购买力与费雪效应",
    formalConceptEn: "Inflation, Purchasing Power & Fisher Equation",
    coreQuestion: "银行存款利息年年到账，为什么真实购买力却在缩水？",
    capabilityGoal: "区分名义利率与实际利率，用精确费雪公式评估长期购买力变化。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.3 & Economics 3e Ch.22 · CFA Economics",
    primaryZhihu: {
      title: "为什么很多人拼命存钱，却越存越穷，这个悖论的底层是什么？",
      url: "https://www.zhihu.com/question/2041616947498963589",
    },
    relations: [
      {
        type: "application",
        targetId: "FIN-APR-IRR",
        targetTitle: "名义费率与真实年化融资成本",
        targetStatus: "active",
        bridgePrompt: "看懂名义与实际收益差之后，反过来审视消费分期的名义费率陷阱。",
      },
      {
        type: "application",
        targetId: "FIN-FX-CARRY",
        targetTitle: "跨境利差与汇率逆转风险",
        targetStatus: "active",
        bridgePrompt: "为了跑赢国内低利率去存高息外币，高出的利差够抵汇率波动吗？",
      },
    ],
  },
  {
    id: "FIN-APR-IRR",
    pillarId: "risk-decisions",
    status: "active",
    formalConceptZh: "名义费率与真实年化利率",
    formalConceptEn: "Flat Fee Rate vs. Effective APR / IRR",
    coreQuestion: "月费率 0.5% 分 12 期还款，为什么真实年化利率接近 10.9% 而非 6%？",
    capabilityGoal: "识别逐月还本导致的平均本金占压减半，统一用 IRR / APR 比较借贷成本。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.8–9 & Ch.16 (IRR) · CFA Quant",
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-TVM",
        targetTitle: "货币时间价值与折现",
        targetStatus: "planned_hub",
        bridgePrompt: "分期还款的 IRR 本质上是每期现金流折现等于本金的内部收益率。",
      },
    ],
  },
  {
    id: "FIN-FX-CARRY",
    pillarId: "risk-decisions",
    status: "active",
    formalConceptZh: "跨境利差与汇率逆转风险",
    formalConceptEn: "Interest Rate Differential & FX Carry Risk",
    coreQuestion: "美元定存利率比人民币高 3%，换汇存一年就稳赚利差吗？",
    capabilityGoal: "把汇兑点差与到期结汇汇率波动纳入总回报核算，识别套息交易的非对称回撤。",
    bibliographyCoordinate:
      "OpenStax Economics 3e Ch.29 & Finance Ch.20 · CFA Economics",
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-INFLATION",
        targetTitle: "通胀与费雪实际利率",
        targetStatus: "active",
        bridgePrompt: "从本币购买力延伸到跨币种利差与汇率定价。",
        zhihuTitle: "为什么很多人拼命存钱，却越存越穷，这个悖论的底层是什么？",
        zhihuUrl: "https://www.zhihu.com/question/2041616947498963589",
      },
    ],
  },
  {
    id: "FIN-RISK-RETURN",
    pillarId: "risk-decisions",
    status: "planned_hub",
    formalConceptZh: "风险收益权衡与系统性风险",
    formalConceptEn: "Risk-Return Tradeoff & CAPM",
    coreQuestion: "为什么承担更多波动，并不总能换来更高的长期预期回报？",
    capabilityGoal: "区分可分散的非系统性风险与市场定价的系统性风险溢价。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.15 · CFA Portfolio Management",
    relations: [
      {
        type: "extension",
        targetId: "FIN-DIVERSIFY",
        targetTitle: "资产相关性与组合分散",
        targetStatus: "active",
        bridgePrompt: "看清为什么资产相关性才是决定分散有效性的核心变量。",
        zhihuTitle: "在股市中，集中投资，还是分散投资哪个更可靠？",
        zhihuUrl: "https://www.zhihu.com/question/2091545901735076277",
      },
    ],
  },
  {
    id: "FIN-DIVERSIFY",
    pillarId: "risk-decisions",
    status: "active",
    formalConceptZh: "资产相关性与组合分散边界",
    formalConceptEn: "Asset Correlation & Diversification Limits",
    coreQuestion: "买了十只同行业股票，为什么大跌时依然一起腰斩？",
    capabilityGoal: "区分持仓数量与相关性结构，理解分散能降低个股特质风险却无法消除系统性风险。",
    bibliographyCoordinate:
      "OpenStax Principles of Finance Ch.15 & Ch.20 · CFA Portfolio Management",
    primaryZhihu: {
      title: "在股市中，集中投资，还是分散投资哪个更可靠？",
      url: "https://www.zhihu.com/question/2091545901735076277",
    },
    secondaryZhihu: [
      {
        title: "投资应该分散还是集中？",
        url: "https://www.zhihu.com/question/1966604646811406346",
      },
    ],
    relations: [
      {
        type: "prerequisite",
        targetId: "FIN-BOND-RATE",
        targetTitle: "利率风险与债券定价",
        targetStatus: "active",
        bridgePrompt: "理解不同大类资产（股与债）各自的价格驱动因子。",
        zhihuTitle:
          "请问可否通俗易懂的讲一下，债券基金的涨跌和什么有关系么？低风险的债券基金有可能损失本金么？",
        zhihuUrl: "https://www.zhihu.com/question/429046614",
      },
      {
        type: "prerequisite",
        targetId: "FIN-PE",
        targetTitle: "市盈率与周期估值陷阱",
        targetStatus: "active",
        bridgePrompt: "理解权益资产估值与周期波动的风险源。",
        zhihuTitle: "PE 几乎是最常见的估值手段，但哪些行业根本不适合用 PE 估值？为什么？",
        zhihuUrl: "https://www.zhihu.com/question/1948394179483886989",
      },
    ],
  },
];

// Pillar 01 continuous problem-driven exploration chain (v1.1 focus).
export const PILLAR_01_EXPLORATION_CHAIN = [
  "FIN-OWNERSHIP",
  "FIN-PROFIT",
  "FIN-BALANCE-WC",
  "FIN-SOLVENCY-QUALITY",
] as const;

// Audited Canonical Knowledge Grounding spec for FIN-PROFIT (D-036 v1.1).
// Objective disciplinary knowledge — strictly separate from personal Cognitive Diary / Living Artifact.
export const PROFIT_CANONICAL_GROUNDING = {
  coordinateLabel: "金融学 · 01 企业与财务 / 权责发生制与现金流",
  formalConceptTitle: "权责发生制（Accrual Basis）与现金流量表口径",
  statutoryCitations: [
    {
      label: "中华人民共和国财政部《企业会计准则——基本准则》（财政部令第 33 号）第九条",
      text: "「企业应当以权责发生制为基础进行会计确认、计量和报告。」在权责发生制下，收入与费用按经济实质和履约归属期间确认，而非按当期是否实际收到或付出现金确认。",
    },
    {
      label: "财政部《企业会计准则第 31 号——现金流量表》",
      text: "现金流量表反映企业一定会计期间「现金和现金等价物的流入和流出」。现金指库存现金及可随时用于支付的存款；现金等价物指期限短（一般购买日起三个月内到期）、流动性强、易于转换为已知金额现金、价值变动风险很小的投资，权益性投资不属于现金等价物。",
    },
  ],
  externalReferenceNote:
    "国际监管依据：U.S. SEC Beginners’ Guide to Financial Statements（SEC-FS）。外部教材参考坐标（仅作延伸阅读定位）：OpenStax Principles of Finance Ch.4 & Ch.5 · CFA Level I Financial Statement Analysis。",
  clarifications: [
    {
      title: "编制现金流量表，不等于企业采用收付实现制核算",
      detail:
        "现代企业会计核算统一以权责发生制为基础；现金流量表是从「现金及现金等价物流入流出」视角补充披露流动性的独立报表。",
    },
    {
      title: "单笔收付差额是特定简化情境，而非完整的经营活动现金流定义",
      detail:
        "沙盘中「本笔实际收现 − 本笔实际付现」用于隔离账期时间差；真实企业的经营活动现金流量净额还涵盖薪酬、税费、其他经营往来及营运资本整体变动。",
    },
    {
      title: "坏账减值计入确认减值的当期损益，不会自动改写历史利润",
      detail:
        "客户到期违约确认坏账损失时，通常影响确认减值当期的利润表损益，不能理解为系统自动回去修改过往会计期间的已披露利润。",
    },
    {
      title: "利润与现金并非在企业层面必然自动收敛",
      detail:
        "只有在封闭的单一交易周期且无新增赊销、资本性支出或非现金项目干扰的假设下，累计利润与累计净现金流才趋于一致；持续扩张或高资本开支的企业可能长期背离。",
    },
    {
      title: "单笔业务净现金流出，不足以单独证明企业发不出工资",
      detail:
        "真实发薪决策必须结合期初可用现金及现金等价物余额、应收账款账龄与信用、近期刚性付款义务以及可用授信融资渠道综合判断。",
    },
  ],
  statementRoles: [
    {
      name: "利润表（Income Statement）",
      role: "回答「这期经营活动按权责发生制有没有赚到账面利润？」",
    },
    {
      name: "现金流量表（Cash Flow Statement）",
      role: "回答「现金及现金等价物实际流入流出了多少？」",
    },
    {
      name: "资产负债表与营运资本（Balance Sheet & Working Capital）",
      role: "回答「没收回来的钱挂在应收账款还是压在存货里，账上还剩多少可用现金？」",
    },
  ],
};

const MODULE_MAP = new Map(FINANCE_TAXONOMY_MODULES.map((m) => [m.id, m]));
const PILLAR_MAP = new Map(FINANCE_PILLARS.map((p) => [p.id, p]));

export function getModuleTaxonomy(
  nodeId: string | null | undefined,
): FinanceTaxonomyModule | null {
  if (!nodeId) return null;
  return MODULE_MAP.get(nodeId) || null;
}

export function getPillarById(
  pillarId: FinancePillarId | null | undefined,
): FinancePillar | null {
  if (!pillarId) return null;
  return PILLAR_MAP.get(pillarId) || null;
}

export function getPillarForNode(
  nodeId: string | null | undefined,
): FinancePillar | null {
  const mod = getModuleTaxonomy(nodeId);
  return mod ? getPillarById(mod.pillarId) : null;
}

export function formatKnowledgeCoordinate(
  nodeId: string | null | undefined,
): string | null {
  const mod = getModuleTaxonomy(nodeId);
  const pillar = mod ? getPillarById(mod.pillarId) : null;
  if (!mod || !pillar) return null;
  return `${pillar.code} ${pillar.title} · ${mod.formalConceptZh}`;
}

export function matchZhihuUrlToModule(
  rawInput: string,
): { module: FinanceTaxonomyModule; matchedUrl: string } | null {
  const match = rawInput.match(/https:\/\/www\.zhihu\.com\/question\/(\d+)/);
  if (!match) return null;
  const canonical = `https://www.zhihu.com/question/${match[1]}`;
  for (const mod of FINANCE_TAXONOMY_MODULES) {
    if (mod.status !== "active") continue;
    if (mod.primaryZhihu?.url === canonical) {
      return { module: mod, matchedUrl: canonical };
    }
    if (mod.secondaryZhihu?.some((q) => q.url === canonical)) {
      return { module: mod, matchedUrl: canonical };
    }
  }
  return null;
}

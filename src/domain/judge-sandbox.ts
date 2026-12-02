import {
  buildZhihuDraft,
  type MentalLens,
  type Session,
  type StoryGuide,
  type ZhihuLink,
} from "./general";
import {
  scoreAssessment,
  type QuantizedFeedback,
} from "./assessment-feedback";
import { deriveLearnerProgress, type CatalogNodeRef } from "./learner-model";

export type JudgeProfileKey = "novice" | "intermediate" | "due24h_pass" | "due24h_fail";

export const JUDGE_ORIGIN_QUESTION: ZhihuLink = {
  id: "zhihu-1920461239680739034",
  title: "净利润较高，为何现金流却表现不佳？",
  url: "https://www.zhihu.com/question/1920461239680739034",
  source: "verified_seed",
  verifiedAt: "2026-12-01",
  reason: "经官方 zhihu-cli question recommend 实测核验的真实知乎提问",
};

export const JUDGE_TARGET_QUESTION: ZhihuLink = {
  id: "zhihu-1905940826376372372",
  title: "如何从净利润调节为经营活动现金流？",
  url: "https://www.zhihu.com/question/1905940826376372372",
  source: "verified_seed",
  verifiedAt: "2026-12-01",
  reason: "同节点未曝光真实问题，用于独立迁移后的真实社区回响",
};

export const JUDGE_PE_QUESTION: ZhihuLink = {
  id: "zhihu-2076955063067620627",
  title: "如果买入市盈率足够低，分红率足够高的股票，并长期持有，是不是能做到稳赚不赔？",
  url: "https://www.zhihu.com/question/2076955063067620627",
  source: "verified_seed",
  verifiedAt: "2026-11-30",
  reason: "进阶画像解锁市盈率局限节点后匹配的真实争议提问",
};

export const JUDGE_PE_TRANSFER: ZhihuLink = {
  id: "zhihu-1948394179483886989",
  title: "PE 几乎是最常见的估值手段，但哪些行业根本不适合用 PE 估值？为什么？",
  url: "https://www.zhihu.com/question/1948394179483886989",
  source: "verified_seed",
  verifiedAt: "2026-11-30",
  reason: "高阶综合迁移匹配题（与入门问题严格区分曝光）",
};

export const JUDGE_LEV_ORIGIN: ZhihuLink = {
  id: "zhihu-2093467407721424393",
  title: "请教一下各位，用5%利息的资金上杠杆长期持有纳指，可以这样操作吗？",
  url: "https://www.zhihu.com/question/2093467407721424393",
  source: "verified_seed",
  verifiedAt: "2026-12-01",
  reason: "经官方 zhihu-cli question recommend 实测核验的真实杠杆争议提问",
};

export const JUDGE_LEV_TARGET: ZhihuLink = {
  id: "zhihu-2099850512648750451",
  title: "价值投资，到底该不该加杠杆？",
  url: "https://www.zhihu.com/question/2099850512648750451",
  source: "verified_seed",
  verifiedAt: "2026-12-01",
  reason: "同节点未曝光真实知乎争议题，用于独立检验后的社区回响",
};

export const JUDGE_LEV_HOOK = {
  scenario:
    "以 100 港元买入一只单日 2 倍做多产品（如港股 7709 两倍做多海力士）：第一天标的跌 10%，第二天标的涨 10%。",
  prompt: "两天一跌一涨之后，你判断账户净值大概停在什么位置？",
  optionA: "接近 100 港元，涨跌基本相互抵消",
  optionB: "明显低于 100 港元，只剩约 96 港元",
};

export const JUDGE_LEV_STORY: StoryGuide = {
  analogyTitle: "100 → 80 → 96：那 4 港元消失在复利基数里",
  analogyBody:
    "第一天标的跌 10%，单日 2 倍杠杆跌 20%，100 港元变成 80 港元；次日标的涨 10%，2 倍反弹作用在 80 港元的新基数上，80 × 1.2 = 96 港元。标的几乎走平，杠杆账户净值却减少了 4%。",
  analogyHighlights: [
    { label: "第 1 日（标的 -10% × 2）", value: "100 → 80", tone: "negative" },
    { label: "第 2 日（标的 +10% × 2）", value: "80 → 96", tone: "neutral" },
    { label: "标的涨回原价时", value: "净值约 97.8", tone: "negative" },
  ],
  mechanismTitle: "单日复位与波动率损耗",
  mechanismSummary:
    "港股两倍做多海力士（7709）与美股 2x/3x 杠杆 ETF，底层遵循同一套结构规则：",
  mechanismPoints: [
    "产品目标只锚定单个交易日。每日收盘后按新净值重新调整敞口，即【每日复位】，并不保证多日或年度累计收益等于标的涨幅的两倍。",
    "下跌会缩小次日复利的基数。跌 20% 后剩 80，回到 100 需上涨 25%；两倍杠杆把日常波幅加倍后，复利衰减按平方级放大。",
    "高波动横盘对单日杠杆最不利。即便标的数月宽幅震荡后回到原点，杠杆产品净值仍可能明显下滑——这就是【波动率损耗】。",
  ],
  contrastRows: [
    {
      label: "收益周期",
      surface: "今年标的涨 10%，两倍杠杆年底就该涨 20%",
      reality: "只跟踪单日两倍，多日累计表现随路径显著偏离",
    },
    {
      label: "先跌后涨",
      surface: "先跌 10% 再涨 11.1% 回原点，杠杆账户应同步回本",
      reality: "2x 账户：100 × 0.8 × 1.222 = 97.8，标的平盘产品仍亏",
    },
    {
      label: "产品定位",
      surface: "像普通宽基指数一样长期定投持有",
      reality: "SEC 明确提示每日复位损耗，不适合作为长期买入持有底仓",
    },
  ],
  keyRule: "单日杠杆放大的是每一天的波幅；震荡越剧烈，【波动率损耗】侵蚀净值越快。",
  caseWalkthrough: {
    title: "高波动半导体标的的三阶段传导",
    context: "以半导体龙头单日 2 倍做多产品（如 7709 类结构）在宽幅震荡季度的典型路径为例：",
    steps: [
      {
        tag: "阶段一",
        headline: "以长期视角买入单日工具",
        detail: "投资者预期标的未来三个月上涨 15%，直接买入两倍做多产品，假设到期可获得约 30% 收益。",
      },
      {
        tag: "阶段二",
        headline: "高频双向波动触发连续复位",
        detail: "财报与利率预期交错下，标的连续出现 -8%、+9%、-7%、+8% 的摆动，每次下跌后净值基数被重置。",
      },
      {
        tag: "阶段三",
        headline: "标的回到起点，杠杆净值录得双位数回撤",
        detail: "即便方向并未看反，【波动率损耗】叠加融资与管理成本，已使净值显著落后正股。",
      },
    ],
    verdict: "评估任何带倍数的交易产品，先核查说明书的目标周期是否为单日复位，再判断它能否承担计划中的持有期限。",
  },
  checks: [
    {
      id: "chk-lev-flat",
      scenario:
        "某高波动半导体股票经历一个月剧烈上下震荡，月末收盘价恰好回到月初原点（月度涨跌幅 0%）。",
      prompt: "若整个月持续持有对应的单日 2 倍做多 ETF，账户收益更可能接近哪种情况？",
      optionA: "约等于 0%，因为正股整月并未下跌",
      optionB: "大概率出现亏损，因为中途高波动叠加每日复位产生了复利损耗",
      recommended: "B",
      feedbackA: "正股走平不代表杠杆产品走平。中途较大幅度双向摆动叠加每日复位，复利结果通常低于期初净值。",
      feedbackB: "判断成立。宽幅横盘是单日杠杆最容易出现隐性净值缩水的市场路径。",
      takeaway: "标的横盘震荡时，单日杠杆净值往往持续受损。",
    },
    {
      id: "chk-lev-long",
      scenario:
        "讨论区有人提出：「看好纳指与科技龙头未来三年，直接用 2 倍做多杠杆 ETF 代替普通指数基金做三年底仓。」",
      prompt: "这一方案最关键的前提混淆在哪里？",
      optionA: "把单日杠杆倍数外推成了三年累计倍数，忽略了波动损耗与持有边界",
      optionB: "只要三年大方向向上，单日复位误差会自动抵消",
      recommended: "A",
      feedbackA: "切中了机制本身。持有期越长、经历的波动路径越复杂，多日结果越偏离固定倍数，难以承担长期底仓角色。",
      feedbackB: "时间拉长并不会抵消波动损耗；震荡回撤反而会持续侵蚀复利。",
      takeaway: "单日杠杆工具不等同长期定投底仓，须先核验产品复位周期与波动边界。",
    },
  ],
  lens: {
    title: "单日杠杆的复位损耗",
    corePrinciple: "单日杠杆产品按日重算敞口，【波动率损耗】会在震荡市里持续侵蚀净值。",
    trap: "将单日 2 倍误当成多日或年度固定 2 倍，认为标的回原点产品就能回本。",
    truth: "净值由逐日收益率连乘决定；高波动下即便标的收平或微涨，产品仍可能亏损。",
    checkpoints: [
      "核查产品说明书的目标周期是否为单日复位（Daily Reset）",
      "评估标的波动路径，而非只看起点与终点的累计涨跌幅",
      "区分短周期杠杆交易工具与长期持有底仓的风险边界",
    ],
  },
};

export const JUDGE_LEV_XRAY_SOURCES = [
  {
    issuer: "U.S. SEC / Investor.gov",
    title: "Updated Investor Bulletin: Leveraged and Inverse ETFs",
    locator: "Daily Reset & Compounding Volatility Risk",
    url: "https://www.investor.gov/introduction-investing/investor-alerts-bulletins/updated-investor-bulletin-leveraged-and-inverse-etfs",
    version: "2026-12-01-v1",
    passageHashes: [
      "c5041eec2887ee57…（单日复位机制核验摘要）",
      "6c154859c0ed9f2e…（波动率损耗与持有边界摘要）",
    ],
    retriever: "MiniSearch 7.2.0 + Node 22 Intl.Segmenter（本地权威原文冻结）",
    whyLocalCanonical:
      "首卡用「两倍做多海力士（7709）先跌 10% 再涨 10% 净值只剩 96」直觉切入，底层原理与评分标准严格锚定 SEC 官方公告 SHA-256 冻结文本。",
  },
  {
    issuer: "U.S. SEC",
    title: "Beginners’ Guide to Financial Statements",
    locator: "Income Statements & Cash Flow Statements",
    url: "https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements",
    version: "2026-11-30-v1",
    passageHashes: [
      "46c18bdc75328407…（收入与利润口径核验摘要）",
      "adf88d78fcafe78e…（现金流独立性核验摘要）",
    ],
    retriever: "MiniSearch 7.2.0（02–04 进阶节点权威源）",
    whyLocalCanonical:
      "建立直觉反差后，逐阶进入账本与现金、份额与摊薄、估值与周期，全程受权威原文与冻结评分标准约束。",
  },
];

export const JUDGE_LEV_ANTI_RESKIN = {
  vetoedCandidate: {
    title: "被程序网关当场否决的「换皮算术题」",
    prompt:
      "某 3 倍杠杆产品，标的先跌 5% 再涨 5%，请问 100 元账户两天后还剩多少钱？",
    vetoReasons: [
      "outputForm 与练习相同（仍是套数字算数，未发生推理动作迁移）",
      "sameSolutionPattern = true（仅把 2 倍/10% 换成 3 倍/5% 的换皮题）",
      "语义审计 + 确定性归一化重题检测双重拦截，禁止入库或发证",
    ],
  },
  approvedTransfer: {
    title: "通过双层网关审计的「跨场景争议检验」",
    outputForm: "critique（批判性审阅与边界核验）",
    changedDimensions: [
      "推理操作（算账解释 → 批判性审阅真实社区论断）",
      "材料形态（两日涨跌情境 → 三年期杠杆底仓主张）",
      "决策约束（须给出产品周期与波动核验项，不提供买卖建议）",
    ],
    context: "知乎关于「价值投资该不该加杠杆」的讨论中，一条高赞回复这样主张：",
    material:
      "「只要看好半导体和纳指未来三年大方向，直接用单日 2 倍做多杠杆 ETF 当三年底仓，大盘涨 10% 就能拿到 20% 涨幅，中间怎么波动不用管。」",
    question:
      "这条主张站得住脚吗？请指出核心机制偏差，并说明买入前须核验的边界条件。",
    stances: [
      "站不住：单日杠杆不能长期外推为固定两倍，震荡会持续侵蚀净值",
      "站得住：只要三年大方向看对，两倍杠杆必然拿到双倍收益",
      "需补查：先核验产品复位周期与标的波动回撤边界",
    ],
  },
};

export const JUDGE_LEV_GRADING_PRESETS = {
  weak: {
    label: "空泛作答（~25%）",
    stance: "站不住：单日杠杆不能长期外推为固定两倍，震荡会持续侵蚀净值",
    prose: "我觉得加杠杆风险实在太大了，普通人还是稳健一点，不要盲目跟风。",
  },
  partial: {
    label: "部分抓准（~50%）",
    stance: "站不住：单日杠杆不能长期外推为固定两倍，震荡会持续侵蚀净值",
    prose: "两倍杠杆 ETF 在震荡行情里会有波动率损耗，标的来回上下震荡就会亏钱。",
  },
  strong: {
    label: "逻辑完整（100%）",
    stance: "站不住：单日杠杆不能长期外推为固定两倍，震荡会持续侵蚀净值",
    prose:
      "这类单日杠杆 ETF 是每日复位机制，只跟踪单日 2 倍而不是长期多日 2 倍。标的剧烈震荡会产生复利衰减（波动率损耗），哪怕正股最终平盘账户也可能亏损，因此不适合长期买入持有，必须先核验产品复位规则和标的波动回撤边界。",
  },
};

export function runJudgeLeverageCheck(prose: string): JudgeEvalPreview {
  const clean = prose.trim();
  const findQuote = (patterns: RegExp[]): string => {
    for (const re of patterns) {
      const m = clean.match(re);
      if (m?.[0]) return m[0];
    }
    return "";
  };
  const q1 = findQuote([
    /[^，。；！？\n]*(?:每日复位|单日复位|单日|复位|多日)[^，。；！？\n]*(?:倍数|2\s*倍|杠杆|累计|长期)[^，。；！？\n]*/,
    /[^，。；！？\n]*(?:单日|长期)[^，。；！？\n]*(?:每日复位|复位|不等于|不是)[^，。；！？\n]*/,
  ]);
  const q2 = findQuote([
    /[^，。；！？\n]*(?:波动率损耗|波动损耗|复利衰减|震荡)[^，。；！？\n]*(?:亏|损|衰减|平盘|原点|本金)[^，。；！？\n]*/,
    /[^，。；！？\n]*(?:平盘|原点|震荡)[^，。；！？\n]*(?:波动率损耗|复利衰减|亏损)[^，。；！？\n]*/,
  ]);
  const q3 = findQuote([
    /[^，。；！？\n]*(?:不适合.*长期|长期.*持有|边界|核验|回撤|复位规则|说明书)[^，。；！？\n]*/,
  ]);
  const criteria: JudgeEvalPreview["criteria"] = [
    {
      id: "jl-1",
      description: "解释【每日复位】机制，区分单日倍数与长期累计",
      critical: true,
      status: q1 ? "met" : "undetermined",
      quote: q1,
      feedback: q1
        ? "点破了单日复位机制，没有把单日 2x 外推成长期 2x。"
        : "原话未解释单日杠杆每天重新调整基数（每日复位）的机制。",
    },
    {
      id: "jl-2",
      description: "指出震荡行情下的【波动率损耗 / 复利衰减】",
      critical: true,
      status: q2 ? "met" : "undetermined",
      quote: q2,
      feedback: q2
        ? "清晰指出了高波动震荡会带来复利衰减与隐形亏损。"
        : "缺少震荡导致基数缩水、标的回原点仍亏钱的机制说明。",
    },
    {
      id: "jl-3",
      description: "给出【不适合长期持有】的风险边界与核验项",
      critical: true,
      status: q3 ? "met" : "undetermined",
      quote: q3,
      feedback: q3
        ? "明确了不适合无脑长期持有及具体的核验方向。"
        : "缺少清晰的持有边界或买入前需要核验的产品规则/波动边界。",
    },
  ];
  const allMet = criteria.every((c) => c.status === "met");
  const verdict = allMet ? "pass" : "needs_work";
  const quantized = scoreAssessment({
    verdict,
    eligible: allMet,
    criteria,
  });
  return {
    verdict,
    eligible: allMet,
    quantized,
    criteria,
  };
}

export const JUDGE_HOOK = {
  scenario:
    "一家硬件供应链企业本季向大客户交付了 1,000 万元订单，合同约定 90 天后回款；同期采购元器件与人工已现付 600 万元。",
  prompt: "本季结账时，这份订单意味着公司「赚了 400 万」，还是「现金少了 600 万」？",
  optionA: "赚了 400 万，订单已交付且毛利已锁定",
  optionB: "账上利润 +400 万，但银行账户现金净流出 600 万",
};

export const JUDGE_STORY: StoryGuide = {
  analogyTitle: "同一笔订单，在两张报表里留下相反的数字",
  analogyBody:
    "交付 1,000 万订单、扣除 600 万成本后，利润表记录了 +400 万盈利；但因为客户签的是 90 天账期，本季银行账户里实际现金净流出 600 万。这就是【权责发生制】与真实资金进出的时间差。",
  analogyHighlights: [
    { label: "已交付赊销订单", value: "1,000 万（90 天账期）", tone: "neutral" },
    { label: "本季账面净利润", value: "+400 万", tone: "positive" },
    { label: "本季银行现金流", value: "-600 万", tone: "negative" },
  ],
  mechanismTitle: "利润表与现金流量表的分工",
  mechanismSummary:
    "财务报告把「会计周期内是否盈利」和「银行账户是否进钱」拆成了两张独立报表：",
  mechanismPoints: [
    "利润表按【权责发生制】记账：只要履约交付、合同生效，即便尚未收到货款，也会计入当期收入与利润。",
    "现金流量表只记录真实资金进出：客户延期回款或企业提前垫资备货，都会让【经营活动现金流】显著低于净利润。",
    "长期对照经营现金流与净利润的比值，才能分辨企业的增长来自真实回款，还是应收账款扩张。",
  ],
  contrastRows: [
    {
      label: "确认规则",
      surface: "利润表：履约交付即确认收入与利润",
      reality: "现金流量表：资金真实进出银行账户才计入",
    },
    {
      label: "本季结果",
      surface: "账面净利润 +400 万元",
      reality: "经营现金净流出 -600 万元",
    },
    {
      label: "背离原因",
      surface: "净利润同比增长 40%–80%",
      reality: "资金沉淀在应收账款与存货中，现金流转负",
    },
  ],
  keyRule: "利润衡量会计周期的盈利成绩，【经营现金流】衡量企业维持运转的真实资金供给。",
  caseWalkthrough: {
    title: "高增长企业为何会在盈利高峰期出现资金吃紧",
    context: "在制造业与 B2B 供应链中，盈利与现金背离通常沿三步展开：",
    steps: [
      {
        tag: "阶段一",
        headline: "放宽信用账期以拉动季度营收",
        detail:
          "为完成年度增长目标，企业向渠道商放宽 90–180 天账期，利润表上的营收与净利润迅速走高。",
      },
      {
        tag: "阶段二",
        headline: "账面利润沉淀为应收账款与存货",
        detail:
          "货已发出但现金未回笼，同时上游采购、工资与税费须按期现付，经营现金流持续为负。",
      },
      {
        tag: "阶段三",
        headline: "下游回款放缓，计提减值并触发流动性压力",
        detail:
          "一旦下游周转受阻或逾期，前期确认的账面利润面临坏账减值，资金链压力随之暴露。",
      },
    ],
    verdict: "阅读企业盈利公告时，应将利润表、现金流量表与应收账款周期放在同一张桌上交叉核对。",
  },
  checks: [
    {
      id: "chk-cash-signal",
      scenario:
        "某制造企业年报显示「营收增长 35%，净利润增长 42%」，但经营活动现金流连续两年不足净利润的三分之一，同时应收账款翻倍。",
      prompt: "面对这组数据，哪条判断更站得住脚？",
      optionA: "利润大幅增长已证明公司现金充裕，具备充足分红能力",
      optionB: "利润与回款明显背离，需优先核查现金流量表与应收账款账龄",
      recommended: "B",
      feedbackA:
        "利润增长不能直接推出现金充裕。若增长主要依靠赊销拉动，垫付的营运资金反而会增大。",
      feedbackB:
        "判断成立。利润与经营现金流持续背离时，核对现金流量表与应收账款回款质量是关键一步。",
      takeaway: "利润增长不等于现金充裕，须与经营现金流交叉验证。",
    },
    {
      id: "chk-missing-data",
      scenario:
        "一条业绩快讯只提到「某公司上半年净利润 1.8 亿元，同比增加 5,000 万元」，未披露现金流量表与成本结构。",
      prompt: "仅凭这条快讯，最严谨的判断是什么？",
      optionA: "信息不足，无法推断现金是否同步增加，需补查现金流量表与费用明细",
      optionB: "净利润多出 5,000 万元，说明账上现金至少增加了 5,000 万元",
      recommended: "A",
      feedbackA:
        "界限清晰。指出缺失报表并给出可区分结论的核验项，能避免被片面数据误导。",
      feedbackB:
        "把账面利润增量直接等价成了现金增量。缺少现金流量表时，账面现金可能持平甚至下降。",
      takeaway: "面对不完整快讯时，先标明资料边界，再指明下一步核验报表。",
    },
  ],
  lens: {
    title: "利润表与现金的时间差",
    corePrinciple: "利润衡量会计周期盈利，【经营现金流】衡量真实进出账户的资金供给。",
    trap: "把营收与净利润创新高直接解读为企业现金充裕、无资金压力。",
    truth: "赊销账期与存货垫资会让账面盈利与银行现金产生显著时间差。",
    checkpoints: [
      "区分营业收入、扣除成本费用后的净利润与经营现金净流入",
      "利润持续高于经营现金流时，优先核查应收账款与存货变动",
      "资料缺失时明确声明判断边界，指出可区分结论的核验报表",
    ],
  },
};

export const JUDGE_XRAY_SOURCES = [
  {
    issuer: "U.S. SEC",
    title: "Beginners’ Guide to Financial Statements",
    locator: "Income Statements & Cash Flow Statements",
    url: "https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements",
    version: "2026-11-30-v1",
    passageHashes: [
      "46c18bdc75328407…（收入与利润口径核验摘要）",
      "adf88d78fcafe78e…（现金流独立性核验摘要）",
    ],
    retriever: "MiniSearch 7.2.0 + Node 22 Intl.Segmenter（本地权威原文冻结）",
    whyLocalCanonical:
      "Phase 01 实测确认：远端知识库召回的 Content 等同于平台 Abstract 摘要而非原文段落，因此系统采用「权威源 SHA-256 冻结」兜底，杜绝拿摘要充当权威引证。",
  },
];

export const JUDGE_ANTI_RESKIN = {
  vetoedCandidate: {
    title: "被程序网关当场否决的「换皮题」示例",
    prompt:
      "某供应企业赊销 2,000 万元货款、现付成本 1,200 万元，请问账面利润和手头现金各是多少？",
    vetoReasons: [
      "outputForm 与练习相同（同为 explain，未发生推理动作迁移）",
      "sameSolutionPattern = true（仅把数字翻倍，未改变推理动作）",
      "语义审计 + 确定性归一化重题检测双重拦截，禁止入库或发证",
    ],
  },
  approvedTransfer: {
    title: "通过双层网关审计的「跨场景独立应用」",
    outputForm: "critique（批判性审阅与核验）",
    changedDimensions: ["推理操作（解释 → 批判性审阅）", "材料形态（订单账期 → 业绩快讯）", "决策约束（信息不全需声明边界）"],
    context:
      "一段流传的季度业绩快讯试图据此推断企业资金非常充裕：",
    material:
      "「某制造企业上半年营收增长 48%，归母净利润同比增长 36%，说明公司现金宽裕、抗风险能力极强，无需担心下半年原材料涨价压力。」（快讯未提供现金流量表、经营性现金净额及应收账款回款周期。）",
    question:
      "这段推断站得住脚吗？请指出论证缺口，并给出最关键的 1~2 项下一步核验指标。",
    stances: [
      "论证不成立：利润与营收增长不能推出现金宽裕",
      "论证成立：营收和净利润双增已证明资金充裕",
      "资料不足：仅看快讯无法判断现金流与抗压能力",
    ],
  },
};

export const JUDGE_GRADING_PRESETS = {
  weak: {
    label: "空泛作答（~25%）",
    stance: "论证不成立：利润与营收增长不能推出现金宽裕",
    prose: "我觉得这段快讯太乐观了，公司可能有点风险，大家应该谨慎看待。",
  },
  partial: {
    label: "答对一半（~50%）",
    stance: "论证不成立：利润与营收增长不能推出现金宽裕",
    prose: "净利润增长不等于现金流充裕，账面赚的钱可能还没真正收回现金。",
  },
  strong: {
    label: "扎实完整（100%）",
    stance: "论证不成立：利润与营收增长不能推出现金宽裕",
    prose:
      "快讯把营收增长和账面净利润直接等同于现金充裕，但收入不等于利润，净利润也不等于经营现金流到账。由于快讯缺少现金流量表数据，无法判断资金是否真宽裕，下一步必须核查经营活动现金净流入以及应收账款与存货变动。",
  },
};

export type JudgeEvalPreview = {
  verdict: "pass" | "needs_work";
  eligible: boolean;
  quantized: QuantizedFeedback;
  criteria: {
    id: string;
    description: string;
    critical: boolean;
    status: "met" | "undetermined";
    quote: string;
    feedback: string;
  }[];
};

export function runJudgeQuoteCheck(prose: string): JudgeEvalPreview {
  const clean = prose.trim();
  const findQuote = (patterns: RegExp[]): string => {
    for (const re of patterns) {
      const m = clean.match(re);
      if (m?.[0]) return m[0];
    }
    return "";
  };
  const q1 = findQuote([
    /[^，。；！？\n]*(?:营收|收入)[^，。；！？\n]*(?:利润|成本|费用)[^，。；！？\n]*/,
    /[^，。；！？\n]*(?:利润)[^，。；！？\n]*(?:营收|收入)[^，。；！？\n]*/,
  ]);
  const q2 = findQuote([
    /[^，。；！？\n]*(?:净利润|盈利|利润)[^，。；！？\n]*(?:现金流|现金)[^，。；！？\n]*/,
    /[^，。；！？\n]*(?:现金流|现金)[^，。；！？\n]*(?:净利润|盈利|利润)[^，。；！？\n]*/,
  ]);
  const q3 = findQuote([
    /[^，。；！？\n]*(?:核查|核对|查看|缺少|无法判断|现金流量表|应收账款|存货)[^，。；！？\n]*/,
  ]);
  const criteria: JudgeEvalPreview["criteria"] = [
    {
      id: "j-1",
      description: "区分【营收】与【净利润】口径",
      critical: true,
      status: q1 ? "met" : "undetermined",
      quote: q1,
      feedback: q1
        ? "拆清了收入增长与账面利润的区别。"
        : "原话未区分营收与净利润，容易把收入高直接当成赚大钱。",
    },
    {
      id: "j-2",
      description: "区分【账面利润】与【经营现金流】",
      critical: true,
      status: q2 ? "met" : "undetermined",
      quote: q2,
      feedback: q2
        ? "点破了净利润不能独自推出现金充裕。"
        : "缺少净利润与真实经营现金流的对比说明。",
    },
    {
      id: "j-3",
      description: "指出【缺失边界】与下一步核验项",
      critical: true,
      status: q3 ? "met" : "undetermined",
      quote: q3,
      feedback: q3
        ? "给出了明确的报表核验方向与资料边界。"
        : "缺少可执行的下一步核验指标（如现金流量表、应收账款）。",
    },
  ];
  const allMet = criteria.every((c) => c.status === "met");
  const verdict = allMet ? "pass" : "needs_work";
  const quantized = scoreAssessment({
    verdict,
    eligible: allMet,
    criteria,
  });
  return {
    verdict,
    eligible: allMet,
    quantized,
    criteria,
  };
}

export function buildJudgeProfileProgress(
  catalogNodes: CatalogNodeRef[],
  profile: JudgeProfileKey,
) {
  const now = Date.UTC(2026, 11, 2, 12, 0, 0);
  const dayAgo = now - 25 * 3600 * 1000;
  const twoDaysAgo = now - 50 * 3600 * 1000;

  const makeSession = (opts: {
    id: string;
    nodeId: string;
    nodeName: string;
    title: string;
    createdAt: number;
    lens: MentalLens;
    independent?: boolean;
    retained?: boolean;
    dueRecall?: boolean;
    needsConsolidation?: boolean;
    originQuestion?: ZhihuLink;
  }): Session =>
    ({
      id: opts.id,
      topic: opts.nodeName,
      preferences: { minutes: 10, depth: "practical" },
      createdAt: opts.createdAt,
      version: 4,
      stage: "complete",
      grounding: {
        snapshotHash: "0".repeat(64),
        packId: "finance",
        packVersion: "sandbox-preview",
        corpusHash: "0".repeat(64),
        mode: "local_canonical",
        retriever: "minisearch-7.2.0",
        query: opts.nodeName,
        node: {
          id: opts.nodeId,
          name: opts.nodeName,
          core: opts.nodeId !== "FIN-OWNERSHIP",
          prerequisites: [],
          objectives: [{ id: "o1", description: opts.title }],
          misconceptions: ["sandbox"],
          query: opts.nodeName,
          rubric: {
            id: "R-SANDBOX",
            version: "v1",
            criteria: [
              { id: "c1", description: "a", critical: true },
              { id: "c2", description: "b", critical: true },
            ],
          },
          bindings: [{ objectiveId: "o1", criterionId: "c1", passageIds: ["p1"] }],
        },
        resources: [],
      },
      originQuestion: opts.originQuestion || null,
      targetQuestion: null,
      storyProgress: {
        step: 3,
        checkAnswers: { "chk-1": "B" },
        completedAt: opts.createdAt + 60000,
        lensCollectedAt: opts.createdAt + 90000,
      },
      plan: {
        title: opts.title,
        goal: opts.lens.corePrinciple,
        why: opts.lens.truth,
        minutes: 10,
        diagnosticQuestion: opts.title,
        diagnosticChoice: null,
        assumptions: [],
        tags: [opts.nodeId],
      },
      diagnosis: "sandbox",
      guide: {
        insight: opts.lens.corePrinciple,
        explanation: opts.lens.truth,
        example: opts.lens.trap,
        story: { ...JUDGE_STORY, lens: opts.lens },
        practice: {
          title: opts.title,
          context: "sandbox",
          material: "sandbox",
          question: "sandbox",
          outputForm: "explain",
          representation: "sandbox",
          operation: "sandbox",
          criteria: [
            { id: "c1", description: "a", critical: true },
            { id: "c2", description: "b", critical: true },
          ],
          reference: "sandbox",
          resourceNote: "sandbox",
          stanceOptions: null,
        },
      },
      practiceId: "p1",
      practiceHistory: [],
      turns: [],
      task: null,
      attempts: [],
      evidence: [
        ...(opts.independent
          ? [
              {
                id: `ev-ind-${opts.id}`,
                attemptId: `att-${opts.id}`,
                kind: "Independent" as const,
                at: opts.createdAt + 120000,
                goal: opts.lens.corePrinciple,
              },
            ]
          : []),
        ...(opts.retained
          ? [
              {
                id: `ev-ret-${opts.id}`,
                attemptId: `att-ret-${opts.id}`,
                kind: "Retained" as const,
                at: now - 1000,
                goal: opts.lens.corePrinciple,
              },
            ]
          : []),
      ],
      recalls: opts.dueRecall
        ? [
            {
              id: `rec-${opts.id}`,
              sourceAttemptId: `att-${opts.id}`,
              dueAt: dayAgo + 24 * 3600 * 1000,
              completedAt: null,
              activeSessionId: null,
            },
          ]
        : [],
      draft: "",
      draftState: null,
      revisionDrafts: {},
      exposures: [],
      pending: null,
      error: null,
      mode: "practice",
      parentId: null,
      parentRecallId: null,
      recallAssisted: false,
      needsConsolidation: Boolean(opts.needsConsolidation),
      runs: [],
    }) as Session;

  const epsLens: MentalLens = {
    title: "总利润与每股份额",
    corePrinciple: "归属普通股的每股盈利受期间加权股数影响，不等同总利润或现金分红。",
    trap: "仅凭总利润增长判断单股收益提高，或将 EPS 直接等同于年度股息。",
    truth: "年中增发会摊薄加权平均股数，且利润留存不等于已派发股息。",
    checkpoints: [
      "区分总利润、归母普通股每股收益（EPS）与实际分红",
      "核查期间加权平均股数而非机械使用期末股数",
    ],
  };

  let sessions: Session[] = [];
  let matchedQuestions: ZhihuLink[] = [JUDGE_LEV_ORIGIN];
  let profileCaption = "";

  if (profile === "novice") {
    sessions = [];
    matchedQuestions = [JUDGE_LEV_ORIGIN];
    profileCaption =
      "0 历史记录的新用户：不先抛出财报术语，直接从「两倍做多海力士先跌 10% 再涨 10%，净值只剩 96」这一具体直觉反差切入。";
  } else if (profile === "intermediate") {
    sessions = [
      makeSession({
        id: "sb-lev",
        nodeId: "FIN-LEVERAGE",
        nodeName: "杠杆产品与波动损耗",
        title: "两倍做多海力士（7709）先跌 10% 再涨 10%，为什么净值只剩 96？",
        createdAt: twoDaysAgo - 3600 * 1000,
        lens: JUDGE_LEV_STORY.lens,
        independent: true,
        originQuestion: JUDGE_LEV_ORIGIN,
      }),
      makeSession({
        id: "sb-profit",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报写着净赚几个亿，公司账上为什么反而拿不出现金？",
        createdAt: twoDaysAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
      makeSession({
        id: "sb-eps",
        nodeId: "FIN-EPS",
        nodeName: "每股收益与盈利口径",
        title: "公司总利润涨了四成，为什么老股东每股分到的反而变少了？",
        createdAt: now - 4 * 3600 * 1000,
        lens: epsLens,
        independent: true,
      }),
    ];
    matchedQuestions = [JUDGE_PE_QUESTION, JUDGE_PE_TRANSFER];
    profileCaption =
      "已独立通过「01 杠杆损耗 → 02 账本与现金 → 03 份额与摊薄」：确定性调度器自动推进到「04 估值与周期（低市盈率与盈利周期）」，并匹配对应深度的知乎真实争议题。";
  } else if (profile === "due24h_pass") {
    sessions = [
      makeSession({
        id: "sb-lev-due",
        nodeId: "FIN-LEVERAGE",
        nodeName: "杠杆产品与波动损耗",
        title: "两倍做多海力士（7709）先跌 10% 再涨 10%，为什么净值只剩 96？",
        createdAt: twoDaysAgo,
        lens: JUDGE_LEV_STORY.lens,
        independent: true,
        originQuestion: JUDGE_LEV_ORIGIN,
      }),
      makeSession({
        id: "sb-profit-due",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报写着净赚几个亿，公司账上为什么反而拿不出现金？",
        createdAt: dayAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        retained: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
    ];
    matchedQuestions = [JUDGE_TARGET_QUESTION];
    profileCaption =
      "模拟满 24 小时后完成全新无辅助回访并通过：节点从 Independent 晋升为 Retained（隔天已内化），并解锁向下一阶推进。";
  } else {
    sessions = [
      makeSession({
        id: "sb-profit-fail",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报写着净赚几个亿，公司账上为什么反而拿不出现金？",
        createdAt: dayAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        needsConsolidation: true,
        dueRecall: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
    ];
    matchedQuestions = [JUDGE_TARGET_QUESTION];
    profileCaption =
      "模拟 24 小时后回访出现波动：保留历史已达成的 Independent 记录，同时标记「待巩固」，调度器优先安排换角度巩固而非盲目放行。";
  }

  return {
    summary: deriveLearnerProgress(catalogNodes, sessions, now),
    matchedQuestions,
    profileCaption,
    draftSample: buildZhihuDraft({
      questionTitle: JUDGE_LEV_ORIGIN.title,
      stance: JUDGE_LEV_GRADING_PRESETS.strong.stance,
      checkpoints: JUDGE_LEV_STORY.lens.checkpoints.slice(0, 2),
      reasoning: JUDGE_LEV_GRADING_PRESETS.strong.prose,
    }),
  };
}

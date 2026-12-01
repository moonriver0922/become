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
  reason: "同节点未曝光真实知乎争议题，用于独立排雷后的社区回响",
};

export const JUDGE_LEV_HOOK = {
  scenario:
    "你拿 100 块买了一只 2 倍杠杆产品（比如港股常见的两倍做多海力士 7709 这类单日杠杆 ETF）：第 1 天标的跌了 10%，第 2 天标的又涨回 10%。",
  prompt: "两天一跌一涨几乎打平，你觉得你账户里现在还剩多少钱？",
  optionA: "差不多还是 100 块，一跌一涨互相抵消了",
  optionB: "不仅没回本，还凭空亏掉了一截（只剩 96 块）",
};

export const JUDGE_LEV_STORY: StoryGuide = {
  analogyTitle: "亲手算完这笔账：100 → 80 → 96，那 4 块钱去哪了？",
  analogyBody:
    "第一天标的跌 10%，2 倍杠杆直接跌 20%，100 块变成【80 块】；第二天标的涨 10%，2 倍杠杆是在 80 块基数上算涨 20%，变成 80 × 1.2 = 【96 块】——哪怕标的涨回原价，你的本金照样被震荡啃掉一块。",
  analogyHighlights: [
    { label: "第 1 天（标的 -10% × 2）", value: "100 → 80 元", tone: "negative" },
    { label: "第 2 天（标的 +10% × 2）", value: "80 → 96 元", tone: "neutral" },
    { label: "标的涨回原价时", value: "仍倒亏 -2.2%", tone: "negative" },
  ],
  mechanismTitle: "剥开真相：原来这叫「每日复位」与「波动率损耗」",
  mechanismSummary:
    "不管是港股【两倍做多海力士（7709）】还是美股 2x/3x 杠杆 ETF，都藏着两个散户最容易忽略的底层规则：",
  mechanismPoints: [
    "【单日目标，每天复位】：这类产品只保证「今天一天」是标的涨跌幅的 2 倍；每天收盘后按新净值重新调整敞口，不保证多日或长期累计也是 2 倍。",
    "【下跌基数变小，回本要涨更多】：跌 20% 后只剩 80 块，要回 100 块得涨 25%。2 倍杠杆把日常震荡放大后，【复利衰减】呈平方级变大。",
    "【横盘高波动最伤本金】：哪怕正股来回坐过山车半年回到原点，2 倍杠杆净值也会一路阴跌——这就是【波动率损耗】。",
  ],
  contrastRows: [
    {
      label: "常见以为",
      surface: "标的今年涨了 10%，买【2 倍杠杆】年底肯定赚 20%",
      reality: "只跟踪【单日 2 倍】，多日震荡下来可能只赚 5% 甚至倒亏",
    },
    {
      label: "涨跌抵消",
      surface: "先跌 10% 再涨 11.1% 回原点，杠杆账户也该回本",
      reality: "2x 账户：100 × 0.8 × 1.222 = 【97.8 元】，正股平盘照样亏",
    },
    {
      label: "适用方式",
      surface: "像普通宽基指数一样【长期定投锁仓】",
      reality: "SEC 明确警示【每日复位】损耗，不适合作为长期买入持有底仓",
    },
  ],
  keyRule: "单日杠杆产品只放大「每一天的波浪」，而在【来回震荡】里，浪越大、你的本金被磨掉得越快。",
  caseWalkthrough: {
    title: "真实市场解剖：为什么热门科技股 2 倍做多 ETF，看对方向照样亏钱？",
    context: "以半导体/AI 热门股（如两倍做多海力士、两倍做多英伟达这类单日 2x 产品）的高波动行情为例：",
    steps: [
      {
        tag: "① 冲动上车",
        headline: "看好半导体周期，满仓买进 2x 杠杆想赚双倍",
        detail: "心想只要三个月后标的涨 15%，拿住 2 倍杠杆就能稳赚 30%。",
      },
      {
        tag: "② 剧烈震荡",
        headline: "中途连续大涨大跌，触发高频「每日复位」",
        detail: "科技股单周频现 -8%、+9%、-7%、+8% 的过山车，每次大跌后【基数缩水】，反弹涨不回原高点。",
      },
      {
        tag: "③ 隐形失血",
        headline: "三个月后标的涨回原点，杠杆账户却亏了 10%+",
        detail: "没有暴雷、也没买错方向，但【波动率损耗】+ 融资成本已经把本金磨掉一大截。",
      },
    ],
    verdict: "买任何带倍数的产品前，先核对是不是【单日复位杠杆】，绝不拿短期交易工具当长期底仓。",
  },
  checks: [
    {
      id: "chk-lev-flat",
      scenario:
        "某热门半导体股票经历一个月剧烈震荡后，收盘价刚好回到一个月前的原点（累计涨跌幅 0%）。",
      prompt: "如果你一直拿着它的【2 倍单日做多 ETF】，你的收益大概率是？",
      optionA: "也是 0%，毕竟正股一个月根本没跌",
      optionB: "大概率出现亏损，因为剧烈震荡叠加【每日复位】产生了波动率损耗",
      recommended: "B",
      feedbackA: "正股平盘不代表杠杆产品平盘。中途剧烈上下震荡叠加 2x 每日复位，会持续磨损净值。",
      feedbackB: "抓得很准。横盘高波动市是单日杠杆最吃亏的环境，正股回原点时杠杆净值往往已经缩水。",
      takeaway: "标的横盘震荡时，【单日 2x 杠杆】会持续磨损本金。",
    },
    {
      id: "chk-lev-long",
      scenario:
        "群里有人说：「我看好纳指和科技龙头未来 3 年，直接买 2 倍做多杠杆 ETF 锁仓 3 年躺赢，稳赚双倍收益。」",
      prompt: "这句话最核心的盲点在哪里？",
      optionA: "把【单日杠杆倍数】当成了【长期累计倍数】，忽视了波动损耗与持有风险边界",
      optionB: "完全正确，拿得越久杠杆复利越稳赚",
      recommended: "A",
      feedbackA: "准确。多日累计表现会因波动率显著偏离固定倍数，单日杠杆产品不适合无脑长期买入持有。",
      feedbackB: "忽略了中途回撤和波动率损耗。震荡或大回撤会严重侵蚀本金，不能当长期底仓。",
      takeaway: "【每日复位杠杆】不是长期定投工具，必须先核验波动与回撤边界。",
    },
  ],
  lens: {
    title: "杠杆磨损排雷透镜",
    corePrinciple: "单日杠杆产品按天【每日复位】，震荡越剧烈，【波动率损耗】吃本金越狠。",
    trap: "以为“标的跌 10% 涨 10% 能打平”或“长期拿 2 倍杠杆必赚双倍”。",
    truth: "单日 2x 不等于长期 2x，横盘大波动下正股不跌你也会持续亏钱。",
    checkpoints: [
      "先查产品说明书是不是【单日复位（Daily Reset）】结构",
      "评估标的【历史波动率】：越爱上蹿下跳，损耗越重",
      "明确这是短期工具而非【长期买入持有】底仓，绝不盲目满仓扛震荡",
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
      "L1 用「两倍做多海力士 7709 跌 10% 涨 10% 仍亏钱」零门槛破冰，底层原理与评分标准依然锚定 SEC 官方公告 SHA-256 冻结文本，杜绝闲聊幻觉。",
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
    retriever: "MiniSearch 7.2.0（L2–L4 进阶节点权威源）",
    whyLocalCanonical:
      "用户在 L1 建立兴趣和直觉后，再逐阶进入 L2 现金流、L3 每股摊薄与 L4 低市盈率陷阱，同样全程受权威原文与冻结评分标准约束。",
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
    title: "通过双层网关审计的「真实社区争议排雷」",
    outputForm: "critique（批判性拆穿与边界核验）",
    changedDimensions: [
      "推理操作（算账解释 → 拆穿投资群误区）",
      "材料形态（两日涨跌故事 → 真实社区长期上杠杆帖）",
      "决策约束（必须给出产品边界核验项，严禁给出买卖建议）",
    ],
    context: "知乎与投资群里一条高赞评论正准备抄作业：",
    material:
      "「只要看好半导体和纳指未来 3 年大趋势，直接买 2 倍做多杠杆 ETF 锁仓 3 年躺赢就行，大盘涨 10% 我就稳赚 20%，根本不用管中间的波动。」",
    question:
      "请拆穿这段话最致命的 2 个产品机制漏洞，并给出买入前必须核验的边界条件。",
    stances: [
      "论证不成立：单日杠杆不能长期外推为固定 2 倍，震荡会吃掉本金",
      "论证成立：只要长期方向看对，2 倍杠杆一定稳赚双倍",
      "需要补查：先核验是不是每日复位结构以及标的波动回撤边界",
    ],
  },
};

export const JUDGE_LEV_GRADING_PRESETS = {
  weak: {
    label: "空泛作答（~25%）",
    stance: "论证不成立：单日杠杆不能长期外推为固定 2 倍，震荡会吃掉本金",
    prose: "我觉得加杠杆风险实在太大了，普通人还是稳健一点，不要盲目跟风。",
  },
  partial: {
    label: "答对一半（~50%）",
    stance: "论证不成立：单日杠杆不能长期外推为固定 2 倍，震荡会吃掉本金",
    prose: "两倍杠杆 ETF 在震荡行情里会有波动率损耗，标的来回上下震荡就会亏钱。",
  },
  strong: {
    label: "扎实完整（100%）",
    stance: "论证不成立：单日杠杆不能长期外推为固定 2 倍，震荡会吃掉本金",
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
    "先别看复杂的上市公司财报，假设你开了家包子铺：今天大客户打白条拉走了 10 万元包子，你买面粉肉馅现付了 6 万元现金。",
  prompt: "今晚关门盘账，你觉得今天自己是“净赚了 4 万”，还是“兜里少了 6 万”？",
  optionA: "净赚了 4 万，白纸黑字欠条在手",
  optionB: "兜里少了 6 万，明天买面粉现金都悬",
};

export const JUDGE_STORY: StoryGuide = {
  analogyTitle: "两个直觉都没错——商业世界本来就有「两本账」",
  analogyBody:
    "包子铺今天确实签下了 10 万收入、扣掉 6 万成本账面赚了 4 万；但因为大客户还没付现，收银机里真金白银反而少了 6 万。这正是财报里最常见的【账面盈利】与【手头现金】背离。",
  analogyHighlights: [
    { label: "赊账卖出", value: "+10 万（白条）", tone: "neutral" },
    { label: "账面利润", value: "+4 万", tone: "positive" },
    { label: "真实现金", value: "-6 万", tone: "negative" },
  ],
  mechanismTitle: "剥开底层机制：利润表 vs 现金流量表",
  mechanismSummary:
    "财报把「赚没赚到钱」拆成了两张彼此独立的表，只看一张极容易误判。",
  mechanismPoints: [
    "【利润表】按权责发生制记账：只要货发出去、合同生效，哪怕一分钱没到账，也立刻计入收入和利润。",
    "【现金流量表】只认银行卡真实进出：客户没打款、或者公司先垫资备货，都会让【经营现金流】明显低于净利润。",
    "【净现比】是老手最常用的照妖镜：长期看经营现金流能不能跟上净利润，才能分辨是真金白银还是纸面富贵。",
  ],
  contrastRows: [
    {
      label: "记账逻辑",
      surface: "【利润表】：货发出去就算赚，不管收没收到钱",
      reality: "【现金流量表】：银行卡真实进出才算数",
    },
    {
      label: "包子铺结果",
      surface: "账面净利润 +4 万元",
      reality: "经营现金净流出 -6 万元",
    },
    {
      label: "风险信号",
      surface: "净利润同比增长 80%",
      reality: "钱卡在【应收账款】与【存货】里，现金流转负",
    },
  ],
  keyRule: "【利润】是会计算出来的成绩单，【经营现金流】才是公司活过明天的氧气。",
  caseWalkthrough: {
    title: "真实场景解剖：一家高增长公司是怎么“账面暴赚却暴雷”的？",
    context:
      "把包子铺放大一万倍，看看上市公司财报里最典型的三步传导链条：",
    steps: [
      {
        tag: "① 表面利好",
        headline: "年底放宽账期，向经销商疯狂压货",
        detail:
          "为了冲高年报业绩，公司允许经销商先拿货、明年再结款。财报上的【营收】和【净利润】立刻大涨 60%。",
      },
      {
        tag: "② 暗流涌动",
        headline: "利润全变成了「应收账款」白条",
        detail:
          "仓库发了货，但银行卡没进钱；同时工厂还得现付原料和工资，导致【经营现金流】持续为负。",
      },
      {
        tag: "③ 最终显形",
        headline: "回款逾期，突然爆出欠薪或资金链紧张",
        detail:
          "只要下游卖不动货开始赖账，曾经风光无限的账面利润瞬间计提坏账——只看利润表的人完全来不及避坑。",
      },
    ],
    verdict: "看懂这三步，就能明白为什么财报分析必须把【利润表】和【现金流量表】交叉对照。",
  },
  checks: [
    {
      id: "chk-cash-signal",
      scenario:
        "某制造企业年报显示「营收涨 35%，净利润涨 42%」，但【经营活动现金流】连续两年不到净利润的三分之一，且【应收账款】翻倍。",
      prompt: "面对这组信号，哪条判断站得住脚？",
      optionA: "利润大涨说明公司现金充裕，可以放心发高额分红",
      optionB: "警惕【纸面富贵】，优先核查现金流量表与回款质量",
      recommended: "B",
      feedbackA:
        "容易踩坑。利润增长不能直接推出现金充裕——靠赊销堆出来的利润越高，垫出去的现金反而越多。",
      feedbackB:
        "抓准了。利润和现金流严重背离时，必须对照现金流量表与应收账款周期，才能分辨是不是白条增长。",
      takeaway: "利润高 ≠ 现金足，先对【经营现金流】再下结论。",
    },
    {
      id: "chk-missing-data",
      scenario:
        "一条快讯只写了「A 公司上半年净利润 1.8 亿元，比去年多赚 5000 万」，没有任何现金流量表或成本变动说明。",
      prompt: "仅凭这条快讯，最稳妥的结论是什么？",
      optionA: "无法判断现金是否充裕，需要补查【现金流量表】和费用口径",
      optionB: "多赚了 5000 万，说明公司账上现金至少多了 5000 万",
      recommended: "A",
      feedbackA:
        "判断稳健。承认缺失资料的边界，并指出真正能区分结论的核验报表，是避免被片面快讯带偏的关键。",
      feedbackB:
        "把账面利润直接等价成现金增加了。没有现金流量表支撑时，账上现金可能持平甚至减少。",
      takeaway: "缺关键报表时先声明【资料边界】，指出下一步核验项。",
    },
  ],
  lens: {
    title: "利润现金流照妖镜",
    corePrinciple: "【利润】衡量账面盈利，【经营现金流】衡量真金白银的生存底气。",
    trap: "把“营收大涨 / 净利润新高”直接当成“公司不缺钱”。",
    truth: "赊销与垫资会让账面盈利和手头现金剧烈背离。",
    checkpoints: [
      "区分【营收】、扣除成本后的【净利润】与【经营现金净流入】",
      "利润远高于现金流时，优先核查【应收账款】与【存货】",
      "资料不全时明确声明【判断边界】，提出关键核验项",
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
      "某奶茶店赊账卖出 20 万元奶茶，买原料现付 12 万元，请问账面利润和手头现金各是多少？",
    vetoReasons: [
      "outputForm 与练习相同（同为 explain，未发生推理动作迁移）",
      "sameSolutionPattern = true（仅把包子铺换成奶茶店、数字翻倍）",
      "语义审计 + 确定性归一化重题检测双重拦截，禁止入库或发证",
    ],
  },
  approvedTransfer: {
    title: "通过双层网关审计的「跨场景独立应用」",
    outputForm: "critique（批判性审阅与排雷）",
    changedDimensions: ["推理操作（解释 → 批判排雷）", "材料形态（类比故事 → 投资快讯）", "决策约束（信息不全需声明边界）"],
    context:
      "朋友转发来一段热门商业快讯，准备据此认定某制造企业资金非常充裕：",
    material:
      "「云帆制造上半年营收增长 48%，归母净利润同比增长 36%，说明公司现金非常宽裕、抗风险能力极强，完全不用担心下半年原材料涨价压力。」（快讯未提供现金流量表、经营性现金净额及应收账款回款周期。）",
    question:
      "请以理性分析者身份拆穿这段快讯的论证漏洞，并指出最关键的 1~2 项下一步核验指标。",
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
    title: "每股口径防摊薄透镜",
    corePrinciple: "归属普通股的每股盈利受期间加权股数影响，不等同总利润或现金分红。",
    trap: "看到总利润大涨就以为每股赚得更多、分红必然更高。",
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
      "0 历史记录的 L1 新手：不扔市盈率或财务报表术语，直接从「2 倍杠杆跌 10% 涨 10% 怎么还亏钱」这种高共鸣真实困惑破冰。";
  } else if (profile === "intermediate") {
    sessions = [
      makeSession({
        id: "sb-lev",
        nodeId: "FIN-LEVERAGE",
        nodeName: "杠杆产品与波动损耗",
        title: "买 2 倍杠杆产品，昨天跌 10% 今天涨 10%，怎么我还亏钱了？",
        createdAt: twoDaysAgo - 3600 * 1000,
        lens: JUDGE_LEV_STORY.lens,
        independent: true,
        originQuestion: JUDGE_LEV_ORIGIN,
      }),
      makeSession({
        id: "sb-profit",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "老板天天发喜报说今年赚翻了，为什么年底连年终奖都发不出？",
        createdAt: twoDaysAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
      makeSession({
        id: "sb-eps",
        nodeId: "FIN-EPS",
        nodeName: "每股收益与盈利口径",
        title: "公司盘子越做越大、多赚了一倍，为什么老股东那份反倒变薄还没分红？",
        createdAt: now - 4 * 3600 * 1000,
        lens: epsLens,
        independent: true,
      }),
    ];
    matchedQuestions = [JUDGE_PE_QUESTION, JUDGE_PE_TRANSFER];
    profileCaption =
      "已通关 L1 杠杆损耗 → L2 现金流 → L3 防摊薄：确定性调度器自然推进到 L4 老手排雷「地板价高分红价值陷阱」，并匹配更高阶的知乎估值争议题。";
  } else if (profile === "due24h_pass") {
    sessions = [
      makeSession({
        id: "sb-lev-due",
        nodeId: "FIN-LEVERAGE",
        nodeName: "杠杆产品与波动损耗",
        title: "买 2 倍杠杆产品，昨天跌 10% 今天涨 10%，怎么我还亏钱了？",
        createdAt: twoDaysAgo,
        lens: JUDGE_LEV_STORY.lens,
        independent: true,
        originQuestion: JUDGE_LEV_ORIGIN,
      }),
      makeSession({
        id: "sb-profit-due",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "老板天天发喜报说今年赚翻了，为什么年底连年终奖都发不出？",
        createdAt: dayAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        retained: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
    ];
    matchedQuestions = [JUDGE_TARGET_QUESTION];
    profileCaption =
      "模拟满 24 小时后完成全新无辅助回访并通过：节点从 Independent 晋升为 Retained（隔天已内化），并解锁向下一阶进阶。";
  } else {
    sessions = [
      makeSession({
        id: "sb-profit-fail",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "老板天天发喜报说今年赚翻了，为什么年底连年终奖都发不出？",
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

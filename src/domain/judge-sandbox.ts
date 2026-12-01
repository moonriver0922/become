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
  let matchedQuestions: ZhihuLink[] = [JUDGE_ORIGIN_QUESTION];
  let profileCaption = "";

  if (profile === "novice") {
    sessions = [];
    matchedQuestions = [JUDGE_ORIGIN_QUESTION];
    profileCaption =
      "0 历史记录的新手：首页直接用真实知乎争议破冰，引导建立第一块「利润与现金流」认知支点。";
  } else if (profile === "intermediate") {
    sessions = [
      makeSession({
        id: "sb-profit",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报净利润这么高，为什么现金流反而很差？",
        createdAt: twoDaysAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
      makeSession({
        id: "sb-eps",
        nodeId: "FIN-EPS",
        nodeName: "每股收益与盈利口径",
        title: "公司总利润涨了，每股收益和分红就一定跟着涨吗？",
        createdAt: now - 4 * 3600 * 1000,
        lens: epsLens,
        independent: true,
      }),
    ];
    matchedQuestions = [JUDGE_PE_QUESTION, JUDGE_PE_TRANSFER];
    profileCaption =
      "已独立通过「利润与现金流」与「每股收益」：确定性调度器自动推进到下一站「低市盈率价值陷阱」，并匹配更高阶的知乎真实估值争议题。";
  } else if (profile === "due24h_pass") {
    sessions = [
      makeSession({
        id: "sb-profit-due",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报净利润这么高，为什么现金流反而很差？",
        createdAt: dayAgo,
        lens: JUDGE_STORY.lens,
        independent: true,
        retained: true,
        originQuestion: JUDGE_ORIGIN_QUESTION,
      }),
    ];
    matchedQuestions = [JUDGE_TARGET_QUESTION];
    profileCaption =
      "模拟满 24 小时后完成全新无辅助回访并通过：节点从 Independent 晋升为 Retained（隔天已内化），并解锁向下一节点进阶。";
  } else {
    sessions = [
      makeSession({
        id: "sb-profit-fail",
        nodeId: "FIN-PROFIT",
        nodeName: "企业盈利与现金",
        title: "财报净利润这么高，为什么现金流反而很差？",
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
      questionTitle: JUDGE_ORIGIN_QUESTION.title,
      stance: JUDGE_GRADING_PRESETS.strong.stance,
      checkpoints: JUDGE_STORY.lens.checkpoints.slice(0, 2),
      reasoning: JUDGE_GRADING_PRESETS.strong.prose,
    }),
  };
}

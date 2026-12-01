import {
  buildZhihuDraft,
  type MentalLens,
  type Session,
  type StoryGuide,
  type ZhihuLink,
} from "./general";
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
  analogyTitle: "其实 A 和 B 都对——这就是商业世界最容易骗人的「两本账」",
  analogyBody:
    "包子铺今天确实签下了 10 万收入、扣掉 6 万成本账面赚了 4 万；但因为大客户还没付现，收银机里真金白银反而少了 6 万。把包子铺放大一万倍，就是上市公司财报里最常见的「账面暴赚、现金吃紧」。",
  mechanismTitle: "剥开底层机制：利润表 vs 现金流量表",
  mechanismSummary:
    "美国 SEC 财务报表基础指南明确区分了两张表：利润表统计报告期内的收入与对应成本费用，而现金流量表只追踪真金白银的流入与流出。",
  contrastRows: [
    {
      label: "记账逻辑",
      surface: "利润表（面子账）：货发出去、合同生效就算赚",
      reality: "现金流量表（命根子账）：银行卡真实进出才算数",
    },
    {
      label: "包子铺结果",
      surface: "账面净利润 +4 万元（看似宽裕）",
      reality: "经营现金净流出 -6 万元（明天买原料承压）",
    },
    {
      label: "大公司常见猫腻",
      surface: "年底压货冲营收，净利润同比增长 80%",
      reality: "钱卡在应收账款和存货里，经营现金流为负",
    },
  ],
  keyRule: "利润是会计「算出来的成绩单」，经营现金流才是公司「能不能活过明天的氧气」。",
  checks: [
    {
      id: "chk-cash-signal",
      scenario:
        "某快消公司年报称「今年营收增长 35%，净利润大涨 42%」，但附注显示经营活动现金流连续两年远低于净利润，且应收账款翻倍。",
      prompt: "老手看到这组信号时，下面哪条判断站得住脚？",
      optionA: "A. 利润大涨就说明公司现金极度充裕，可以直接放心发高额分红",
      optionB: "B. 警惕「纸面富贵」，需立刻核查现金流量表与应收账款回款质量",
      recommended: "B",
      feedbackA:
        "小心踩坑！营收和净利润增长不能独自推出现金充裕——如果增长靠赊销堆出来，账面利润越高，垫出去的现金反而越多。",
      feedbackB:
        "一针见血！利润和现金流严重背离时，必须把现金流量表和回款周期对照来看，才能分辨是真赚钱还是白条增长。",
      takeaway: "看财报防雷第一动作：拿「经营现金流」对照「净利润」，绝不单看利润表下结论。",
    },
  ],
  lens: {
    title: "利润现金流照妖镜",
    corePrinciple: "利润衡量报告期内的账面盈利，经营现金流衡量真正落袋的生存底气。",
    trap: "把“营收大涨 / 净利润新高”直接等同于“公司不缺钱”。",
    truth: "赊销、备货与大额垫资会让账面盈利与真实手头现金出现剧烈背离。",
    checkpoints: [
      "区分营收、成本费用后的净利润与经营现金净流入",
      "经营现金流长期低于净利润时，优先核查应收账款与存货变化",
      "材料未给出完整现金流明细时，诚实声明边界并提出下一步核验项",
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
    label: "填入「只猜立场、理由空泛」作答（观察如何拒发证据）",
    stance: "论证不成立：利润与营收增长不能推出现金宽裕",
    prose: "我觉得这段快讯太乐观了，公司可能有点风险，大家应该谨慎看待，不要轻易相信。",
  },
  strong: {
    label: "填入「有理有据」作答（观察原文精确子串引证）",
    stance: "论证不成立：利润与营收增长不能推出现金宽裕",
    prose:
      "快讯把营收增长和账面净利润直接等同于现金充裕，但收入不等于利润，净利润也不等于经营现金流到账。由于快讯缺少现金流量表数据，无法判断资金是否真宽裕，下一步必须核查经营活动现金净流入以及应收账款与存货的变动。",
  },
};

export type JudgeEvalPreview = {
  verdict: "pass" | "needs_work";
  eligible: boolean;
  headline: string;
  criteria: {
    label: string;
    status: "met" | "undetermined";
    quote: string;
    feedback: string;
  }[];
  nextAction: string;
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
      label: "区分营收与净利润口径",
      status: q1 ? "met" : "undetermined",
      quote: q1,
      feedback: q1
        ? "原话明确区分了营收与账面利润概念。"
        : "未在你的原话中找到对营收与净利润区别的具体说明（不采信空泛表态）。",
    },
    {
      label: "区分账面利润与真实经营现金流",
      status: q2 ? "met" : "undetermined",
      quote: q2,
      feedback: q2
        ? "原话准确指出账面利润不能直接推出现金充裕。"
        : "未在原话中明确拆解净利润与经营现金流的背离关系。",
    },
    {
      label: "指出缺失资料边界并提出关键核验项",
      status: q3 ? "met" : "undetermined",
      quote: q3,
      feedback: q3
        ? "给出了有区分力的下一步核验方向与资料边界。"
        : "缺少可执行的核验指标（如经营现金流、应收账款等）与边界说明。",
    },
  ];
  const allMet = criteria.every((c) => c.status === "met");
  return {
    verdict: allMet ? "pass" : "needs_work",
    eligible: allMet,
    headline: allMet
      ? "独立应用已验证 · 授予「企业盈利与现金」Independent 证据"
      : "证据不足（防放水拦截）· 暂不授予独立能力证据",
    criteria,
    nextAction: allMet
      ? "证据已写入该节点，并自动排入真实 24 小时后的隔天内化回访队列；下方已生成你的知乎回答草稿。"
      : "即便点对了立场按钮，评估器也只认你亲手写/说的原话子串——请补充利润与现金流的区别及需核验的报表指标。",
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

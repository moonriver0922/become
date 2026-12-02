import type { Guide } from "../../domain/general";
import { JUDGE_STORY } from "../../domain/judge-sandbox";

export type InstantGuideEntry = {
  sourceIds: string[];
  guide: Guide;
};

function pickedOption(diagnosis: string): "A" | "B" {
  return diagnosis.includes("选择 B") || diagnosis.trim().startsWith("B")
    ? "B"
    : "A";
}

export function instantGuideForNode(
  nodeId: string,
  diagnosis: string,
): InstantGuideEntry | null {
  const choice = pickedOption(diagnosis);

  if (nodeId === "FIN-LEVERAGE") {
    const analogyBody =
      choice === "A"
        ? "直觉上跌 10% 再涨 10% 似乎该回到原点，但把杠杆乘数放进逐日复利里看：100 港元第一天按两倍跌 20% 变成 80 港元；次日即便按两倍涨 20%，也只是 80 × 1.2 = 96 港元。净值在两天震荡里少了 4%。"
        : "你注意到了基数缩水的影响。100 港元第一天按两倍跌 20% 降为 80 港元；次日两倍反弹作用在 80 港元的新基数上，只能回到 96 港元。标的几乎走平，杠杆账户却已经出现净值损耗。";
    return {
      sourceIds: ["P-LEV-RESET", "P-LEV-DRAG"],
      guide: {
        insight: "单日杠杆产品按日重算敞口，震荡市里标的走平也会产生复利衰减。",
        explanation: "2 倍杠杆 ETF 锚定的是单日涨跌幅，每日复位会在高波动下放大复利衰减。",
        example: "100 港元买单日 2 倍产品，标的跌 10% 后剩 80，次日涨 10% 仅回到 96。",
        story: {
          analogyTitle: "100 → 80 → 96：那 4 港元消失在复利基数里",
          analogyBody,
          analogyHighlights: [
            { label: "第 1 日（标的 -10% × 2）", value: "100 → 80", tone: "negative" },
            { label: "第 2 日（标的 +10% × 2）", value: "80 → 96", tone: "neutral" },
            { label: "标的涨回原价时", value: "净值约 97.8", tone: "negative" },
          ],
          mechanismTitle: "单日复位与波动率损耗",
          mechanismSummary:
            "港股两倍做多海力士（7709）与美股 2x/3x 杠杆 ETF，底层遵循同一套结构规则：",
          mechanismPoints: [
            "产品目标只锚定单个交易日。每天收盘后，基金按当日新净值重新调整杠杆敞口，即【每日复位】，并不承诺周度或年度累计收益等于标的涨幅的两倍。",
            "下跌会缩小次日复利的基数。净值跌 20% 后剩 80，要回到 100 需要上涨 25%；两倍杠杆把波动幅度加倍后，复利衰减按平方级放大。",
            "高波动横盘对单日杠杆最不利。即便标的经历数月大幅震荡后回到起点，杠杆产品净值仍可能显著低于期初——这就是【波动率损耗】。",
          ],
          contrastRows: [
            {
              label: "收益周期",
              surface: "今年标的涨 10%，两倍杠杆年底就该涨 20%",
              reality: "只跟踪单日两倍，多日累计表现随路径剧烈偏离",
            },
            {
              label: "先跌后涨",
              surface: "标的跌 10% 后涨 11.1% 回到原点，杠杆应同步回本",
              reality: "两倍账户为 100 × 0.8 × 1.222 = 97.8，标的平盘产品仍亏",
            },
            {
              label: "产品定位",
              surface: "当作普通宽基指数长期定投持有",
              reality: "SEC 公告明确提示不适合长期买入并持有，仅宜短周期交易观察",
            },
          ],
          keyRule: "单日杠杆放大的是每一天的波幅；震荡越剧烈，【波动率损耗】侵蚀净值越快。",
          caseWalkthrough: {
            title: "高波动半导体标的的三阶段传导",
            context: "以半导体龙头单日 2 倍做多产品（如 7709 类结构）在宽幅震荡季度的常见轨迹为例：",
            steps: [
              {
                tag: "阶段一",
                headline: "以长期视角买入单日工具",
                detail: "投资者预期标的未来三个月上涨 15%，直接买入两倍做多产品，假设到期可获得约 30% 收益。",
              },
              {
                tag: "阶段二",
                headline: "高频双向波动触发连续复位",
                detail: "财报与利率预期交错下，标的连续出现 -8%、+9%、-7%、+8% 的摆动，净值基数在每次回撤后被重置。",
              },
              {
                tag: "阶段三",
                headline: "标的回到起点，杠杆净值录得双位数回撤",
                detail: "即便方向并未看反，连续震荡产生的【波动率损耗】叠加融资与管理成本，已使净值明显落后正股。",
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
              feedbackA: "正股走平不代表杠杆产品走平。只要中途存在较大幅度双向摆动，每日复位后的复利结果通常会低于期初净值。",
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
              feedbackB: "时间拉长并不会抵消波动损耗；除非出现极罕见的低波动单边走势，震荡回撤反而会持续侵蚀复利。",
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
        },
        practice: {
          title: "拆解单日两倍杠杆的震荡损耗",
          context: "某单日 2 倍杠杆 ETF 跟踪高波动科技股，标的先跌 10% 再涨 10%。",
          material: "说明性情境：单日 2 倍杠杆产品每日收盘重新调整敞口，期间经历剧烈双向波动。",
          question: "解释为何标的几乎回到原点时单日 2 倍杠杆仍会亏损，并说明为何不宜作为长期底仓。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain daily reset and volatility drag",
          criteria: [
            { id: "l1", description: "解释单日复位机制", critical: true },
            { id: "l2", description: "说明波动率损耗原因", critical: true },
          ],
          reference:
            "杠杆 ETF 锚定单日倍数并每日复位，下跌后基数缩小、反弹难以完全弥补，震荡产生复利衰减，因此不适合长期买入并持有。",
          resourceNote: "基于本地核验的 SEC Investor.gov 杠杆 ETF 公告资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-PROFIT") {
    const analogyBody =
      choice === "A"
        ? "按会计准则，交付 1,000 万订单、扣除 600 万成本后，利润表确实记录了 400 万盈利。但因为客户签的是 90 天账期，本季银行账户里实际现金反而净流出 600 万。这就是【权责发生制】与真实资金进出的错位。"
        : "你把两本账分开了。交付 1,000 万订单让利润表记下 +400 万盈利，但 90 天账期未到，银行账户本季实打实净流出 600 万现金。许多上市公司账面盈利亮眼却资金吃紧，根源正是这道时间差。";
    return {
      sourceIds: ["P-PROFIT", "P-CASH"],
      guide: {
        insight: "利润表记录会计周期内的盈利确认，现金流量表记录真实资金进出。",
        explanation: "利润表按权责发生制确认收入与费用，现金流量表追踪经营、投资与融资的现金净变动。",
        example: "赊销 1,000 万、现付成本 600 万时，账面盈利 +400 万而经营现金流为 -600 万。",
        story: { ...JUDGE_STORY, analogyBody },
        practice: {
          title: "区分账面利润与经营现金流",
          context: "某制造企业本季营收和净利润同步增长，但未披露现金流量表。",
          material: "说明性情境：仅给出利润表收入与净利润增长数据，无现金流与应收账款明细。",
          question: "说明为何不能仅凭营收和净利润增长推断现金充裕，并指出下一步应核验的报表项。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain profit vs cash flow limits",
          criteria: [
            { id: "p1", description: "区分收入与净利润", critical: true },
            { id: "p2", description: "区分利润与现金流", critical: true },
          ],
          reference:
            "收入需扣除相关成本费用才是净利润；净利润受赊销和应计影响不等同经营现金流入，需核查现金流量表与应收账款。",
          resourceNote: "基于本地核验的 SEC 财报基础资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-EPS") {
    const analogyBody =
      choice === "A"
        ? "总利润从 1 亿增长到 1.4 亿看似增幅可观，但定增并购同时把期间加权普通股数从 1 亿股扩至 1.5 亿股。摊到每一股上的【每股收益（EPS）】反而从 1.00 元降到了 0.93 元。"
        : "判断稳健。总利润增长 40% 的同时，期间加权股数扩张了 50%，每股盈利从 1.00 元被稀释为 0.93 元。更进一步，EPS 只是账面每股盈利，并不等于公司会按同等金额派发现金股息。";
    return {
      sourceIds: ["P-EPS"],
      guide: {
        insight: "总利润增长不等同每股盈利提高，EPS 也不等同已派发的现金股息。",
        explanation: "IAS 33 规定基本每股收益以归属母公司普通股持有人损益为分子、期间加权平均普通股股数为分母。",
        example: "净利润由 1 亿增至 1.4 亿，若加权股数由 1 亿增至 1.5 亿，EPS 由 1.00 元降至 0.93 元。",
        story: {
          analogyTitle: "利润涨了 40%，每股为何反降 7%",
          analogyBody,
          analogyHighlights: [
            { label: "归母净利润", value: "1.0 亿 → 1.4 亿", tone: "positive" },
            { label: "期间加权普通股", value: "1.0 亿 → 1.5 亿", tone: "neutral" },
            { label: "每股收益（EPS）", value: "1.00 → 0.93 元", tone: "negative" },
          ],
          mechanismTitle: "IAS 33 下的分子、分母与分红边界",
          mechanismSummary:
            "读懂【每股收益（EPS）】，核心是盯住分子归属、分母时间权重以及分红决策三道边界：",
          mechanismPoints: [
            "分子是归属于母公司普通股持有人的净利润，不能直接拿合并总营收或含少数股东损益的总利润替代。",
            "分母是报告期内的【加权平均普通股股数】。年中增发或回购必须按存续时间加权，不能简单套用期末股数。",
            "EPS 不等于股息。EPS 衡量每股归属盈利，公司可以选择留存盈利再投资或还债，未必派发现金分红。",
          ],
          contrastRows: [
            {
              label: "体量与份额",
              surface: "总净利润创新高，老股东每股一定赚得更多",
              reality: "需除以期间加权普通股数，看是否存在增发摊薄",
            },
            {
              label: "股数口径",
              surface: "直接拿年末期末股数去除全年利润",
              reality: "年中股本变动必须按时间加权计算平均股数",
            },
            {
              label: "盈利与派息",
              surface: "EPS 为 4 元意味着每股年底分红 4 元",
              reality: "EPS 是账面每股盈利，实际到手现金取决于派息方案",
            },
          ],
          keyRule: "总利润衡量公司整体体量，同口径【每股收益（EPS）】才衡量单股份额的增厚或摊薄。",
          caseWalkthrough: {
            title: "定增并购如何推高总利润却稀释老股东",
            context: "上市公司通过发行新股收购资产时，财报数字常呈现三步分化：",
            steps: [
              {
                tag: "第一步",
                headline: "发股并购，合并利润显著扩大",
                detail: "标的资产并表后，上市公司年度合并净利润同比增长 40%，表面规模跃升。",
              },
              {
                tag: "第二步",
                headline: "普通股分母同步膨胀",
                detail: "用于支付对价的新增普通股按发行时间计入期间加权平均股数，分母增速超过利润增速。",
              },
              {
                tag: "第三步",
                headline: "每股盈利下滑且派息未增",
                detail: "落到每一股普通股的 EPS 不升反降；若整合期需要资本开支，现金分红比例甚至可能下调。",
              },
            ],
            verdict: "评估并购或扩张是否增厚股东价值，应核对同口径加权 EPS、股本变动附注与实际分红政策。",
          },
          checks: [
            {
              id: "chk-eps-dilution",
              scenario:
                "某上市公司今年归属普通股净利润增长 20%，但年初定向增发使期间加权平均普通股股数增加了 30%。",
              prompt: "在这组数据下，哪条结论成立？",
              optionA: "总利润增长 20%，每股收益（EPS）必然同步提升",
              optionB: "股数扩张快于利润增速，每股收益（EPS）反而被摊薄下降",
              recommended: "B",
              feedbackA: "漏掉了分母变化。每股收益取决于分子利润与分母加权股数的相对增速。",
              feedbackB: "判断成立。分母增幅超过分子增幅时，总利润增长仍会伴随每股盈利下滑。",
              takeaway: "对比业绩增速时，须同步核对期间加权普通股数的变动。",
            },
            {
              id: "chk-eps-dividend",
              scenario:
                "有帖文称：「这家银行今年 EPS 是 4 元，持有 1,000 股年底就能稳定收到 4,000 元现金分红。」",
              prompt: "这段推论混淆了哪两个概念？",
              optionA: "把账面每股收益（EPS）与实际派发的现金股息画了等号",
              optionB: "只要 EPS 为正，法规就要求公司全额现金派息",
              recommended: "A",
              feedbackA: "准确。盈利留存用于补充资本或扩产与派发现金股息是独立决策，到手现金应看派息公告。",
              feedbackB: "公司是否分红及分红比例由利润分配方案决定，与 EPS 并不相等。",
              takeaway: "EPS 是每股归属盈利，实际现金股息以分红方案为准。",
            },
          ],
          lens: {
            title: "总利润与每股份额",
            corePrinciple: "【每股收益（EPS）】以归属普通股损益除以期间加权股数，不等同总利润或现金分红。",
            trap: "仅凭总利润增长判断单股收益提高，或将 EPS 直接等同于年度股息。",
            truth: "增发摊薄会改变分母权重，盈利留存与现金派息分属两项独立决策。",
            checkpoints: [
              "核对分子是否归属母公司普通股持有人",
              "核对分母是否使用期间加权平均普通股股数而非期末股数",
              "区分每股盈利（EPS）与实际派发的现金股息",
            ],
          },
        },
        practice: {
          title: "识别每股收益口径与摊薄",
          context: "某企业总利润增长 25%，同期因增发导致普通股股数增加。",
          material: "说明性情境：仅给出总利润增长与增发事实，未披露加权股数与分红方案。",
          question: "解释为何总利润增长不能直接说明每股收益提高或分红增加，并指出应核查的披露项。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain EPS denominator and dividend distinction",
          criteria: [
            { id: "e1", description: "区分 EPS、总利润与股息", critical: true },
            { id: "e2", description: "说明期间加权股数口径", critical: true },
          ],
          reference:
            "EPS 需用归属普通股损益除以加权平均普通股股数；总利润增发摊薄后 EPS 可能下降，且 EPS 不是已支付股息。",
          resourceNote: "基于本地核验的 IFRS IAS 33 公开概览整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-PE") {
    const analogyBody =
      choice === "A"
        ? "5 倍市盈率听上去回本极快，但它用的是过去 12 个月的历史盈利做分母。对于航运或存储芯片这类强周期行业，现货价格回落往往意味着明年盈利大幅收缩——分母一旦腰斩，今天的 5 倍就会迅速变成 15 倍甚至亏损。"
        : "判断清醒。静态市盈率的分母是已经发生的历史盈利。如果市场已提前察觉现货走弱、景气见顶，先行压低股价，表面上反而会呈现出极具诱惑力的极低静态倍数。";
    return {
      sourceIds: ["P-PE", "P-EPS", "P-LIMIT"],
      guide: {
        insight: "市盈率须在同口径正盈利下比较，极低静态倍数可能反映基本面走弱。",
        explanation: "P/E 等于股价除以同口径正 EPS；盈利不可持续时，低静态 P/E 可能成为价值陷阱。",
        example: "周期顶峰盈利 20 亿对应 5 倍静态 P/E；若次年盈利降至 4 亿，同股价下倍数升至 25 倍。",
        story: {
          analogyTitle: "为什么周期最高点，市盈率反而看起来最便宜",
          analogyBody,
          analogyHighlights: [
            { label: "景气顶峰静态倍数", value: "P/E = 5x", tone: "neutral" },
            { label: "先行信号", value: "现货报价连跌两季", tone: "negative" },
            { label: "盈利回落后", value: "低倍数迅速失真", tone: "negative" },
          ],
          mechanismTitle: "市盈率（P/E）的公式前提与周期盲区",
          mechanismSummary:
            "按 SEC 投资基础词条，【市盈率 = 当前股价 ÷ 每股收益（EPS）】，但横向比较必须同时满足三项边界：",
          mechanismPoints: [
            "口径一致：过去 12 个月滚动 EPS（TTM）与未来一致预期 EPS 不能混比，报告期与币种也必须统一。",
            "正盈利前提：当企业亏损（EPS ≤ 0）或盈亏微薄时，普通正盈利倍数失去排序意义。",
            "区分低估与【价值陷阱】：FINRA 投资者教育指出，低市盈率常源于市场对基本面恶化的提前折价，而非尚未被发现的便宜货。",
          ],
          contrastRows: [
            {
              label: "静态高低",
              surface: "市盈率越低，安全边际必然越高",
              reality: "低倍数可能是盈利见顶回落的领先信号",
            },
            {
              label: "跨公司比较",
              surface: "直接比较两家公司不同口径的 P/E 数值",
              reality: "必须对齐期间、币种与同口径正 EPS",
            },
            {
              label: "亏损企业",
              surface: "将负市盈率排在低估值前列",
              reality: "零或负 EPS 突破正盈利倍数前提，不能用于排名",
            },
          ],
          keyRule: "【市盈率】是提出基本面问题的起点，而不是直接替代判断的买卖指标。",
          caseWalkthrough: {
            title: "周期股「低市盈率 + 高股息」的三步反转",
            context: "以航运、大宗商品或存储芯片在景气高点的典型估值走势为例：",
            steps: [
              {
                tag: "阶段一",
                headline: "供需偏紧推高利润至历史峰值",
                detail: "过去 12 个月 EPS 创下新高，同时市场开始担心新增产能释放，股价提前回落。",
              },
              {
                tag: "阶段二",
                headline: "股价回调叠加热门历史盈利，算出 5–7 倍 P/E",
                detail: "静态倍数叠加去年的高额分红，在筛选器里显得格外便宜。",
              },
              {
                tag: "阶段三",
                headline: "次年报价下行，盈利与分红同步收缩",
                detail: "分母 EPS 大幅下滑后，原先的静态低倍数迅速拉高，历史股息率也难以延续。",
              },
            ],
            verdict: "看到显著低于同行的静态 P/E，优先核查 EPS 口径一致性、行业供需周期与未来盈利持续性。",
          },
          checks: [
            {
              id: "chk-pe-trap",
              scenario:
                "一份简报写道：「两家同业公司，一家静态 P/E 仅 6 倍、另一家 18 倍，因此前者显然更具性价比和安全边际。」",
              prompt: "这段比较最核心的论证缺口是什么？",
              optionA: "未核对 EPS 期间口径是否一致，也未检验低倍数背后是否存在盈利下行风险",
              optionB: "逻辑完备，6 倍回本周期天然优于 18 倍",
              recommended: "A",
              feedbackA: "抓准了核心边界。缺少同口径前提与基本面持续性检验时，6 倍可能反映盈利见顶而非低估。",
              feedbackB: "静态倍数把过去一年盈利线性外推到未来，忽略了基本面变化与口径差异。",
              takeaway: "低市盈率不等同低估，须交叉核验 EPS 口径与盈利持续性。",
            },
            {
              id: "chk-pe-neg",
              scenario:
                "对比两家软件企业时，其中一家因扩张亏损（当前 EPS = -0.5 元），另一家稳定盈利（EPS = 2.0 元）。",
              prompt: "此时适合用普通市盈率给两家公司排贵贱顺序吗？",
              optionA: "可以，负市盈率数值更小，说明前者更便宜",
              optionB: "不适合，零或负 EPS 超出普通正盈利市盈率比较前提，须改用其他指标核验",
              recommended: "B",
              feedbackA: "负市盈率意味着企业处于亏损状态，不能按数值大小解读为更便宜。",
              feedbackB: "判断准确。遇到零或负 EPS 应明确承认该工具边界，转向现金流、营收质量或商业模式核验。",
              takeaway: "零或负 EPS 不满足普通市盈率排序前提，应诚实标出指标边界。",
            },
          ],
          lens: {
            title: "低市盈率与盈利周期",
            corePrinciple: "【市盈率】只在同口径正 EPS 下可比；极低静态倍数须先核验盈利持续性。",
            trap: "把个位数市盈率与历史高股息直接解读为低风险安全垫。",
            truth: "市场给出折价往往因为基本面正在走弱，历史高点盈利无法线性外推。",
            checkpoints: [
              "确认股价与 EPS 采用同一期间、同一币种且 EPS 为正",
              "面对异常偏低的静态 P/E，优先核查行业周期与盈利持续性",
              "将估值倍数视为核验起点，而非直接买卖依据",
            ],
          },
        },
        practice: {
          title: "识别低市盈率比较前提与局限",
          context: "某讨论直接按两家公司 6 倍与 18 倍市盈率判断前者更值得买入。",
          material: "说明性情境：仅给出两个静态倍数，未说明 EPS 期间口径、正负盈利状态及行业前景。",
          question: "说明单凭静态 P/E 下结论缺少哪些前提与基本面核验项。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain P/E prerequisites and value trap limits",
          criteria: [
            { id: "pe1", description: "说明同口径正 EPS 比较前提", critical: true },
            { id: "pe2", description: "指出低市盈率不等于低估", critical: true },
          ],
          reference:
            "P/E 需在同期间同币种正 EPS 下比较；低 P/E 可能反映基本面恶化或盈利不可持续，不能当作买卖结论。",
          resourceNote: "基于本地核验的 SEC / FINRA / IAS 33 资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-OWNERSHIP") {
    const analogyBody =
      choice === "A"
        ? "6 港元看似远低于 120 港元，但乘上各自总股本就会发现结果完全颠倒：大型银行 6 港元 × 3,000 亿股 = 1.8 万亿港元，而软件公司 120 港元 × 2 亿股 = 240 亿港元。单股标价高低与公司体量大小没有直接对应关系。"
        : "判断准确。6 港元 × 3,000 亿股对应的整体规模是 1.8 万亿港元，远大于 120 港元 × 2 亿股的 240 亿港元。脱离【总股本】单独比较每股价格，就像只看汇率面额而不问总量。";
    return {
      sourceIds: ["P-OWN", "P-EPS"],
      guide: {
        insight: "每股价格只对应总股本切分后的单份交易价，不能独立衡量企业体量或贵贱。",
        explanation: "股票代表公司所有权份额，比较整体价值需结合每股价格与总股本。",
        example: "6 港元 × 3,000 亿股 = 1.8 万亿港元，远高于 120 港元 × 2 亿股 = 240 亿港元。",
        story: {
          analogyTitle: "6 港元的银行，为什么比 120 港元的软件公司大 75 倍",
          analogyBody,
          analogyHighlights: [
            { label: "大型银行（6 港元 × 3,000 亿股）", value: "市值 1.8 万亿", tone: "neutral" },
            { label: "细分软件（120 港元 × 2 亿股）", value: "市值 240 亿", tone: "neutral" },
            { label: "核心关系", value: "低单价 ≠ 小体量/便宜", tone: "negative" },
          ],
          mechanismTitle: "单股交易价与企业所有权份额",
          mechanismSummary:
            "按 SEC 投资者教育定义，股票代表企业【所有权份额】；不同公司的总股本差异巨大，单股价不可直接横向比大小：",
          mechanismPoints: [
            "每股价格是企业整体切分为总股本后其中一份的交易价，受历史拆股与发行规模影响。",
            "企业整体市场规模等于【每股价格 × 总股本】；大股本巨头股价可能只有个位数，整体市值却位居前列。",
            "单股价格既不代表公司整体盈利能力，也不等同股东已经收到的现金股息。",
          ],
          contrastRows: [
            {
              label: "横向比价",
              surface: "5 元一股的股票比 100 元一股更便宜",
              reality: "必须乘以总股本看整体市值，并配对每股盈利",
            },
            {
              label: "拆股调整",
              surface: "1 拆 2 后股价减半，觉得股票变便宜了",
              reality: "总股本翻倍而所有权比例不变，企业基本面未发生改变",
            },
          ],
          keyRule: "脱离【总股本】比较每股价格，无法得出公司规模大小或估值高低的结论。",
          caseWalkthrough: {
            title: "高市值公司为何反而拥有低股价",
            context: "在港股与 A 股市场中，万亿级蓝筹的每股报价往往远低于中小盘科技股：",
            steps: [
              {
                tag: "第一步",
                headline: "大盘蓝筹历史上发行或拆细出数百亿至数千亿股",
                detail: "整体股权被切分为极多份，单份对应的交易价格自然维持在个位数或十余元区间。",
              },
              {
                tag: "第二步",
                headline: "细分赛道公司总股本仅数亿股",
                detail: "即便整体市值只有巨头的零头，单股报价仍可能超过百元。",
              },
              {
                tag: "第三步",
                headline: "统一回到整体市值或每股盈利口径再比较",
                detail: "衡量体量看总市值（股价 × 总股本），衡量单份贵贱则须结合每股盈利与现金流。",
              },
            ],
            verdict: "看到低价股或高价股时，先查总股本还原整体规模，避免把单价直觉当成估值判断。",
          },
          checks: [
            {
              id: "chk-own-price",
              scenario: "两家同币种公司：一家股价 8 元、总股本 100 亿股；另一家股价 50 元、总股本 5 亿股。",
              prompt: "关于两家公司的整体市场规模，哪条判断准确？",
              optionA: "50 元股价高出数倍，因此后者整体市场规模更大",
              optionB: "前者总市值（800 亿）明显高于后者（250 亿），不能单凭股价判断",
              recommended: "B",
              feedbackA: "漏掉了总股本。单股价格只反映一份的交易价，须乘以总股本才能比较整体体量。",
              feedbackB: "判断准确。结合总股本还原市值后，两者体量对比一目了然。",
              takeaway: "比较企业市场规模，看的是每股价格乘以总股本。",
            },
            {
              id: "chk-own-missing",
              scenario: "一条市场消息只写了「两家消费公司股价分别为 15 元和 60 元」，没有披露总股本和盈利数据。",
              prompt: "仅凭这两项报价，能否判断 15 元那家更划算？",
              optionA: "资料不足，缺少总股本与盈利口径时无法比较整体体量或贵贱",
              optionB: "可以，15 元价格更低且未来翻倍空间更大",
              recommended: "A",
              feedbackA: "判断稳健。在缺少总股本和盈利信息的前提下，单股价格不构成比较依据。",
              feedbackB: "单股价低并不代表估值便宜或上涨空间更大，缺少股本与盈利时不能直接推断。",
              takeaway: "缺少总股本与盈利数据时，应明确指出信息边界而非凭单价猜测。",
            },
          ],
          lens: {
            title: "单股价格与企业份数",
            corePrinciple: "股票代表企业【所有权份额】，单股价格脱离总股本无法衡量公司整体贵贱。",
            trap: "把个位数低价股直觉等同于公司便宜或体量小。",
            truth: "整体规模取决于「每股价格 × 总股本」，拆股与股本基数会彻底改变单价面额。",
            checkpoints: [
              "先核对总股本，将单股价格还原为企业整体市值",
              "不将单股交易价格当作企业整体价值或已分配利润",
            ],
          },
        },
        practice: {
          title: "区分单股价格与整体所有权",
          context: "两家公司分别报出 12 元与 40 元的每股价格。",
          material: "说明性情境：仅给出每股价格，未说明总股本。",
          question: "说明为何不能仅凭每股价格判断哪家公司整体更贵。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain share price vs ownership size",
          criteria: [
            { id: "o1", description: "区分所有权份额与每股价格", critical: true },
            { id: "o2", description: "不把每股价格当作整体价值或已分配利润", critical: true },
          ],
          reference:
            "每股价格只是单份所有权的交易价，需结合总股本理解整体规模，且每股价格不是已分配利润。",
          resourceNote: "基于本地核验的 SEC Investor.gov 股票入门资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  return null;
}

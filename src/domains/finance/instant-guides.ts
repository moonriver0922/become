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

  if (nodeId === "FIN-INFLATION") {
    const analogyBody =
      choice === "A"
        ? "存款利息确实让账户余额从 10 万涨到 12.19 万，但货币只是记账单位。如果同期日常商品与服务的价格按每年 3% 上涨，十年前 10 万能买到的东西，十年后需要约 13.44 万才能买齐，你的【真实购买力】反而缩水了近 9.3%。"
        : "你直接抓住了计价单位与购买力的分离。10 万按 2% 复利十年变成 12.19 万，而 3% 的温和通胀让同等商品篮子涨到 13.44 万。名义余额在变大，但【真实购买力】却按约 -0.97%/年的速度悄悄缩水。";
    return {
      sourceIds: ["P-INF-POWER", "P-INF-FIXED"],
      guide: {
        insight: "账面数字增长不等于购买力增长，长期储蓄的底线是跑赢同期通胀。",
        explanation: "当名义利率低于通胀率时，实际利率为负，时间复利会逐步放大购买力缺口。",
        example: "10 万存 2% 定期十年得 12.19 万，但在 3% 通胀下等价购买力仅相当于十年前约 9.07 万。",
        story: {
          analogyTitle: "账户变大了，为什么能买的东西变少了",
          analogyBody,
          analogyHighlights: [
            { label: "十年期末账面余额", value: "12.19 万", tone: "neutral" },
            { label: "3% 通胀下同等篮子", value: "13.44 万", tone: "neutral" },
            { label: "折合初始购买力", value: "9.07 万", tone: "negative" },
          ],
          mechanismTitle: "名义回报与实际回报的两本账",
          mechanismSummary: "把账面利息和物价涨幅放在同一条时间轴上，就能看见实际购买力的走向。",
          mechanismPoints: [
            "名义利率决定账户里多出多少元，【实际利率】才决定这笔钱将来能换回多少商品与服务。",
            "近似估算：实际利率 ≈ 名义利率 - 通胀率；精确公式为 (1 + r) ÷ (1 + i) - 1。",
            "单年 1% 的负实际利率很不起眼，但复利叠加 10 到 20 年后，购买力缺口会明显拉大。",
          ],
          contrastRows: [
            {
              label: "衡量标准",
              surface: "只看存款单或理财界面的正数收益",
              reality: "扣除同期物价涨幅后的【真实购买力】",
            },
            {
              label: "时间效应",
              surface: "存得越久利息越多，越稳妥",
              reality: "若持续负实际利率，年限越长购买力侵蚀越深",
            },
          ],
          keyRule: "评估长期资金保值能力，先看「名义收益率 - 通胀率」，而不是只看期末账面金额。",
          caseWalkthrough: {
            title: "拆解一笔十年的家庭教育金储备",
            context: "一个家庭计划为十年后的学费提前准备 20 万元，对比「全放 2% 活期/定存」与「通胀 3.5%」的缺口。",
            steps: [
              {
                tag: "第 1 年",
                headline: "看似差距微不足道",
                detail: "存款生息到 20.4 万，同等教育服务涨到 20.7 万，第一年只差 3,000 元，几乎没有体感。",
              },
              {
                tag: "第 5 年",
                headline: "复利缺口开始显形",
                detail: "存款余额约 22.08 万，但对应费用已涨到约 23.75 万，购买力缺口拉大到 1.67 万。",
              },
              {
                tag: "第 10 年",
                headline: "账面赚了 4.38 万却仍差近 4 万",
                detail: "十年后存款约 24.38 万，而按 3.5% 增长的费用升至 28.21 万，实际购买力缩水约 13.6%。",
              },
            ],
            verdict: "通胀的风险不在于某一天突然扣钱，而在于长期低感知的【复利侵蚀】。",
          },
          checks: [
            {
              id: "chk-inf-real",
              scenario: "两款低风险储蓄方案对比：A 年代利率 6%、通胀 7%；B 年代利率 2.5%、通胀 1%。",
              prompt: "从真实购买力增长来看，哪一种环境下的储户实际更划算？",
              optionA: "A 环境，因为 6% 的存款利息高出一倍多",
              optionB: "B 环境，因为扣除通胀后 B 的实际利率约 +1.5%，而 A 为负值",
              recommended: "B",
              feedbackA: "6% 的高利息被 7% 的物价涨幅全部吃掉并倒扣约 1%，属于货币幻觉。",
              feedbackB: "判断准确。比较跨时期利率高低，必须先扣除通胀折算为实际利率。",
              takeaway: "高名义利率未必等于高真实回报，扣除通胀后的正负差值才是关键。",
            },
            {
              id: "chk-inf-horizon",
              scenario: "有人说：「半年后就要付房租的 3 万元备用金，放货基跑不赢通胀，应该全买股票。」",
              prompt: "这种把通胀论套用在短期刚性现金上的做法是否合理？",
              optionA: "合理，任何现金只要低于通胀都必须换成高收益资产",
              optionB: "不合理，半年周期内通胀侵蚀极小，而短期波动风险远大于通胀风险",
              recommended: "B",
              feedbackA: "通胀是中长期复利风险；对半年内要用的刚性资金，本金流动性与安全性优先。",
              feedbackB: "边界清晰。对抗通胀针对的是中长期闲钱，不能拿短期刚需现金去博高波动。",
              takeaway: "先按资金使用期限分层，再决定是否需要承担波动去对抗长期通胀。",
            },
          ],
          lens: {
            title: "名义数字与真实购买力",
            corePrinciple: "衡量长期保值的尺子是扣除通胀后的【实际利率】，而非账面数字本身。",
            trap: "看到存款利息为正就默认财富在保值，忽略长期负实际利率的复利缺口。",
            truth: "当名义收益率低于物价涨幅时，时间会持续削弱货币的实际购买力；但短期刚性备用金仍以流动性优先。",
            checkpoints: [
              "先估算「名义收益率 - 同期通胀率」确认实际回报正负",
              "区分 1 年内刚性现金与 5 年以上长期资金的不同目标",
            ],
          },
        },
        practice: {
          title: "核算存款的实际购买力",
          context: "某长期固定收益方案年化名义回报 2%，同期物价年涨 3%。",
          material: "说明性情境：持有 10 年，期间无额外存取。",
          question: "说明为什么期末账户余额增加但真实购买力下降。",
          outputForm: "explain",
          representation: "summary",
          operation: "compare nominal return vs real purchasing power",
          criteria: [
            { id: "i1", description: "区分名义余额增长与实际购买力变化", critical: true },
            { id: "i2", description: "指出名义利率低于通胀时实际利率为负且随年限复利放大", critical: true },
          ],
          reference: "名义余额按 2% 增长，但物价按 3% 上涨，实际利率为负，十年后同等购买力缩水。",
          resourceNote: "基于本地核验的 SEC Investor.gov 通胀风险资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-BOND-RATE") {
    const analogyBody =
      choice === "A"
        ? "国债确实按期还本付息，但这只保证你拿到期满。如果你在中途把一张固定给 3% 利息的旧债卖给别人，而市场上新发的同款国债已经给到 4%，买家自然不肯原价 100 元接盘，只能【折价交易】。"
        : "直觉抓得很准。买新债每年能拿 4 元利息，买你的旧债每年只能拿 3 元，买家绝不会按 100 元原价接手。为了补足每年少拿的 1 元息差，旧债的二级市场交易价格只能下跌。";
    return {
      sourceIds: ["P-BOND-INV", "P-BOND-DUR"],
      guide: {
        insight: "存量固定利率债券的市场价格与市场利率呈反向变动，剩余期限越长波动越大。",
        explanation: "开放式债基每日按市价估值，利率上行压低存量债券市价，从而造成无违约情况下的净值回撤。",
        example: "市场利率从 3% 升至 4% 时，10 年期 3% 旧国债市价约跌至 91.9 元，而 2 年期旧国债仅跌至 98.1 元。",
        story: {
          analogyTitle: "没违约的国债，为什么会打折交易",
          analogyBody,
          analogyHighlights: [
            { label: "市场利率变动", value: "3% → 4%", tone: "neutral" },
            { label: "2 年期旧债市价", value: "约 98.1 元", tone: "neutral" },
            { label: "10 年期旧债市价", value: "约 91.9 元", tone: "negative" },
          ],
          mechanismTitle: "利率与债价的跷跷板，以及期限放大器",
          mechanismSummary: "理解债基净值波动，核心看两件事：市场利率方向，以及组合平均剩余期限（久期）。",
          mechanismPoints: [
            "债券票面利息在发行时就写死了；当市场利率上升，旧债只能靠降低交易价格来对齐新的市场收益率。",
            "【久期】越长，每年少拿的利息差需要折现的年数越多，同样加息 1%，长债的价格跌幅远大于短债。",
            "部分二级债基和可转债基金还会配置股票或转债，这类产品的波动来源远不止债券利率。",
          ],
          contrastRows: [
            {
              label: "利率上升时",
              surface: "利率涨了，收息资产应该更赚钱",
              reality: "新买更划算，但已持有的老债券【市价下跌】",
            },
            {
              label: "风险认知",
              surface: "名字带「债」就是保本低波动",
              reality: "需同时核查组合【久期】及是否含股票/可转债",
            },
          ],
          keyRule: "市场利率与存量债券价格反向变动；剩余期限（久期）越长，对利率变动越敏感。",
          caseWalkthrough: {
            title: "对比利率上行 1% 时，两只债基为何表现悬殊",
            context: "同样遭遇市场无风险利率上升 1%，两只均无信用违约的纯债基金表现截然不同。",
            steps: [
              {
                tag: "短债基金",
                headline: "平均久期 0.8 年，小幅波动后迅速修复",
                detail: "利率跳升 1% 带来的市价回撤不到 0.8%，几个月内靠新券更高的票息收益就能抹平。",
              },
              {
                tag: "长债基金",
                headline: "平均久期 8.5 年，短期净值明显回撤",
                detail: "利率同样上行 1%，市价重估幅度接近 8%，把过去两年多攒的票息一次性吐出大半。",
              },
              {
                tag: "含权二级债基",
                headline: "叠加股市调整，走势像偏股基金",
                detail: "如果还配了 20% 股票或高仓位可转债，大跌时净值波动会远超纯债基准。",
              },
            ],
            verdict: "看到债基下跌，先别急着归咎违约：按顺序核查「市场利率走势 → 组合久期 → 是否含权」。",
          },
          checks: [
            {
              id: "chk-bond-rate",
              scenario: "央行降息周期下，市场无风险利率从 3.2% 连续下行到 2.4%。",
              prompt: "在没有违约的前提下，你手中已持有的 10 年期 3.2% 旧国债市价会怎么变？",
              optionA: "市价上涨，因为 3.2% 的固定票息比新发国债更抢手",
              optionB: "市价下跌，因为整个市场利息变低了",
              recommended: "A",
              feedbackA: "判断准确。新债票息变低后，手里高票息的老债券更具稀缺性，二级市场会溢价交易。",
              feedbackB: "方向反了。市场利率下行时，高票息存量旧债更值钱，市价反而上升。",
              takeaway: "利率下行推高老债价格，利率上行压低老债价格，两者始终反向。",
            },
            {
              id: "chk-bond-type",
              scenario: "一只名字叫「稳健增利债券」的基金半年下跌 12%，同期国债收益率几乎走平。",
              prompt: "你最先应该去基金季报里核查哪一项信息？",
              optionA: "检查是否买进了高比例可转债、股票或下沉信用债",
              optionB: "说明这只基金一定是算错了净值",
              recommended: "A",
              feedbackA: "切中要害。国债利率平稳而债基大跌，往往意味着权益/转债仓位或个别信用风险暴露。",
              feedbackB: "公募基金净值有托管行复核，大幅偏离纯债基准通常源自底层资产结构并非纯债。",
              takeaway: "名字带「债」不代表纯债；看懂债基先穿透季报里的资产配置与久期。",
            },
          ],
          lens: {
            title: "利率与债价的跷跷板",
            corePrinciple: "固定票息债券的市价与市场利率【反向变动】，【久期】决定波动放大倍数。",
            trap: "把债基等同于保本存款，忽略利率上行时的市价重估与含权债基的股市暴露。",
            truth: "没有信用违约也会因为利率上行出现净值回撤；短债抗波动、长债弹性大，含权债基更接近混合资产。",
            checkpoints: [
              "判断利率方向：利率升压低老债市价，利率降推高老债市价",
              "核查基金季报里的组合久期，以及是否配置可转债或股票",
            ],
          },
        },
        practice: {
          title: "解释无违约债基为何回撤",
          context: "某长久期国债基金在市场利率上行期间出现净值下跌。",
          material: "说明性情境：持仓均为国债，无违约发生。",
          question: "说明利率上行如何导致存量债券市价回撤，以及为何长久期回撤更大。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain inverse bond price-rate mechanics and duration",
          criteria: [
            { id: "b1", description: "说明债券价格与市场利率反向变动", critical: true },
            { id: "b2", description: "解释长久期债券对利率变动更敏感", critical: true },
          ],
          reference: "市场利率上行时新债票息更高，存量低票息债券必须折价交易；久期越长折现年数越多，价格跌幅越大。",
          resourceNote: "基于本地核验的 SEC Investor.gov 债券利率风险资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-APR-IRR") {
    const analogyBody =
      choice === "A"
        ? "看起来 720 ÷ 12,000 刚好等于 6%，但前提是你整整一年都握着 12,000 元没还。实际上你第 1 个月就开始还本金，下半年手里只剩不到一半本金，手续费却依然按全额收，换算成真实年化【IRR】高达约 10.9%。"
        : "你看到了本金逐月递减的关键点。12,000 元分 12 期归还，全年平均实际占用的本金只有约 6,500 元，却付了 720 元手续费，资金的真实年化成本【IRR】约为 10.9%，几乎是名义 6% 的两倍。";
    return {
      sourceIds: ["P-APR-BASE", "P-APR-TIME"],
      guide: {
        insight: "按初始总额收手续费的分期，由于本金逐期归还，真实年化利率接近名义费率的两倍。",
        explanation: "比较借贷成本或长期储蓄险回报，必须按每笔现金流的发生时间折算为有效年化利率（IRR/APR）。",
        example: "12,000 元分 12 期、月费率 0.5% 看似年化 6%，实际等额本金占用下的真实年化 IRR 约 10.9%。",
        story: {
          analogyTitle: "月费率 0.5%，为什么真实成本接近 11%",
          analogyBody,
          analogyHighlights: [
            { label: "宣传名义年费率", value: "6.0%", tone: "neutral" },
            { label: "全年平均占用本金", value: "6,500 元", tone: "neutral" },
            { label: "真实年化利率 IRR", value: "约 10.9%", tone: "negative" },
          ],
          mechanismTitle: "名义费率如何悄悄隐藏了一半的时间成本",
          mechanismSummary: "利率不是总费用除以总借款，而是费用除以「真正占用资金的金额与时间」。",
          mechanismPoints: [
            "等额本息或等额还本时，每还一期，欠银行的本金就少一截；最后几个月你只欠一两千元，却仍在按 12,000 元交手续费。",
            "经验速算：12 期分期的真实有效年化利率【IRR】大约等于「名义年化费率 × 1.82」。",
            "反过来在储蓄型保险或年金中，宣传「单利 4.5%」或「20 年翻倍」同样掩盖了复利折现，拉进 IRR 表格往往只有 2.5%–3.5%。",
          ],
          contrastRows: [
            {
              label: "计算分母",
              surface: "永远用第 1 天的初始借款全额做分母",
              reality: "按每一期剩余未还本金与时间权重计算【IRR】",
            },
            {
              label: "储蓄险话术",
              surface: "把 20 年总收益除以 20 称作「平均年单利」",
              reality: "按实际缴费与领取现金流时间点算复利 IRR",
            },
          ],
          keyRule: "凡是分期还款或跨多年分批收付的金融产品，一律先换算成有效年化利率（APR/IRR）再比较。",
          caseWalkthrough: {
            title: "同一笔消费，拆看「免息+手续费」与「银行消费贷」",
            context: "购买 24,000 元设备，方案一为平台 12 期分期（每期收 0.6% 手续费）；方案二为银行先息后本年化 6.5% 贷款。",
            steps: [
              {
                tag: "看表面标价",
                headline: "方案一写着 0.6%/月，似乎和 6.5% 接近",
                detail: "很多人心算 0.6% × 12 = 7.2%，觉得只比 6.5% 贵一点，图省事就点了分期。",
              },
              {
                tag: "算资金占用",
                headline: "方案一全年平均只借了 13,000 元",
                detail: "方案一全年总手续费 1,728 元，但平均占用本金仅 13,000 元；方案二全年完整占用 24,000 元，利息 1,560 元。",
              },
              {
                tag: "统一到 IRR",
                headline: "真实年化相差一倍：13.0% 对 6.5%",
                detail: "把两条现金流放进同一把 IRR 尺子，平台分期真实资金成本高达 13.0%，几乎是银行贷款的两倍。",
              },
            ],
            verdict: "金融营销最常用的障眼法，就是用【名义费率】或【单利】去对标银行的【复利年化】。",
          },
          checks: [
            {
              id: "chk-apr-double",
              scenario: "某车贷方案称「3 年总费率 12%，折合每年只要 4%」，采取每月等额还本付息。",
              prompt: "这套车贷换算成真实年化利率（APR/IRR）大约处于什么区间？",
              optionA: "约 4% 左右，因为每年就是 4%",
              optionB: "约 7.3%–7.5%，接近标称年费率的 1.85 倍",
              recommended: "B",
              feedbackA: "3 年里本金每个月都在归还，平均占用本金只略高于初始贷款的一半，真实利率远高于 4%。",
              feedbackB: "判断准确。等额还款下，按初始全额计收的 4% 年费率对应真实年化约 7.5%。",
              takeaway: "看到按初始总额算的「年费率」，心算先乘以 1.8 到 1.9 再和其他贷款比。",
            },
            {
              id: "chk-apr-ins",
              scenario: "一款储蓄险宣传：「一次投入 10 万，20 年后拿回 18 万，单利高达 4%。」",
              prompt: "如果换算成每年复利（IRR），它的真实年化收益率是多少？",
              optionA: "低于 3%（约 2.98%），远低于 4% 复利",
              optionB: "就是 4%，和年化 4% 的复利理财收益完全一样",
              recommended: "A",
              feedbackA: "判断准确。10 万按 2.98% 复利 20 年就是 18 万；若真是 4% 复利，20 年后应达到约 21.9 万。",
              feedbackB: "单利 4% 忽略了利滚利，20 年维度下 4% 单利与 4% 复利差距近 4 万元。",
              takeaway: "年限越长，单利和复利的剪刀差越大，必须统一换算成 IRR 横向对比。",
            },
          ],
          lens: {
            title: "真实资金占用与 IRR",
            corePrinciple: "脱离【本金占用时间】谈费率没有意义，一切借贷与长期储蓄都应还原为【IRR/APR】。",
            trap: "直接用「月费率 × 12」或「总收益 ÷ 年数」去和银行复利年化利率作比较。",
            truth: "分期逐月还本使真实成本接近名义费率的两倍；长期储蓄用单利展示会高估真实复利回报。",
            checkpoints: [
              "确认计息基数是「剩余未还本金」还是「初始借款总额」",
              "所有跨期方案一律折算为有效年化复利（IRR/APR）后再横向对比",
            ],
          },
        },
        practice: {
          title: "识别分期名义费率与真实利率差异",
          context: "某 12 期消费分期标称月费率 0.5%，每月等额还本并按初始全额计收手续费。",
          material: "说明性情境：借款 12,000 元，全年手续费共 720 元。",
          question: "说明为什么这笔分期的真实年化利率远高于 6%。",
          outputForm: "explain",
          representation: "summary",
          operation: "distinguish nominal flat fee rate from effective APR/IRR",
          criteria: [
            { id: "a1", description: "指出本金逐月归还导致平均占用本金远低于 12,000 元", critical: true },
            { id: "a2", description: "说明换算为有效年化利率接近名义费率两倍，比较方案应看 IRR/APR", critical: true },
          ],
          reference: "借款人每月都在归还本金，全年平均占用本金仅约一半多，但手续费按初始全额收取，真实年化 IRR 接近 11%。",
          resourceNote: "基于本地核验的 CFPB APR 消费者教育资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-FX-CARRY") {
    const analogyBody =
      choice === "A"
        ? "美元利息确实多拿了 2.7%，但前提是你的花销也用美元计价。如果最终换回人民币，汇率从 7.20 跌到 6.85 意味着美元本身贬值了 4.86%，再加上约 0.4% 的换汇点差，一年算总账反而亏了约 1%。"
        : "你把利息和汇率两本账合在一起算了。10 万人民币在 7.20 换成美元存一年拿 4.5% 利息，到期在 6.85 换回人民币再扣点差，最终只剩约 9.90 万，不仅输给国内存款，本币账面还出现了亏损。";
    return {
      sourceIds: ["P-FX-DIFF", "P-FX-RISK"],
      guide: {
        insight: "跨币种高息存款的总本币回报 = 外币利息 + 汇率涨跌幅 - 换汇点差，汇率波动极易覆盖利差。",
        explanation: "在没有对应外币刚性消费需求时，换汇存高息外币本质上是承担了未对冲的汇率风险。",
        example: "4.5% 美元利息遇到 4.86% 美元贬值与 0.4% 点差，换回人民币净回报转为负值。",
        story: {
          analogyTitle: "利息赚了 4.5%，换回人民币为什么反亏",
          analogyBody,
          analogyHighlights: [
            { label: "外币存款利息", value: "+4.5%", tone: "positive" },
            { label: "汇率变动（7.20→6.85）", value: "-4.86%", tone: "negative" },
            { label: "扣点差后本币净回报", value: "约 -1.0%", tone: "negative" },
          ],
          mechanismTitle: "跨境套息的三本账：利差、汇率与点差",
          mechanismSummary: "不同货币的利率不能直接比大小，必须折算回你最终消费所使用的那种货币。",
          mechanismPoints: [
            "本币综合收益率 ≈ 外币年利率 + 外币汇率涨跌幅 - 购汇与结汇双边点差。",
            "境内外存款利差通常在 2%–3%，但主要货币对单年【汇率波动】常常达到 4%–6%，波动率远大于利差。",
            "银行牌价里的「现汇卖出价」与「现汇买入价」之间存在天然买卖点差，短期存 3 个月或半年时点差损耗会成倍放大。",
          ],
          contrastRows: [
            {
              label: "收益来源",
              surface: "把 4.5% 美元利率当作无风险高息存款",
              reality: "确定的外币利息叠加不确定的【汇率敞口】",
            },
            {
              label: "适用前提",
              surface: "只要外币利率高过国内就该换汇存",
              reality: "未来本就有外币刚需才自然对冲，否则属汇率博弈",
            },
          ],
          keyRule: "只要最终要换回本币消费，高息外币存款就不是无风险套利，而是「确定利差 + 不确定汇率」。",
          caseWalkthrough: {
            title: "同一笔 4.5% 美元定存，两种人算出的账完全不同",
            context: "同样把 10 万元在 7.20 换成美元存一年 4.5% 定期，年末汇率变为 6.90（美元跌 4.17%），点差合计 0.4%。",
            steps: [
              {
                tag: "场景 A",
                headline: "一年后要换回人民币交首付的上班族",
                detail: "美元本息确实多了 4.5%，但换回人民币到手约 9.97 万元，相比国内 1.8% 存款少赚了约 2,100 元。",
              },
              {
                tag: "场景 B",
                headline: "一年后本来就要交美元学费的家庭",
                detail: "这笔钱最终直接用美元支付，不需要结汇换回人民币，因此稳稳锁定了 4.5% 的美元购买力增值。",
              },
              {
                tag: "对比结论",
                headline: "风险高低取决于你的「最终负债货币」",
                detail: "同一款产品，对有美元刚需的人是稳健存款，对纯人民币开销的人则是带汇率波动的风险仓位。",
              },
            ],
            verdict: "决定要不要换汇吃息之前，先问自己：这笔钱到期时，到底花在哪种货币上。",
          },
          checks: [
            {
              id: "chk-fx-short",
              scenario: "某银行推出 3 个月期美元存款，年化利率 4.6%，但购汇加结汇双边点差合计 0.5%。",
              prompt: "假设 3 个月汇率原地不动，这笔短期换汇存款折合人民币的实际 3 个月净收益大约是多少？",
              optionA: "约 0.65%（年化约 2.6%），点差一口气吃掉了近一半利息",
              optionB: "约 1.15%（年化 4.6%），点差可以忽略不计",
              recommended: "A",
              feedbackA: "计算精确。3 个月利息仅 1.15%，扣掉 0.5% 双边点差后净剩约 0.65%，期限越短点差占比越重。",
              feedbackB: "双边点差是一次性固定摩擦，存期越短，它折算到年化的损耗就越大。",
              takeaway: "短期外币存款容易被双边换汇点差直接吞掉大半利差，务必把点差算进成本。",
            },
            {
              id: "chk-fx-parity",
              scenario: "有人说：「只要美元降息还没落地，现在换美元存 1 年 4.5% 就绝对不会亏。」",
              prompt: "这种说法忽略了外汇市场的哪一个基本规律？",
              optionA: "汇率会提前交易未来降息预期，不等落地就可能出现反向波动",
              optionB: "美元存款利息中途会突然清零",
              recommended: "A",
              feedbackA: "判断准确。市场汇率反映的是对未来利差和经济走势的预期，往往在政策真正落地前就已大幅波动。",
              feedbackB: "定期存款合同约定的外币利率通常固定，真正不可控的是结汇时的市场汇率。",
              takeaway: "高利差往往已经写在市场预期里，汇率反向波动随时可能抵消全年利息。",
            },
          ],
          lens: {
            title: "利差收益与汇率敞口",
            corePrinciple: "跨币种存款的本币净回报等于【外币利息 + 汇率涨跌 - 换汇点差】，利差不含汇率保险。",
            trap: "只比较两种货币的名义存款利率，把跨境套息误当成无风险保本存款。",
            truth: "单年汇率波动幅度常大于利差，且短存期受换汇点差侵蚀严重；是否适合持有取决于未来消费币种。",
            checkpoints: [
              "先明确到期资金的最终消费货币，核算是否需要换回本币",
              "测算汇率反向波动 3%–5% 及双边点差后的本币损益底线",
            ],
          },
        },
        practice: {
          title: "拆解美元高息存款的本币回报",
          context: "美元 1 年定存年化 4.5%，国内同期限存款 1.8%，双边换汇点差约 0.4%。",
          material: "说明性情境：最终需换回人民币使用，期间美元兑人民币下跌 4%。",
          question: "说明为什么利率高出 2.7% 的美元存款最终换回人民币可能反而跑输国内存款。",
          outputForm: "explain",
          representation: "summary",
          operation: "decompose FX carry total return in home currency",
          criteria: [
            { id: "f1", description: "拆出外币利息、汇率变动与换汇点差三部分", critical: true },
            { id: "f2", description: "指出汇率波动可能抹平利差，应结合真实外币消费需求判断", critical: true },
          ],
          reference: "本币回报等于外币利息加汇率涨跌再扣点差，4% 的汇率跌幅与 0.4% 点差足以吞掉 4.5% 利息，若无外币刚需并非无风险高息。",
          resourceNote: "基于本地核验的 BIS 套息交易与汇率风险研究资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-DIVIDEND-TRAP") {
    const analogyBody =
      choice === "A"
        ? "行情软件显示的「8% 股息率」是用去年每股分红 0.8 元，除以今年跌到 10 元的现价算出来的。分红当天股价会同步【除息】扣减，而且如果公司订单继续下滑，明年可能大幅削减分红，股价与股息一起收缩。"
        : "你没有被静态的 8% 数字带偏。现金分红本身来自公司自有现金，除息日股价会相应下调；更重要的是，历史股息率的分母是当前股价，基本面恶化导致的股价腰斩会把去年的分红被动映衬成「高股息」。";
    return {
      sourceIds: ["P-DIV-EX", "P-DIV-TRAP"],
      guide: {
        insight: "分红除息不会凭空创造财富；高历史股息率可能源于股价因基本面恶化大跌。",
        explanation: "判断高股息公司是稳健现金牛还是股息陷阱，必须看自由现金流、派息率与盈利趋势。",
        example: "去年分红 0.8 元的公司股价从 20 元跌至 10 元，静态股息率被动翻倍至 8%，但明年盈利可能不足以维持派息。",
        story: {
          analogyTitle: "8% 的历史股息率，是回报还是警报",
          analogyBody,
          analogyHighlights: [
            { label: "去年每股分红", value: "0.80 元", tone: "neutral" },
            { label: "股价从 20 元跌至", value: "10.0 元", tone: "negative" },
            { label: "软件显示历史股息率", value: "被动升至 8%", tone: "negative" },
          ],
          mechanismTitle: "除息机制与静态股息率的两个盲区",
          mechanismSummary: "把分红当成银行利息，最容易忽略「钱从哪来」和「分母为什么变小」。",
          mechanismPoints: [
            "除息日公司账上减少每股 0.8 元现金，股票参考价同步下调 0.8 元，领到分红那一刻总资产并未增加。",
            "长期收息赚的是公司后续持续造血与股价【填权】的综合回报，而不是除息当天的现金转移。",
            "历史股息率 = 过去分红 ÷ 当前股价；股价跌得越狠，历史股息率看起来越高，因此必须核对【派息率】与自由现金流。",
          ],
          contrastRows: [
            {
              label: "分红本质",
              surface: "像银行存款利息一样凭空多出一笔钱",
              reality: "把公司账上现金转移给股东，参考价同步【除息】下调",
            },
            {
              label: "筛选方式",
              surface: "按行情软件股息率从高到低排前十名",
              reality: "核对【自由现金流】能否覆盖分红，警惕业绩滑坡撑出的高息",
            },
          ],
          keyRule: "先问高股息率是「盈利增长分出来的」还是「股价大跌摔出来的」，再查自由现金流是否够付。",
          caseWalkthrough: {
            title: "同样显示 7% 股息率，两家公司的底色完全不同",
            context: "软件里同时筛出两家股息率 7% 的公司，打开财报往深查一层。",
            steps: [
              {
                tag: "稳健现金牛",
                headline: "派息率 55%，自由现金流连续五年覆盖分红",
                detail: "公用事业类公司资本开支温和，每年赚回的现金足以覆盖分红并留出安全垫，分红具有延续基础。",
              },
              {
                tag: "高息陷阱",
                headline: "派息率冲破 120%，靠借债或吃老本维持分红",
                detail: "主业需求萎缩、股价一年跌去四成，去年靠一次性资产出售发了高股息，今年经营现金流已转弱。",
              },
              {
                tag: "结果分化",
                headline: "前者靠总回报稳步复利，后者赚了股息亏了本金",
                detail: "次年陷阱公司宣布削减分红，股价继续下行，静态 7% 股息率成了接盘信号。",
              },
            ],
            verdict: "买红利资产不是买一张「去年分红的成绩单」，而是买未来多年持续产出自由现金流的能力。",
          },
          checks: [
            {
              id: "chk-div-ex",
              scenario: "某公司股价 20 元，宣布每股派发现金红利 1 元，除息日早盘开盘参考价调整为 19 元。",
              prompt: "在忽略税费的除息瞬间，持股股东的账面总资产发生了什么变化？",
              optionA: "凭空增加了 5% 的现金收益",
              optionB: "总价值仍为 20 元（19 元股票 + 1 元现金），是否真正赚钱取决于后续盈利与股价表现",
              recommended: "B",
              feedbackA: "分红现金原本就计在公司净资产和股价里，除息只是把资产从股票账户挪到现金账户。",
              feedbackB: "判断准确。分红改变的是资产形态，真正增厚财富的是企业持续盈利能力。",
              takeaway: "分红不是无风险利息，总回报 = 分红现金 + 除息后股价变动 - 税费。",
            },
            {
              id: "chk-div-fcf",
              scenario: "一家公司连续两年派息金额大于当年自由现金流，且有息负债持续上升，但当前历史股息率高达 9%。",
              prompt: "这一组财务信号最值得警惕的风险是什么？",
              optionA: "分红超出自身造血能力，未来削减派息和股价承压的风险很高",
              optionB: "说明公司极其慷慨，股东回报意识强",
              recommended: "A",
              feedbackA: "抓准核心。长期超额派息透支资产负债表，高历史股息率不可持续。",
              feedbackB: "透支现金流或举债分红无法持久，往往伴随未来派息骤降与估值重挫。",
              takeaway: "自由现金流能否覆盖派息总额，是检验高股息含金量的第一道尺子。",
            },
          ],
          lens: {
            title: "除息机制与分红可持续性",
            corePrinciple: "分红是公司现金的分配而非凭空生息；【历史股息率】高企须用【自由现金流】与派息率验真。",
            trap: "按静态股息率榜单盲选股票，误把股价大跌撑出的高息当作稳健收息。",
            truth: "除息日股价同步下调，总收益取决于企业长期造血与填权能力；可持续分红依赖稳定现金流与合理派息率。",
            checkpoints: [
              "确认高股息率来源：是分红提高，还是基本面恶化导致股价大跌",
              "核查派息率与自由现金流，确认分红没有透支公司现金或靠借债维持",
            ],
          },
        },
        practice: {
          title: "甄别高历史股息率的可持续性",
          context: "某公司因业绩预期转弱股价腰斩，行情软件显示历史股息率升至 8%。",
          material: "说明性情境：仅展示过去一年分红额与当前下跌后的股价。",
          question: "说明为何不能把 8% 的历史股息率等同于稳定的年度利息收入。",
          outputForm: "explain",
          representation: "summary",
          operation: "evaluate dividend sustainability and ex-dividend mechanics",
          criteria: [
            { id: "d1", description: "说明除息同步调低股价且分红不等同于无风险存款利息", critical: true },
            { id: "d2", description: "指出需核查自由现金流、派息率与盈利趋势，警惕股价下跌被动拉高股息率", critical: true },
          ],
          reference: "除息时参考价同步扣减分红，且静态高股息率可能源于股价因业绩恶化大跌，须核查自由现金流与派息率判断可持续性。",
          resourceNote: "基于本地核验的 SEC Investor.gov 股息与除息机制资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-INDEX-FEE") {
    const analogyBody =
      choice === "A"
        ? "用 10 万 × 1.35% × 20 年算出 2.7 万，是按单利算的。在年化 8% 毛回报下，每年被扣走的费用不仅当下消失，还永远失去了后面十几年的【复利增长】——二十年下来两只基金期末差距超过 10 万元。"
        : "你算清了复利的双向威力。同样的 8% 毛回报、10 万元本金放 20 年，0.15% 低费率基金滚到约 45.3 万，1.50% 高费率基金只有约 35.2 万——每年 1.35% 的【费率拖累】吃掉了超过一整倍原始本金。";
    return {
      sourceIds: ["P-FEE-DRAG", "P-FEE-COMPARE"],
      guide: {
        insight: "基金运作费用每日按净资产计提且旱涝保收，长期复利下 1% 以上的费率差会吞噬大块终值。",
        explanation: "高费率产品并非绝对不能选，但它必须持续创造高于费率差的超额收益，净回报才能打平低费率基准。",
        example: "10 万元按 8% 毛年化持有 20 年，0.15% 与 1.50% 年费对应的期末净资产相差约 10.1 万元。",
        story: {
          analogyTitle: "1.35% 的年费差，二十年为何滚出 10 万差距",
          analogyBody,
          analogyHighlights: [
            { label: "0.15% 年费 20 年终值", value: "45.3 万", tone: "positive" },
            { label: "1.50% 年费 20 年终值", value: "35.2 万", tone: "neutral" },
            { label: "复利费率差额", value: "-10.1 万", tone: "negative" },
          ],
          mechanismTitle: "为什么确定性的费率比不确定的收益更先决定下限",
          mechanismSummary: "市场涨跌没人能保证，但管理费、托管费与销售服务费每天都会从基金资产里稳稳扣除。",
          mechanismPoints: [
            "基金运作费用直接从每日净值里按日计提，不管当年基金是赚 20% 还是亏 15%，费用照常扣除。",
            "被扣走的 1 元费用，在 20 年 8% 复利下原本可以长成 4.66 元；【复利拖累】让费率差距呈指数扩大。",
            "挑选主动基金前先看清起跑线：如果它比宽基指数每年贵 1.35%，就必须每年稳定跑赢指数 1.35% 以上才算刚刚打平。",
          ],
          contrastRows: [
            {
              label: "费用扣法",
              surface: "以为只在赎回或赚钱时收一次费",
              reality: "管理费、托管费等【每日按净资产】持续扣除",
            },
            {
              label: "选基顺序",
              surface: "先看近一年收益率榜单再随便下单",
              reality: "先查招募说明书【费率表】与持仓风格，再评估超额收益可持续性",
            },
          ],
          keyRule: "投资收益具有不确定性，而运作费率是 100% 确定的；持有周期越长，低费率的优势越难被超越。",
          caseWalkthrough: {
            title: "看清同一赛道下「高费率联接」与「低费率宽基 ETF」的十年账",
            context: "两位投资者各拿 20 万元定投或持有同一宽基方向 15 年，假设指数年化毛回报 7.5%。",
            steps: [
              {
                tag: "第 3 年",
                headline: "差异隐蔽，账户只差几千元",
                detail: "前三年净值波动远大于 1.2% 的年费差，很多人觉得这点费率完全不值得折腾。",
              },
              {
                tag: "第 10 年",
                headline: "费用吃掉的复利开始肉眼可见",
                detail: "0.2% 年费账户约 40.5 万，1.5% 年费账户约 35.8 万，差距扩大到 4.7 万元。",
              },
              {
                tag: "第 15 年",
                headline: "起跑线差出近十万元",
                detail: "第 15 年两者相差约 9.8 万元——高费率基金必须连续 15 年每年多赚 1.3% 才能追回这道沟。",
              },
            ],
            verdict: "买主动管理不是错，错在没有算清你每年为这份主动管理多付了多少确定性的复利成本。",
          },
          checks: [
            {
              id: "chk-fee-loss",
              scenario: "一只主动偏股基金今年下跌 18%，但管理费率仍是每年 1.2%。",
              prompt: "这一年亏钱的情况下，投资者是否依然支付了管理费？",
              optionA: "是，运作费每日从基金资产中计提，已直接反映在每日公布的净值里",
              optionB: "否，只有基金创新高赚钱时才会收管理费",
              recommended: "A",
              feedbackA: "判断准确。绝大多数公募基金的常规管理费按净资产规模每日计提，与盈亏无关。",
              feedbackB: "常规管理费与业绩报酬不同，无论当年盈亏都会按日从基金资产中扣除。",
              takeaway: "看不见扣款短信不代表没收费，管理费已经按日折减在基金净值之中。",
            },
            {
              id: "chk-fee-shareclass",
              scenario: "同一只指数基金提供 A 类（申购费 0.1%，无销售服务费）与 C 类（0 申购费，年销售服务费 0.4%）。",
              prompt: "如果你打算稳定持有 3 年以上，哪一类份额长期总成本更低？",
              optionA: "A 类份额，一次性 0.1% 远低于 3 年累计约 1.2% 的销售服务费",
              optionB: "C 类份额，因为 0 申购费怎么算都更划算",
              recommended: "A",
              feedbackA: "算得很清楚。C 类适合短期波段，长期持有时按年计提的销售服务费会迅速超过 A 类申购费。",
              feedbackB: "C 类省了进门的一次性费用，但每年都要多交 0.4% 销售服务费，拿满 3 年反贵出约 1.1%。",
              takeaway: "长期持有看年化持续费率，短期周转才优先看一次性申赎费。",
            },
          ],
          lens: {
            title: "确定性费率与复利拖累",
            corePrinciple: "基金持续运作费用每日计提，长期复利下的【费率差】是高费率产品必须跨越的硬门槛。",
            trap: "忽略 1%–1.5% 的年费差异，只按短期收益排行榜选基金，或长拿高服务费 C 类份额。",
            truth: "复利双向放大：高费率不仅扣走本金还抹去未来复利，筛选基金前应先核对费率表与持有期限。",
            checkpoints: [
              "在招募说明书中核对管理费、托管费、销售服务费合计年化成本",
              "按计划持有期限权衡一次性申赎费与持续年化费率",
            ],
          },
        },
        practice: {
          title: "评估长期基金费率对净回报的影响",
          context: "两只基金投资前毛回报相同，A 综合年费 0.15%，B 综合年费 1.50%，持有 20 年。",
          material: "说明性情境：期间均无额外申赎操作。",
          question: "说明为什么两者的期末净资产差距会远大于 1.35% × 20 年的简单相加。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain compounding fee drag and net return hurdle",
          criteria: [
            { id: "e1", description: "指出管理费等按日从基金资产中持续扣除，盈亏均收取", critical: true },
            { id: "e2", description: "说明被扣除费用同时损失了后续复利增长，高费率需持续跑赢费率差才能打平", critical: true },
          ],
          reference: "持续年费按日从资产中扣除并抹去对应资金的长期复利，因此 20 年终值差距远超简单相加；高费率产品须持续跑赢同等超额收益。",
          resourceNote: "基于本地核验的 SEC Investor.gov 基金费率公告整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  if (nodeId === "FIN-DIVERSIFY") {
    const analogyBody =
      choice === "A"
        ? "买了 5 只不同基金公司的产品，听上去很分散，但穿透前十大重仓股会发现，它们押的都是同一批芯片、算力与科技估值因子。这种【相关性】接近 1 的组合，一旦遇上科技周期回调或利率走高，依然会齐步下跌。"
        : "你直接看穿了「持仓个数」和「有效分散」的区别。把钱拆进 5 只同产业链主题基金，只是分散了基金名称，却把全部风险集中在同一个科技景气因子上，大跌时几乎毫无缓冲。";
    return {
      sourceIds: ["P-DIV-CORR", "P-DIV-LIMIT"],
      guide: {
        insight: "有效分散取决于资产间的低相关性而非持仓数量，且分散无法消除全市场系统性风险。",
        explanation: "同主题多基金属于伪分散；跨股、债、现金大类资产配置与定期再平衡才能真正平滑组合波动。",
        example: "5 只不同名字的芯片与 AI 基金相关性常高于 0.85，而跨股债配置可借助不同宏观驱动降低极端回撤。",
        story: {
          analogyTitle: "买了五只基金，为什么跌起来像同一只",
          analogyBody,
          analogyHighlights: [
            { label: "同主题基金相关性", value: "常高于 0.85", tone: "negative" },
            { label: "表面分散度", value: "5 只不同代码", tone: "neutral" },
            { label: "真实分散核心", value: "低相关大类因子", tone: "positive" },
          ],
          mechanismTitle: "真分散与伪分散：穿透底层看相关性",
          mechanismSummary: "降低组合波动的关键不是把篮子涂成不同颜色，而是放进受不同天气影响的资产。",
          mechanismPoints: [
            "【相关性】衡量两类资产同涨同跌的程度：相关性接近 +1 时，买再多只也挡不住同向暴跌。",
            "有效分散通常分两层：先在股票、国债、现金等驱动机制不同的【大类资产】间定比例，再在大类内部跨行业与区域分散。",
            "清醒界定边界：分散能显著削弱单个公司或单一行业的非系统性风险，但无法保证赚钱，也不能消除全市场系统性风险。",
          ],
          contrastRows: [
            {
              label: "分散方式",
              surface: "买 5–10 只不同基金公司的热门科技基金",
              reality: "按【低相关性】配置不同大类资产与跨行业敞口",
            },
            {
              label: "预期边界",
              surface: "只要分散了就不会亏钱",
              reality: "分散削弱个股与行业风险，但不能消除系统性市场下跌",
            },
          ],
          keyRule: "数基金个数看不出分散度，穿透重仓股与宏观驱动因子看相关性，才算看懂组合风险。",
          caseWalkthrough: {
            title: "透视两套同样 5 只基金的个人组合",
            context: "两位投资者账户里都恰好持有 5 只基金，遇上科技成长股年度回撤 30% 且国债利率下行。",
            steps: [
              {
                tag: "组合 A（伪分散）",
                headline: "半导体 + AI 算力 + 科创 50 + 消费电子 + 纳指科技",
                detail: "五只产品背后高度依赖全球科技资本开支与低利率估值，回撤期五只全部同步大跌，整体回撤近 28%。",
              },
              {
                tag: "组合 B（跨大类分散）",
                headline: "宽基股票 + 红利低波 + 中短期国债 + 现金类资产",
                detail: "科技与成长板块承压时，利率下行反而推高国债价格，叠加现金缓冲，组合整体回撤被明显压缩。",
              },
              {
                tag: "再平衡动作",
                headline: "高卖低买的机械纪律",
                detail: "定期将涨多超配的资产拨回低配资产（再平衡），在保持风险预算的同时避免单一资产失控。",
              },
            ],
            verdict: "组合管理里最有价值的资产，往往是你在顺风期觉得「涨得慢」、逆风期却能稳住净值的低相关仓位。",
          },
          checks: [
            {
              id: "chk-divr-overlap",
              scenario: "一位投资者同时买了 3 只不同名字的蓝筹基金，结果打开季报发现前五大重仓股有 4 只完全相同。",
              prompt: "这套操作主要带来了什么问题？",
              optionA: "看似分散实则高度重叠，增加了跟踪精力却没有降低集中风险",
              optionB: "说明这 4 只股票质量很好，多买几只基金能分散单只基金经理风险",
              recommended: "A",
              feedbackA: "切中要害。底层持仓高度重合会制造分散错觉，一旦重仓行业承压，三只基金会同步回撤。",
              feedbackB: "如果底层资产几乎一样，换三个管理人并不能改变组合面对的核心行业与估值风险。",
              takeaway: "买多只基金前先核对前十大重仓股与风格因子，避免花三份精力买同一份敞口。",
            },
            {
              id: "chk-divr-limit",
              scenario: "有人宣称：「只要把钱分散买进全球 500 家大公司组成的宽基指数，就绝对不会遇到大幅亏损。」",
              prompt: "这种说法越过了分散投资的哪条边界？",
              optionA: "分散能消除单家公司经营风险，但无法消除全市场系统性回撤",
              optionB: "500 家公司太少了，要买满 5,000 家才不会亏",
              recommended: "A",
              feedbackA: "边界非常清楚。全球金融危机或滞胀冲击下，宽基股票市场整体仍可能出现 20%–40% 的系统性回撤。",
              feedbackB: "哪怕买遍全部上市公司，股票这一大类资产依然承受全市场系统性风险，需要跨大类资产与久期匹配来管理。",
              takeaway: "分散降低非系统性风险，但绝不等于保本，也不消除系统性市场周期波动。",
            },
          ],
          lens: {
            title: "相关性与有效分散边界",
            corePrinciple: "真正降低波动的是资产间的【低相关性】，而非持仓个数；分散削弱个股风险但不能消除【系统性风险】。",
            trap: "把钱拆进多只重仓同一行业或风格的主题基金，误以为已经分散风险。",
            truth: "跨大类资产（股、债、现金）与定期再平衡构成有效分散的骨架，同时仍须为全市场波动留足安全边际。",
            checkpoints: [
              "穿透多只基金的前十大重仓与行业因子，排查高相关性伪分散",
              "区分非系统性风险与系统性风险，不把分散等同于保本",
            ],
          },
        },
        practice: {
          title: "识别伪分散与分散边界",
          context: "某投资组合由 5 只不同基金公司的芯片与 AI 主题基金等权构成。",
          material: "说明性情境：五只基金底层均高度集中于科技成长产业链。",
          question: "说明为何这套组合并非有效分散，并指出有效分散的思路与边界。",
          outputForm: "explain",
          representation: "summary",
          operation: "critique pseudo-diversification and state diversification limits",
          criteria: [
            { id: "r1", description: "指出五只主题基金驱动因子高度相关，大跌时同步回撤", critical: true },
            { id: "r2", description: "说明应跨低相关大类资产配置，且分散无法消除全市场系统性风险", critical: true },
          ],
          reference: "同产业链多只基金相关性极高，属伪分散；有效分散需跨低相关大类资产并定期再平衡，同时明确分散无法消除系统性风险。",
          resourceNote: "基于本地核验的 SEC Investor.gov 资产配置与分散投资资料整理。",
          tables: [],
          answerFields: [],
          stanceOptions: null,
        },
      },
    };
  }

  return null;
}

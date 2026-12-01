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
        ? "几乎所有第一次买杠杆产品的人都会这么直觉算：跌 10% 再涨 10% 不该打平吗？但你亲手乘一遍就知道坑在哪了——100 块 2 倍杠杆跌 20% 变成【80 块】，第二天就算涨 20%，也只是 80 × 1.2 = 【96 块】，平白蒸发 4 块钱！"
        : "你一眼识破了散户最容易踩的坑！100 块买 2 倍杠杆产品，标的跌 10% 你的账户直接掉到【80 块】；次日标的涨 10%，你的 2 倍收益是在 80 块基础上算 20%，变成【96 块】——标的几乎没变，你的本金却被震荡啃掉了一块。";
    return {
      sourceIds: ["P-LEV-RESET", "P-LEV-DRAG"],
      guide: {
        insight: "单日杠杆产品每天重新算基数，震荡市里标的平盘也会把本金磨亏。",
        explanation: "2 倍杠杆 ETF 锚定的是单日涨跌幅，每日复位会在高波动下放大复利衰减。",
        example: "100 元买 2x 杠杆，标的跌 10% 后剩 80 元，次日涨 10% 仅回升到 96 元。",
        story: {
          analogyTitle: "亲手算完这笔账：100 → 80 → 96，那 4 块钱去哪了？",
          analogyBody,
          analogyHighlights: [
            { label: "第 1 天（标的 -10% × 2）", value: "100 → 80 元", tone: "negative" },
            { label: "第 2 天（标的 +10% × 2）", value: "80 → 96 元", tone: "neutral" },
            { label: "哪怕标的涨回原价", value: "仍倒亏 -2.2%", tone: "negative" },
          ],
          mechanismTitle: "剥开真相：原来这叫「每日复位」与「波动率损耗」",
          mechanismSummary:
            "不管是港股的【两倍做多海力士（7709）】还是美股的 2x/3x 杠杆 ETF，底层都遵循同一个容易让人忽略的规则：",
          mechanismPoints: [
            "【单日目标，每天复位】：这类产品只保证「今天一天」是标的涨跌幅的 2 倍；每天收盘后都会按新净值重新调整仓位，不保证一周、一个月或一年的累计收益也是 2 倍。",
            "【下跌基数变小，上涨要更用力】：跌 20% 后只剩 80 块，要涨回 100 块必须涨 25% 才行。杠杆把原本温和的上下震荡放大 2 倍后，【复利衰减】会呈平方级变大。",
            "【震荡市最伤本金】：哪怕标的横盘上蹿下跳半年回到原点，2 倍杠杆产品的净值也会一路阴跌——这就是常说的【波动率损耗】。",
          ],
          contrastRows: [
            {
              label: "常见以为",
              surface: "今年标的涨了 10%，买【2 倍杠杆】年底肯定赚 20%",
              reality: "只跟踪【单日 2 倍】，多日震荡下来可能只赚 5% 甚至倒亏",
            },
            {
              label: "涨跌抵消",
              surface: "昨天跌 10%、今天涨 11.1% 回原点，杠杆账户也该回本",
              reality: "2x 账户：100 × 0.8 × 1.222 = 【97.8 元】，标的平盘你照样亏",
            },
            {
              label: "适用方式",
              surface: "像普通宽基指数一样【长期定投躺赢】",
              reality: "高波动叠加【每日复位】损耗，SEC 明确提醒不适合长期买入并持有",
            },
          ],
          keyRule: "单日杠杆产品只放大「每一天的波浪」，而在【来回震荡】里，浪越大、你的本金被磨掉得越快。",
          caseWalkthrough: {
            title: "真实市场解剖：为什么热门科技股 2 倍做多 ETF，看对方向照样亏钱？",
            context: "以半导体/AI 热门股（如两倍做多海力士、两倍做多英伟达这类单日 2x 产品）常见的震荡行情为例：",
            steps: [
              {
                tag: "① 冲动上车",
                headline: "看好半导体周期，满仓买进 2x 杠杆想赚双倍",
                detail: "心想只要未来三个月标的整体能涨 15%，拿住 2 倍杠杆就能稳赚 30%。",
              },
              {
                tag: "② 剧烈震荡",
                headline: "中途连续大涨大跌，触发高频「每日复位」",
                detail: "科技股单周经常出现 -8%、+9%、-7%、+8% 的过山车，每次大跌后【基数缩水】，反弹却涨不回原高点。",
              },
              {
                tag: "③ 隐形失血",
                headline: "三个月后标的涨回原点，杠杆账户却亏了 10%+",
                detail: "没有暴雷、也没买错方向，但【波动率损耗】+ 融资管理费已经悄悄把收益吃干抹净。",
              },
            ],
            verdict: "买任何带倍数的产品前，先分清它是【单日复位杠杆】还是普通现货，绝不拿单日杠杆当长期底仓。",
          },
          checks: [
            {
              id: "chk-lev-flat",
              scenario:
                "某热门半导体股票经历一个月剧烈震荡后，收盘价刚好回到一个月前的原点（累计涨跌幅 0%）。",
              prompt: "如果你这一个月一直拿着它的【2 倍单日做多 ETF】，你的收益大概率是？",
              optionA: "也是 0%，毕竟正股一个月根本没跌",
              optionB: "大概率出现亏损，因为剧烈震荡叠加【每日复位】产生了波动率损耗",
              recommended: "B",
              feedbackA: "正股平盘不代表杠杆产品平盘。只要中途有剧烈上下震荡，2x 每日复位会让净值不断磨损。",
              feedbackB: "抓得很准。单日杠杆在横盘高波动市里是最吃亏的，标的回到原点时杠杆净值往往已经缩水。",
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
              feedbackA: "准确。多日累计表现会随市场波动显著偏离固定倍数，单日杠杆产品不适合无脑长期买入持有。",
              feedbackB: "忽略了中途回撤和波动损耗。只有在极罕见的单边低波动连涨市才可能超过 2 倍，震荡或大回撤会严重侵蚀本金。",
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
        },
        practice: {
          title: "拆解 2 倍杠杆产品的震荡亏损",
          context: "某 2 倍单日杠杆 ETF 跟踪高波动科技股，标的先跌 10% 再涨 10%。",
          material: "说明性案例：单日 2 倍杠杆产品每日收盘重新调整敞口，期间经历剧烈双向波动。",
          question: "解释为何标的几乎回到原点时 2 倍杠杆产品仍会亏损，并说明为何不宜当长期底仓。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain daily reset and volatility drag",
          criteria: [
            { id: "l1", description: "解释单日复位机制", critical: true },
            { id: "l2", description: "说明波动率损耗原因", critical: true },
          ],
          reference:
            "杠杆 ETF 锚定单日倍数并每日复位，大跌后基数缩小、大涨难以完全弥补，震荡产生复利衰减，因此不适合长期持有。",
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
        ? "选 A 很正常——按销售合同算，包子铺扣掉 6 万成本确实【账面赚了 4 万】。但因为大客户打的是白条，今晚收银机里真金白银反而少了 6 万。这就是财报里最常见的【账面盈利】与【手头现金】背离。"
        : "你一眼盯住了最要命的缺口——虽然大客户签了 10 万订单、账面算出来【净赚 4 万】，但今晚收银机里实打实【净流出 6 万】。把包子铺放大一万倍，就是上市公司「账面暴赚、现金吃紧」的根源。";
    return {
      sourceIds: ["P-PROFIT", "P-CASH"],
      guide: {
        insight: "利润看账面成绩单，现金流看生存氧气。",
        explanation: "利润表按权责发生制记录收入成本，现金流量表追踪真实资金进出。",
        example: "赊销 10 万、现付 6 万时账面盈利 4 万，经营现金流为 -6 万。",
        story: { ...JUDGE_STORY, analogyBody },
        practice: {
          title: "区分利润与现金流",
          context: "某企业本季营收和净利润同步增长，但未披露现金流量表。",
          material: "说明性案例：仅给出利润表收入与净利润增长数据，无现金流与应收明细。",
          question: "说明为何不能仅凭营收和净利润增长推断现金充裕，并指出需要核验的报表项。",
          outputForm: "explain",
          representation: "summary",
          operation: "explain profit vs cash flow limits",
          criteria: [
            { id: "p1", description: "区分收入与净利润", critical: true },
            { id: "p2", description: "区分利润与现金流", critical: true },
          ],
          reference:
            "收入需扣除成本费用才是净利润；净利润受赊销和应计影响不等同经营现金流入，需核查现金流量表与应收账款。",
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
        ? "直觉上看总利润从 100 万涨到 140 万很亮眼，但年中新发了 10 股后，分蛋糕的【普通股股数】也变大了。总利润涨 40%，摊到老股东每一股上的【每股收益（EPS）】反而被明显稀释。"
        : "抓得很准——总利润涨了 40%，但年中多发了 10 股，蛋糕变大同时分蛋糕的人更多了。算老股东每一股摊到的盈利时，必须按期间【加权平均股数】去平摊，而不是只盯着总利润。";
    return {
      sourceIds: ["P-EPS"],
      guide: {
        insight: "总利润涨不等于每股多赚，EPS 也不等于分红。",
        explanation: "每股收益以归属普通股损益为分子、期间加权平均普通股股数为分母。",
        example: "总利润从 100 万增至 140 万，若加权股数从 10 股增至 15 股，每股收益反而下降。",
        story: {
          analogyTitle: "蛋糕变大了，但分蛋糕的份数涨得更快",
          analogyBody,
          analogyHighlights: [
            { label: "公司总利润", value: "100 万 → 140 万", tone: "positive" },
            { label: "年中加权股数", value: "10 股 → 15 股", tone: "neutral" },
            { label: "每股收益 EPS", value: "10 万 → 9.33 万", tone: "negative" },
          ],
          mechanismTitle: "拆清 EPS 的分子、分母与分红边界",
          mechanismSummary:
            "按国际会计准则 IAS 33，看懂【每股收益（EPS）】必须盯紧三个容易混的口径。",
          mechanismPoints: [
            "【分子】是归属于母公司【普通股持有人】的净利润，不是总营收，也不是归属于所有股东的合并利润。",
            "【分母】是报告期内的【加权平均普通股股数】——年中增发或回购会按时间加权，不能偷懒直接拿期末股数除。",
            "【EPS ≠ 股息分红】：EPS 只是会计上算出来「每股赚了多少」，公司完全可以把利润留着扩产而不发一分钱现金股息。",
          ],
          contrastRows: [
            {
              label: "盈利规模",
              surface: "只看【总净利润】创历史新高",
              reality: "必须除以【加权平均普通股股数】看每股摊薄",
            },
            {
              label: "股数口径",
              surface: "随手拿年底【期末总股数】直接算",
              reality: "年中增发/回购必须按存续时间【加权平均】",
            },
            {
              label: "股东到手",
              surface: "把【每股收益】当成发到手的现金分红",
              reality: "EPS 是账面每股盈利，实际到手看【派息方案】",
            },
          ],
          keyRule: "【总利润】看公司整体块头，【同口径 EPS】才看你手里那一股到底有没有变厚。",
          caseWalkthrough: {
            title: "真实场景解剖：为什么利润翻倍的并购，老股东反而吃亏？",
            context: "市场上常见「定增收购」让年报总利润暴涨，但老股民收益没涨反跌的三步路径：",
            steps: [
              {
                tag: "① 宣布利好",
                headline: "增发新股收购一家赚钱子公司",
                detail: "并表后公司【合并总净利润】同比大涨 50%，新闻标题一片欢呼。",
              },
              {
                tag: "② 分母膨胀",
                headline: "新发普通股让加权平均股数暴增 70%",
                detail: "虽然盈利总额大了，但【加权平均普通股股数】扩张速度超过了利润增速。",
              },
              {
                tag: "③ 摊薄显形",
                headline: "每股收益（EPS）不升反降，且未增加派息",
                detail: "老股东每一股对应的盈利份额被稀释，若公司把利润继续留存，现金分红也未必提高。",
              },
            ],
            verdict: "看公司赚钱能力变化，必须核对【同口径加权 EPS】和【股本变动说明】，别只看总利润标题。",
          },
          checks: [
            {
              id: "chk-eps-dilution",
              scenario:
                "某公司今年归母普通股净利润增长 20%，但年初刚定向增发使【加权平均普通股股数】增加了 30%。",
              prompt: "这组数据下，哪条结论准确？",
              optionA: "总利润涨了 20%，老股东每股收益（EPS）必然同步上涨",
              optionB: "股数扩张快于利润增速，【每股收益（EPS）】反而会被摊薄下降",
              recommended: "B",
              feedbackA: "忽略了分母膨胀。增发扩大了总股数，必须用盈利除以加权平均普通股股数来看每股变化。",
              feedbackB: "判断准确。分母增幅超过分子增幅时，即便总利润创新高，每股收益依然下降。",
              takeaway: "看业绩增速别只看【总利润】，一定要核对【加权平均股数】是否摊薄。",
            },
            {
              id: "chk-eps-dividend",
              scenario:
                "社区有人说：「这家公司今年 EPS 是 4 元，买 1000 股年底就能稳稳拿到 4000 元现金分红。」",
              prompt: "这句话的问题出在哪里？",
              optionA: "把【每股收益（EPS）】和实际派发的【现金股息】混为一谈了",
              optionB: "只要 EPS 为正，公司必须把全部 EPS 以现金发给股东",
              recommended: "A",
              feedbackA: "抓得准。EPS 是每股归属盈利，公司可以留存再投资、还债或仅拿一部分做派息，不等同到手现金。",
              feedbackB: "不对。公司是否分红、分多少比例由董事会和股东会决议，与 EPS 数值并不划等号。",
              takeaway: "【EPS】是账面每股盈利，到手现金要看公告的【实际派息率】。",
            },
          ],
          lens: {
            title: "每股口径防摊薄透镜",
            corePrinciple: "【EPS】衡量普通股每股归属盈利，受【加权股数】影响，且不等同【现金分红】。",
            trap: "只看总利润创新高就以为每股更赚钱，或把 EPS 直接当成年度分红。",
            truth: "增发会摊薄加权平均股数，而盈利留存与现金派息是两件独立决策。",
            checkpoints: [
              "核对分子是否归属【母公司普通股持有人】",
              "核对分母是否采用【期间加权平均股数】而非期末股数",
              "区分【每股收益 EPS】与实际公告的【现金股息】",
            ],
          },
        },
        practice: {
          title: "识别每股收益口径与摊薄",
          context: "某企业总利润增长 25%，同期因增发导致普通股股数增加。",
          material: "说明性案例：仅给出总利润增长与增发事实，未披露加权股数和分红方案。",
          question: "解释为何总利润增长不能直接说明每股收益提高或分红增加，并指出应核查哪些披露项。",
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
        ? "看到「5 年回本」觉得捡了便宜，是最容易踩中的直觉坑。市盈率拿的是【过去一年的盈利】做分母——如果门口写字楼搬走后明年利润腰斩，现在的 5 倍会瞬间变成 15 倍甚至亏损，这就是【低估值陷阱】。"
        : "直觉非常老道！市盈率（P/E）本质是拿当前价格除以某一口径的盈利。一旦【盈利持续性】崩塌，昨天看起来只有 5 倍的「超便宜资产」，明天可能根本赚不出分母里的钱。";
    return {
      sourceIds: ["P-PE", "P-EPS", "P-LIMIT"],
      guide: {
        insight: "市盈率必须同口径正盈利比较，低倍数不等于真便宜。",
        explanation: "P/E 等于股价除以同口径正 EPS；基本面恶化会让低 P/E 变成价值陷阱。",
        example: "去年利润 20 万卖 100 万（5 倍 P/E），若客流腰斩明年只剩 4 万利润，实际倍数飙至 25 倍。",
        story: {
          analogyTitle: "「5 年回本」成立的前提：明年还能赚到去年的钱",
          analogyBody,
          analogyHighlights: [
            { label: "静态回本倍数", value: "P/E = 5 倍", tone: "positive" },
            { label: "关键前提变化", value: "核心客流下月搬迁", tone: "negative" },
            { label: "真实估值风险", value: "低倍数 = 价值陷阱", tone: "negative" },
          ],
          mechanismTitle: "拆穿市盈率（P/E）的公式前提与两大死穴",
          mechanismSummary:
            "按 SEC 投资基础定义，【市盈率 = 当前股价 ÷ 每股收益（EPS）】，但它只在特定前提下有效。",
          mechanismPoints: [
            "【口径必须统一】：历史滚动 EPS（TTM）和券商预测 EPS 不能混着比；不同币种、不同报告期也不能硬比。",
            "【正盈利前提】：当企业亏损（EPS ≤ 0）或盈利接近 0 时，普通正盈利倍数彻底失灵，无法据此排便宜程度。",
            "【低 P/E ≠ 真低估】：FINRA 投资者教育特别提醒——低市盈率常常反映市场已经提前察觉【基本面恶化】，只是还没完全体现在旧财报里。",
          ],
          contrastRows: [
            {
              label: "数字高低",
              surface: "【市盈率越低】越安全、越值得抄底",
              reality: "低倍数可能是【盈利下滑前兆】（价值陷阱）",
            },
            {
              label: "横向对比",
              surface: "把 A 公司的历史 PE 和 B 公司的预测 PE 直接比",
              reality: "必须保证【期间、币种、正 EPS 口径】完全一致",
            },
            {
              label: "亏损/周期股",
              surface: "强行按市盈率从低到高给所有公司排序",
              reality: "EPS 为负或周期顶峰时，【静态 P/E 会反向误导】",
            },
          ],
          keyRule: "【市盈率】是用来提问题的起点，绝不是看到数字低就直接下结论的买卖按钮。",
          caseWalkthrough: {
            title: "真实场景解剖：周期龙头「7 倍市盈率 + 高股息」为何套住抄底人？",
            context: "为什么很多人在行业最风光的时候，被极低的市盈率吸引进去却长期亏损：",
            steps: [
              {
                tag: "① 周期顶峰",
                headline: "产品涨价带来罕见暴利，EPS 冲上历史最高点",
                detail: "过去 12 个月盈利奇高，市场却担心明年供过于求，提前压低了股价。",
              },
              {
                tag: "② 纸面低估",
                headline: "股价跌 + 历史 EPS 奇高 → 算出「超低 7 倍 P/E」",
                detail: "静态看【低市盈率】加上去年的高分红，看上去像稳赚不赔的便宜货。",
              },
              {
                tag: "③ 盈利滑坡",
                headline: "次年行业降价，利润跌去 70%，分红同步缩水",
                detail: "一旦【基本面持续性】破裂，分母 EPS 暴跌，原来的 7 倍瞬间变成 20 多倍，低估值幻想破灭。",
              },
            ],
            verdict: "看到超低 P/E，第一反应不是抄底，而是核查【EPS 口径】与【未来盈利能不能持续】。",
          },
          checks: [
            {
              id: "chk-pe-trap",
              scenario:
                "有人发帖：「甲公司当前静态 P/E 只有 6 倍，乙公司 18 倍，所以甲公司一定比乙公司更便宜、更稳妥。」",
              prompt: "这段论证最大的漏洞在哪里？",
              optionA: "忽略了【EPS 口径一致性】和甲公司【基本面/盈利持续性】可能恶化的风险",
              optionB: "没有漏洞，6 倍回本天生比 18 倍安全三倍",
              recommended: "A",
              feedbackA: "抓准了。如果甲公司处于盈利下行拐点、或者两家用的不是同期间正 EPS 口径，6 倍可能反而是价值陷阱。",
              feedbackB: "这是典型的静态倍数误区。低 P/E 往往包含市场对未来盈利下滑的折价，不能直接等同低估或安全。",
              takeaway: "【低市盈率】≠ 低估，必须交叉核验【盈利持续性】与【比较口径】。",
            },
            {
              id: "chk-pe-neg",
              scenario:
                "分析两家公司时，A 公司刚经历一次性亏损（当前 EPS = -0.5 元），B 公司稳健盈利（EPS = 2 元）。",
              prompt: "此时能用普通市盈率给 A 和 B 排便宜程度吗？",
              optionA: "可以，A 的市盈率是负数，比正数更小所以更便宜",
              optionB: "不能，【零或负 EPS】不满足普通正盈利市盈率比较前提，需换其他依据核验",
              recommended: "B",
              feedbackA: "负市盈率代表公司在亏钱，绝不意味着「比正数更便宜」。机械排序会得出荒谬结论。",
              feedbackB: "准确。普通市盈率只适用于同口径且为正的 EPS，亏损企业必须诚实承认该指标失灵并转向基本面核验。",
              takeaway: "【零或负 EPS】直接突破 P/E 适用边界，禁止强行排大小。",
            },
          ],
          lens: {
            title: "低估值排雷透镜",
            corePrinciple: "【市盈率】只在同口径正 EPS 下可比；【低倍数】必须核验【盈利持续性】。",
            trap: "把个位数市盈率直接当成安全垫或稳赚不赔的抄底信号。",
            truth: "市场给低倍数往往是因为基本面正在恶化，旧盈利无法外推到未来。",
            checkpoints: [
              "先查分子股价与分母【同口径正 EPS】是否一致（TTM vs 预测）",
              "遇到【低 P/E】，反问盈利有没有周期见顶或基本面恶化",
              "把倍数当作【核验起点】，绝不直接当成买卖结论",
            ],
          },
        },
        practice: {
          title: "识别低市盈率比较前提与局限",
          context: "某讨论直接按两家公司 6 倍与 18 倍市盈率判断前者更值得买。",
          material: "说明性案例：仅给出两个静态倍数，未说明 EPS 期间口径、正负盈利状态及行业前景。",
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
        ? "很多人买股票第一眼也会觉得 12 元比 25 元便宜——但算整张披萨：A 店 10 块 × 12 元 = 【120 元】，B 店 4 块 × 25 元 = 【100 元】。单块便宜的 A 反而整张更贵！"
        : "一眼看穿了本质！单块价格只代表「切出来的一份」，不乘上【总份数（总股本）】，根本没法比较两家公司整体谁贵谁便宜。";
    return {
      sourceIds: ["P-OWN", "P-EPS"],
      guide: {
        insight: "单股价格不代表公司整体大小，必须结合总股本看所有权份额。",
        explanation: "股票代表公司所有权份额，比较整体价值需用每股价格结合总股数。",
        example: "A 公司 12 元×10 股=120 元，B 公司 25 元×4 股=100 元，股价低的反而总市值更高。",
        story: {
          analogyTitle: "同样一张披萨，切 10 块还是切 4 块决定了单价",
          analogyBody,
          analogyHighlights: [
            { label: "A 店（12元 × 10块）", value: "整张 120 元", tone: "neutral" },
            { label: "B 店（25元 × 4块）", value: "整张 100 元", tone: "positive" },
            { label: "核心结论", value: "低单价 ≠ 整体便宜", tone: "negative" },
          ],
          mechanismTitle: "分清「单股交易价」与「企业所有权份额」",
          mechanismSummary:
            "股票本质上是公司【所有权的一份】，拆股或股本规模不同，会让两家公司的每股价格完全不可直接横向比大小。",
          mechanismPoints: [
            "【每股价格】只是公司整体切成 N 份后其中 1 份的交易价，不代表公司整家值多少钱。",
            "【整体规模 = 每股价格 × 总股本】：总股本大的巨头（比如几百亿股）股价可能只有几块钱，但整体市值远超百元高价小公司。",
            "【股价 ≠ 分红或盈利】：股价高低既不说明公司赚了多少，也不代表股东已经分到了多少现金。",
          ],
          contrastRows: [
            {
              label: "价格感知",
              surface: "5 元一股的股票比 100 元一股的更便宜",
              reality: "必须乘以【总股本】看整体市值与每股盈利",
            },
            {
              label: "拆股变化",
              surface: "1 股拆成 2 股、股价减半，觉得公司贬值了",
              reality: "只是把披萨多切一刀，【整体所有权比例】没变",
            },
          ],
          keyRule: "脱离【总股本】单独比较每股价格高低，就像不问切了几块只比一块披萨贵贱。",
          caseWalkthrough: {
            title: "真实场景解剖：为什么市值万亿的巨头股价才几块钱？",
            context: "知乎上常有人问「为什么市值更高的公司反而股价更低」，核心就是三步：",
            steps: [
              {
                tag: "① 股本基数",
                headline: "大型公司发行了数百亿股普通股",
                detail: "同样的【整体价值】被切成了极多份，摊到每一股的交易价格自然偏低。",
              },
              {
                tag: "② 小盘高价",
                headline: "另一家小公司只发了 1 亿股",
                detail: "即便整体市值只有巨头的零头，每股标价也可能高达上百元。",
              },
              {
                tag: "③ 正确比较",
                headline: "按「每股口径」或「整体市值」对齐再看",
                detail: "比公司大小看【整体市值】，比每一股值不值则要把股价和【每股盈利】配对看。",
              },
            ],
            verdict: "记住【股价 × 股数 = 整体市值】，就再也不会被「低价股便宜」误导。",
          },
          checks: [
            {
              id: "chk-own-price",
              scenario: "甲公司股价 8 元、总股本 100 亿股；乙公司股价 50 元、总股本 5 亿股。",
              prompt: "关于两家公司的整体规模，哪条判断正确？",
              optionA: "乙公司股价高得多，所以乙公司整体价值更大",
              optionB: "甲公司【整体市值】（800 亿）远高于乙公司（250 亿），不能单看股价",
              recommended: "B",
              feedbackA: "漏掉了总股本。每股价格只看一份，乘以总股本才知道整体体量。",
              feedbackB: "判断准确。结合总股本才能把单股价格还原成公司整体规模。",
              takeaway: "比较两家公司大小，永远看【每股价格 × 总股本】。",
            },
            {
              id: "chk-own-missing",
              scenario: "朋友只告诉你「A 股 15 元，B 股 60 元」，没给股本也没有盈利数据。",
              prompt: "此时能判断哪家公司更划算吗？",
              optionA: "信息不足，缺少【总股本】和【盈利口径】时无法比较整体贵贱",
              optionB: "15 元明显更便宜，上涨空间更大",
              recommended: "A",
              feedbackA: "非常稳健。没有总股本和盈利数据，单独两个股价数字不构成比较依据。",
              feedbackB: "单价低不代表估值低或空间大，缺失股本和盈利数据时不能下结论。",
              takeaway: "只给单股价、不给【股本与盈利】时，诚实判断资料不足。",
            },
          ],
          lens: {
            title: "股权份数与单价透镜",
            corePrinciple: "股票代表企业【所有权份额】，单股价格脱离【总股本】无法比较整体贵贱。",
            trap: "看到几块钱的低价股就觉得公司便宜、空间大。",
            truth: "公司整体价值取决于「单价 × 总份数」，单股价本身不含估值信息。",
            checkpoints: [
              "先问【总股本】是多少，把单股价格还原成整体规模",
              "不把单股价格当成企业整体价值或已分配利润",
            ],
          },
        },
        practice: {
          title: "区分单股价格与整体所有权",
          context: "两家公司分别报出 12 元与 40 元的每股价格。",
          material: "说明性案例：仅给出每股价格，未说明总股本。",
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

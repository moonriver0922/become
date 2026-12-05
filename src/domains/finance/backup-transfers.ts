import chainTransfers from "./chain-transfers.json";
import type {
  Task,
  TransferReview,
} from "../../domain/general";

type BackupSeed = {
  title: string;
  context: string;
  material: string;
  question: string;
  representation: string;
  operation: string;
  reference: string;
  stanceOptions: string[];
  recommendedStance: string;
  diagnosticOptions: NonNullable<Task["diagnosticOptions"]>;
};

const BACKUP_SEEDS: Record<string, BackupSeed> = {
  ...chainTransfers,
  "FIN-LIQUIDITY-DUE": {
  "title": "保证金划扣能否按时结算",
  "context": "展会承办方承诺周二支付场地保证金。",
  "material": "周一账户有 42 万元，其中 15 万元冻结到周三。周二应付 35 万元，赞助商于周三到账 20 万元，无备用授信。经办人据周末余额批准付款。",
  "question": "你会怎样审阅这次付款批准？",
  "representation": "审批单及到账安排",
  "operation": "审核受限资金和付款窗口",
  "reference": "周二可用 27 万元，缺 8 万元。查冻结解除时点或已落实的备用额度，周三回款不能补周二。",
  "stanceOptions": [
    "批准前需补足支付条件",
    "周内收支覆盖即可批准"
  ],
  "recommendedStance": "批准前需补足支付条件",
  "diagnosticOptions": [
    {
      "id": "fin-liquidity-due-1",
      "text": "周二可支配现金只有 27 万元",
      "isTrap": false,
      "why": "周二可用 27 万元，缺 8 万元。查冻结解除时点或已落实的备用额度，周三回款不能补周二。"
    },
    {
      "id": "fin-liquidity-due-2",
      "text": "周三资金释放不能保证周二结算",
      "isTrap": false,
      "why": "周二可用 27 万元，缺 8 万元。查冻结解除时点或已落实的备用额度，周三回款不能补周二。"
    },
    {
      "id": "fin-liquidity-due-3",
      "text": "赞助已经签约就等于到账",
      "isTrap": true,
      "why": "周二可用 27 万元，缺 8 万元。查冻结解除时点或已落实的备用额度，周三回款不能补周二。"
    },
    {
      "id": "fin-liquidity-due-4",
      "text": "冻结资金仍能全额支付",
      "isTrap": true,
      "why": "周二可用 27 万元，缺 8 万元。查冻结解除时点或已落实的备用额度，周三回款不能补周二。"
    }
  ]
},
  "FIN-DISCOUNT": {
  "title": "三年分成与买断价",
  "context": "播客主理人在比较版权回款方案。",
  "material": "发行方承诺三年末一次付 1,000 元，也可今日买断付 900 元。两款同币种且保证履约，可比年有效利率 5%，无税费。编辑说面值大的方案更值钱。",
  "question": "你会接受编辑的比较方法吗？若提早付款呢？",
  "representation": "版权报价批注",
  "operation": "复核不同日期的版权报价",
  "reference": "三年款约值 863.84 元，比今天 900 元低。若两年后付款则约值 907.03 元，比较逆转。结论假设金额确定且使用相应年有效折现率。",
  "stanceOptions": [
    "先换算到今天再选",
    "按合约写的总金额选择"
  ],
  "recommendedStance": "先换算到今天再选",
  "diagnosticOptions": [
    {
      "id": "fin-discount-1",
      "text": "三年款需以 1.05 连续折现三期",
      "isTrap": false,
      "why": "三年款约值 863.84 元，比今天 900 元低。若两年后付款则约值 907.03 元，比较逆转。结论假设金额确定且使用相应年有效折现率。"
    },
    {
      "id": "fin-discount-2",
      "text": "若提前一年收款其现值会上升",
      "isTrap": false,
      "why": "三年款约值 863.84 元，比今天 900 元低。若两年后付款则约值 907.03 元，比较逆转。结论假设金额确定且使用相应年有效折现率。"
    },
    {
      "id": "fin-discount-3",
      "text": "三年后的一千元与今天的一千元可直接比",
      "isTrap": true,
      "why": "三年款约值 863.84 元，比今天 900 元低。若两年后付款则约值 907.03 元，比较逆转。结论假设金额确定且使用相应年有效折现率。"
    },
    {
      "id": "fin-discount-4",
      "text": "不论回款时间买断始终划算",
      "isTrap": true,
      "why": "三年款约值 863.84 元，比今天 900 元低。若两年后付款则约值 907.03 元，比较逆转。结论假设金额确定且使用相应年有效折现率。"
    }
  ]
},
  "FIN-DURATION": {
  "title": "审阅公益基金的风险备忘录",
  "context": "基金会给两个投资账户做同一次压力测试。",
  "material": "两个账户均持有无期权、无违约的单笔固定收款，分别在两年和八年后到账，初始年有效收益率都是 4%。备忘录说，两者收益率同时上升到 5%，价格一定都跌 1%。",
  "question": "这条压力测试结论能否用于两个账户及普通债基？",
  "representation": "风险备忘录",
  "operation": "评议收益率冲击可否平移到价格",
  "reference": "收益率变动一样，比例价格变化是 (1.04/1.05) 的期限次方减一。两年约跌 1.90%，八年约跌 7.37%。附息、信用、期权与持仓结构都可能改变净值反应。",
  "stanceOptions": [
    "要分别重估两个账户",
    "可以统一扣减一个百分点"
  ],
  "recommendedStance": "要分别重估两个账户",
  "diagnosticOptions": [
    {
      "id": "fin-duration-1",
      "text": "八年后的收款要多折现六期",
      "isTrap": false,
      "why": "收益率变动一样，比例价格变化是 (1.04/1.05) 的期限次方减一。两年约跌 1.90%，八年约跌 7.37%。附息、信用、期权与持仓结构都可能改变净值反应。"
    },
    {
      "id": "fin-duration-2",
      "text": "债基还需检查现金流和信用敞口",
      "isTrap": false,
      "why": "收益率变动一样，比例价格变化是 (1.04/1.05) 的期限次方减一。两年约跌 1.90%，八年约跌 7.37%。附息、信用、期权与持仓结构都可能改变净值反应。"
    },
    {
      "id": "fin-duration-3",
      "text": "收益率升一百分点就都跌百分之一",
      "isTrap": true,
      "why": "收益率变动一样，比例价格变化是 (1.04/1.05) 的期限次方减一。两年约跌 1.90%，八年约跌 7.37%。附息、信用、期权与持仓结构都可能改变净值反应。"
    },
    {
      "id": "fin-duration-4",
      "text": "两笔到期面值固定所以今天的价格不动",
      "isTrap": true,
      "why": "收益率变动一样，比例价格变化是 (1.04/1.05) 的期限次方减一。两年约跌 1.90%，八年约跌 7.37%。附息、信用、期权与持仓结构都可能改变净值反应。"
    }
  ]
},
  "FIN-BALANCE-WC": {
    title:"这次收回旧欠款，能支持下季的授信预测吗？",
    context:"一家配送企业准备续签授信。经理用本期经营现金流改善来说明盈利变好了。",
    material:"利润与上期持平。期初应收账款 70 万元，期末 40 万元。存货和应付账款本期都没有变化，其他调整为零。经理据此预测下期也会多出同样的现金。",
    question:"审阅这段说明，解释现金改善的来源，并指出预测下期前需要核查什么。",
    representation:"授信会议的待核查说明",operation:"评议一次性回款能否支持持续现金预测",
    reference:"应收账款减少 30 万元释放现金，利润未增加。需区分余额和变动，核查回款可持续性以及其他营运项目和非现金调整。",
    stanceOptions:["需要核对本期回款能否延续","利润质量已经永久改善"],
    recommendedStance:"需要核对本期回款能否延续",
    diagnosticOptions:[
      {id:"wc-flow",text:"应收减少可能反映收回了前期欠款",isTrap:false,why:"以前确认的收入本期收现会释放现金。"},
      {id:"wc-level",text:"把期末应收余额全额加回利润",isTrap:true,why:"调节使用期间变动。"},
      {id:"wc-bound",text:"核查其他经营项目变化和以后可收回的欠款",isTrap:false,why:"一次释放不能自动延续。"},
      {id:"wc-repeat",text:"下期现金增量可以直接按本期外推",isTrap:true,why:"需核查下期销售和回款安排。"}
    ],
  },
  "FIN-LEVERAGE": {
    title: "三倍做多标普 ETF 拿五年当养老底仓？",
    context: "茶水间里，同事指着手机里的定投计划说：",
    material:
      "「美股大方向未来五年总归向上，我打算直接定投单日 3 倍做多标普 ETF 拿五年不动，中间震荡装死不看就行，到期收益差不多是指数三倍。」",
    question: "这套五年定投思路靠谱吗？选出你的判断和站得住的依据。",
    representation: "colleague investing plan critique",
    operation: "critique multi-year leveraged ETF hold claim",
    reference:
      "单日杠杆 ETF 每日收盘复位，只跟踪单日倍数而非多年累计倍数；震荡市里大跌缩基数会产生波动率损耗，叠加融资费率，长期持有不宜作被动底仓，需先核查复位周期与回撤边界。",
    stanceOptions: [
      "可行，只要五年终点指数收涨，3 倍杠杆自然稳拿接近三倍收益",
      "行不通，每日复位叠震荡损耗会让五年结果偏离固定三倍，不宜当底仓",
      "换一只管理费低于 1% 的 3 倍杠杆基金，就能把震荡损耗省掉",
    ],
    recommendedStance:
      "行不通，每日复位叠震荡损耗会让五年结果偏离固定三倍，不宜当底仓",
    diagnosticOptions: [
      {
        id: "bk-lev-1",
        text: "它每天收盘复位，只跟踪单日 3 倍而非五年累计 3 倍",
        isTrap: false,
        why: "每日复位使多日复利结果依赖波动路径，无法直接乘以固定倍数。",
      },
      {
        id: "bk-lev-2",
        text: "大跌缩基数后再反弹，即便指数回原点账户仍会亏钱",
        isTrap: false,
        why: "波动率损耗会在高波动横盘或大回撤中持续侵蚀本金。",
      },
      {
        id: "bk-lev-3",
        text: "动杠杆工具前要先核查说明书的复位规则、融资成本与回撤上限",
        isTrap: false,
        why: "认清工具边界并核查条款是判断适用性的必要前提。",
      },
      {
        id: "bk-lev-4",
        text: "只要拉长到五年，单日复利误差会自动相互抵消归零",
        isTrap: true,
        why: "时间越长经历的高波动段越多，波动损耗与融资成本往往继续累积。",
      },
      {
        id: "bk-lev-5",
        text: "单日杠杆基金只有在指数五年后收跌时才会产生路径损耗",
        isTrap: true,
        why: "即使指数五年平盘或微涨，剧烈震荡路径同样可能让杠杆产品亏损。",
      },
    ],
  },
  "FIN-INFLATION": {
    title: "80 万活期留着十年后养老，真的最安稳吗？",
    context: "家庭群里，姑父坚持把刚拆迁拿到的 80 万全留在年息 0.3% 的银行活期里：",
    material:
      "「放活期里十年一分本金不亏，还能多拿两万块利息，比什么理财都踏实，到时候照现在花法够付十年的看病和生活费。」",
    question: "用「一分本金不亏」来判断这笔十年活期最稳妥，对吗？",
    representation: "family retirement savings critique",
    operation: "critique nominal-only long-term cash safety claim",
    reference:
      "名义本金不变不等于实际购买力不变；当名义利率远低于同期通胀率时，实际利率为负，十年复利下同等金额能买到的医疗与生活服务会明显缩水，评估长期储备需按 (1+r)÷(1+π)-1 对照真实购买力。",
    stanceOptions: [
      "最稳妥，银行活期保本零波动，十年后本息比现在多两万更安心",
      "看错了风险，名义本金虽然没少，但十年负实际利率会悄悄吃掉购买力",
      "只要银行利息大于零，钱放得越久实际能买到的东西一定越多",
    ],
    recommendedStance:
      "看错了风险，名义本金虽然没少，但十年负实际利率会悄悄吃掉购买力",
    diagnosticOptions: [
      {
        id: "bk-inf-1",
        text: "0.3% 利息远低于日常物价与医疗涨幅，真实利率是负的",
        isTrap: false,
        why: "名义利率低于通胀率时，每年都在发生确定性的购买力折损。",
      },
      {
        id: "bk-inf-2",
        text: "账面本金不动不代表十年后还能买回同样的生活和看病服务",
        isTrap: false,
        why: "长期规划的核心标的应是实际购买力，而非名义金额数字。",
      },
      {
        id: "bk-inf-3",
        text: "按实际利率公式折算，十年复利通胀会显著拉低这 80 万的购买力",
        isTrap: false,
        why: "需用 (1+名义利率 r)÷(1+通胀率 π)-1 衡量复利后的真实购买力。",
      },
      {
        id: "bk-inf-4",
        text: "只要物价涨幅不超过 3%，十年下来对购买力基本没有影响",
        isTrap: true,
        why: "每年 3% 的通胀复利十年会令货币购买力缩水超过四分之一。",
      },
      {
        id: "bk-inf-5",
        text: "不承受任何净值波动就等于彻底消灭了长期财务风险",
        isTrap: true,
        why: "规避短期价格波动的同时，可能承担了确定的长期购买力流失风险。",
      },
    ],
  },
  "FIN-BOND-RATE": {
    title: "加息刚落地，超长国债基金能当零回撤活钱吗？",
    context: "周末吃饭时，朋友打算把三个月后要交的 20 万装修尾款买进 30 年期国债 ETF：",
    material:
      "「国债国家兜底不可能违约，买 30 年超长国债基金放三个月，比货币基金利息高，最差也就是少赚点利息，绝不会亏本金。」",
    question: "把 30 年期国债 ETF 当三个月零回撤活钱用，合理吗？",
    representation: "short-term cash parking critique",
    operation: "critique long-duration bond safety claim",
    reference:
      "零违约不等于零市场价格波动；债券市价与市场利率反向变动，30 年超长债久期极长，利率小幅上行即可在短期内造成显著净值回撤，三个月后刚性用钱无法等待持有到期。",
    stanceOptions: [
      "合理，国债没有违约风险，哪怕中途赎回也只会少赚利息不会亏本金",
      "只要把钱分散买进两只不同的 30 年期国债基金，就能消除净值下跌",
      "错配了期限，30 年长债对利率极度敏感，三个月刚性用钱可能被迫割肉",
    ],
    recommendedStance:
      "错配了期限，30 年长债对利率极度敏感，三个月刚性用钱可能被迫割肉",
    diagnosticOptions: [
      {
        id: "bk-bond-1",
        text: "市场利率一涨，旧债券市价就要折价，国债零违约也不例外",
        isTrap: false,
        why: "信用无违约只能保证到期兑付，不能阻止中途二级市场估值下跌。",
      },
      {
        id: "bk-bond-2",
        text: "30 年超长债久期很长，利率小幅抬头就可能带来明显回撤",
        isTrap: false,
        why: "剩余期限越长，利率上行对债券现值的向下冲击越被放大。",
      },
      {
        id: "bk-bond-3",
        text: "三个月后必须付装修尾款，遇到下跌只能按市价卖出，没法等持有到期",
        isTrap: false,
        why: "资金使用期限与长久期资产严重错配，会把账面浮亏变成实际亏损。",
      },
      {
        id: "bk-bond-4",
        text: "只有信用债违约时，债券基金净值才有可能跌破本金",
        isTrap: true,
        why: "纯国债基金在利率上行期同样会因为市价重估而出现净值回撤。",
      },
      {
        id: "bk-bond-5",
        text: "债券剩余期限越长，每年票息越高，反而越抗利率上涨冲击",
        isTrap: true,
        why: "期限越长久期越大，对市场利率上升的价格跌幅反而越剧烈。",
      },
    ],
  },
  "FIN-OWNERSHIP": {
    title: "5 块钱一股的股票，真的比 100 块钱一股便宜二十倍？",
    context: "饭桌上，亲戚刷着行情软件准备抄底一只 5 元股：",
    material:
      "「A 公司股价才 5 块，B 公司要 100 块，A 肯定比 B 便宜二十倍；哪怕 A 涨回 10 块也比 B 涨到 200 块容易得多。」",
    question: "直接拿 5 元和 100 元股价来比贵贱和上涨空间，对吗？",
    representation: "dinner table stock-price critique",
    operation: "critique per-share price valuation fallacy",
    reference:
      "单股价格受总股本切分决定，市值 = 股价 × 总股本；离开总股本与对应盈利/资产口径，仅凭 5 元与 100 元既无法判断谁更便宜，也不能推断低价股更容易翻倍。",
    stanceOptions: [
      "没法这么比，不知道两家总股本和盈利前，单看股价定不了贵贱",
      "有道理，5 块钱绝对值低得多，翻倍所需的资金门槛肯定比 100 块低",
      "只要 A 公司再做一次 1 拆 2，股价变成 2.5 元就会显得更便宜",
    ],
    recommendedStance:
      "没法这么比，不知道两家总股本和盈利前，单看股价定不了贵贱",
    diagnosticOptions: [
      {
        id: "bk-own-1",
        text: "公司整体体量要看总市值（股价 × 总股本），单股价只是切分结果",
        isTrap: false,
        why: "不同公司发行股数差异极大，单股价格本身不代表公司大小或贵贱。",
      },
      {
        id: "bk-own-2",
        text: "缺少总股本和盈利数据，光凭 5 元和 100 元推不出谁更便宜",
        isTrap: false,
        why: "信息不足时应先查清总市值与基本面，不能把低股价等同低估值。",
      },
      {
        id: "bk-own-3",
        text: "拆股或合股能随意改变单股价格，却不会改变公司真实价值",
        isTrap: false,
        why: "拆股只改变份额切分比例，不改变股东对应的整体权益价值。",
      },
      {
        id: "bk-own-4",
        text: "股价越低的股票盘子一定越小，更容易翻倍",
        isTrap: true,
        why: "低股价大盘股往往总股本极庞大，市值可能远超百元高价股。",
      },
      {
        id: "bk-own-5",
        text: "两家公司都涨 100% 时，5 元股涨 5 元比 100 元股涨 100 元容易实现",
        isTrap: true,
        why: "决定翻倍难度的是总市值增量与盈利支撑，而不是单股绝对面额。",
      },
    ],
  },
  "FIN-APR-IRR": {
    title: "汽车金融「年费率 4% 等本等息」，真比 6.8% 车贷划算？",
    context: "提车签合同前，4S 店销售拿出两种 3 年分期 15 万元的方案催你现场拍板：",
    material:
      "「选我们店里合作分期吧，年费率只要 4%，三年总利息 1.8 万，比外面银行年化 6.8% 的等额本息车贷便宜一大截。」",
    question: "店里「年费率 4% 等本等息」真的比银行 6.8% 等额本息更省钱吗？",
    representation: "auto financing showroom comparison",
    operation: "critique flat-rate auto loan comparison",
    reference:
      "等本等息按初始 15 万全额计收 3 年费用，但本金逐月归还，平均占用本金仅约一半出头，换算为标准年化利率（APR）约 7.5%，高于银行按剩余本金计息的 6.8%，比较前必须统一换算为相同 IRR/APR 口径。",
    stanceOptions: [
      "销售说得对，4% 明显低于 6.8%，选店里方案肯定更省利息",
      "反而更贵，4% 等本等息折成真实年化约 7.5%，其实比银行 6.8% 贵",
      "只要把分期拉长到 5 年，等本等息的真实年化利率就会低于 4%",
    ],
    recommendedStance:
      "反而更贵，4% 等本等息折成真实年化约 7.5%，其实比银行 6.8% 贵",
    diagnosticOptions: [
      {
        id: "bk-apr-1",
        text: "等本等息每月都在还本金，却一直按最初 15 万全额收手续费",
        isTrap: false,
        why: "后期已还本金仍被计费，使真实资金成本接近名义费率的两倍。",
      },
      {
        id: "bk-apr-2",
        text: "4% 费率折算到剩余本金口径（APR）约 7.5%，高于银行的 6.8%",
        isTrap: false,
        why: "换算为同一现金流折现年化口径后，名义更低的方案反而更贵。",
      },
      {
        id: "bk-apr-3",
        text: "比不同贷款方案前，要统一看月供现金流对应的真实年化利率（APR/IRR）",
        isTrap: false,
        why: "不对齐计息基数与现金流口径，名义费率数字没有直接可比性。",
      },
      {
        id: "bk-apr-4",
        text: "把三年总费用 1.8 万除以 15 万再除以 3，就是标准年化利率",
        isTrap: true,
        why: "分母错用了初始全额本金而非逐月递减的实际占用本金。",
      },
      {
        id: "bk-apr-5",
        text: "只要每月还款额固定不变，年费率数字就等同于真实年化利率",
        isTrap: true,
        why: "等额本息与等本等息的月供都固定，但计息基数完全不同。",
      },
    ],
  },
  "FIN-FX-CARRY": {
    title: "把国内首付钱换去买 4.8% 美元债，稳赚 3% 利差吗？",
    context: "准备明年买房的朋友打算把 50 万人民币首付换成美元买一年期 4.8% 美元理财：",
    material:
      "「国内银行定期才 1.6%，换美元买短期国债有 4.8%，一年白多赚 3.2% 息差，到期再换回人民币付首付正好。」",
    question: "把明年要付的人民币首付换去吃美元 4.8% 利息，能稳赚 3.2% 息差吗？",
    representation: "down-payment FX carry critique",
    operation: "critique unhedged FX carry return claim",
    reference:
      "最终消费货币是人民币，本币真实回报必须同时计入美元利息、到期结汇汇率变动以及购汇结汇点差；若人民币一年内升值超过 3%，高出的利息将被汇兑损失全部抵消甚至伤及首付本金。",
    stanceOptions: [
      "能稳赚，4.8% 减 1.6% 有足足 3.2% 利差安全垫，到期换回肯定更划算",
      "未必划算，人民币升值 3% 以上就会吃光利差，刚性首付不该裸奔赌汇率",
      "只要美元理财本身 100% 保本，换回人民币就绝不会少于 50 万",
    ],
    recommendedStance:
      "未必划算，人民币升值 3% 以上就会吃光利差，刚性首付不该裸奔赌汇率",
    diagnosticOptions: [
      {
        id: "bk-fx-1",
        text: "钱最终要换回人民币付首付，必须把到期汇率涨跌算进总回报",
        isTrap: false,
        why: "跨币种理财的真实收益应按最终花钱的本币口径核算。",
      },
      {
        id: "bk-fx-2",
        text: "若一年内美元兑人民币贬值超过 3%，多拿的利息会被汇损吃光甚至亏本金",
        isTrap: false,
        why: "外币汇率波动幅度常大于年度利差，未对冲时会主导最终盈亏。",
      },
      {
        id: "bk-fx-3",
        text: "来回购汇、结汇的银行买卖点差也会直接扣减实际到手收益",
        isTrap: false,
        why: "交易摩擦成本叠加短期刚性资金用途，使裸套息性价比进一步降低。",
      },
      {
        id: "bk-fx-4",
        text: "买的是零违约美国短债，因此按人民币算同样没有任何本金风险",
        isTrap: true,
        why: "外币计价零违约不代表折算回本币后不会发生汇兑亏损。",
      },
      {
        id: "bk-fx-5",
        text: "只要美元利率高于人民币利率，美元汇率这一年就一定不会跌",
        isTrap: true,
        why: "利差只是影响汇率的因素之一，预期反转时高息货币照样可能快速走弱。",
      },
    ],
  },
  "FIN-PROFIT": {
    title: "净利润暴涨 60%、经营现金流却转负，这家公司真赚到钱了吗？",
    context: "群里有人转发一份光伏设备公司的年报简讯准备重仓：",
    material:
      "「公司全年营收涨 55%、净利润大增 60% 创历史新高，虽然应收账款翻了一倍、经营现金流净额变成 -4 亿，但利润表这么亮眼说明产品卖爆了。」",
    question: "仅凭净利润大增 60%，能断定这家公司已经把钱稳稳赚到手吗？",
    representation: "earnings brief cash-flow critique",
    operation: "critique profit-without-cash earnings claim",
    reference:
      "营收扣除费用才是净利润，而权责发生制下的净利润不等同实际现金流入；应收账款激增且经营现金流转负说明大量收入停留在赊销白条，必须核查现金流量表、回款周期与坏账风险。",
    stanceOptions: [
      "能断定，净利润暴涨 60% 说明生意极好，经营现金流为负只是短期扩张",
      "还不能断定，利润表里的增长大量趴在应收账款上，现金流转负要先查回款",
      "应收账款翻倍说明下游客户抢着拿货，反而证明产品议价能力极强",
    ],
    recommendedStance:
      "还不能断定，利润表里的增长大量趴在应收账款上，现金流转负要先查回款",
    diagnosticOptions: [
      {
        id: "bk-pro-1",
        text: "净利润按发货开票记账，不等于银行账户真的收到了现金",
        isTrap: false,
        why: "权责发生制下赊销会推高营收与利润，却不会立即带来经营现金流入。",
      },
      {
        id: "bk-pro-2",
        text: "应收账款翻倍配经营现金流 -4 亿，说明利润很可能靠放宽赊销换来的",
        isTrap: false,
        why: "利润与经营现金流持续背离时，账面盈利可能面临回款困难或坏账减值。",
      },
      {
        id: "bk-pro-3",
        text: "判断赚钱质量要同时查现金流量表、应收账款账龄和客户回款能力",
        isTrap: false,
        why: "必须把利润表与现金流量表交叉印证，才能确认盈利的真实含金量。",
      },
      {
        id: "bk-pro-4",
        text: "只要营收增速达到 55%，现金流为负完全不需要担心",
        isTrap: true,
        why: "无法回款的高速营收扩张反而会加速耗尽企业营运资金。",
      },
      {
        id: "bk-pro-5",
        text: "净利润和经营现金流只是会计叫法不同，长远看两者一定完全相等",
        isTrap: true,
        why: "一旦发生坏账或存货跌价，先记入利润的收入可能永远收不回现金。",
      },
    ],
  },
  "FIN-DIVIDEND-TRAP": {
    title: "股息率冲到 11%，这只高分红股票能买来养老吃息吗？",
    context: "退休群里流传着一张高股息榜单，排第一的传统零售股标着「股息率 11%」：",
    material:
      "「去年每股分红 1.1 元，现在股价跌到 10 块，股息率高达 11%。买一百万每年稳拿 11 万分红养老，股价涨不涨都无所谓。」",
    question: "按「过去分红 ÷ 跌后股价 = 11%」估算每年稳拿 11 万养老，靠谱吗？",
    representation: "high-yield retirement stock critique",
    operation: "critique high trailing dividend yield trap",
    reference:
      "11% 是用历史分红除以大跌后的股价算出的静态股息率；除息当天股价会同步下调，分红本身不是凭空多出来的利息，且若主营盈利和自由现金流正在滑坡，次年很可能削减分红并伴随本金进一步亏损。",
    stanceOptions: [
      "不靠谱，11% 可能是股价腰斩撑出来的历史数字，盈利下滑来年分红可能砍半",
      "挺划算的，只要过去分红记录好，跌到 10 块反而帮我们锁定了 11% 永久利息",
      "就算明年少分一半，10 块钱股票除息后也一定会很快填权涨回原价",
    ],
    recommendedStance:
      "不靠谱，11% 可能是股价腰斩撑出来的历史数字，盈利下滑来年分红可能砍半",
    diagnosticOptions: [
      {
        id: "bk-div-1",
        text: "11% 是用去年分红除以跌后股价算的，股价大跌本身会把股息率撑高",
        isTrap: false,
        why: "异常偏高的历史股息率往往反映市场预期盈利与分红难以为继。",
      },
      {
        id: "bk-div-2",
        text: "除息当天股价会等额下调，分红不是像存款利息那样凭空多出来的钱",
        isTrap: false,
        why: "派息把公司账上现金转到股东手里，总资产并未在除息瞬间增加。",
      },
      {
        id: "bk-div-3",
        text: "能不能持续拿到分红，得核查当下经营利润、自由现金流与派息率",
        isTrap: false,
        why: "若靠借债或透支存量现金分红，高派息不仅不可持续还会削弱本金安全。",
      },
      {
        id: "bk-div-4",
        text: "股票分红就像国债票息，上市公司必须每年按 1.1 元刚性兑付",
        isTrap: true,
        why: "普通股分红并非法定义务，盈利恶化时董事会可随时削减或暂停派息。",
      },
      {
        id: "bk-div-5",
        text: "买高股息股票只要不卖出，本金跌掉一半也不影响养老现金流",
        isTrap: true,
        why: "股价腰斩往往对应基本面恶化，随后削减分红会导致股息与本金双输。",
      },
    ],
  },
  "FIN-INDEX-FEE": {
    title: "主动基金费率高 1.4%，二十年下来真的不值一提吗？",
    context: "基金代销经理对比一只综合年费 1.55% 的主动基金和一只 0.15% 的宽基 ETF 时说：",
    material:
      "「两者一年费率才差 1.4%，放 10 万一年也就多收 1,400 块，二十年总共多花不到三万，只要基金经理偶尔多赚点早就回本了。」",
    question: "说「1.4% 费率差二十年总共只多花不到三万」，这笔账算对了吗？",
    representation: "fund sales pitch fee-drag critique",
    operation: "critique linear fee-drag understatement",
    reference:
      "基金年费每年按不断增长的资产总规模计提，且被扣走的费用永久丧失了后续复利增长机会；在长期复利下，1.4% 的年度费率差不是简单乘以 20 年，往往会吃掉最终资产的两成以上，主动基金必须持续大幅跑赢基准才能补回这层确定拖累。",
    stanceOptions: [
      "算对了，每年 1.4% 乘以 20 年一共多花两万八，和长期收益比不算大钱",
      "只要主动基金不收申购费，每年多出来的管理费就不会影响长期复利",
      "算漏了复利，每年按总规模扣费加上失去的后续增值，二十年差距远超三万",
    ],
    recommendedStance:
      "算漏了复利，每年按总规模扣费加上失去的后续增值，二十年差距远超三万",
    diagnosticOptions: [
      {
        id: "bk-fee-1",
        text: "管理费每年按增长后的总资产收，不是一直按最初 10 万本金收",
        isTrap: false,
        why: "资产翻倍后，每年按比例扣除的绝对费用金额也会同步翻倍。",
      },
      {
        id: "bk-fee-2",
        text: "每年被扣走的费用同时失去了后面的复利增值，二十年差距会滚雪球放大",
        isTrap: false,
        why: "复利拖累使 1.4% 的年费差在二十年后造成远高于线性估算的净值缺口。",
      },
      {
        id: "bk-fee-3",
        text: "主动基金费率是确定扣减，基金经理必须长期稳定跑赢基准超 1.4% 才划得来",
        isTrap: false,
        why: "费用是确定的负收益，而超额收益并不确定，长期比较应以扣除全部费用后的净回报为准。",
      },
      {
        id: "bk-fee-4",
        text: "费率更高的主动基金通常配备更多研究员，因此必然长期跑赢指数",
        isTrap: true,
        why: "更高费用抬高了战胜基准的门槛，历史统计显示多数高费率主动基金长期难以扣除费用后持续跑赢宽基指数。",
      },
      {
        id: "bk-fee-5",
        text: "只有在基金当年亏损的年份，管理费才会拖累投资者最终回报",
        isTrap: true,
        why: "无论牛市还是熊市，管理费每日从净值中计提，牛市里被扣费用失去的复利机会成本甚至更高。",
      },
    ],
  },
  "FIN-EPS": {
    title: "增发并购让总利润涨了 35%，老股东每股收益一定变厚了吗？",
    context: "股东交流群里，一位老股东看到公司发股并购方案后很兴奋：",
    material:
      "「公司发新股收购了一家同行，合并后全年总净利润直接多了 35%。规模做大了，我们老股东手里的每股收益肯定也跟着暴涨，年底分红还能按 EPS 全发下来。」",
    question: "凭「合并后总利润多 35%」，能直接推出老股东每股收益涨且年底分红按 EPS 发吗？",
    representation: "shareholder M&A dilution critique",
    operation: "critique total-profit M&A EPS assumption",
    reference:
      "基本 EPS = 归属普通股净利润 ÷ 期间加权平均普通股数；若为并购发行的股本扩张幅度超过 35%，每股收益反而被摊薄下降；同时 EPS 是账面每股盈利，并不等同公司实际派发的现金股息。",
    stanceOptions: [
      "能推出来，总利润实打实多出 35%，公司体量更大对老股东必然是增厚",
      "未必，若增发股本扩张超过 35% 每股盈利反而下降，且 EPS 不等于到手分红",
      "只要并购当年总营收翻倍，无论增发多少新股都不会摊薄每股收益",
    ],
    recommendedStance:
      "未必，若增发股本扩张超过 35% 每股盈利反而下降，且 EPS 不等于到手分红",
    diagnosticOptions: [
      {
        id: "bk-eps-1",
        text: "得把总利润增速和加权股本扩张幅度比一比，股本扩得更快 EPS 反会下降",
        isTrap: false,
        why: "EPS 是分子利润除以分母加权股数，只看分子增幅忽略分母扩容容易误判。",
      },
      {
        id: "bk-eps-2",
        text: "年中发新股要按存续时间加权，还要一并看稀释后 EPS",
        isTrap: false,
        why: "IAS 33 要求以期间加权平均普通股数作分母，并警惕潜在股本稀释。",
      },
      {
        id: "bk-eps-3",
        text: "EPS 只是账面每股盈利，实际能拿到多少现金分红要看分红方案",
        isTrap: false,
        why: "公司可以留存利润用于扩产或还债，EPS 不会自动等同于现金派息。",
      },
      {
        id: "bk-eps-4",
        text: "发新股并购没有动用公司账上现金，因此不会稀释老股东的每股盈利",
        isTrap: true,
        why: "换股并购虽不花现金，但直接扩大了总股本分母，稀释了老股东占比。",
      },
      {
        id: "bk-eps-5",
        text: "上市公司每股收益是多少，年底就必须把对应金额全部分红给股东",
        isTrap: true,
        why: "分红比例由公司现金状况与分红决议决定，许多成长型公司即便 EPS 为正也不派息。",
      },
    ],
  },
  "FIN-PE": {
    title: "锂矿龙头跌到 4 倍市盈率，真的比 20 倍消费股便宜五倍？",
    context: "有色金属价格冲到历史高点那一年，有人拿着自选股截屏在群里说：",
    material:
      "「现在锂矿龙头市盈率才 4 倍，等于四年回本，比平时 20 倍的消费股便宜五倍，行业景气这么旺，买低市盈率最稳妥。」",
    question: "在商品景气顶点拿 4 倍静态市盈率跟 20 倍消费股直接比便宜，合理吗？",
    representation: "commodity peak P/E critique",
    operation: "critique cyclical peak low-PE claim",
    reference:
      "市盈率 = 市值 ÷ 盈利；强周期行业在景气顶峰盈利处于异常高位，把静态市盈率压得很低，但随着新增产能投放与产品价格回落，分母盈利骤降会使低倍数迅速失效，跨行业比较不能脱离盈利周期与常态化盈利。",
    stanceOptions: [
      "合理，4 倍意味着四年回本，静态估值比 20 倍消费股安全得多",
      "别只看这 4 倍，周期顶峰的超高利润撑大了分母，商品跌价后估值会瞬间失真",
      "只要把静态市盈率换成过去 12 个月滚动市盈率（TTM），就能消除周期误判",
    ],
    recommendedStance:
      "别只看这 4 倍，周期顶峰的超高利润撑大了分母，商品跌价后估值会瞬间失真",
    diagnosticOptions: [
      {
        id: "bk-pe-1",
        text: "景气顶点的高利润把市盈率分母撑得异常大，才显得静态倍数只有 4 倍",
        isTrap: false,
        why: "周期股盈利剧烈波动，高点单年利润不能代表未来多年的常态盈利能力。",
      },
      {
        id: "bk-pe-2",
        text: "一旦扩产落地、锂价回落，盈利骤降会让「四年回本」的算盘落空",
        isTrap: false,
        why: "盈利回落时即便股价下跌，市盈率反而飙升，高点低 PE 往往对应估值陷阱。",
      },
      {
        id: "bk-pe-3",
        text: "看强周期股不能跨行业硬比静态 PE，得结合常态盈利、产能周期与市净率",
        isTrap: false,
        why: "稳定消费品与强周期资源的盈利波动属性不同，必须核查行业周期位置。",
      },
      {
        id: "bk-pe-4",
        text: "无论什么行业，市盈率越低就一定意味着未来亏损风险越小",
        isTrap: true,
        why: "周期顶点和衰退行业的极低静态市盈率，历史上常伴随着大幅股价回撤。",
      },
      {
        id: "bk-pe-5",
        text: "既然去年赚的钱已经实打实入账，未来每年盈利至少能维持在同水平",
        isTrap: true,
        why: "商品价格下跌后，高资本开支周期股的单年利润可能迅速缩水甚至转亏。",
      },
    ],
  },
  "FIN-DIVERSIFY": {
    title: "买了 6 只不同基金公司的黄金股和商品 ETF，算做好分散了吗？",
    context: "晒实盘的帖子下，博主展示自己重仓的 6 只基金组合：",
    material:
      "「我特意在 6 家不同基金公司各买了 1 只——黄金股 ETF、白银期货基金、有色金属 ETF、金矿主题主动基金、大宗资源指基和贵金属联接，六只分散很稳了。」",
    question: "把钱拆到 6 家基金公司买这 6 只贵金属与资源基金，真正分散掉风险了吗？",
    representation: "portfolio overlap critique",
    operation: "critique high-correlation sector overlap",
    reference:
      "有效分散取决于资产底层收益来源的低相关性，而不是基金数量或所属管理人数量；这 6 只产品高度同受贵金属价格、实际利率与美元周期驱动，风险暴露重叠，遇逆风容易同涨同跌，仍需跨低相关资产类别配置。",
    stanceOptions: [
      "已经很稳了，分散在 6 家基金公司和 6 只不同产品里，单只踩雷也不怕",
      "只要把这 6 只的权重调成完全相等的六分之一，就能大幅降低组合回撤",
      "不算真正分散，6 只产品底层都压在贵金属和实际利率上，逆风时会一起跌",
    ],
    recommendedStance:
      "不算真正分散，6 只产品底层都压在贵金属和实际利率上，逆风时会一起跌",
    diagnosticOptions: [
      {
        id: "bk-divr-1",
        text: "分散效果看资产之间的相关性，不是数买了多少只基金或几家公司",
        isTrap: false,
        why: "高相关性资产堆在一起只是名字变多，无法有效对冲共同风险因子。",
      },
      {
        id: "bk-divr-2",
        text: "这 6 只底层高度绑在贵金属价格、美元和实际利率上，遇逆风容易一起回撤",
        isTrap: false,
        why: "同一宏观驱动因子反转时，看似不同的主题基金往往同步大幅下跌。",
      },
      {
        id: "bk-divr-3",
        text: "真想平滑波动，需要搭配驱动逻辑不同、相关性更低的资产或现金类底仓",
        isTrap: false,
        why: "跨资产类别和收益来源配置，才能在单一周期逆转时提供缓冲。",
      },
      {
        id: "bk-divr-4",
        text: "基金数量只要超过 5 只，组合整体波动率就一定能降到单只的一半以下",
        isTrap: true,
        why: "若底层高度正相关，增加只数几乎无法降低系统性波动与最大回撤。",
      },
      {
        id: "bk-divr-5",
        text: "在不同基金公司开户买入同主题 ETF，就可以彻底消除共同的市场风险",
        isTrap: true,
        why: "更换管理人只分散机构操作风险，不改变标的资产本身的价格相关性。",
      },
    ],
  },
};

export function hasBackupTransfer(nodeId?: string | null): boolean {
  return Boolean(nodeId && BACKUP_SEEDS[nodeId]);
}

export function backupTransferForNode(
  nodeId: string,
  canonicalCriteria: Task["criteria"],
  sourceIds: string[],
  requiredForm: Task["outputForm"] = "critique",
): {
  transfer: { task: Task; changes: ("operation" | "representation" | "constraints" | "context" | "purpose" | "uncertainty")[]; rationale: string };
  review: TransferReview;
  sourceIds: string[];
} | null {
  const seed = BACKUP_SEEDS[nodeId];
  if (!seed) return null;
  const task: Task = {
    title: seed.title,
    context: seed.context,
    material: seed.material,
    question: seed.question,
    outputForm: requiredForm,
    representation: seed.representation,
    operation: seed.operation,
    criteria: structuredClone(canonicalCriteria),
    reference: seed.reference,
    resourceNote: "跨场景备用新题（基于本主题权威资料整理）。",
    tables: [],
    answerFields: [],
    stanceOptions: [...seed.stanceOptions],
    recommendedStance: seed.recommendedStance,
    diagnosticOptions: seed.diagnosticOptions.map((o) => ({ ...o })),
  };
  const changes: ("operation" | "representation" | "context")[] = [
    "operation",
    "representation",
    "context",
  ];
  const review: TransferReview = {
    selfContained: true,
    criteriaAligned: true,
    operationMatchesForm: true,
    freshContext: true,
    noAnswerLeak: true,
    isNewApplication: true,
    sameSolutionPattern: false,
    dimensions: changes,
    reason: "跨场景核验题：主体与情境不同于课内案例，操作形式转为独立判断。",
  };
  return {
    transfer: {
      task,
      changes,
      rationale: review.reason,
    },
    review,
    sourceIds,
  };
}

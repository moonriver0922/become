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
  "FIN-LEVERAGE": {
    title: "三倍做多美股 ETF 当五年养老底仓？",
    context: "某投资讨论帖里，一位发帖人推荐用单日 3 倍做多标普 ETF 长期定投养老：",
    material:
      "「只要美股未来五年总体向上，买单日 3 倍做多指数基金长期拿着不动，五年后收益肯定接近指数涨幅的三倍，中间震荡熬过去就行了。」",
    question: "这条长期持有 3 倍杠杆 ETF 的理由站得住脚吗？挑出真正成立的依据。",
    representation: "community claim critique",
    operation: "critique multi-year leveraged ETF hold claim",
    reference:
      "单日杠杆 ETF 每日收盘复位，只跟踪单日倍数而非多年累计倍数；震荡市里大跌缩基数会产生复利衰减（波动率损耗），叠加融资费率，长期持有不宜作为被动底仓，需先核查复位周期与回撤边界。",
    stanceOptions: [
      "站不住：每日复位加震荡损耗会让长期收益偏离固定三倍，不宜作养老底仓",
      "站得住：只要五年终点指数收涨，3 倍杠杆必然稳拿接近三倍累计收益",
      "站不住：只要选管理费低于 1% 的 3 倍杠杆基金就能消除震荡损耗",
    ],
    recommendedStance:
      "站不住：每日复位加震荡损耗会让长期收益偏离固定三倍，不宜作养老底仓",
    diagnosticOptions: [
      {
        id: "bk-lev-1",
        text: "它每天收盘复位，只跟踪单日 3 倍而非五年累计 3 倍",
        isTrap: false,
        why: "每日复位使多日复利结果依赖波动路径，无法直接乘以固定倍数。",
      },
      {
        id: "bk-lev-2",
        text: "剧烈震荡时大跌缩小基数，正股回到原点账户仍会亏损",
        isTrap: false,
        why: "波动率损耗会在高波动横盘或大回撤中持续侵蚀本金。",
      },
      {
        id: "bk-lev-3",
        text: "长期持有前必须核查产品复位规则、费率与极端回撤承受边界",
        isTrap: false,
        why: "认清工具边界并核查说明书条款是判断适用性的必要步骤。",
      },
      {
        id: "bk-lev-4",
        text: "只要拉长到五年，单日复利误差会自动相互抵消归零",
        isTrap: true,
        why: "时间越长经历的高波动段越多，波动损耗与融资成本往往继续累积。",
      },
      {
        id: "bk-lev-5",
        text: "单日杠杆基金只有在指数五年后下跌时才会产生路径损耗",
        isTrap: true,
        why: "即使指数五年平盘或微涨，剧烈震荡路径同样可能让杠杆产品亏损。",
      },
    ],
  },
  "FIN-INFLATION": {
    title: "全额活期现金储备十年养老够安全吗？",
    context: "一位准备十年后退休的职场人计划把 80 万养老金全部留在年息 0.3% 的活期账户：",
    material:
      "「钱放在银行活期里，十年后一分本金都不会少，还有几万块利息，肯定比承受任何波动都安全，足以按现在标准覆盖未来十年的医疗和生活开销。」",
    question: "用名义金额判断这笔十年现金储备「绝对安全」，站得住脚吗？",
    representation: "retirement cash plan critique",
    operation: "critique nominal-only long-term cash safety claim",
    reference:
      "名义本金不变不等于实际购买力不变；当名义利率远低于同期通胀率时，实际利率为负，十年复利下同等金额能买到的医疗与生活服务会明显缩水，评估长期储备需按 (1+r)÷(1+π)-1 对照真实购买力。",
    stanceOptions: [
      "站不住：账面本金虽不变，但低息叠加十年通胀会持续侵蚀实际购买力",
      "站得住：只要银行不违约且账面金额为正，未来生活保障就不会缩水",
      "站不住：只要通胀率低于 5%，0.3% 活期利息就足以跑平物价涨幅",
    ],
    recommendedStance:
      "站不住：账面本金虽不变，但低息叠加十年通胀会持续侵蚀实际购买力",
    diagnosticOptions: [
      {
        id: "bk-inf-1",
        text: "账面本金未减少不代表同等金额十年后还能买到同样多的服务",
        isTrap: false,
        why: "名义金额与真实购买力是两套口径，必须剔除物价涨幅衡量。",
      },
      {
        id: "bk-inf-2",
        text: "当名义利率低于同期通胀率时，实际利率为负且缩水按复利累积",
        isTrap: false,
        why: "精确实际利率为 (1+r)÷(1+π)-1，长期低息叠加温和通胀会显著折损购买力。",
      },
      {
        id: "bk-inf-3",
        text: "评估长期储备需对照目标支出的通胀水平与资产流动性边界",
        isTrap: false,
        why: "明确实际支出涨幅与现金流需求，才能合理权衡保本与抗通胀。",
      },
      {
        id: "bk-inf-4",
        text: "只要名义利息大于零，存款的真实购买力就一定是正增长",
        isTrap: true,
        why: "名义利息为正但低于通胀率时，真实购买力依然处于负增长。",
      },
      {
        id: "bk-inf-5",
        text: "每年 3% 的温和通胀放十年只会让购买力减少正好 3%",
        isTrap: true,
        why: "通胀按复利累积，3% 年通胀在十年间会使物价累计上涨约 34.4%。",
      },
    ],
  },
  "FIN-BOND-RATE": {
    title: "纯国债长债基金为什么加息季反而亏钱？",
    context: "某理财社区里，一位刚买入 10 年期国债 ETF 的投资者质疑产品出现违约：",
    material:
      "「这只基金买的 100% 是国债，国家信用不可能违约，这两个月净值却跌了近 4%，肯定是基金经理偷偷换了高风险垃圾债或者账目有问题。」",
    question: "把纯国债基金回撤归因于「信用违约或造假」，这条判断站得住脚吗？",
    representation: "investor forum dispute critique",
    operation: "critique credit-default attribution for rate-driven bond pullback",
    reference:
      "存量债券市价与市场新发利率反向变动；当市场利率上升时，旧票息债券吸引力下降，必须折价才能成交，且剩余期限/久期越长价格跌幅越大，无违约同样会出现明显净值回撤，应先核查季报持仓久期与利率走势。",
    stanceOptions: [
      "站不住：零违约国债在市场利率上行时也会因久期放大而出现市价回撤",
      "站得住：纯国债绝不会因市场交易下跌，净值回撤必然说明底层有违约",
      "站不住：只有短期国债会受利率影响，10 年期长债反而更抗跌",
    ],
    recommendedStance:
      "站不住：零违约国债在市场利率上行时也会因久期放大而出现市价回撤",
    diagnosticOptions: [
      {
        id: "bk-bond-1",
        text: "市场新发利率上行时，低票息存量旧债必须折价出售，市价反向下跌",
        isTrap: false,
        why: "债券市价与市场利率呈反向关系，与发行人是否违约是两个维度。",
      },
      {
        id: "bk-bond-2",
        text: "10 年期长债久期高，相同利率变动下的市价跌幅远大于短债",
        isTrap: false,
        why: "价格变动近似等于 -久期 × 利率变动，久期越长利率敏感度越高。",
      },
      {
        id: "bk-bond-3",
        text: "应先核对同期国债收益率走势与基金季报披露的组合久期及持仓",
        isTrap: false,
        why: "区分利率风险与信用风险需查收益率曲线与持仓明细。",
      },
      {
        id: "bk-bond-4",
        text: "只要基金没有信用违约，二级市场净值每天都只能单边上涨",
        isTrap: true,
        why: "按市价每日估值的债券基金在加息阶段同样会呈现净值回撤。",
      },
      {
        id: "bk-bond-5",
        text: "债券期限越长，每年收到的利息次数越多，因此对利率上涨越免疫",
        isTrap: true,
        why: "期限越长意味着资金被旧票息锁得越久，利率上升时折价反而更深。",
      },
    ],
  },
  "FIN-OWNERSHIP": {
    title: "拆股后单价从 400 元降到 100 元，算捡便宜吗？",
    context: "某消费电子公司宣布 1 股拆 4 股，次日股价由 400 元变为 100 元，群里有人感叹：",
    material:
      "「之前 400 元一股太贵买不起，今天拆股后只要 100 元，比旁边 180 元一股的同行便宜了将近一半，公司估值瞬间打了个二五折。」",
    question: "认为拆股后「单价变低所以公司变便宜」，这条说法站得住脚吗？",
    representation: "stock-split claim critique",
    operation: "critique share-price and stock-split cheapness claim",
    reference:
      "股票代表按股本比例切分的所有权；1 拆 4 使股价变为 1/4 的同时总股本变为 4 倍，总市值（股价×总股本）丝毫未变，跨公司比较贵贱不能只看单股标价，需结合总市值与盈利等基本面。",
    stanceOptions: [
      "站不住：拆股同步放大股本，总市值未变，单股价格低不代表公司更便宜",
      "站得住：100 元明显低于 400 元和 180 元，说明整家公司估值打了折",
      "站不住：拆股后总市值会直接缩水四分之三，属于实质性利空",
    ],
    recommendedStance:
      "站不住：拆股同步放大股本，总市值未变，单股价格低不代表公司更便宜",
    diagnosticOptions: [
      {
        id: "bk-own-1",
        text: "1 拆 4 让股价降为 1/4 时总股本同步增至 4 倍，总市值保持不变",
        isTrap: false,
        why: "总市值 = 股价 × 总股本，拆股只是改变每股切分颗粒度。",
      },
      {
        id: "bk-own-2",
        text: "不同公司总股本悬殊，仅凭 100 元低于 180 元无法比较谁更便宜",
        isTrap: false,
        why: "不看股本与总市值、盈利规模，单股价格没有横向估值意义。",
      },
      {
        id: "bk-own-3",
        text: "判断估值贵贱还需补查总股本、总市值以及盈利与现金流数据",
        isTrap: false,
        why: "缺少股本与经营盈利口径时不能仅凭标价做估值结论。",
      },
      {
        id: "bk-own-4",
        text: "股价拆低后每手买入金额变小，意味着公司整体资产也缩水了",
        isTrap: true,
        why: "降低交易门槛不会改变公司的总资产或股东整体权益。",
      },
      {
        id: "bk-own-5",
        text: "任何 100 元的股票在估值上都必然比 180 元的股票更有安全边际",
        isTrap: true,
        why: "若 100 元股票总股本极大，其总市值与估值倍数可能远高于 180 元股票。",
      },
    ],
  },
  "FIN-PROFIT": {
    title: "净利润暴增 50%，这家设备商现金流一定宽裕吗？",
    context: "某工业设备厂发布业绩预告称年度归母净利润大增 50%，评论区有人总结：",
    material:
      "「营收和净利润双双暴增 50%，说明公司产品极其抢手、今年真金白银赚翻了，根本不用担心上游付货款和发工资的资金链问题。」",
    question: "仅凭业绩预告里营收与净利润大增，能推出「公司现金一定宽裕」吗？",
    representation: "earnings preview critique",
    operation: "critique profit-equals-cash assumption in earnings preview",
    reference:
      "利润表按权责发生制在交付确认收入与净利润，不代表现金已经回笼；若大额销售通过赊销形成应收账款，经营活动现金流可能持续为负，判断资金是否宽裕必须核查现金流量表与应收账款、存货变动。",
    stanceOptions: [
      "站不住：账面净利润增长不等于现金已到账，赊销扩张同样可能资金吃紧",
      "站得住：净利润扣完成本后全是公司净赚的现金，资金链必然充裕",
      "站不住：只要营收涨得比净利润慢，公司就一定不会缺现金",
    ],
    recommendedStance:
      "站不住：账面净利润增长不等于现金已到账，赊销扩张同样可能资金吃紧",
    diagnosticOptions: [
      {
        id: "bk-pro-1",
        text: "利润表按权责发生制确认收入与净利润，与现金实际入账存在时间差",
        isTrap: false,
        why: "交付货物即可确认利润，但货款可能仍在漫长账期内。",
      },
      {
        id: "bk-pro-2",
        text: "若靠放宽账期冲业绩，应收账款激增会让经营现金流与利润背离",
        isTrap: false,
        why: "采购与人工需现付，回款滞后会造成盈利同时现金失血。",
      },
      {
        id: "bk-pro-3",
        text: "当前预告缺少现金流量表，需核查经营活动现金净流入与应收账款",
        isTrap: false,
        why: "核对经营现金流与应收回款质量才能判断真实资金链。",
      },
      {
        id: "bk-pro-4",
        text: "只要利润表净利润为正，公司银行账户里的可用现金就会同步增加同等数额",
        isTrap: true,
        why: "净利润包含未收现的应收账款及非现金项目，不等于银行现金增量。",
      },
      {
        id: "bk-pro-5",
        text: "设备厂利润大增就证明下游客户全部采用预付款结清货款",
        isTrap: true,
        why: "仅看利润增速无法得知结算方式，B2B 设备常有较长验收与账期。",
      },
    ],
  },
  "FIN-APR-IRR": {
    title: "汽车金融「月息 0.4%，年化才 4.8%」真划算吗？",
    context: "购车者在 4S 店办 10 万元 24 期车贷，销售在计算器上写下「0.4% × 12 = 4.8%」：",
    material:
      "「这笔 24 期车贷每月固定按 10 万本金收 400 元手续费，同时每月等额归还 4,167 元本金。折算年利率才 4.8%，比你去银行办年化 6.5% 的等额本息消费贷便宜多了。」",
    question: "销售用「0.4% × 12 = 4.8%」直接对比年化 6.5% 消费贷，站得住脚吗？",
    representation: "auto-loan quote comparison critique",
    operation: "critique flat monthly fee rate vs effective APR/IRR in auto financing",
    reference:
      "每月归还本金但手续费始终按初始 10 万全额计收，期间平均仅占用约一半本金，实际有效年化利率 IRR 约 9% 左右，反而显著高于 6.5% 的真实年化消费贷；比较不同贷款必须统一折算为有效年化 IRR/APR。",
    stanceOptions: [
      "站不住：按初始全额收月费却逐月还本，真实年化 IRR 接近 9%，比 6.5% 更贵",
      "站得住：每月 0.4% 乘以 12 个月就是 4.8%，明显低于 6.5% 消费贷",
      "站不住：只有信用卡分期会有口径差，24 期汽车金融按单利算最准确",
    ],
    recommendedStance:
      "站不住：按初始全额收月费却逐月还本，真实年化 IRR 接近 9%，比 6.5% 更贵",
    diagnosticOptions: [
      {
        id: "bk-apr-1",
        text: "每月都在归还本金，期间平均实际占用本金只有初始借款的约一半",
        isTrap: false,
        why: "后半程你已还清大部分本金，却仍按全额 10 万支付每月 400 元费用。",
      },
      {
        id: "bk-apr-2",
        text: "按现金流时间点折算有效年化 IRR 约 9%，高于银行 6.5% 真实年化",
        isTrap: false,
        why: "月费率直接乘以 12 低估了接近一半的真实资金成本。",
      },
      {
        id: "bk-apr-3",
        text: "跨产品比价必须统一到有效年化利率（APR/IRR）并核查提前结清条款",
        isTrap: false,
        why: "统一口径并检查违约金或服务费才能做准确对比。",
      },
      {
        id: "bk-apr-4",
        text: "只要分期期数拉长到 24 期，平均占用本金就会回升到接近 100%",
        isTrap: true,
        why: "等额还本时平均占用比例为 (n+1)/(2n)，期数越长越趋近 50% 而非 100%。",
      },
      {
        id: "bk-apr-5",
        text: "因为总手续费金额固定不变，所以它的实际年化利率必然等于 4.8%",
        isTrap: true,
        why: "总费用固定但占用本金递减，单位时间单位本金的真实成本会翻近一倍。",
      },
    ],
  },
  "FIN-FX-CARRY": {
    title: "换英镑存 4.8% 定期，真能稳赚 3% 利差吗？",
    context: "某理财群里有人晒出海外银行英镑 1 年期定存 4.8% 的利率截图并号召跟进：",
    material:
      "「国内定存不到 1.8%，现在把人民币换成英镑存 4.8%，一年白赚 3% 无风险利差，到期再换回人民币消费就行。」",
    question: "面向最终要换回人民币消费的储户，这条「稳赚 3% 无风险利差」的说法成立吗？",
    representation: "cross-currency deposit pitch critique",
    operation: "critique uncovered FX carry trade return claim",
    reference:
      "跨币种存款最终以本币结算，本币净回报取决于 (1+外币利率)×(1+汇率变动)-1 并扣除双向换汇点差；外币一旦在一年内对本币贬值超 3%，全部利差即被抹平甚至倒亏，并非无风险利差。",
    stanceOptions: [
      "站不住：换回本币时要承担汇率波动与双向换汇点差，并非无风险利差",
      "站得住：英镑利息 4.8% 写进存款合同，到期必然多拿 3% 确定收益",
      "站不住：只要选双边点差低于 0.5% 的银行，汇率波动就不会影响本币收益",
    ],
    recommendedStance:
      "站不住：换回本币时要承担汇率波动与双向换汇点差，并非无风险利差",
    diagnosticOptions: [
      {
        id: "bk-fx-1",
        text: "本币净回报由外币利息和到期汇率变动叠加决定，不是只看外币利率",
        isTrap: false,
        why: "按 (1+外币利率)×(1+汇率变动)-1 核算，汇率反向变动会吞噬利息。",
      },
      {
        id: "bk-fx-2",
        text: "购汇与结汇之间的双边点差会直接扣减实际到手回报",
        isTrap: false,
        why: "一买一卖的银行牌价差额是确定性摩擦成本。",
      },
      {
        id: "bk-fx-3",
        text: "需先明确未来是否真有外币刚性支出，以及能否承受汇率反向回调",
        isTrap: false,
        why: "有无外币实际用途决定了是否暴露在净汇率风险中。",
      },
      {
        id: "bk-fx-4",
        text: "只要外币存款利率高于本币 3 个百分点，本币结算时就一定不会亏钱",
        isTrap: true,
        why: "汇率一年波动 5% 以上很常见，远超 3% 的利差缓冲垫。",
      },
      {
        id: "bk-fx-5",
        text: "银行定期存款保本，意味着换回人民币时的金额也绝对不会少于本金",
        isTrap: true,
        why: "外币定存仅保外币面额本金，不保折算回本币后的汇率风险。",
      },
    ],
  },
  "FIN-DIVIDEND-TRAP": {
    title: "软件显示 9% 股息率，等于每年白拿 9% 利息吗？",
    context: "某传统零售股过去一年股价腰斩，行情软件上的「股息率」跳到了 9.2%，有网友写道：",
    material:
      "「就算股价以后一动不动，现在买入也能每年躺拿 9.2% 的确定分红，而且除息日拿到手的分红都是公司白送的额外收益。」",
    question: "把软件显示的 9.2% 历史股息率当成「每年白拿 9.2% 确定收益」，站得住吗？",
    representation: "high-yield stock claim critique",
    operation: "critique trailing dividend yield trap and ex-dividend mechanics",
    reference:
      "软件股息率常以过去已派分红除以当前已大跌的股价算得，高数字可能是基本面恶化导致股价暴跌的副产品；除息日股价会同步下调对应分红金额，分红并非额外凭空赠送，未来能否持续须核查自由现金流与派息率。",
    stanceOptions: [
      "站不住：历史高股息率可能由股价暴跌推高，除息会扣减股价且未来可能削减分红",
      "站得住：9.2% 股息率是软件按真实分红算出来的，未来每年必然照此派现",
      "站不住：除息当天股价会立刻上涨 9.2%，因此分红才属于额外回报",
    ],
    recommendedStance:
      "站不住：历史高股息率可能由股价暴跌推高，除息会扣减股价且未来可能削减分红",
    diagnosticOptions: [
      {
        id: "bk-div-1",
        text: "历史股息率由过去分红除以当前股价算出，股价腰斩会使其被动虚高",
        isTrap: false,
        why: "分母暴跌常反映盈利恶化预期，过去分红不承诺未来照发。",
      },
      {
        id: "bk-div-2",
        text: "除息日股价会同步下调每股分红金额，分红本身不凭空增加总资产",
        isTrap: false,
        why: "分红只是把公司账面现金转移到股东账户，属于左口袋转右口袋。",
      },
      {
        id: "bk-div-3",
        text: "判断分红是否可持续需核查自由现金流、派息率与主营盈利趋势",
        isTrap: false,
        why: "若分红超过自由现金流或靠借债派息，削减分红风险极高。",
      },
      {
        id: "bk-div-4",
        text: "股票一旦在软件上显示超过 8% 股息率，法律上就保证来年不得下调分红",
        isTrap: true,
        why: "普通股分红取决于董事会决议与盈利状况，并无固定兑付义务。",
      },
      {
        id: "bk-div-5",
        text: "除息后股价保持不变、股息额直接叠加在原市值上，所以稳赚 9.2%",
        isTrap: true,
        why: "除息参考价会扣减每股分红，是否真赚钱取决于后续填权与基本面。",
      },
    ],
  },
  "FIN-INDEX-FEE": {
    title: "每年多收 1.4% 管理费，放二十年真的无所谓吗？",
    context: "理财顾问向计划定投二十年的年轻人对比两只跟踪相近大盘风格的基金：",
    material:
      "「主动型这只年费 1.55%，宽基指数年费 0.15%，一年才差 1.4% 而已，几乎感觉不到；二十年下来总共也就差几个百分点，根本不用在意费率。」",
    question: "认为「一年差 1.4% 费率，二十年总共也就差几个点」，站得住脚吗？",
    representation: "fund fee comparison critique",
    operation: "critique linear fee-drag underestimation over 20 years",
    reference:
      "基金年费每年按全部净值基数确定性扣除并参与复利衰减；假设毛回报相同，1.4% 的年费差在二十年复利下会吃掉超两成期末净资产，而非线性差几个点，选基应核查综合费率及 A/C 份额持有期成本。",
    stanceOptions: [
      "站不住：年费按总净值每年扣除并复利滚雪球，二十年差距远不止几个点",
      "站得住：1.4% 只是很小的比例，二十年复利后的终值差距几乎可以忽略",
      "站不住：只要选 C 类免申购费份额拿二十年，就能完全避开长期费率拖累",
    ],
    recommendedStance:
      "站不住：年费按总净值每年扣除并复利滚雪球，二十年差距远不止几个点",
    diagnosticOptions: [
      {
        id: "bk-fee-1",
        text: "管理费每年从全部本金加累计收益中扣除，会在二十年里复利放大差距",
        isTrap: false,
        why: "费率拖累按 (1+r-f)^n 复利累积，20 年 1.4% 年费差可吞噬超 20% 终值。",
      },
      {
        id: "bk-fee-2",
        text: "未来超额收益是不确定的，但多交的 1.4% 年费无论牛熊都确定扣除",
        isTrap: false,
        why: "确定性成本与不确定性超额收益存在根本不对称。",
      },
      {
        id: "bk-fee-3",
        text: "长期持有应核查管理费、托管费与销售服务费，并匹配 A/C 份额期限",
        isTrap: false,
        why: "C 类免申购费但按年收销售服务费，长期持有往往反而比 A 类更贵。",
      },
      {
        id: "bk-fee-4",
        text: "管理费只在基金当年赚钱时收取，亏钱年份会自动免除",
        isTrap: true,
        why: "固定管理费按每日基金资产净值计提，亏损年份照常扣除。",
      },
      {
        id: "bk-fee-5",
        text: "一年 1.4% 的费率差只从最初投入的本金里扣一次，与后续收益无关",
        isTrap: true,
        why: "年费每年按最新总资产净值计算，连同已赚收益的再投资能力一并削弱。",
      },
    ],
  },
  "FIN-EPS": {
    title: "定增并购让公司总利润涨 30%，老股东就赚了 30% 吗？",
    context: "某软件公司通过定向增发新股（总股本扩大 45%）收购同行，合并净利润增长 30%，公告下有人欢呼：",
    material:
      "「合并报表净利润直接涨了 30%，公司体量迈上新台阶，说明老股东手里每一股赚到的利润也实打实涨了 30%。」",
    question: "把合并净利润涨 30% 直接等同于老股东每股盈利涨 30%，站得住吗？",
    representation: "M&A share-dilution critique",
    operation: "critique profit-growth vs EPS dilution after share issuance",
    reference:
      "每股收益 EPS = 归母净利润 ÷ 加权平均普通股股数；净利润增 30% 但总股本扩张 45%，分子增速慢于分母扩张，老股东每股收益反而下降约 10%，判断扩张对老股东是否增厚必须核对加权股本与稀释后 EPS。",
    stanceOptions: [
      "站不住：股本扩张 45% 快于利润增长 30%，老股东每股收益反而被摊薄",
      "站得住：只要合并净利润增长 30%，老股东每股盈利自然同步增长 30%",
      "站不住：只要新股发给机构投资者而非散户，老股东的 EPS 就不会被稀释",
    ],
    recommendedStance:
      "站不住：股本扩张 45% 快于利润增长 30%，老股东每股收益反而被摊薄",
    diagnosticOptions: [
      {
        id: "bk-eps-1",
        text: "每股收益由归母净利润除以加权普通股决定，不能只看净利润总额",
        isTrap: false,
        why: "EPS 同时取决于利润分子与股本分母的变化。",
      },
      {
        id: "bk-eps-2",
        text: "利润增 30% 但股本扩 45%，1.30 ÷ 1.45 ≈ 0.90，老股东每股反而缩水",
        isTrap: false,
        why: "分母扩张快于分子增长会导致实质性股权稀释。",
      },
      {
        id: "bk-eps-3",
        text: "评估增发或并购需核查加权平均股数、可转债/期权等稀释性口径",
        isTrap: false,
        why: "基本 EPS 与稀释 EPS 并看，才能识别潜在股权摊薄。",
      },
      {
        id: "bk-eps-4",
        text: "增发新股增加了公司净资产，所以总股本变大永远只会推高每股收益",
        isTrap: true,
        why: "若新增股本带来的利润回报率低于原有水平，EPS 会直接下降。",
      },
      {
        id: "bk-eps-5",
        text: "只要公司不分红，总利润增加多少就等于每股收益增加多少",
        isTrap: true,
        why: "无论是否分红，只要股本分母扩大，每股分得的利润比例就会改变。",
      },
    ],
  },
  "FIN-PE": {
    title: "锂矿股静态 P/E 跌到 4 倍，是不是闭眼抄底信号？",
    context: "碳酸锂价格处于历史高位时，某锂矿企业过去一年大赚，静态市盈率仅 4 倍，研报评论区有人说：",
    material:
      "「现在市盈率才 4 倍，等于四年回本，比平时 20 倍的消费股便宜五倍，行业景气这么旺，买低市盈率绝对安全。」",
    question: "在强周期景气高点仅凭「4 倍静态市盈率」断定极度便宜，站得住吗？",
    representation: "cyclical commodity P/E trap critique",
    operation: "critique peak-cycle low trailing P/E valuation claim",
    reference:
      "市盈率 P/E = 股价 ÷ 每股收益；强周期行业景气高点时盈利处于不可持续的峰值，会把静态 P/E 压得极低，一旦产品价格与盈利回落至常态，分母暴跌会让低 P/E 迅速反转成高倍数，评估周期股需核查跨周期常态盈利与产品价格/产能周期。",
    stanceOptions: [
      "站不住：景气顶峰盈利不可持续，一旦周期回落分母暴跌，4 倍 P/E 会瞬间失真",
      "站得住：4 倍市盈率意味着未来每年都能稳赚当前利润的 25%，四年必回本",
      "站不住：因为消费股通常 20 倍，所以任何 4 倍市盈率的公司都一定面临破产",
    ],
    recommendedStance:
      "站不住：景气顶峰盈利不可持续，一旦周期回落分母暴跌，4 倍 P/E 会瞬间失真",
    diagnosticOptions: [
      {
        id: "bk-pe-1",
        text: "静态 P/E 用的是过去峰值盈利，把景气高点的暴利压低成了表面低倍数",
        isTrap: false,
        why: "周期顶峰的高盈利分母往往制造「最便宜」的错觉。",
      },
      {
        id: "bk-pe-2",
        text: "一旦商品价格回调使盈利腰斩甚至骤降，相同股价下的市盈率会成倍跳升",
        isTrap: false,
        why: "市场提前给低倍数，往往正是因为预期未来盈利大幅下滑。",
      },
      {
        id: "bk-pe-3",
        text: "评估周期股不能只看静态 P/E，需结合现货价格、新增产能与跨周期常态盈利",
        isTrap: false,
        why: "对照供需周期与全周期平均盈利（或 PB/ROE）才能判断真实估值位置。",
      },
      {
        id: "bk-pe-4",
        text: "只要静态市盈率低于 5 倍，就说明公司未来五年盈利一定保持当前水平",
        isTrap: true,
        why: "历史静态倍数是对过去的后视镜，不构成未来盈利延续的保证。",
      },
      {
        id: "bk-pe-5",
        text: "行业越处于历史最高景气度，用过去一年盈利算出的市盈率越适合直接外推",
        isTrap: true,
        why: "周期极值恰恰最不适合线性外推，最容易出现高点接盘陷阱。",
      },
    ],
  },
  "FIN-DIVERSIFY": {
    title: "买齐 6 只不同基金公司的新能源 ETF，风险分散够了吗？",
    context: "一位投资者把全部权益仓位均分到 6 家不同基金公司发行的光伏、锂电与新能源车 ETF：",
    material:
      "「我特意选了 6 家不同基金公司的 6 个代码，单只占比不到 17%，绝没有把鸡蛋放在一个篮子里，遇到行业震荡也能靠分散稳稳抗跌。」",
    question: "把资金平分到 6 只同产业链主题 ETF，能算「有效分散了行业震荡风险」吗？",
    representation: "portfolio overlap critique",
    operation: "critique same-theme ETF pseudo-diversification claim",
    reference:
      "分散投资的有效性取决于底层资产之间的相关性而非代码或基金公司数量；6 只新能源产业链 ETF 重仓股与宏观驱动高度重叠、相关性极高，遇到行业下行会同步回撤，真正分散需引入低相关大类因子并核查穿透持仓。",
    stanceOptions: [
      "站不住：底层产业链与重仓股高度重叠、相关性极高，换再多代码仍是同一个篮子",
      "站得住：分散在 6 家不同基金公司且单只不超 17%，系统性行业风险已经抵消",
      "站不住：只要再多买 4 只新能源主动基金凑齐 10 只代码就能消除行业同步下跌",
    ],
    recommendedStance:
      "站不住：底层产业链与重仓股高度重叠、相关性极高，换再多代码仍是同一个篮子",
    diagnosticOptions: [
      {
        id: "bk-div2-1",
        text: "分散看的是底层资产相关性，不是代码数量或基金公司家数",
        isTrap: false,
        why: "不同公司发行的同类主题基金背后仍是同一批驱动因子。",
      },
      {
        id: "bk-div2-2",
        text: "光伏、锂电与新能源车受同一产业链供需驱动，下行期往往同步大跌",
        isTrap: false,
        why: "高相关性资产在压力行情中无法互相提供对冲缓冲。",
      },
      {
        id: "bk-div2-3",
        text: "需穿透核查底层前十大重仓重叠度，并搭配低相关的大类资产或宽基",
        isTrap: false,
        why: "穿透持仓与跨大类/低相关配置才是检验分散度的客观方式。",
      },
      {
        id: "bk-div2-4",
        text: "只要每只基金仓位不超过 20%，即使买的都是同一行业也不会同步大跌",
        isTrap: true,
        why: "权重均分不能降低底层资产之间的高相关性。",
      },
      {
        id: "bk-div2-5",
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
    resourceNote: "内置跨场景新题（基于本节点已核验权威来源整理，用于在线生成受阻时的无等待备用验证）。",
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
    reason: "内置跨场景核验题：主体与产品不同于课内案例，操作形式转为独立论证批判。",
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

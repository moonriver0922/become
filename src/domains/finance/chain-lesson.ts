import type { Grounding } from "../../domain/curriculum";
import type { Guide } from "../../domain/general";

// Freeze the selected case on the session so an editorial change cannot rewrite a past lesson.
export type ChainCase = {
  title: string;
  situation: string;
  question: string;
  choices: [string, string];
  correct: number;
  explanation: string;
  change: string;
  changedResult: string;
  followUp: string;
};
const cases: Record<string, { extend: ChainCase; probe: ChainCase }> = {
  "FIN-TRADE-CREDIT": {
    extend: {
      title: "同一批存货，谁先垫钱？",
      situation:
        "本月利润 40 万元，销售已收款。月底多进了 15 万元未售出的存货，当场付清。没有税费、折旧或其他调整。",
      question: "本月经营现金净流入多少？",
      choices: ["25 万元", "40 万元"],
      correct: 0,
      explanation:
        "40 − 15 = 25 万元。采购时钱已转出，未售存货仍是资产，本期利润保持 40 万元。",
      change: "把唯一条件改成供应商允许下月付款",
      changedResult:
        "库存仍增加 15，应付也增加 15。经营现金为 40 − 15 + 15 = 40 万元。下月还款时，现金才出去。",
      followUp: "下月偿还旧货款，库存和利润都没变，经营现金为什么还会变？",
    },
    probe: {
      title: "先查采购流水",
      situation:
        "文具店账户里有 36 万元。今天入库一批售价未定、成本 12 万元的纸张，没有销售、也没有其他交易。",
      question: "如果收货时已转账，银行对账单余额是多少？",
      choices: ["36 万元", "24 万元"],
      correct: 1,
      explanation:
        "36 − 12 = 24 万元。货从未售出，本次现金减少 12 万元，利润变化为零。",
      change: "让收货单相同，只把付款条件改成赊购",
      changedResult:
        "货已入库，但转账流水此时为零。账户仍有 36 万元，库存和应付各增加 12 万元。下月付款才影响经营现金。",
      followUp: "如果供应商只让一半货款延期，本期经营现金会少多少？",
    },
  },
  "FIN-BANK-LOAN": {
    extend: {
      title: "一次放款，四个记账位置",
      situation:
        "在简化的英国银行账本中，甲行今天向面包店放款 1 万英镑，直接记入该店在甲行的活期账户。忽略费用和利息。",
      question: "放款完成、尚未支付时，哪组分录配平？",
      choices: [
        "甲行增加贷款资产和存款负债；店主增加存款资产和借款负债",
        "甲行只减少准备金，店主增加净资产",
      ],
      correct: 0,
      explanation:
        "双方账本各自平衡，各增一项资产和一项负债。没有跨行付款，初始入账本身无需把这笔准备金转给店主。",
      change: "改成只批复额度，店主尚未提款",
      changedResult:
        "尚未提款时，这笔贷款和可用于支付的活期存款均未入账。额度与存款余额承担不同作用。",
      followUp: "面包店用这笔存款付给乙行客户时，甲乙两行各动哪两项？",
    },
    probe: {
      title: "存款到账就变富了吗？",
      situation:
        "修理店原有 2 千英镑存款、无负债。今天从开户银行借入 6 千，资金到账，忽略利息和其他资产。",
      question: "只看放款瞬间，店主的净资产是多少？",
      choices: ["8 千英镑", "2 千英镑"],
      correct: 1,
      explanation:
        "账户有 8 千，借款负债有 6 千，差额仍是 2 千。银行同步增加贷款资产和客户存款负债。",
      change: "撤去放款，只保留获批但未动用的额度",
      changedResult:
        "账户只有原先的 2 千，贷款余额为零。两种状态净资产相同，能立刻用存款支付的金额不同。",
      followUp: "这笔存款转给另一家银行的客户后，贷款还在谁的账上？",
    },
  },
  "FIN-BANK-SETTLE": {
    extend: {
      title: "跨行货款的两张流水",
      situation:
        "甲行已给面包店放款 1 万英镑。店主向乙行的烤箱商支付 6 千。假设即时、全额以央行准备金结算，无同期其他交易。",
      question: "这一笔支付结清后，两行合计的客户存款怎样变？",
      choices: ["减少 6 千英镑", "合计不变，6 千转到乙行客户名下"],
      correct: 1,
      explanation:
        "甲行的客户存款负债和准备金资产各减 6 千。乙行两项各增 6 千。甲行对面包店的贷款仍在。",
      change: "把烤箱商的开户行也改成甲行",
      changedResult:
        "甲行在两位客户存款账户间划转 6 千，甲行总存款和准备金均不变，两行间没有这笔准备金结算。",
      followUp:
        "若收款方变成放款银行、款项用来归还本金，体系存款还会保持不变吗？",
    },
    probe: {
      title: "客户能把准备金转给商家吗？",
      situation:
        "甲行客户向同在甲行的商户支付 300 英镑。两者都持有普通存款账户，没有贷款还款或提现。",
      question: "商家收到的 300 英镑记在哪个账户？",
      choices: ["商户的客户存款账户", "商户在央行的准备金账户"],
      correct: 0,
      explanation:
        "甲行把存款负债从买方转到卖方名下。客户持有商业银行存款，银行持有用来结算的央行准备金。",
      change: "改为商家在乙行开户，并假设即时全额结算",
      changedResult:
        "甲行存款与准备金各减 300，乙行各增 300。商家得到乙行存款，两家银行之间转移准备金。体系客户存款总量不变。",
      followUp:
        "为什么归还自己贷款本金的流水，看起来像付款，体系存款结果却不同？",
    },
  },
};
const retirement: ChainCase = {
  title: "旧货款从哪一月的现金流出去？",
  situation:
    "二月库存和应付同时增加 18 万元。三月不再购货，三月利润 32 万元，客户全部付款。唯一调整是本月偿还二月的旧货款。",
  question: "三月的经营现金净流入是多少？",
  choices: ["32 万元", "14 万元"],
  correct: 1,
  explanation:
    "应付减少 18 万元，经营现金为 32 − 18 = 14 万元。二月的入库和三月的付款分属两期。",
  change: "把三月实际支付额改为 7 万元",
  changedResult:
    "本月经营现金为 32 − 7 = 25 万元，应付仍有 11 万元。已支付额决定这次现金流出。",
  followUp: "若当月还有客户赊销，怎样把应收和应付的变动一起核对？",
};
const repayment: ChainCase = {
  title: "收款人变成放款银行",
  situation:
    "英国一家工作室在甲行借入 1,000 英镑。它从自己的甲行活期账户归还本金 400 英镑，不计利息。",
  question: "甲行的哪两项随之减少？",
  choices: ["工作室存款负债和贷款资产各少 400", "买卖双方存款一减一增"],
  correct: 0,
  explanation:
    "银行的贷款资产和存款负债同时减少 400。借款人欠款和存款也都减少 400。",
  change: "把同一笔 400 英镑改为支付乙行商家的服务费",
  changedResult:
    "银行体系的客户存款只是换了持有人，贷款余额不动。全额即时结算时甲行划出、乙行收到等额准备金。",
  followUp: "只授予一笔额度、实际没有提款时，银行和借款人的账又是什么样？",
};
const partialPayment: ChainCase = {
  title: "只付一半的采购单",
  situation:
    "其他调整为零，本月利润 40 万元。新入库、尚未销售的货物价值 18 万元。采购当天支付 9 万元，其余下月结清。",
  question: "本月经营现金净流入多少？",
  choices: ["31 万元", "22 万元"],
  correct: 0,
  explanation:
    "存货增加 18，应付增加 9。40 − 18 + 9 = 31 万元，本月只有已付的 9 万元占用现金。",
  change: "改成当场付清全部货款",
  changedResult:
    "应付增加额现在为零。经营现金是 40 − 18 = 22 万元，下月也没有这笔旧货款要付。",
  followUp: "客户若也只付一半，应收和应付要分别怎样调整？",
};
const receivable: ChainCase = {
  title: "把期末余额换成两期流水",
  situation:
    "服务社本期利润 28 万元，期初应收 24 万元，期末应收 12 万元。没有坏账、库存、预收或其他调整。",
  question: "应收减少的 12 万元应该怎样调节经营现金？",
  choices: ["从利润再减 12 万元", "在利润上加 12 万元"],
  correct: 1,
  explanation:
    "不考虑核销时，应收净减少说明当期收款超过当期计入利润的收入。经营现金为 28 + 12 = 40 万元。",
  change: "保持期末应收 12 万元，把期初应收换成零",
  changedResult:
    "现在应收是净增加 12，经营现金变成 28 − 12 = 16 万元。同一期末余额可以对应相反的调整。",
  followUp: "如果应收减少是因为核销坏账，为什么不能直接说钱到账了？",
};
const wcAlternate: { extend: ChainCase; probe: ChainCase } = {
  extend: {
    title: "客户全额回款，现金为何还是少了一截？",
    situation:
      "本季利润 50 万元，所有客户货款均已按时到账（应收变动为零）。为备战旺季，仓库多备了 22 万元已付款但未售出的原料，其余经营项目与非现金调整为零。",
    question: "本季经营活动现金净流入是多少？",
    choices: ["28 万元", "50 万元"],
    correct: 0,
    explanation:
      "50 − 22 = 28 万元。即使客户全部按时回款，新增的已付款存货仍会直接占用本期经营现金。",
    change: "把唯一条件改为：下季不再新采购，并将这 22 万元备货全部售出收回现金（利润仍为 50 万元）",
    changedResult:
      "存货净减少 22 万元会释放现金，经营现金变为 50 + 22 = 72 万元。营运资本占用随存货去化而回流。",
    followUp: "如果为了压低库存占用，把账期拉长或改为按单采购，经营风险会转移到哪一端？",
  },
  probe: {
    title: "先核对旺季备货的现金去向",
    situation:
      "烘焙厂本季销售全部现结，利润 30 万元。本季另付现金 18 万元多囤了一批尚未使用的面粉，没有其他经营变动。",
    question: "这 18 万元备货会让本季经营现金比利润多还是少？",
    choices: ["比利润少 18 万元（经营现金 12 万元）", "与利润相同（经营现金 30 万元）"],
    correct: 0,
    explanation:
      "30 − 18 = 12 万元。未耗用的面粉计入存货而非本期成本，但买面粉的钱本季已经付出去。",
    change: "改为只囤 8 万元面粉，其余 10 万元留在银行账上",
    changedResult:
      "存货净增加降为 8 万元，经营现金升至 30 − 8 = 22 万元。利润仍为 30 万元，差异完全来自备货占用。",
    followUp: "如果这批面粉不是现付，而是供应商给 60 天账期，本季经营现金会怎么变？",
  },
};
const fits: Record<string, RegExp> = {
  "FIN-BALANCE-WC": /应收|收款|回款|库存|存货|营运资|利润|现金|库存/,
  "FIN-TRADE-CREDIT": /采购|应付|赊购|库存|存货|货款|供应商/,
  "FIN-BANK-LOAN": /放贷|贷款|借款|借贷|授信|提款|存款|负债|本金|净资产/,
  "FIN-BANK-SETTLE":
    /跨行|同行|同一.{0,5}行|另.{0,6}行|两[家个]?银行|收款行|付款行|转账|清算|结算|准备金|商户|体系存款/,
};
export function selectChainCase(
  id: string,
  strategy: "extend" | "probe" = "extend",
  followUp?: string,
  seenCaseTitles?: ReadonlySet<string>,
  sameNodeRepeat = false,
) {
  if (
    followUp &&
    (!fits[id]?.test(followUp) ||
      /具体法规|资本充足率|巴塞尔|抵押品折扣|准备金率|坏账核销|坏账准备/.test(
        followUp,
      ))
  )
    return;
  const pickUnseen = (candidate?: ChainCase) =>
    candidate && (!seenCaseTitles || !seenCaseTitles.has(candidate.title))
      ? candidate
      : undefined;

  if (
    followUp &&
    ["FIN-TRADE-CREDIT", "FIN-BALANCE-WC"].includes(id) &&
    /一半|部分付|分批付/.test(followUp)
  )
    return pickUnseen(partialPayment);
  if (
    followUp &&
    id === "FIN-BALANCE-WC" &&
    /期末|应收减少|净变动|应收.{0,4}余额/.test(followUp)
  )
    return pickUnseen(receivable);
  if (
    followUp &&
    id === "FIN-TRADE-CREDIT" &&
    /旧|偿还|归还|下月还/.test(followUp)
  )
    return pickUnseen(retirement);
  if (
    followUp &&
    ["FIN-BANK-SETTLE", "FIN-BANK-LOAN"].includes(id) &&
    /还贷|归还.{0,5}本金|偿还.{0,5}贷款/.test(followUp)
  )
    return pickUnseen(repayment);
  if (sameNodeRepeat) return undefined;
  if (followUp && id === "FIN-BALANCE-WC")
    return (
      pickUnseen(cases["FIN-TRADE-CREDIT"][strategy]) ||
      pickUnseen(wcAlternate[strategy])
    );
  return pickUnseen(cases[id]?.[strategy]);
}
export function chainGuide(g: Grounding, c: ChainCase): Guide {
  return {
    insight: c.title,
    explanation: c.explanation,
    example: c.situation,
    practice: {
      title: c.title,
      context: c.situation,
      material: c.change,
      question: c.question,
      outputForm: "explain",
      representation: "两种条件的账本",
      operation: c.question,
      criteria: g.node.rubric.criteria,
      reference: c.changedResult,
      resourceNote: "原创简化案例；来源见本课依据。",
    },
  };
}

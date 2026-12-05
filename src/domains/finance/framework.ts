// An empty unit list marks mapped territory with no reviewed practice.
type Concept = { id: string; title: string; units: string[] };
const concept = (id: string, title: string, ...units: string[]): Concept => ({
  id,
  title,
  units,
});
export const financeDomains = [
  {
    id: "quant",
    name: "金融与数量基础",
    concepts: [
      concept("time", "时间价值与折现", "FIN-DISCOUNT"),
      concept("uncertainty", "概率与不确定性"),
    ],
  },
  {
    id: "accounts",
    name: "会计与报表分析",
    concepts: [
      concept("accrual", "权责发生与经营现金", "FIN-PROFIT", "FIN-BALANCE-WC"),
      concept("liquidity", "到期偿付能力", "FIN-LIQUIDITY-DUE"),
      concept("earnings", "利润口径", "FIN-EPS"),
      concept("statements", "三张报表的勾稽"),
    ],
  },
  {
    id: "money",
    name: "货币、银行与经济",
    concepts: [
      concept("exchange", "利差与汇率", "FIN-FX-CARRY"),
      concept("transmission", "银行创造货币与政策传导"),
    ],
  },
  {
    id: "corporate",
    name: "公司金融",
    concepts: [
      concept("capital", "股权与融资", "FIN-OWNERSHIP"),
      concept("payout", "利润分配", "FIN-DIVIDEND-TRAP"),
      concept("projects", "项目现金流与资本成本"),
    ],
  },
  {
    id: "markets",
    name: "金融市场与估值",
    concepts: [
      concept("bonds", "固定现金流定价", "FIN-BOND-RATE"),
      concept("valuation", "股票估值", "FIN-PE"),
      concept("derivatives", "杠杆与衍生工具", "FIN-LEVERAGE"),
    ],
  },
  {
    id: "risk",
    name: "组合与风险",
    concepts: [
      concept("sensitivity", "利率风险与久期", "FIN-DURATION"),
      concept("correlation", "相关性与分散", "FIN-DIVERSIFY"),
      concept("fees", "费用与长期业绩", "FIN-INDEX-FEE"),
      concept("hedges", "风险对冲"),
    ],
  },
  {
    id: "household",
    name: "家庭金融",
    concepts: [
      concept("credit", "借贷成本", "FIN-APR-IRR"),
      concept("purchasing", "家庭购买力", "FIN-INFLATION"),
      concept("budget", "预算与应急储备"),
      concept("insurance", "保险与退休保障"),
    ],
  },
];
export const pathPrompts: Record<string, string> = {
  "FIN-PROFIT": "一笔欠款周一到账，周五到期的债务付得出吗？",
  "FIN-BALANCE-WC": "经营现金增加，能否保证周五有钱还债？",
  "FIN-LIQUIDITY-DUE": "如果利润不变，增加存货会怎样影响经营现金？",
  "FIN-DISCOUNT": "固定票息的债券，市场收益率改变后，价格为什么会动？",
  "FIN-BOND-RATE": "同样的利率变化，为什么长短债的价格敏感度不同？",
  "FIN-DURATION": "把两年后的固定收款折到今天，该怎么计算？",
};

export const learningPaths = [
  {
    title: "从盈利到按时还债",
    steps: [
      {
        id: "FIN-PROFIT",
        label: "利润与回款",
        question: "已经确认了销售收入，发薪的钱在哪里？",
      },
      {
        id: "FIN-LIQUIDITY-DUE",
        label: "到期偿付",
        question: "周五要还的借款，周一到账的货款能用吗？",
      },
    ],
  },
  {
    title: "从折现到债券久期",
    steps: [
      {
        id: "FIN-DISCOUNT",
        label: "未来收款的现值",
        question: "两年后固定收一百元，今天值多少？",
      },
      {
        id: "FIN-BOND-RATE",
        label: "固定付款的价格",
        question: "市场收益率上升，原来固定票息的债券怎样定价？",
      },
      {
        id: "FIN-DURATION",
        label: "比较利率敏感度",
        question: "同一次收益率变化，长债与短债的价格反应有何不同？",
      },
    ],
  },
];

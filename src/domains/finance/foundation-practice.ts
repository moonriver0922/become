import type { Grounding } from "../../domain/curriculum";
import type { Guide } from "../../domain/general";
export const maturityId = "FIN-LIQUIDITY-DUE";
export const discountId = "FIN-DISCOUNT";
export const durationId = "FIN-DURATION";
export const presentValue = (
  amount: number,
  ratePercent: number,
  years: number,
) => amount / (1 + ratePercent / 100) ** years;
export function cashAtMaturity(early: boolean) {
  return 30 - 10 + (early ? 60 : 0) - 50;
}

const scenarios: Record<string, [string, string, string, string, string]> = {
  [maturityId]: [
    "周五的到期款",
    "一家印刷厂周五必须归还借款。",
    "周初可自由使用的现金 30 万元。周四发薪 10 万元，周五还债 50 万元，客户下周一支付 60 万元。没有其他收支或可用授信。",
    "周五差多少钱？把回款移到周三，哪一步改变了？",
    "先把现金按日期排好。赚到的钱能否用来还款，取决于它什么时候可以支配。",
  ],
  [discountId]: [
    "今天交割还是两年后收款",
    "工作室可选择现在收取 95 元，或两年后确定收取 100 元。",
    "同币种、无税费及违约；可比年有效回报 3%，每年复利。",
    "哪个方案今天值更多？如果只把回款延迟一年呢？",
    "把未来收款除以（一加年有效回报率）的年数次方，就能把两份报价放到同一天比较。",
  ],
  [durationId]: [
    "一笔利率变动，两种跌幅",
    "比较各自到期付 100 元的一年和五年零息债。",
    "无违约、无期权、无中间付款。两只债的年有效市场收益率都从 3% 升到 4%。",
    "哪只债的价格跌幅更大？如果利率反向变动，结论如何变化？",
    "固定收款折现的期数越多，同一收益率变化对价格百分比的影响越大。解释债券基金时还要核对持仓与利差。",
  ],
};
export function foundationGuide(g: Grounding): Guide | undefined {
  const scenario = scenarios[g.node.id];
  if (!scenario) return;
  const [title, context, material, question, explanation] = scenario;
  return {
    insight: title,
    explanation,
    example: material,
    practice: {
      title,
      context,
      material,
      question,
      outputForm: "explain",
      representation: "可改变条件的决策表",
      operation: question,
      criteria: g.node.rubric.criteria,
      reference: explanation,
      resourceNote: "原创简化情境，金额与利率仅用于推演。",
    },
  };
}

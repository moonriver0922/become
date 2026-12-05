import type { Guide } from "../../domain/general";
import type { Grounding } from "../../domain/curriculum";

export function workingCapitalGuide(grounding: Grounding): Guide {
  return {
    insight: "客户按时付款，经营现金也可能被新增库存占用。",
    explanation:
      "间接法从本期利润出发，按经营性应收和存货等项目的期间变动调整。",
    example:
      "简化情境：本期利润 40 万元，应收增加 20 万元，存货增加 10 万元，其他调整为零。",
    practice: {
      title: "追踪一季利润变成现金的过程",
      context: "你正在检查一家批发商本季度的经营现金。",
      material:
        "本期利润 40 万元，应收账款净增加 20 万元，存货净增加 10 万元。其余经营项目及非现金调整均为零。",
      question: "先预测经营现金，再改变存货的期间变动，解释哪一项占用了资金。",
      outputForm: "explain",
      representation: "可调的季度变动表",
      operation: "根据期间变动调节利润",
      criteria: grounding.node.rubric.criteria,
      reference:
        "初始情境为 40 − 20 − 10 = 10 万元。只使用期间变化，并检查其余调整。",
      resourceNote: "简化教学数据，口径参见 IAS 7 第20段。",
    },
  };
}

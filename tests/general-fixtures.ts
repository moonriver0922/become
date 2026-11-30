export const prefs = { minutes: 10, depth: "practical" as const };
export const plan = {
  title: "看懂相关与因果",
  goal: "判断一个关联结论是否足以支持因果推断",
  why: "读报道或工作数据时，决定是否能据此采取行动。",
  minutes: 10,
  diagnosticQuestion: "看到两件事同时变化，你会直接认定一件事导致另一件吗？",
  assumptions: [],
  tags: ["causal-reasoning"],
};
export const practice = {
  title: "解释一次观察",
  context: "一项团队观察显示，主动参加培训的人绩效较高。",
  material: "这是一个说明性观察，不是随机分配的试验。",
  question: "说明这项观察能支持什么结论，不能支持什么结论。",
  outputForm: "explain" as const,
  representation: "observation",
  operation: "explain evidential limits",
  criteria: [
    { id: "c1", description: "区分关联和因果", critical: true },
    { id: "c2", description: "指出可能的混杂", critical: true },
    { id: "c3", description: "提出有区分力的检查", critical: true },
  ],
  reference:
    "PRIVATE_REFERENCE: association is insufficient; consider selection/confounding; randomize or compare plausibly comparable groups.",
  resourceNote: "说明性工作场景，非真实公司统计。",
};
export const guide = {
  insight: "一起变化，不一定互为因果。",
  explanation: "观察到关联后，先寻找其他解释，再考虑如何区分。",
  example: "培训可能有效，也可能是更主动的人选择了培训。",
  practice,
};
export const transfer = {
  task: {
    ...practice,
    title: "审阅一份推广建议",
    context: "同事建议推广可选培训，因为参与者绩效更高。",
    question:
      "作为负责人，指出建议缺少的证据，并设计一个可以改变决策的小实验。",
    outputForm: "critique" as const,
    representation: "decision memo",
    operation: "critique and design a distinguishing test",
  },
  changes: ["operation", "representation", "purpose"],
  rationale: "从解释观察转为审查决策并设计试验。",
};
export const review = {
  selfContained: true,
  criteriaAligned: true,
  operationMatchesForm: true,
  freshContext: true,
  isNewApplication: true,
  sameSolutionPattern: false,
  dimensions: ["operation", "representation", "purpose"],
  reason: "不同的活动与输出要求。",
};
export const answer =
  "相关不能直接证明因果。参与者可能原本就更主动，这是混杂；可以随机分配培训机会再比较绩效。";
export const judgment = {
  criteria: [
    {
      id: "c1",
      status: "met",
      quote: "相关不能直接证明因果",
      feedback: "概念正确。",
    },
    {
      id: "c2",
      status: "met",
      quote: "参与者可能原本就更主动，这是混杂",
      feedback: "识别替代解释。",
    },
    {
      id: "c3",
      status: "met",
      quote: "可以随机分配培训机会再比较绩效",
      feedback: "给出有区分力的检查。",
    },
  ],
  expression: "清楚。",
  nextAction: "换一个情境再检查。",
};

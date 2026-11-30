export type Task = {
  id: string;
  family: string;
  title: string;
  a: { name: string; price: number; shares: number };
  b: { name: string; price: number; shares: number };
  missing: { a: number; b: number };
  solution: { marketA: number; marketB: number; larger: "A" | "B" | "equal" };
};
export const CONTENT_VERSION = "market-cap-v1";
export const RUBRIC_VERSION = "concept-reasoning-limits-v1";
export const reference = {
  title: "Investor.gov · Market Capitalization",
  url: "https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization",
  verifiedAt: "2026-11-28",
  note: "Formula reference; examples below are fictional, same currency, single share class.",
};
export const guidedTask: Task = {
  id: "guided",
  family: "worked",
  title: "先看一股，再看整体",
  a: { name: "青禾", price: 10, shares: 8 },
  b: { name: "远山", price: 40, shares: 1 },
  missing: { a: 12, b: 60 },
  solution: { marketA: 80, marketB: 40, larger: "A" },
};
export const assessments: Task[] = [
  {
    id: "orchard",
    family: "opposite",
    title: "两家公司的大小，由什么决定？",
    a: { name: "林间", price: 30, shares: 4 },
    b: { name: "海岸", price: 10, shares: 20 },
    missing: { a: 8, b: 90 },
    solution: { marketA: 120, marketB: 200, larger: "B" },
  },
  {
    id: "harbor",
    family: "equal",
    title: "股价不同，市值会相同吗？",
    a: { name: "星港", price: 12, shares: 15 },
    b: { name: "云桥", price: 60, shares: 3 },
    missing: { a: 16, b: 32 },
    solution: { marketA: 180, marketB: 180, larger: "equal" },
  },
  {
    id: "forest",
    family: "aligned",
    title: "换一组条件，再独立解释",
    a: { name: "南林", price: 25, shares: 12 },
    b: { name: "北原", price: 18, shares: 10 },
    missing: { a: 55, b: 11 },
    solution: { marketA: 300, marketB: 180, larger: "A" },
  },
  {
    id: "island",
    family: "transfer-large",
    title: "大股本，如何影响比较？",
    a: { name: "新岛", price: 4, shares: 90 },
    b: { name: "长河", price: 80, shares: 3 },
    missing: { a: 9, b: 70 },
    solution: { marketA: 360, marketB: 240, larger: "A" },
  },
  {
    id: "field",
    family: "transfer-equal",
    title: "没有更贵的一家公司？",
    a: { name: "牧野", price: 16, shares: 20 },
    b: { name: "石溪", price: 40, shares: 8 },
    missing: { a: 22, b: 100 },
    solution: { marketA: 320, marketB: 320, larger: "equal" },
  },
  {
    id: "valley",
    family: "transfer-small",
    title: "一次新的市值判断",
    a: { name: "松谷", price: 72, shares: 2 },
    b: { name: "平川", price: 9, shares: 24 },
    missing: { a: 44, b: 15 },
    solution: { marketA: 144, marketB: 216, larger: "B" },
  },
];
export type SourceQuestion = {
  id: string;
  title: string;
  url: string;
  verifiedAt: string;
  availability: string;
  captureMethod: string;
  usageNote: string;
  tags: string[];
  prerequisites: string[];
};
// Original question headings and availability verified in the signed-in browser, not copied answers.
export const sources: SourceQuestion[] = [
  {
    id: "zhihu-412200071",
    title: "为什么市值高的公司反而股价低？",
    url: "https://www.zhihu.com/question/412200071",
    verifiedAt: "2026-11-28",
    availability: "verified",
    captureMethod: "AI 浏览器逐条核验；待你审阅",
    usageNote:
      "仅保留题目标题与原题链接，不复制社区回答。页面可能需要知乎登录；社区观点不作为评估标准。",
    tags: ["market-cap"],
    prerequisites: ["independent"],
  },
  {
    id: "zhihu-477347222",
    title: "公司市值与股价之间有什么关系？为什么有这些关系？",
    url: "https://www.zhihu.com/question/477347222",
    verifiedAt: "2026-11-28",
    availability: "verified",
    captureMethod: "AI 浏览器逐条核验；待你审阅",
    usageNote:
      "仅保留题目标题与原题链接，不复制社区回答。限于股价、总股本与市值关系，复杂估值超出本单元。",
    tags: ["market-cap"],
    prerequisites: ["independent"],
  },
];

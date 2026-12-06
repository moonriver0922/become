import type { Session, ZhihuLink } from "../../domain/general";
import {
  questionsForConcept,
  registeredQuestion,
} from "../../domains/finance/question-registry";
import { tokenize } from "../retrieval/local";
import type { Env } from "../model-config";
import { discoverZhihuQuestions, knownLiveTitle } from "./questions";
const focus: Record<string, { query: string; terms: RegExp }> = {
  "FIN-PROFIT": {
    query: "净利润 现金流 应收账款",
    terms: /利润.{0,10}现金|现金流.{0,10}利润|权责发生|应收账款|发不出工资/,
  },
  "FIN-BALANCE-WC": {
    query: "经营现金流 营运资本 存货 应收账款",
    terms: /营运资[金本]|经营.{0,4}现金流|存货.{0,8}现金|应收.{0,8}现金/,
  },
  "FIN-BANK-LOAN": {
    query: "银行贷款创造存款",
    terms:
      /贷款.{0,10}(创造|派生|形成|产生|变成).{0,8}(货币|存款)|银行.{0,8}(创造|派生).{0,8}(存款|货币)|存款.{0,5}(创造|派生)|存款货币|贷款.{0,8}资产负债表/,
  },
  "FIN-BANK-SETTLE": {
    query: "跨行转账 银行 准备金 清算",
    terms:
      /跨行.{0,10}(转账|结算|清算|支付)|银行间.{0,10}(结算|清算|支付)|准备金.{0,10}(支付|结算|清算|转移)|央行.{0,6}清算/,
  },
  "FIN-TRADE-CREDIT": {
    query: "应付账款 存货 经营现金流",
    terms:
      /应付.{0,10}(现金流|账款|赊购|营运)|现金流.{0,10}(存货|应付|赊购|供应商)|营运资[金本].{0,10}现金|供应商.{0,8}账期/,
  },
  "FIN-LIQUIDITY-DUE": {
    query: "短期偿债能力",
    terms: /偿债|到期债务|还债|流动性缺口|资金链/,
  },
  "FIN-DISCOUNT": { query: "折现率", terms: /折现|贴现|现值|时间价值/ },
  "FIN-DURATION": {
    query: "债券久期",
    terms: /久期|利率敏感|长债.{0,12}短债|长期债.{0,12}短期债/,
  },
  "FIN-PE": { query: "市盈率 估值", terms: /市盈率|PE|估值/ },
  "FIN-BOND-RATE": {
    query: "债券价格 利率 收益率",
    terms: /债券.{0,8}(价格|利率|收益率)|利率.{0,8}债/,
  },
  "FIN-LEVERAGE": {
    query: "杠杆 ETF 损耗",
    terms: /杠杆.{0,6}(ETF|基金|损耗|磨损)|单日杠杆/,
  },
  "FIN-INFLATION": {
    query: "通胀 实际利率 购买力",
    terms: /通胀|通货膨胀|实际利率|购买力/,
  },
  "FIN-APR-IRR": {
    query: "分期 实际年化利率 IRR",
    terms: /分期.{0,8}(利率|费率|手续费)|IRR|实际年化|等额本息/,
  },
  "FIN-DIVIDEND-TRAP": {
    query: "高股息 除权 填权 分红",
    terms: /股息|分红|除权|填权/,
  },
  "FIN-INDEX-FEE": {
    query: "基金 管理费 费率 复利",
    terms: /基金.{0,8}(费率|管理费|托管费)|指数基金.{0,8}费/,
  },
  "FIN-DIVERSIFY": {
    query: "资产配置 分散投资 相关性",
    terms: /分散.{0,6}(投资|风险)|资产配置|相关性/,
  },
};
// These threads are neighboring applications. They do not resolve a whole thread to one objective.
const extensions: Record<string, { key: string; reason: string }> = {
  "FIN-LIQUIDITY-DUE": {
    key: "2074303323461654487",
    reason: "原帖讨论利润和现金的重要性，可以用付款日期解释其中一种情形。",
  },
  "FIN-DISCOUNT": {
    key: "1893663982423860612",
    reason: "学会按给定利率折现后，原帖更进一步追问估值模型怎样选择折现率。",
  },
  "FIN-DURATION": {
    key: "429046614",
    reason: "原帖问债基为何波动。久期可以解释利率变化带来的那部分。",
  },
};
const stop = new Set([
  "如果",
  "怎么",
  "什么",
  "可能",
  "那么",
  "时候",
  "为什么",
  "怎样",
  "这个",
  "如何",
  "一个",
  "是否",
  "哪些",
  "可以",
  "自己",
  "应该",
  "现在",
  "比较",
  "没有",
  "我们",
  "需要",
]);
export async function relatedQuestions(s: Session, env: Env) {
  const started = Date.now();
  const unit = s.grounding?.node.id;
  const neighbor = unit;
  const specific = unit && focus[unit];
  const extra = unit && extensions[unit];
  const seeds = [
    ...(neighbor ? questionsForConcept(neighbor) : []),
    ...(extra
      ? [{ ...registeredQuestion(extra.key), teaser: extra.reason }]
      : []),
  ];
  const query = specific ? specific.query : s.topic;
  const terms = [
    ...new Set(tokenize(query).filter((t) => t.length > 1 && !stop.has(t))),
  ];
  const response = await discoverZhihuQuestions({
    query,
    nodeId: neighbor,
    count: 3,
    env,
  });
  const options: ZhihuLink[] = [
    ...response.items,
    ...seeds.map((q) => ({ ...q, reason: q.teaser })),
  ];
  const distinct = new Map(options.map((q) => [q.url, q]));
  const items = [...distinct.values()]
    .map((q) => {
      const overlap = terms.filter((t) => q.title.includes(t));
      const curated = seeds.find((seed) => seed.url === q.url);
      if (
        !curated &&
        (specific ? !specific.terms.test(q.title) : overlap.length < 2)
      )
        return { q, score: 0, reason: "" };
      if (specific && specific.terms.test(q.title))
        return {
          q,
          score: 4 + overlap.length,
          reason:
            curated?.teaser ||
            (q.source === "live_api"
              ? `知乎实时相关讨论（相邻参考 · ${specific.query}）`
              : "原帖直接讨论" + specific.query),
        };
      return {
        q,
        score: overlap.length * 2 + (curated ? 1 : 0),
        reason:
          curated?.teaser ||
          (overlap.length
            ? (q.source === "live_api" ? "知乎实时相邻讨论 · 涉及" : "同样涉及") +
              overlap.slice(0, 3).join("、")
            : ""),
      };
    })
    .filter((x) => x.score > 0 && x.q.url !== s.originQuestion?.url)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ q, reason }) => ({ ...q, reason }));
  return { items, ms: Date.now() - started };
}
export function verifiedReplyTarget(s: Session, url: string): ZhihuLink {
  if (s.replyTargets?.[url]?.url === url) return s.replyTargets[url];
  if (s.originQuestion?.url === url) return s.originQuestion;
  const match = /^https:\/\/www\.zhihu\.com\/question\/(\d+)$/.exec(url);
  if (!match) throw Error("需要有效的知乎问题链接。");
  try {
    const q = registeredQuestion(match[1]);
    return { ...q, reason: q.teaser };
  } catch {
    const title = knownLiveTitle(url);
    if (!title) throw Error("原帖信息已过期，请重新匹配。");
    return {
      id: "zhihu-" + match[1],
      title,
      url,
      source: "live_api",
      verifiedAt: new Date().toISOString().slice(0, 10),
    };
  }
}

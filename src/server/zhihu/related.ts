import type { Session, ZhihuLink } from "../../domain/general";
import {
  questionsForConcept,
  registeredQuestion,
} from "../../domains/finance/question-registry";
import { tokenize } from "../retrieval/local";
import type { Env } from "../model-config";
import { discoverZhihuQuestions, knownLiveTitle } from "./questions";
const focus: Record<string, { query: string; terms: RegExp }> = {
  "FIN-BANK-LOAN":{query:"银行贷款创造存款",terms:/贷款.{0,9}(创造|派生|形成|产生).{0,8}(货币|存款)|银行.{0,5}(创造|派生).{0,7}(存款|货币)|存款.{0,4}创造|存款货币/},
  "FIN-BANK-SETTLE":{query:"跨行转账 银行 准备金 清算",terms:/跨行.{0,8}(转账|结算|清算|支付)|银行间.{0,8}(结算|清算|支付)|准备金.{0,8}(支付|结算|清算)/},
  "FIN-TRADE-CREDIT":{query:"应付账款 存货 经营现金流",terms:/应付.{0,8}现金流|现金流.{0,8}(存货|应付)|营运资[金本].{0,8}现金/},
  "FIN-LIQUIDITY-DUE": {
    query: "短期偿债能力",
    terms: /偿债|到期债务|还债|流动性缺口|资金链/,
  },
  "FIN-DISCOUNT": { query: "折现率", terms: /折现|贴现|现值|时间价值/ },
  "FIN-DURATION": {
    query: "债券久期",
    terms: /久期|利率敏感|长债.{0,12}短债|长期债.{0,12}短期债/,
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
          reason: curated?.teaser || "原帖直接讨论" + specific.query,
        };
      return {
        q,
        score: overlap.length * 2 + (curated ? 1 : 0),
        reason:
          curated?.teaser ||
          (overlap.length ? "同样涉及" + overlap.slice(0, 3).join("、") : ""),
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

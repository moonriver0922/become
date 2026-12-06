import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { PackZhihuQuestion } from "../../domain/curriculum";
import { extractZhihuQuestionUrl, type ZhihuLink } from "../../domain/general";
import { getAllFinanceNodes } from "../finance-pack";
import { shouldUseZhihuHttp, zhihuHttpRunner } from "./http-runner";

const execFileAsync = promisify(execFile);
const DEFAULT_CLI_PATH = join(
  homedir(),
  "Library",
  "Application Support",
  "zhihu-cli",
  "current",
  "zhihu-cli",
);
const CACHE_TTL_MS = 15 * 60 * 1000;

export type ZhihuEnv = Record<string, string | undefined>;
export type ZhihuRunner = (
  args: string[],
  env: ZhihuEnv,
) => Promise<string>;

export type ZhihuDiscoveryResult = {
  mode: "live_api" | "verified_seed";
  items: ZhihuLink[];
  checkedAt: number;
  note: string;
};

const NODE_RELEVANCE_TERMS: Record<string, string[]> = {
  "FIN-LEVERAGE": ["杠杆", "etf", "做多", "波动", "爆仓", "纳指", "损耗", "倍", "基金"],
  "FIN-OWNERSHIP": ["股价", "市值", "股本", "股票", "股权", "所有权"],
  "FIN-INFLATION": ["通胀", "通货膨胀", "存款", "贬值", "购买力", "物价", "利率"],
  "FIN-BOND-RATE": ["债基", "债券", "国债", "利率", "回撤", "久期", "固收"],
  "FIN-PROFIT": ["利润", "净利润", "现金流", "营收", "财报", "应收"],
  "FIN-APR-IRR": ["分期", "利率", "irr", "apr", "储蓄险", "单利", "复利", "手续费", "信用卡"],
  "FIN-FX-CARRY": ["美元", "汇率", "外币", "结汇", "购汇", "利差", "人民币", "存款"],
  "FIN-EPS": ["每股收益", "eps", "股息", "分红", "摊薄", "增发", "普通股", "利润"],
  "FIN-DIVIDEND-TRAP": ["股息", "分红", "除息", "红利", "派息", "收息", "现金流"],
  "FIN-INDEX-FEE": ["指数基金", "主动基金", "费率", "管理费", "etf", "基金"],
  "FIN-PE": ["市盈率", "pe", "p/e", "估值", "低估", "分红", "盈利", "周期"],
  "FIN-DIVERSIFY": ["分散", "集中", "相关性", "资产配置", "再平衡", "组合", "基金"],
};

const PROMO_SPAM_RE =
  /看广告赚收益|保费折扣|免费领|加微信|私信领|返佣|代理加盟|开户送|限时折扣/;

export function isLowQualityPromo(title: string): boolean {
  return PROMO_SPAM_RE.test(title);
}

const cache = new Map<string, { expiresAt: number; result: ZhihuDiscoveryResult }>();
const searchCache = new Map<string, { expiresAt: number; result: ZhihuSearchResult }>();
const answerCache = new Map<string, { expiresAt: number; result: ZhihuAnswerSummaryResult }>();

export type ZhihuContentItem = {
  id: string;
  title: string;
  contentType: "Question" | "Answer" | "Article";
  url: string;
  questionUrl: string | null;
  voteUpCount: number;
  authorName: string;
  authorBadge: string;
  excerpt: string;
  source: "live_api" | "verified_seed";
};

export type ZhihuSearchResult = {
  mode: "live_api" | "verified_seed";
  query: string;
  items: ZhihuContentItem[];
  checkedAt: number;
  note: string;
};

export type ZhihuAnswerSummaryItem = {
  url: string;
  contentType: string;
  summary: string;
};

export type ZhihuAnswerSummaryResult = {
  mode: "live_api" | "unavailable";
  questionUrl: string;
  items: ZhihuAnswerSummaryItem[];
  checkedAt: number;
  note: string;
};

export function canonicalZhihuUrl(raw: string): string | null {
  return extractZhihuQuestionUrl(raw);
}

export function cleanZhihuLinkUrl(raw: string): string | null {
  const trimmed = String(raw || "").trim();
  const q = extractZhihuQuestionUrl(trimmed);
  if (q && /\/question\/\d+\/?(?:\?.*)?$/.test(trimmed)) return q;
  try {
    const u = new URL(trimmed);
    if (
      u.protocol !== "https:" ||
      (u.hostname !== "www.zhihu.com" && u.hostname !== "zhuanlan.zhihu.com")
    ) {
      return null;
    }
    return `${u.origin}${u.pathname}`;
  } catch {
    return null;
  }
}

export function knownLiveTitle(url: string) {
  const now = Date.now();
  for (const hit of searchCache.values()) {
    if (hit.expiresAt <= now || hit.result.mode !== "live_api") continue;
    const q = hit.result.items.find(item => item.questionUrl === url && item.contentType === "Question");
    if (q) return q.title;
  }
  for (const hit of cache.values()) {
    if (hit.expiresAt <= now || hit.result.mode !== "live_api") continue;
    const q = hit.result.items.find(item => item.source === "live_api" && item.url === url);
    if (q) return q.title;
  }
  return undefined;
}
export function clearZhihuQuestionCache() {
  cache.clear();
  searchCache.clear();
  answerCache.clear();
}

export function isRelevantToNode(nodeId: string, title: string): boolean {
  const terms = NODE_RELEVANCE_TERMS[nodeId];
  if (!terms) return true;
  const lower = title.toLowerCase();
  return terms.some((t) => lower.includes(t));
}

function seedQuestionsForNode(nodeId?: string): ZhihuLink[] {
  const nodes = getAllFinanceNodes();
  const list: PackZhihuQuestion[] = nodeId
    ? nodes.find((n) => n.id === nodeId)?.zhihuQuestions || []
    : nodes.flatMap((n) => n.zhihuQuestions);
  const seen = new Set<string>();
  const out: ZhihuLink[] = [];
  for (const q of list) {
    const url = canonicalZhihuUrl(q.url);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push({
      id: q.id,
      title: q.title,
      url,
      source: q.source,
      verifiedAt: q.verifiedAt,
      reason: q.teaser,
    });
  }
  return out;
}

const defaultRunner: ZhihuRunner = async (args, env) => {
  const bin = env.ZHIHU_CLI_PATH || DEFAULT_CLI_PATH;
  if (shouldUseZhihuHttp(env, bin)) {
    return zhihuHttpRunner(args, env);
  }
  const { stdout } = await execFileAsync(bin, args, {
    env: env as NodeJS.ProcessEnv,
    timeout: 30000,
    maxBuffer: 512 * 1024,
  });
  return stdout;
};

export async function discoverZhihuQuestions(options: {
  query: string;
  nodeId?: string;
  count?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuDiscoveryResult> {
  const now = options.now ?? Date.now();
  const env = options.env ?? process.env;
  const count = Math.min(Math.max(options.count ?? 5, 1), 6);
  const seeds = seedQuestionsForNode(options.nodeId);
  const cacheKey = `${options.nodeId || "free"}:${options.query.trim()}:${count}`;
  const hit = cache.get(cacheKey);
  if (hit && hit.expiresAt > now) return hit.result;

  if (!env.ZHIHU_ACCESS_SECRET?.trim()) {
    return {
      mode: "verified_seed",
      items: seeds,
      checkedAt: now,
      note: "使用本地已核验的知乎真实问题库（未启用实时知乎 CLI 凭证）。",
    };
  }

  try {
    const runner = options.runner ?? defaultRunner;
    const stdout = await runner(
      [
        "question",
        "recommend",
        "--query",
        options.query.trim(),
        "--count",
        String(count),
        "--timeout",
        "28s",
      ],
      env,
    );
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: { Items?: { Title?: string; Url?: string }[] };
    };
    if (parsed.Code !== 0) throw Error("Zhihu CLI returned non-zero code");
    const today = new Date(now).toISOString().slice(0, 10);
    const seen = new Set<string>();
    const liveItems: ZhihuLink[] = [];
    for (const raw of parsed.Data?.Items || []) {
      const title = String(raw.Title || "").trim();
      const url = canonicalZhihuUrl(String(raw.Url || ""));
      if (!title || !url || seen.has(url) || isLowQualityPromo(title)) continue;
      if (options.nodeId && !isRelevantToNode(options.nodeId, title)) continue;
      seen.add(url);
      const qid = url.split("/").pop() || "q";
      liveItems.push({
        id: `zhihu-${qid}`,
        title,
        url,
        source: "live_api",
        verifiedAt: today,
        reason: "通过知乎开放平台问题发现接口实时匹配",
      });
    }
    const merged = [...liveItems];
    for (const s of seeds) {
      if (!seen.has(s.url)) {
        seen.add(s.url);
        merged.push(s);
      }
    }
    const result: ZhihuDiscoveryResult = {
      mode: liveItems.length > 0 ? "live_api" : "verified_seed",
      items: merged.slice(0, 6),
      checkedAt: now,
      note:
        liveItems.length > 0
          ? `已通过官方 Zhihu CLI 实时拉取 ${liveItems.length} 条真实问题。`
          : "实时召回未命中当前节点相关问题，已回退到已核验真实问题库。",
    };
    cache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
    return result;
  } catch {
    return {
      mode: "verified_seed",
      items: seeds,
      checkedAt: now,
      note: "实时知乎问题服务暂不可用，已使用本地已核验真实问题库。",
    };
  }
}

export function pickTargetZhihuQuestion(params: {
  nodeId?: string | null;
  originUrl?: string | null;
  exposedUrls?: string[];
  candidates?: ZhihuLink[];
}): ZhihuLink | null {
  const blocked = new Set(
    [params.originUrl, ...(params.exposedUrls || [])]
      .filter(Boolean)
      .map((u) => canonicalZhihuUrl(String(u)) || String(u)),
  );
  const pool = [
    ...(params.candidates || []),
    ...(params.nodeId ? seedQuestionsForNode(params.nodeId) : []),
  ];
  const fresh = pool.find((q) => !blocked.has(q.url));
  if (fresh) return fresh;
  return pool[0] || null;
}

function seedSearchFallback(query: string): ZhihuContentItem[] {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const allSeeds = seedQuestionsForNode();
  const scored = allSeeds
    .map((item) => {
      const hay = `${item.title} ${item.reason || ""}`.toLowerCase();
      const hits = tokens.reduce((n, t) => (hay.includes(t) ? n + 1 : n), 0);
      return { item, hits };
    })
    .sort((a, b) => b.hits - a.hits);
  const picked = scored.filter((s) => s.hits > 0).length
    ? scored.filter((s) => s.hits > 0).slice(0, 5)
    : scored.slice(0, 4);
  return picked.map(({ item }) => ({
    id: item.id,
    title: item.title,
    contentType: "Question" as const,
    url: item.url,
    questionUrl: item.url,
    voteUpCount: 0,
    authorName: "知乎已核验议题",
    authorBadge: "",
    excerpt: item.reason || "",
    source: "verified_seed" as const,
  }));
}

export async function searchZhihuContent(options: {
  query: string;
  count?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuSearchResult> {
  const now = options.now ?? Date.now();
  const env = options.env ?? process.env;
  const query = options.query.trim();
  const count = Math.min(Math.max(options.count ?? 6, 1), 8);
  const fallback = seedSearchFallback(query);
  if (!query) {
    return {
      mode: "verified_seed",
      query: "",
      items: fallback,
      checkedAt: now,
      note: "已展示本地核验的知乎真实议题。",
    };
  }

  const cacheKey = `${query}:${count}`;
  const hit = searchCache.get(cacheKey);
  if (hit && hit.expiresAt > now) return hit.result;

  if (!env.ZHIHU_ACCESS_SECRET?.trim()) {
    return {
      mode: "verified_seed",
      query,
      items: fallback,
      checkedAt: now,
      note: "未启用实时知乎 CLI 凭证，已从本地核验议题库匹配相关问题。",
    };
  }

  try {
    const runner = options.runner ?? defaultRunner;
    const stdout = await runner(
      [
        "search",
        "zhihu",
        "--query",
        query,
        "--count",
        String(count),
        "--timeout",
        "28s",
      ],
      env,
    );
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: {
        Items?: {
          Title?: string;
          ContentType?: string;
          ContentID?: string;
          ContentText?: string;
          Url?: string;
          VoteUpCount?: number;
          AuthorName?: string;
          AuthorBadgeText?: string;
        }[];
      };
    };
    if (parsed.Code !== 0) throw Error("Zhihu search returned non-zero code");
    const seen = new Set<string>();
    const items: ZhihuContentItem[] = [];
    for (const raw of parsed.Data?.Items || []) {
      const title = String(raw.Title || "")
        .replace(/\s*-\s*知乎\s*$/, "")
        .trim();
      const url = cleanZhihuLinkUrl(String(raw.Url || ""));
      if (!title || !url || isLowQualityPromo(title)) continue;
      const questionUrl = canonicalZhihuUrl(url);
      const dedupeKey = questionUrl || url;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const rawType = String(raw.ContentType || "");
      const contentType: "Question" | "Answer" | "Article" =
        rawType === "Article"
          ? "Article"
          : rawType === "Answer"
            ? "Answer"
            : "Question";
      const excerpt = String(raw.ContentText || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140);
      items.push({
        id: String(raw.ContentID || dedupeKey),
        title,
        contentType,
        url,
        questionUrl,
        voteUpCount: Number(raw.VoteUpCount || 0),
        authorName: String(raw.AuthorName || "").trim(),
        authorBadge: String(raw.AuthorBadgeText || "").trim(),
        excerpt,
        source: "live_api",
      });
    }
    items.sort((a, b) => b.voteUpCount - a.voteUpCount);
    const result: ZhihuSearchResult =
      items.length > 0
        ? {
            mode: "live_api",
            query,
            items: items.slice(0, 6),
            checkedAt: now,
            note: `通过官方知乎搜索拉取 ${Math.min(items.length, 6)} 条真实问答与专栏内容（已过滤推广噪声）。`,
          }
        : {
            mode: "verified_seed",
            query,
            items: fallback,
            checkedAt: now,
            note: "未命中高质量实时条目，已展示本地已核验议题。",
          };
    searchCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
    return result;
  } catch {
    return {
      mode: "verified_seed",
      query,
      items: fallback,
      checkedAt: now,
      note: "实时知乎搜索暂不可用，已展示本地已核验议题。",
    };
  }
}

export async function fetchZhihuAnswerSummaries(options: {
  questionUrl: string;
  limit?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuAnswerSummaryResult> {
  const now = options.now ?? Date.now();
  const env = options.env ?? process.env;
  const questionUrl = canonicalZhihuUrl(options.questionUrl);
  const limit = Math.min(Math.max(options.limit ?? 3, 1), 4);
  if (!questionUrl) {
    return {
      mode: "unavailable",
      questionUrl: options.questionUrl,
      items: [],
      checkedAt: now,
      note: "仅支持规范的知乎问题链接读取回答摘要。",
    };
  }

  const cacheKey = `${questionUrl}:${limit}`;
  const hit = answerCache.get(cacheKey);
  if (hit && hit.expiresAt > now) return hit.result;

  if (!env.ZHIHU_ACCESS_SECRET?.trim()) {
    return {
      mode: "unavailable",
      questionUrl,
      items: [],
      checkedAt: now,
      note: "未启用实时知乎 CLI 凭证，暂不拉取社区回答摘要。",
    };
  }

  try {
    const runner = options.runner ?? defaultRunner;
    const stdout = await runner(
      [
        "question",
        "answers",
        "--question-url",
        questionUrl,
        "--timeout",
        "28s",
      ],
      env,
    );
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: {
        Items?: {
          Url?: string;
          ContentType?: string;
          Summary?: string;
        }[];
      };
    };
    if (parsed.Code !== 0) throw Error("Zhihu answers returned non-zero code");
    const items: ZhihuAnswerSummaryItem[] = [];
    for (const raw of parsed.Data?.Items || []) {
      const url = cleanZhihuLinkUrl(String(raw.Url || ""));
      const summary = String(raw.Summary || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 240);
      if (!url || summary.length < 20) continue;
      items.push({
        url,
        contentType: String(raw.ContentType || "answer"),
        summary,
      });
      if (items.length >= limit) break;
    }
    const result: ZhihuAnswerSummaryResult = {
      mode: items.length > 0 ? "live_api" : "unavailable",
      questionUrl,
      items,
      checkedAt: now,
      note:
        items.length > 0
          ? "以上摘自知乎公开讨论摘要，仅反映社区观点分歧，不作为知识权威依据或评分标准。"
          : "当前问题暂无可展示的公开回答摘要。",
    };
    answerCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
    return result;
  } catch {
    return {
      mode: "unavailable",
      questionUrl,
      items: [],
      checkedAt: now,
      note: "社区回答摘要暂时无法拉取，不影响正常学习与检验。",
    };
  }
}

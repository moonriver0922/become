import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { PackZhihuQuestion } from "../../domain/curriculum";
import { extractZhihuQuestionUrl, type ZhihuLink } from "../../domain/general";
import { getAllFinanceNodes } from "../finance-pack";

const execFileAsync = promisify(execFile);
const DEFAULT_CLI_PATH =
  "/Users/wangguosheng/Library/Application Support/zhihu-cli/current/zhihu-cli";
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
  "FIN-PROFIT": ["利润", "净利润", "现金流", "营收", "财报", "应收"],
  "FIN-EPS": ["每股收益", "eps", "股息", "分红", "摊薄", "增发", "普通股", "利润"],
  "FIN-PE": ["市盈率", "pe", "p/e", "估值", "低估", "分红", "盈利"],
};

const cache = new Map<string, { expiresAt: number; result: ZhihuDiscoveryResult }>();

export function canonicalZhihuUrl(raw: string): string | null {
  return extractZhihuQuestionUrl(raw);
}

export function clearZhihuQuestionCache() {
  cache.clear();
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
      if (!title || !url || seen.has(url)) continue;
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

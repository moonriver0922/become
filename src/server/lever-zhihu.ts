import { execFile } from "node:child_process";
import { homedir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { extractZhihuQuestionUrl } from "../domain/general";
import type {
  LeverStarter,
  ZhihuAnswerSnippet,
  ZhihuDiscoverItem,
  ZhihuHotItem,
  ZhihuQuotaItem,
} from "../domain/lever";
import { shouldUseZhihuHttp, zhihuHttpRunner } from "./zhihu/http-runner";
import {
  cleanZhihuLinkUrl,
  discoverZhihuQuestions,
  isLowQualityPromo,
  knownLiveTitle,
  searchZhihuContent,
  type ZhihuEnv,
  type ZhihuRunner,
} from "./zhihu/questions";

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
const HOT_CACHE_TTL_MS = 30 * 60 * 1000;

const defaultRunner: ZhihuRunner = async (args, env) => {
  const bin = env.ZHIHU_CLI_PATH || DEFAULT_CLI_PATH;
  if (shouldUseZhihuHttp(env, bin)) {
    return zhihuHttpRunner(args, env);
  }
  const { stdout } = await execFileAsync(bin, args, {
    env: env as NodeJS.ProcessEnv,
    timeout: 30000,
    maxBuffer: 1024 * 1024,
  });
  return stdout;
};

/**
 * Four cross-domain real Zhihu questions verified directly via official zhihu-cli
 * on 2026-12-06. Clicking any starter enters 100% the exact same unified engine
 * as any searched, hot-list, pasted, or typed question.
 */
export const LEVER_STARTERS: LeverStarter[] = [
  {
    id: "starter-fridge",
    domain: "生活科学",
    actionCue: "亲自推演",
    title: "把冰箱门一直敞开，能不能给整个房间降温？",
    url: "https://www.zhihu.com/question/2089681005284176799",
    verifiedAt: "2026-12-06",
    beforeHints: [
      "能吧，冷气一直吹出来应该能凉快一点。",
      "不能，冰箱背面散热也在屋里，合在一起反而更热。",
    ],
  },
  {
    id: "starter-mortgage",
    domain: "商业与理财",
    actionCue: "检验前提",
    title: "手里有笔闲钱，选择提前还房贷还是用于投资更划算？",
    url: "https://www.zhihu.com/question/1978057953316733169",
    verifiedAt: "2026-12-06",
    beforeHints: [
      "只要投资收益跑不赢房贷利率，就应该优先提前还掉。",
      "不能只看利率，手头留够流动性和应急现金更重要。",
    ],
  },
  {
    id: "starter-career",
    domain: "职场与选择",
    actionCue: "比较视角",
    title: "在国企工作，稳定和成长真的不可兼得吗？",
    url: "https://www.zhihu.com/question/1983858000163800466",
    verifiedAt: "2026-12-06",
    beforeHints: [
      "大概率不可兼得，太稳定的地方缺少挑战，容易消磨成长。",
      "不一定冲突，关键看具体岗位内容和自己的主动空间。",
    ],
  },
  {
    id: "starter-expression",
    domain: "思考与表达",
    actionCue: "动手改写",
    title: "为什么有些人明明逻辑清晰，却总是无法清晰地表达出来？",
    url: "https://www.zhihu.com/question/2040391971181679913",
    verifiedAt: "2026-12-06",
    beforeHints: [
      "脑子转得快但嘴笨或紧张，组织语言跟不上思路。",
      "所谓脑子里清晰往往跳过太多前提，讲给听众时才暴露断层。",
    ],
  },
];

export type LeverSearchItem = {
  title: string;
  url: string;
  excerpt: string;
  voteUpCount: number;
  source: "live_api" | "verified_starter" | "unverified_link";
};

export type LeverSearchResponse = {
  mode: "live_api" | "unavailable";
  query: string;
  items: LeverSearchItem[];
  note: string;
};

export type ZhihuHotResponse = {
  mode: "live_api" | "unavailable";
  items: ZhihuHotItem[];
  checkedAt: number;
  note: string;
};

export type ZhihuDiscoverResponse = {
  mode: "live_api" | "unavailable";
  items: ZhihuDiscoverItem[];
  batch: number;
  checkedAt: number;
  note: string;
};

export type ZhihuConnectionStatus =
  | "live_verified"
  | "configured"
  | "unconfigured";

export type AnswerPageResult = {
  mode: "live_api" | "unavailable";
  items: ZhihuAnswerSnippet[];
  nextOffset: number | null;
  isEnd: boolean;
  note: string;
};

export type QuestionContextResult = {
  questionTitle: string;
  /** Exact Zhihu question URL ONLY when the question itself is a known Zhihu question (P0-2) */
  questionUrl: string | null;
  /** Separate related Zhihu thread discovered for a free user question (P0-2) */
  relatedQuestionUrl: string | null;
  relatedQuestionTitle: string | null;
  answers: ZhihuAnswerSnippet[];
  nextOffset: number | null;
  isEnd: boolean;
  mode: "live_api" | "unavailable";
  note: string;
};

const hotCache = new Map<string, { expiresAt: number; result: ZhihuHotResponse }>();
const inFlightHot = new Map<string, Promise<ZhihuHotResponse>>();
const discoverCache = new Map<
  string,
  { expiresAt: number; result: ZhihuDiscoverResponse }
>();
const inFlightDiscover = new Map<string, Promise<ZhihuDiscoverResponse>>();
const answerPageCache = new Map<
  string,
  { expiresAt: number; result: AnswerPageResult }
>();

let lastZhihuLiveVerifiedAt: number | null = null;

export function markZhihuLiveSuccess(ts = Date.now()): void {
  lastZhihuLiveVerifiedAt = ts;
}

export function markZhihuLiveFailed(): void {
  lastZhihuLiveVerifiedAt = null;
}

export function resetZhihuLiveStatusForTest(): void {
  lastZhihuLiveVerifiedAt = null;
}

export function getZhihuConnectionStatus(
  env: ZhihuEnv = process.env,
): ZhihuConnectionStatus {
  if (!env.ZHIHU_ACCESS_SECRET?.trim()) return "unconfigured";
  return lastZhihuLiveVerifiedAt !== null ? "live_verified" : "configured";
}
type RichSearchItem = {
  title: string;
  url: string;
  questionUrl: string | null;
  contentType: string;
  summary: string;
  authorName?: string;
  authorBadgeText?: string;
  voteUpCount?: number;
  commentCount?: number;
  editTime?: number;
  authorityLevel?: string;
  commentSnippets?: string[];
};
const richSearchCache = new Map<string, { expiresAt: number; items: RichSearchItem[] }>();
const quotaCache = new Map<string, { expiresAt: number; result: ZhihuQuotaResponse }>();
const inFlightContext = new Map<string, Promise<QuestionContextResult>>();

export type ZhihuQuotaResponse = {
  mode: "live_api" | "unavailable";
  items: ZhihuQuotaItem[];
  checkedAt: number;
  note: string;
};

/**
 * Queries official zero-cost `GET /api/v1/quota` (or `zhihu-cli quota`) to
 * surface real remaining daily Zhihu Open Platform quotas in Settings.
 */
export async function fetchZhihuQuota(options?: {
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuQuotaResponse> {
  const now = options?.now ?? Date.now();
  const env = options?.env ?? process.env;
  const cacheKey = "quota:core";

  if (!options?.runner) {
    const hit = quotaCache.get(cacheKey);
    if (hit && hit.expiresAt > now) return hit.result;
  }

  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options?.runner) {
    return {
      mode: "unavailable",
      items: [],
      checkedAt: now,
      note: "未配置知乎接口密钥。",
    };
  }

  try {
    const runner = options?.runner ?? defaultRunner;
    const stdout = await runner(
      [
        "quota",
        "--api-id",
        "hot_list",
        "--api-id",
        "zhihu_search",
        "--api-id",
        "question_discovery",
        "--timeout",
        "15s",
      ],
      env,
    );
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: Array<{
        APIID?: string;
        APIName?: string;
        TotalQuota?: number;
        TotalUsed?: number;
        RemainingQuota?: number;
      }>;
    };
    if (parsed.Code !== 0 || !Array.isArray(parsed.Data)) {
      throw Error("Zhihu quota returned unexpected response");
    }
    const items: ZhihuQuotaItem[] = parsed.Data.filter(
      (d) => typeof d.APIID === "string" && d.APIID.length > 0,
    ).map((d) => ({
      apiId: String(d.APIID),
      apiName: String(d.APIName || d.APIID),
      totalQuota: Number(d.TotalQuota || 0),
      totalUsed: Number(d.TotalUsed || 0),
      remainingQuota: Number(d.RemainingQuota || 0),
    }));
    const result: ZhihuQuotaResponse = {
      mode: items.length > 0 ? "live_api" : "unavailable",
      items,
      checkedAt: now,
      note: items.length > 0 ? "实时同步自知乎开放平台（不消耗业务额度）" : "暂无额度数据。",
    };
    if (items.length > 0) markZhihuLiveSuccess(now);
    if (!options?.runner) {
      quotaCache.set(cacheKey, { expiresAt: now + 2 * 60 * 1000, result });
    }
    return result;
  } catch {
    return {
      mode: "unavailable",
      items: [],
      checkedAt: now,
      note: "暂无法读取知乎开放平台实时额度。",
    };
  }
}

function cleanSummaryText(raw: string, maxLen = 1200): string {
  const cleaned = String(raw || "")
    .replace(/<\/?em>/gi, "")
    .replace(/\[\s*(?:图片|视频|音频|语音|动图|表情|链接卡片)\s*\]/g, "")
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n")
    .trim();
  if (cleaned.length <= maxLen) return cleaned;
  const head = cleaned.slice(0, maxLen);
  const re = /[。！？?!](?:[”"’'）】》])?/g;
  let lastEnd = -1;
  let match: RegExpExecArray | null;
  while ((match = re.exec(head)) !== null) {
    lastEnd = match.index + match[0].length;
  }
  if (lastEnd >= Math.floor(maxLen * 0.65)) {
    return head.slice(0, lastEnd).trim();
  }
  return head.trimEnd();
}

/**
 * Fetches rich Zhihu answer excerpts (often 600–1200 chars with AuthorName,
 * VoteUpCount, and selected CommentInfoList) via official `zhihu-cli search zhihu`,
 * deduplicated by answer URL rather than question URL so multiple high-vote
 * answers under the exact same question survive intact.
 */
async function fetchRichAnswersFromSearch(options: {
  query: string;
  count?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<RichSearchItem[]> {
  const query = options.query.trim();
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now();
  const count = Math.min(Math.max(options.count ?? 8, 3), 10);
  if (!query) return [];
  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options.runner) return [];

  const cacheKey = `${query}:${count}`;
  if (!options.runner) {
    const hit = richSearchCache.get(cacheKey);
    if (hit && hit.expiresAt > now) return hit.items;
  }

  try {
    const runner = options.runner ?? defaultRunner;
    const stdout = await runner(
      ["search", "zhihu", "--query", query, "--count", String(count), "--timeout", "24s"],
      env,
    );
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: {
        Items?: {
          Title?: string;
          ContentType?: string;
          ContentText?: string;
          Url?: string;
          VoteUpCount?: number;
          CommentCount?: number;
          AuthorName?: string;
          AuthorBadgeText?: string;
          EditTime?: number;
          AuthorityLevel?: string;
          CommentInfoList?: { Content?: string }[];
        }[];
      };
    };
    if (parsed.Code !== 0) return [];

    const seenUrls = new Set<string>();
    const items: RichSearchItem[] = [];
    for (const raw of parsed.Data?.Items || []) {
      const title = String(raw.Title || "")
        .replace(/\s*-\s*知乎\s*$/, "")
        .trim();
      const url = cleanZhihuLinkUrl(String(raw.Url || ""));
      const summary = cleanSummaryText(raw.ContentText || "", 4000);
      if (!title || !url || summary.length < 24 || seenUrls.has(url)) continue;
      if (isLowQualityPromo(title)) continue;
      seenUrls.add(url);
      const commentSnippets = (raw.CommentInfoList || [])
        .map((c) => cleanSummaryText(c.Content || "", 110))
        .filter((c) => c.length >= 6)
        .slice(0, 2);
      const voteUpCount = Number(raw.VoteUpCount || 0);
      const commentCount = Number(raw.CommentCount || 0);
      const editTime = Number(raw.EditTime || 0);
      const authorName = String(raw.AuthorName || "").trim();
      const authorBadgeText = String(raw.AuthorBadgeText || "").trim();
      const authorityLevel = String(raw.AuthorityLevel || "").trim();
      items.push({
        title,
        url,
        questionUrl: extractZhihuQuestionUrl(url),
        contentType: String(raw.ContentType || "Answer").toLowerCase(),
        summary,
        authorName: authorName || undefined,
        authorBadgeText: authorBadgeText || undefined,
        voteUpCount: voteUpCount > 0 ? voteUpCount : undefined,
        commentCount: commentCount > 0 ? commentCount : undefined,
        editTime: editTime > 0 ? editTime : undefined,
        authorityLevel: authorityLevel || undefined,
        commentSnippets: commentSnippets.length > 0 ? commentSnippets : undefined,
      });
    }
    items.sort((a, b) => (b.voteUpCount || 0) - (a.voteUpCount || 0));
    if (!options.runner) {
      richSearchCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, items });
    }
    return items;
  } catch {
    return [];
  }
}

function tokenizeCjkAndWords(text: string): string[] {
  const clean = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
  if (!clean) return [];
  const words = clean.split(/\s+/).filter((w) => w.length >= 2);
  const cjk = text.replace(/[^\u4e00-\u9fff]+/g, "");
  const bigrams: string[] = [];
  for (let i = 0; i < cjk.length - 1; i++) {
    bigrams.push(cjk.slice(i, i + 2));
  }
  return [...new Set([...words, ...bigrams])];
}

function relevanceScore(query: string, title: string): number {
  const qTokens = tokenizeCjkAndWords(query);
  if (qTokens.length === 0) return 0;
  const hay = title.toLowerCase();
  let hits = 0;
  for (const t of qTokens) {
    if (hay.includes(t)) hits++;
  }
  return hits / Math.min(qTokens.length, 6);
}

export function findStarterByUrl(url: string | null | undefined): LeverStarter | null {
  if (!url) return null;
  const canonical = extractZhihuQuestionUrl(url);
  if (!canonical) return null;
  return LEVER_STARTERS.find((s) => s.url === canonical) || null;
}

export async function fetchZhihuHotList(options?: {
  limit?: number;
  refresh?: boolean;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuHotResponse> {
  const now = options?.now ?? Date.now();
  const env = options?.env ?? process.env;
  const limit = Math.min(Math.max(options?.limit ?? 12, 3), 20);
  const cacheKey = `hot:${limit}`;
  const staleHit = !options?.runner ? hotCache.get(cacheKey) : undefined;
  if (staleHit && !options?.refresh && staleHit.expiresAt > now) {
    return staleHit.result;
  }

  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options?.runner) {
    return {
      mode: "unavailable",
      items: [],
      checkedAt: now,
      note: "未启用知乎实时凭证，暂无法加载知乎热榜。",
    };
  }

  if (!options?.runner) {
    const pending = inFlightHot.get(cacheKey);
    if (pending) return pending;
  }

  const run = async (): Promise<ZhihuHotResponse> => {
    try {
      const runner = options?.runner ?? defaultRunner;
      const stdout = await runner(
        ["hot", "--limit", String(limit), "--timeout", "24s"],
        env,
      );
      const parsed = JSON.parse(stdout) as {
        Code?: number;
        Data?: {
          Items?: {
            Title?: string;
            Url?: string;
            Summary?: string;
            ThumbnailUrl?: string;
          }[];
        };
      };
      if (parsed.Code === 30001) {
        if (staleHit && staleHit.result.items.length > 0) {
          return {
            ...staleHit.result,
            note: "知乎热榜接口已触达今日频率限制，当前展示稍早缓存的真实热榜。",
          };
        }
        return {
          mode: "unavailable",
          items: [],
          checkedAt: now,
          note: "知乎热榜接口已触达今日额度或频率限制，可切换「知乎发现」或直接搜索。",
        };
      }
      if (parsed.Code !== 0) throw Error("Zhihu hot returned non-zero code");

      const items: ZhihuHotItem[] = [];
      let rank = 1;
      for (const raw of parsed.Data?.Items || []) {
        const title = String(raw.Title || "").trim();
        const url = cleanZhihuLinkUrl(String(raw.Url || ""));
        if (!title || !url || isLowQualityPromo(title)) continue;
        const questionUrl = extractZhihuQuestionUrl(url);
        if (!questionUrl) continue; // Focus on real Zhihu Questions where users can form & test their own view
        items.push({
          rank: rank++,
          title,
          url: questionUrl,
          questionUrl,
          summary: cleanSummaryText(raw.Summary || "", 2000),
          thumbnailUrl: String(raw.ThumbnailUrl || "").trim(),
        });
        if (items.length >= 10) break;
      }

      const result: ZhihuHotResponse = {
        mode: items.length > 0 ? "live_api" : "unavailable",
        items,
        checkedAt: now,
        note:
          items.length > 0
            ? "实时同步自知乎热榜"
            : "当前热榜暂无可浏览的问答条目。",
      };
      if (items.length > 0) markZhihuLiveSuccess(now);
      if (!options?.runner && items.length > 0) {
        hotCache.set(cacheKey, { expiresAt: now + HOT_CACHE_TTL_MS, result });
      }
      return result;
    } catch {
      if (staleHit && staleHit.result.items.length > 0) {
        return {
          ...staleHit.result,
          note: "知乎热榜接口暂时波动，当前展示稍早缓存的真实热榜。",
        };
      }
      markZhihuLiveFailed();
      return {
        mode: "unavailable",
        items: [],
        checkedAt: now,
        note: "知乎热榜暂时不可用，可以先试试「知乎发现」或直接搜索。",
      };
    }
  };

  if (options?.runner) return run();
  const promise = run().finally(() => {
    inFlightHot.delete(cacheKey);
  });
  inFlightHot.set(cacheKey, promise);
  return promise;
}

export const DISCOVER_BATCH_THEMES: Array<{ tag: string; query: string | null }> = [
  { tag: "知乎推荐", query: null },
  { tag: "生活与常识", query: "日常 反常识 科学 原理" },
  { tag: "职场与选择", query: "职场 成长 选择 决策" },
  { tag: "理财与消费", query: "理财 消费 房贷 经济" },
  { tag: "思考与表达", query: "逻辑 思考 表达 心理" },
  { tag: "科技与AI", query: "人工智能 科技 工具 趋势" },
];

/**
 * D-048: Dynamically discovers real non-hot-list Zhihu questions via official
 * `zhihu-cli question recommend` (personalized account feed on batch 0, rotating
 * thematic live feeds on subsequent `换一批` refreshes). Zero hardcoded starters.
 */
export async function fetchZhihuDiscoverList(options?: {
  batch?: number;
  refresh?: boolean;
  limit?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuDiscoverResponse> {
  const now = options?.now ?? Date.now();
  const env = options?.env ?? process.env;
  const rawBatch = Math.max(0, Math.floor(options?.batch ?? 0));
  const themeIdx = rawBatch % DISCOVER_BATCH_THEMES.length;
  const theme = DISCOVER_BATCH_THEMES[themeIdx];
  const limit = Math.min(Math.max(options?.limit ?? 10, 4), 14);
  const cacheKey = `discover:${themeIdx}:${limit}`;
  const staleHit = !options?.runner ? discoverCache.get(cacheKey) : undefined;

  if (staleHit && !options?.refresh && staleHit.expiresAt > now) {
    return { ...staleHit.result, batch: rawBatch };
  }

  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options?.runner) {
    return {
      mode: "unavailable",
      items: [],
      batch: rawBatch,
      checkedAt: now,
      note: "未配置知乎接口密钥，暂无法动态抓取知乎推荐问题。",
    };
  }

  if (!options?.runner) {
    const pending = inFlightDiscover.get(cacheKey);
    if (pending) return pending.then((r) => ({ ...r, batch: rawBatch }));
  }

  const run = async (): Promise<ZhihuDiscoverResponse> => {
    try {
      const runner = options?.runner ?? defaultRunner;
      const args = theme.query
        ? [
            "question",
            "recommend",
            "--query",
            theme.query,
            "--count",
            String(Math.min(limit + 4, 20)),
            "--timeout",
            "24s",
          ]
        : [
            "question",
            "recommend",
            "--count",
            String(Math.min(limit + 4, 20)),
            "--timeout",
            "24s",
          ];
      const seen = new Set<string>();
      const items: ZhihuDiscoverItem[] = [];

      try {
        const stdout = await runner(args, env);
        const parsed = JSON.parse(stdout) as {
          Code?: number;
          Data?: {
            Items?: {
              Title?: string;
              Url?: string;
            }[];
          };
        };
        if (parsed.Code === 0) {
          for (const raw of parsed.Data?.Items || []) {
            const title = String(raw.Title || "").trim();
            const cleaned = cleanZhihuLinkUrl(String(raw.Url || ""));
            const url = cleaned ? extractZhihuQuestionUrl(cleaned) : null;
            if (!title || !url || seen.has(url) || isLowQualityPromo(title)) continue;
            seen.add(url);
            items.push({ title, url, topicTag: theme.tag });
            if (items.length >= limit) break;
          }
        }
      } catch {
        // question_discovery quota (100/day) may exhaust; gracefully fall back to high-quota zhihu_search (5000/day)
      }

      if (items.length < 4) {
        const fallbackQuery = theme.query || "为什么 如何看待 反常识 决策 经验";
        const searchFallback = await searchZhihuContent({
          query: fallbackQuery,
          count: 10,
          env,
          runner: options?.runner,
        });
        if (searchFallback.mode === "live_api") {
          for (const sItem of searchFallback.items) {
            if (sItem.source !== "live_api") continue;
            const qUrl = sItem.questionUrl || extractZhihuQuestionUrl(sItem.url);
            if (!qUrl || seen.has(qUrl) || isLowQualityPromo(sItem.title)) continue;
            seen.add(qUrl);
            items.push({
              title: sItem.title,
              url: qUrl,
              topicTag: theme.tag,
            });
            if (items.length >= limit) break;
          }
        }
      }

      if (items.length === 0 && staleHit && staleHit.result.items.length > 0) {
        return {
          ...staleHit.result,
          batch: rawBatch,
          note: `知乎推荐接口暂忙，当前展示稍早缓存的「${theme.tag}」问题。`,
        };
      }

      const result: ZhihuDiscoverResponse = {
        mode: items.length > 0 ? "live_api" : "unavailable",
        items,
        batch: rawBatch,
        checkedAt: now,
        note:
          items.length > 0
            ? `实时推荐 · ${theme.tag}`
            : "这一批暂无可展示的问题，点「换一批」试试。",
      };
      if (items.length > 0) markZhihuLiveSuccess(now);
      else markZhihuLiveFailed();
      if (!options?.runner && items.length > 0) {
        discoverCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
      }
      return result;
    } catch {
      if (staleHit && staleHit.result.items.length > 0) {
        return {
          ...staleHit.result,
          batch: rawBatch,
          note: `知乎推荐接口暂忙，当前展示稍早缓存的「${theme.tag}」问题。`,
        };
      }
      markZhihuLiveFailed();
      return {
        mode: "unavailable",
        items: [],
        batch: rawBatch,
        checkedAt: now,
        note: "知乎推荐暂时不可用，可以点「换一批」或直接搜索。",
      };
    }
  };

  if (options?.runner) return run();
  const promise = run().finally(() => {
    inFlightDiscover.delete(cacheKey);
  });
  inFlightDiscover.set(cacheKey, promise);
  return promise;
}

export async function fetchZhihuAnswerPage(options: {
  questionUrl: string;
  offset?: number;
  limit?: number;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<AnswerPageResult> {
  const now = options.now ?? Date.now();
  const env = options.env ?? process.env;
  const canonical = extractZhihuQuestionUrl(options.questionUrl);
  const offset = Math.max(0, Math.floor(options.offset ?? 0));
  const limit = Math.min(Math.max(options.limit ?? 6, 1), 15);

  if (!canonical) {
    return {
      mode: "unavailable",
      items: [],
      nextOffset: null,
      isEnd: true,
      note: "仅支持规范的知乎问题链接读取回答摘要。",
    };
  }

  const cacheKey = `${canonical}:${offset}:${limit}`;
  if (!options.runner) {
    const hit = answerPageCache.get(cacheKey);
    if (hit && hit.expiresAt > now) return hit.result;
  }

  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options.runner) {
    return {
      mode: "unavailable",
      items: [],
      nextOffset: null,
      isEnd: true,
      note: "未启用实时知乎凭证，暂不拉取回答摘要。",
    };
  }

  try {
    const runner = options.runner ?? defaultRunner;
    const args = [
      "question",
      "answers",
      "--question-url",
      canonical,
      "--offset",
      String(offset),
      "--limit",
      String(limit),
      "--timeout",
      "28s",
    ];
    const stdout = await runner(args, env);
    const parsed = JSON.parse(stdout) as {
      Code?: number;
      Data?: {
        Items?: {
          Url?: string;
          ContentType?: string;
          Summary?: string;
        }[];
        Paging?: {
          IsEnd?: boolean;
          NextOffset?: number;
        };
      };
    };
    if (parsed.Code === 30001) {
      return {
        mode: "unavailable",
        items: [],
        nextOffset: null,
        isEnd: true,
        note: "知乎回答分页接口已触达今日额度或频率限制，已自动保留站内搜索精选片段。",
      };
    }
    if (parsed.Code !== 0) throw Error("Zhihu answers returned non-zero code");

    const items: ZhihuAnswerSnippet[] = [];
    const seen = new Set<string>();
    for (const raw of parsed.Data?.Items || []) {
      const url = cleanZhihuLinkUrl(String(raw.Url || ""));
      const summary = cleanSummaryText(raw.Summary || "", 460);
      if (!url || summary.length < 20 || seen.has(url)) continue;
      seen.add(url);
      items.push({
        url,
        contentType: String(raw.ContentType || "answer"),
        summary,
      });
    }

    const paging = parsed.Data?.Paging;
    const isEnd =
      paging?.IsEnd === true ||
      typeof paging?.NextOffset !== "number" ||
      paging.NextOffset <= offset;
    const nextOffset = isEnd ? null : Number(paging?.NextOffset);

    const result: AnswerPageResult = {
      mode: items.length > 0 ? "live_api" : "unavailable",
      items,
      nextOffset,
      isEnd,
      note:
        items.length > 0
          ? "摘自知乎公开回答摘要，不等同于答主全文；可点击每条回答查看原文。"
          : "当前问题暂无可展示的公开回答摘要。",
    };
    if (items.length > 0) markZhihuLiveSuccess(now);
    if (!options.runner) {
      answerPageCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
    }
    return result;
  } catch {
    return {
      mode: "unavailable",
      items: [],
      nextOffset: null,
      isEnd: true,
      note: "知乎回答摘要暂时无法拉取。",
    };
  }
}

function extractShareTitleFromQuery(raw: string): string {
  const withoutUrls = raw.replace(/https?:\/\/\S+/gi, "").replace(/(?:www\.|m\.)?zhihu\.com\/\S+/gi, "");
  const cleaned = withoutUrls
    .replace(/^[【「『《\s]+|[】」』》\s]+$/g, "")
    .replace(/\s*[-—–]\s*知乎\s*$/, "")
    .replace(/\s*-\s*[^-\s]{1,24}的回答\s*$/, "")
    .trim();
  return cleaned.length >= 4 ? cleaned : "";
}

export async function searchZhihuForLever(options: {
  query: string;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}): Promise<LeverSearchResponse> {
  const query = options.query.trim();
  if (!query) {
    return {
      mode: "unavailable",
      query: "",
      items: [],
      note: "输入你想弄懂的问题或关键词，从知乎真实讨论开始。",
    };
  }

  const env = options.env ?? process.env;
  const pastedUrl = extractZhihuQuestionUrl(query);
  if (pastedUrl) {
    const starter = findStarterByUrl(pastedUrl);
    const knownTitle = knownLiveTitle(pastedUrl);
    const shareTitle = extractShareTitleFromQuery(query);
    let title = starter?.title || knownTitle || shareTitle || "";
    let excerpt = "";
    let liveVerified = Boolean(starter || knownTitle);

    if (!title || !starter) {
      const qid = pastedUrl.split("/").pop() || "";
      const [pageRes, richRes] = await Promise.allSettled([
        fetchZhihuAnswerPage({
          questionUrl: pastedUrl,
          offset: 0,
          limit: 2,
          env,
          runner: options.runner,
        }),
        qid
          ? fetchRichAnswersFromSearch({
              query: title || qid,
              count: 4,
              env,
              runner: options.runner,
            })
          : Promise.resolve([] as RichSearchItem[]),
      ]);

      const sameQ = (richRes.status === "fulfilled" ? richRes.value : []).find(
        (item) => item.questionUrl === pastedUrl,
      );
      const pageItems =
        pageRes.status === "fulfilled" ? pageRes.value.items : [];
      if (sameQ || pageItems.length > 0) {
        liveVerified = true;
        markZhihuLiveSuccess();
      }
      if (!title && sameQ?.title) title = sameQ.title;
      const firstPreview = sameQ?.summary || pageItems[0]?.summary || "";
      if (firstPreview) {
        excerpt = cleanSummaryText(firstPreview, 150);
      }
    }

    const qid = pastedUrl.split("/").pop() || "";
    return {
      mode: liveVerified ? "live_api" : "unavailable",
      query,
      items: [
        {
          title: title || `知乎问题 #${qid}`,
          url: pastedUrl,
          excerpt:
            excerpt ||
            (liveVerified
              ? "已识别知乎问题链接，点击直接进入。"
              : "已识别链接，尚未核验到原帖内容，仍可直接打开尝试加载。"),
          voteUpCount: 0,
          source: starter
            ? "verified_starter"
            : liveVerified
              ? "live_api"
              : "unverified_link",
        },
      ],
      note: liveVerified ? "已识别知乎问题链接" : "已识别链接，尚未核验",
    };
  }

  // D-053 Quota-Smart Search: query high-quota `zhihu_search` (5,000/day) first
  // so routine searches are faster and preserve scarce `question_discovery` (100/day);
  // supplement with `discoverZhihuQuestions` only when fewer than 4 live matches return.
  const searchRes = await searchZhihuContent({
    query,
    count: 8,
    env,
    runner: options.runner,
  });

  const seen = new Set<string>();
  const items: LeverSearchItem[] = [];

  if (searchRes.mode === "live_api") {
    for (const item of searchRes.items) {
      if (item.source !== "live_api") continue;
      const qUrl = item.questionUrl || extractZhihuQuestionUrl(item.url);
      if (!qUrl || seen.has(qUrl) || isLowQualityPromo(item.title)) continue;
      seen.add(qUrl);
      items.push({
        title: item.title,
        url: qUrl,
        excerpt: cleanSummaryText(item.excerpt, 160),
        voteUpCount: item.voteUpCount,
        source: "live_api",
      });
    }
  }

  if (items.length < 4) {
    const recRes = await discoverZhihuQuestions({
      query,
      count: 5,
      env,
      runner: options.runner,
    });
    if (recRes.mode === "live_api") {
      for (const item of recRes.items) {
        if (item.source !== "live_api") continue;
        const qUrl = extractZhihuQuestionUrl(item.url);
        if (!qUrl || seen.has(qUrl) || isLowQualityPromo(item.title)) continue;
        if (relevanceScore(query, item.title) < 0.15) continue;
        seen.add(qUrl);
        items.push({
          title: item.title,
          url: qUrl,
          excerpt: "",
          voteUpCount: 0,
          source: "live_api",
        });
      }
    }
  }

  items.sort((a, b) => {
    const scoreDiff = relevanceScore(query, b.title) - relevanceScore(query, a.title);
    if (Math.abs(scoreDiff) > 0.25) return scoreDiff;
    return b.voteUpCount - a.voteUpCount;
  });

  if (items.length > 0) {
    markZhihuLiveSuccess();
    return {
      mode: "live_api",
      query,
      items: items.slice(0, 6),
      note: `找到 ${Math.min(items.length, 6)} 个相关知乎问题`,
    };
  }

  const matchingStarters = LEVER_STARTERS.filter(
    (s) => relevanceScore(query, s.title) >= 0.25,
  ).map((s) => ({
    title: s.title,
    url: s.url,
    excerpt: `${s.domain} · ${s.actionCue}`,
    voteUpCount: 0,
    source: "verified_starter" as const,
  }));

  return {
    mode: "unavailable",
    query,
    items: matchingStarters,
    note: env.ZHIHU_ACCESS_SECRET?.trim()
      ? "未搜到高度匹配的知乎问题，你仍可直接按自己的提问进入。"
      : "未启用实时知乎凭证，可直接输入问题或逛逛下方精选。",
  };
}

async function loadQuestionContextUncached(options: {
  questionTitle: string;
  questionUrl?: string | null;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}): Promise<QuestionContextResult> {
  const env = options.env ?? process.env;
  const exactUrl = options.questionUrl
    ? extractZhihuQuestionUrl(options.questionUrl)
    : null;
  let resolvedTitle = options.questionTitle.trim();
  let relatedUrl: string | null = null;
  let relatedTitle: string | null = null;
  let nextOffset: number | null = null;
  let isEnd = true;

  if (exactUrl && (!resolvedTitle || resolvedTitle === exactUrl)) {
    const starter = findStarterByUrl(exactUrl);
    resolvedTitle = starter?.title || knownLiveTitle(exactUrl) || resolvedTitle;
  }

  const answers: ZhihuAnswerSnippet[] = [];
  const seenAnswerUrls = new Set<string>();

  if (exactUrl) {
    const qid = exactUrl.split("/").pop() || "";
    const isPlaceholder =
      !resolvedTitle ||
      resolvedTitle.startsWith("http") ||
      /^知乎问题 #\d+$/.test(resolvedTitle);
    const lookupQuery = !isPlaceholder ? resolvedTitle : qid;

    // Parallel official dual-source fetch: exact paginated `question answers` +
    // richer `search zhihu` excerpts/authors/votes strictly matched to the SAME questionUrl.
    const [pageRes, richRes] = await Promise.allSettled([
      fetchZhihuAnswerPage({
        questionUrl: exactUrl,
        offset: 0,
        limit: 6,
        env,
        runner: options.runner,
      }),
      lookupQuery
        ? fetchRichAnswersFromSearch({
            query: lookupQuery,
            count: 10,
            env,
            runner: options.runner,
          })
        : Promise.resolve([] as RichSearchItem[]),
    ]);

    const richSameQuestion = (
      richRes.status === "fulfilled" ? richRes.value : []
    ).filter((item) => item.questionUrl === exactUrl);

    if (isPlaceholder && richSameQuestion[0]) {
      resolvedTitle = richSameQuestion[0].title;
    }

    const richByUrl = new Map<string, RichSearchItem>();
    for (const r of richSameQuestion) {
      richByUrl.set(r.url, r);
    }

    const pageItems: ZhihuAnswerSnippet[] = [];
    if (pageRes.status === "fulfilled") {
      nextOffset = pageRes.value.nextOffset;
      isEnd = pageRes.value.isEnd;
      if (pageRes.value.mode === "live_api") {
        for (const a of pageRes.value.items) {
          const rich = richByUrl.get(a.url);
          if (rich) {
            pageItems.push({
              url: a.url,
              contentType: a.contentType || rich.contentType,
              summary:
                rich.summary.length > a.summary.length ? rich.summary : a.summary,
              authorName: rich.authorName || a.authorName,
              authorBadgeText: rich.authorBadgeText || a.authorBadgeText,
              voteUpCount: rich.voteUpCount ?? a.voteUpCount,
              commentCount: rich.commentCount ?? a.commentCount,
              editTime: rich.editTime ?? a.editTime,
              authorityLevel: rich.authorityLevel || a.authorityLevel,
              commentSnippets: rich.commentSnippets,
              enrichedFromSearch: true,
            });
          } else {
            pageItems.push(a);
          }
        }
      }
    }

    // Place high-vote same-question rich search matches first (up to 2 on top of pageItems,
    // or up to 6 when question_answers hits its 100/day quota and returns empty)
    const pageUrlSet = new Set(pageItems.map((a) => a.url));
    const extraRichLimit = pageItems.length > 0 ? 2 : 6;
    const extraRich: ZhihuAnswerSnippet[] = [];
    for (const rich of richSameQuestion) {
      if (pageUrlSet.has(rich.url)) continue;
      extraRich.push({
        url: rich.url,
        contentType: rich.contentType,
        summary: rich.summary,
        authorName: rich.authorName,
        authorBadgeText: rich.authorBadgeText,
        voteUpCount: rich.voteUpCount,
        commentCount: rich.commentCount,
        editTime: rich.editTime,
        authorityLevel: rich.authorityLevel,
        commentSnippets: rich.commentSnippets,
        enrichedFromSearch: true,
      });
      if (extraRich.length >= extraRichLimit) break;
    }

    const combined = [...extraRich, ...pageItems]
      .sort((a, b) => {
        const aEnriched = a.enrichedFromSearch ? 1 : 0;
        const bEnriched = b.enrichedFromSearch ? 1 : 0;
        if (bEnriched !== aEnriched) return bEnriched - aEnriched;
        return (b.voteUpCount || 0) - (a.voteUpCount || 0);
      })
      .slice(0, 7);
    for (const item of combined) {
      if (seenAnswerUrls.has(item.url)) continue;
      seenAnswerUrls.add(item.url);
      answers.push(item);
    }
  } else if (resolvedTitle) {
    // P0-2 strict provenance: NEVER pretend a retrieved Zhihu thread IS the user's free question.
    // Keep exactUrl = null and expose the retrieved thread explicitly as relatedQuestionUrl/Title.
    const richItems = await fetchRichAnswersFromSearch({
      query: resolvedTitle,
      count: 8,
      env,
      runner: options.runner,
    });
    const ranked = richItems
      .filter(
        (item) =>
          relevanceScore(resolvedTitle, `${item.title} ${item.summary}`) >= 0.25,
      )
      .sort(
        (a, b) =>
          relevanceScore(resolvedTitle, b.title) -
          relevanceScore(resolvedTitle, a.title),
      );

    const bestWithQuestion = ranked.find((i) => i.questionUrl);
    if (bestWithQuestion?.questionUrl) {
      relatedUrl = bestWithQuestion.questionUrl;
      relatedTitle = bestWithQuestion.title;
      const richByUrl = new Map<string, RichSearchItem>();
      for (const r of ranked) {
        if (r.questionUrl === relatedUrl) richByUrl.set(r.url, r);
      }

      const page = await fetchZhihuAnswerPage({
        questionUrl: relatedUrl,
        offset: 0,
        limit: 5,
        env,
        runner: options.runner,
      });
      nextOffset = page.nextOffset;
      isEnd = page.isEnd;

      // Include high-vote matched rich answer from relatedUrl first
      for (const r of ranked.filter((x) => x.questionUrl === relatedUrl).slice(0, 2)) {
        if (seenAnswerUrls.has(r.url)) continue;
        seenAnswerUrls.add(r.url);
        answers.push({
          url: r.url,
          contentType: r.contentType,
          summary: r.summary,
          authorName: r.authorName,
          authorBadgeText: r.authorBadgeText,
          voteUpCount: r.voteUpCount,
          commentCount: r.commentCount,
          editTime: r.editTime,
          authorityLevel: r.authorityLevel,
          commentSnippets: r.commentSnippets,
          enrichedFromSearch: true,
        });
      }
      if (page.mode === "live_api") {
        for (const a of page.items) {
          if (seenAnswerUrls.has(a.url)) continue;
          seenAnswerUrls.add(a.url);
          const rich = richByUrl.get(a.url);
          answers.push(
            rich
              ? {
                  ...a,
                  summary:
                    rich.summary.length > a.summary.length ? rich.summary : a.summary,
                  authorName: rich.authorName || a.authorName,
                  authorBadgeText: rich.authorBadgeText || a.authorBadgeText,
                  voteUpCount: rich.voteUpCount ?? a.voteUpCount,
                  commentCount: rich.commentCount ?? a.commentCount,
                  editTime: rich.editTime ?? a.editTime,
                  authorityLevel: rich.authorityLevel || a.authorityLevel,
                  commentSnippets: rich.commentSnippets,
                  enrichedFromSearch: true,
                }
              : a,
          );
        }
      }
    }

    if (answers.length === 0) {
      for (const item of ranked.slice(0, 4)) {
        if (seenAnswerUrls.has(item.url)) continue;
        seenAnswerUrls.add(item.url);
        answers.push({
          url: item.url,
          summary: item.summary,
          contentType: item.contentType,
          authorName: item.authorName,
          authorBadgeText: item.authorBadgeText,
          voteUpCount: item.voteUpCount,
          commentCount: item.commentCount,
          editTime: item.editTime,
          authorityLevel: item.authorityLevel,
          commentSnippets: item.commentSnippets,
          enrichedFromSearch: true,
        });
      }
    }
  }

  return {
    questionTitle: resolvedTitle || exactUrl || options.questionTitle,
    questionUrl: exactUrl,
    relatedQuestionUrl: relatedUrl,
    relatedQuestionTitle: relatedTitle,
    answers,
    nextOffset,
    isEnd,
    mode: answers.length > 0 ? "live_api" : "unavailable",
    note:
      answers.length > 0
        ? exactUrl
          ? "摘自知乎公开回答摘要，不等同于全文；可点击原回答查看完整语境。"
          : "以下为知乎上相关讨论的公开回答摘要，不等同于原问题下的完整回答。"
        : "暂未拉取到知乎公开回答摘要，你可以直接记录自己的思考。",
  };
}

export function fetchQuestionContext(options: {
  questionTitle: string;
  questionUrl?: string | null;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}): Promise<QuestionContextResult> {
  if (options.runner) {
    return loadQuestionContextUncached(options);
  }
  const key = `${options.questionUrl || ""}::${options.questionTitle.trim()}`;
  const pending = inFlightContext.get(key);
  if (pending) return pending;
  const work = loadQuestionContextUncached(options).finally(() => {
    inFlightContext.delete(key);
  });
  inFlightContext.set(key, work);
  return work;
}

export function warmQuestionContext(options: {
  questionTitle: string;
  questionUrl?: string | null;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}) {
  void fetchQuestionContext(options).catch(() => {});
}

export async function discoverAnswerablePool(options: {
  queries: string[];
  blockedUrls: string[];
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}): Promise<{
  mode: "live_api" | "unavailable";
  candidates: Array<{ title: string; url: string; excerpt: string }>;
}> {
  const env = options.env ?? process.env;
  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options.runner) {
    return { mode: "unavailable", candidates: [] };
  }
  const cleanQueries = options.queries
    .map((q) => q.trim())
    .filter((q) => q.length >= 2)
    .slice(0, 3);
  if (cleanQueries.length === 0) {
    return { mode: "unavailable", candidates: [] };
  }

  const blocked = new Set(
    options.blockedUrls
      .filter(Boolean)
      .map((u) => extractZhihuQuestionUrl(u) || u.trim()),
  );

  const seen = new Set<string>(blocked);
  const candidates: Array<{ title: string; url: string; excerpt: string }> = [];

  const collectFrom = (
    runs: Array<
      | Awaited<ReturnType<typeof searchZhihuContent>>
      | Awaited<ReturnType<typeof discoverZhihuQuestions>>
    >,
  ) => {
    for (const res of runs) {
      if (res.mode !== "live_api") continue;
      for (const item of res.items) {
        if (item.source !== "live_api") continue;
        const rawUrl = "questionUrl" in item ? item.questionUrl || item.url : item.url;
        const canonical = extractZhihuQuestionUrl(rawUrl);
        const title = String(item.title || "").trim();
        if (!canonical || !title || seen.has(canonical) || isLowQualityPromo(title)) {
          continue;
        }
        seen.add(canonical);
        candidates.push({
          title,
          url: canonical,
          excerpt: "excerpt" in item ? cleanSummaryText(item.excerpt, 160) : "",
        });
        if (candidates.length >= 10) return;
      }
    }
  };

  // D-051 Quota Intelligence: query high-quota `zhihu_search` (5,000/day) first
  // across all 3 queries; only touch scarce `question_discovery` (100/day) if
  // fewer than 6 unique unblocked candidates were found.
  const searchRuns = await Promise.all(
    cleanQueries.map((q) =>
      searchZhihuContent({ query: q, count: 6, env, runner: options.runner }),
    ),
  );
  collectFrom(searchRuns);

  if (candidates.length < 6) {
    const discoverRuns = await Promise.all(
      cleanQueries
        .slice(0, 2)
        .map((q) =>
          discoverZhihuQuestions({ query: q, count: 5, env, runner: options.runner }),
        ),
    );
    collectFrom(discoverRuns);
  }

  return {
    mode: candidates.length > 0 ? "live_api" : "unavailable",
    candidates,
  };
}

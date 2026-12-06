import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { extractZhihuQuestionUrl } from "../domain/general";
import type {
  LeverStarter,
  ZhihuAnswerSnippet,
  ZhihuHotItem,
} from "../domain/lever";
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
const DEFAULT_CLI_PATH =
  "/Users/wangguosheng/Library/Application Support/zhihu-cli/current/zhihu-cli";
const CACHE_TTL_MS = 15 * 60 * 1000;

const defaultRunner: ZhihuRunner = async (args, env) => {
  const bin = env.ZHIHU_CLI_PATH || DEFAULT_CLI_PATH;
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
  source: "live_api" | "verified_starter";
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
const answerPageCache = new Map<
  string,
  { expiresAt: number; result: AnswerPageResult }
>();
const inFlightContext = new Map<string, Promise<QuestionContextResult>>();

function cleanSummaryText(raw: string, maxLen = 460): string {
  return String(raw || "")
    .replace(/<\/?em>/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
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
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
  now?: number;
}): Promise<ZhihuHotResponse> {
  const now = options?.now ?? Date.now();
  const env = options?.env ?? process.env;
  const limit = Math.min(Math.max(options?.limit ?? 12, 3), 20);
  const cacheKey = `hot:${limit}`;
  if (!options?.runner) {
    const hit = hotCache.get(cacheKey);
    if (hit && hit.expiresAt > now) return hit.result;
  }

  if (!env.ZHIHU_ACCESS_SECRET?.trim() && !options?.runner) {
    return {
      mode: "unavailable",
      items: [],
      checkedAt: now,
      note: "未启用知乎实时凭证，暂无法加载知乎热榜。",
    };
  }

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
        summary: cleanSummaryText(raw.Summary || "", 150),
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
          ? "实时同步自知乎热榜。点进任意问题，先留一句想法，再看别人怎么说。"
          : "当前热榜暂无可浏览的问答条目。",
    };
    if (!options?.runner) {
      hotCache.set(cacheKey, { expiresAt: now + CACHE_TTL_MS, result });
    }
    return result;
  } catch {
    return {
      mode: "unavailable",
      items: [],
      checkedAt: now,
      note: "知乎热榜暂时不可用，可以先搜索问题或逛逛精选探索。",
    };
  }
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

  const pastedUrl = extractZhihuQuestionUrl(query);
  if (pastedUrl) {
    const starter = findStarterByUrl(pastedUrl);
    const title = starter?.title || knownLiveTitle(pastedUrl) || "";
    if (title) {
      return {
        mode: "live_api",
        query,
        items: [
          {
            title,
            url: pastedUrl,
            excerpt: "已识别为知乎问题链接，可直接进入浏览与思考。",
            voteUpCount: 0,
            source: starter ? "verified_starter" : "live_api",
          },
        ],
        note: "已识别知乎问题链接。",
      };
    }
  }

  const env = options.env ?? process.env;
  const [searchRes, recRes] = await Promise.all([
    searchZhihuContent({ query, count: 6, env, runner: options.runner }),
    discoverZhihuQuestions({ query, count: 5, env, runner: options.runner }),
  ]);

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

  items.sort((a, b) => {
    const scoreDiff = relevanceScore(query, b.title) - relevanceScore(query, a.title);
    if (Math.abs(scoreDiff) > 0.25) return scoreDiff;
    return b.voteUpCount - a.voteUpCount;
  });

  if (items.length > 0) {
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
    const page = await fetchZhihuAnswerPage({
      questionUrl: exactUrl,
      offset: 0,
      limit: 6,
      env,
      runner: options.runner,
    });
    nextOffset = page.nextOffset;
    isEnd = page.isEnd;
    if (page.mode === "live_api") {
      for (const a of page.items) {
        if (seenAnswerUrls.has(a.url)) continue;
        seenAnswerUrls.add(a.url);
        answers.push(a);
      }
    }

    // Supplement if answer page returned fewer than 2 items or raw URL title needs resolution
    if (answers.length < 2 || !resolvedTitle || resolvedTitle.startsWith("http")) {
      const qid = exactUrl.split("/").pop() || "";
      const lookupQuery =
        resolvedTitle && !resolvedTitle.startsWith("http") ? resolvedTitle : qid;
      if (lookupQuery) {
        const searchRes = await searchZhihuContent({
          query: lookupQuery,
          count: 5,
          env,
          runner: options.runner,
        });
        if (searchRes.mode === "live_api") {
          for (const item of searchRes.items) {
            if (item.source !== "live_api") continue;
            if (item.questionUrl === exactUrl) {
              if (!resolvedTitle || resolvedTitle.startsWith("http")) {
                resolvedTitle = item.title;
              }
              const excerpt = cleanSummaryText(item.excerpt, 460);
              if (excerpt.length >= 20 && !seenAnswerUrls.has(item.url) && answers.length < 6) {
                seenAnswerUrls.add(item.url);
                answers.push({
                  url: item.url,
                  summary: excerpt,
                  contentType: item.contentType.toLowerCase(),
                  authorName: item.authorName || undefined,
                  voteUpCount: item.voteUpCount || undefined,
                });
              }
            }
          }
        }
      }
    }
  } else if (resolvedTitle) {
    // P0-2 strict provenance: NEVER pretend a retrieved Zhihu thread IS the user's free question.
    // Keep exactUrl = null and expose the retrieved thread explicitly as relatedQuestionUrl/Title.
    const searchRes = await searchZhihuContent({
      query: resolvedTitle,
      count: 6,
      env,
      runner: options.runner,
    });
    if (searchRes.mode === "live_api") {
      const ranked = searchRes.items
        .filter(
          (item) =>
            item.source === "live_api" &&
            !isLowQualityPromo(item.title) &&
            relevanceScore(resolvedTitle, `${item.title} ${item.excerpt}`) >= 0.25,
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
        const page = await fetchZhihuAnswerPage({
          questionUrl: relatedUrl,
          offset: 0,
          limit: 5,
          env,
          runner: options.runner,
        });
        nextOffset = page.nextOffset;
        isEnd = page.isEnd;
        if (page.mode === "live_api") {
          for (const a of page.items) {
            if (seenAnswerUrls.has(a.url)) continue;
            seenAnswerUrls.add(a.url);
            answers.push(a);
          }
        }
      }

      if (answers.length === 0) {
        for (const item of ranked.slice(0, 4)) {
          const excerpt = cleanSummaryText(item.excerpt, 460);
          if (excerpt.length < 20 || seenAnswerUrls.has(item.url)) continue;
          seenAnswerUrls.add(item.url);
          answers.push({
            url: item.url,
            summary: excerpt,
            contentType: item.contentType.toLowerCase(),
            authorName: item.authorName || undefined,
            voteUpCount: item.voteUpCount || undefined,
          });
        }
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
    .slice(0, 2);
  if (cleanQueries.length === 0) {
    return { mode: "unavailable", candidates: [] };
  }

  const blocked = new Set(
    options.blockedUrls
      .filter(Boolean)
      .map((u) => extractZhihuQuestionUrl(u) || u.trim()),
  );

  const runs = await Promise.all(
    cleanQueries.flatMap((q) => [
      discoverZhihuQuestions({ query: q, count: 5, env, runner: options.runner }),
      searchZhihuContent({ query: q, count: 5, env, runner: options.runner }),
    ]),
  );

  const seen = new Set<string>(blocked);
  const candidates: Array<{ title: string; url: string; excerpt: string }> = [];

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
      if (candidates.length >= 10) break;
    }
    if (candidates.length >= 10) break;
  }

  return {
    mode: candidates.length > 0 ? "live_api" : "unavailable",
    candidates,
  };
}

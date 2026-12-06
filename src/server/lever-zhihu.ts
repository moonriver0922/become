import { extractZhihuQuestionUrl } from "../domain/general";
import type { LeverStarter, ZhihuAnswerSnippet } from "../domain/lever";
import {
  discoverZhihuQuestions,
  fetchZhihuAnswerSummaries,
  isLowQualityPromo,
  knownLiveTitle,
  searchZhihuContent,
  type ZhihuEnv,
  type ZhihuRunner,
} from "./zhihu/questions";

/**
 * Four cross-domain real Zhihu questions verified directly via official zhihu-cli
 * on 2026-12-06. Clicking any starter enters 100% the exact same unified engine
 * as any searched, pasted, or typed question.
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
      "能吧，冰箱一直在往外吹冷气，应该能让屋里凉快一点。",
      "不能，冰箱制冷的同时机身背面也在散热，合在一起房间反而更热。",
      "感觉可能先凉一下，但长期未必降温，具体原理说不太清。",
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
      "只要投资收益跑不赢房贷利率，就应该优先提前还掉减少利息。",
      "不能只看利率，手头留够流动性和应急现金比省利息更重要。",
      "两边听起来都有道理，但说不清具体该按什么边界来取舍。",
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
      "大概率不可兼得，稳定的地方往往流程固定、晋升慢，容易消磨成长。",
      "不一定冲突，稳定反而能给个人腾出时间和安全垫去做自己的积累。",
      "要看具体岗位和阶段，不能一概而论。",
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
      "可能只是嘴笨或紧张，脑子转得比嘴巴快，说出来就乱了。",
      "所谓脑子里清晰往往只是错觉，真正要讲给别人听时才暴露出逻辑断层。",
      "自己熟悉背景默认跳过太多前提，听众跟不上所以觉得不清晰。",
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

export type QuestionContextResult = {
  questionTitle: string;
  questionUrl: string | null;
  answers: ZhihuAnswerSnippet[];
  mode: "live_api" | "unavailable";
  note: string;
};

const inFlightContext = new Map<string, Promise<QuestionContextResult>>();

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
            excerpt: "已识别为规范的知乎问题链接，可直接进入微实践。",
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
        excerpt: item.excerpt,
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
      note: `从知乎实时找到 ${Math.min(items.length, 6)} 个真实问题。选一个进入微实践，或直接按你自己的提问开始。`,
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
      ? "暂未从知乎实时搜到高度匹配的问题，你仍可以直接以自己的原问题开始实践。"
      : "当前未启用实时知乎 CLI 凭证；你仍可以直接输入问题开始，或点选下方已核验的知乎真实问题。",
  };
}

async function loadQuestionContextUncached(options: {
  questionTitle: string;
  questionUrl?: string | null;
  env?: ZhihuEnv;
  runner?: ZhihuRunner;
}): Promise<QuestionContextResult> {
  const env = options.env ?? process.env;
  let resolvedUrl = options.questionUrl
    ? extractZhihuQuestionUrl(options.questionUrl)
    : null;
  let resolvedTitle = options.questionTitle.trim();

  if (resolvedUrl && (!resolvedTitle || resolvedTitle === resolvedUrl)) {
    const starter = findStarterByUrl(resolvedUrl);
    resolvedTitle = starter?.title || knownLiveTitle(resolvedUrl) || resolvedTitle;
  }

  const answers: ZhihuAnswerSnippet[] = [];
  const seenAnswerUrls = new Set<string>();

  if (resolvedUrl) {
    const ansRes = await fetchZhihuAnswerSummaries({
      questionUrl: resolvedUrl,
      limit: 3,
      env,
      runner: options.runner,
    });
    if (ansRes.mode === "live_api") {
      for (const a of ansRes.items) {
        if (seenAnswerUrls.has(a.url)) continue;
        seenAnswerUrls.add(a.url);
        answers.push({
          url: a.url,
          summary: a.summary,
          contentType: a.contentType,
        });
      }
    }

    // If question answers endpoint returned fewer than 2 summaries (or title still raw URL),
    // supplement with real search excerpts specifically matching this exact question URL.
    if (answers.length < 2 || !resolvedTitle || resolvedTitle.startsWith("http")) {
      const qid = resolvedUrl.split("/").pop() || "";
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
            if (item.questionUrl === resolvedUrl) {
              if (!resolvedTitle || resolvedTitle.startsWith("http")) {
                resolvedTitle = item.title;
              }
              if (
                item.excerpt &&
                item.excerpt.length >= 20 &&
                !seenAnswerUrls.has(item.url) &&
                answers.length < 3
              ) {
                seenAnswerUrls.add(item.url);
                answers.push({
                  url: item.url,
                  summary: item.excerpt,
                  contentType: item.contentType.toLowerCase(),
                });
              }
            }
          }
        }
      }
    }
  } else if (resolvedTitle) {
    // Free user question: preserve the user's exact question title (AC-1),
    // and look up closely related real Zhihu discussions as traceable thinking material.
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
        resolvedUrl = bestWithQuestion.questionUrl;
        const ansRes = await fetchZhihuAnswerSummaries({
          questionUrl: resolvedUrl,
          limit: 3,
          env,
          runner: options.runner,
        });
        if (ansRes.mode === "live_api") {
          for (const a of ansRes.items) {
            if (seenAnswerUrls.has(a.url)) continue;
            seenAnswerUrls.add(a.url);
            answers.push({
              url: a.url,
              summary: a.summary,
              contentType: a.contentType,
            });
          }
        }
      }

      if (answers.length === 0) {
        for (const item of ranked.slice(0, 3)) {
          if (item.excerpt.length < 20 || seenAnswerUrls.has(item.url)) continue;
          seenAnswerUrls.add(item.url);
          answers.push({
            url: item.url,
            summary: item.excerpt,
            contentType: item.contentType.toLowerCase(),
          });
        }
      }
    }
  }

  return {
    questionTitle: resolvedTitle || resolvedUrl || options.questionTitle,
    questionUrl: resolvedUrl,
    answers,
    mode: answers.length > 0 ? "live_api" : "unavailable",
    note:
      answers.length > 0
        ? "以下摘自知乎公开回答摘要，不等同于答主全文；可点击原帖查看完整语境。"
        : "暂未拉取到该问题的公开知乎回答摘要，本轮实践将直接围绕你的原问题展开。",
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
        excerpt: "excerpt" in item ? item.excerpt : "",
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

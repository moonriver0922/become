"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { extractZhihuQuestionUrl } from "../../src/domain/general";
import {
  latestThoughtText,
  type AnswerableCandidate,
  type LeverExploration,
} from "../../src/domain/lever";
import type { LeverStatePayload } from "../../src/server/lever-app";
import type {
  LeverSearchResponse,
  ZhihuDiscoverResponse,
  ZhihuHotResponse,
} from "../../src/server/lever-zhihu";
import ChushanChallenge from "./ChushanChallenge";
import FootprintView from "./FootprintView";
import QuestionStreamPage from "./QuestionStreamPage";

type ViewState =
  | { name: "home" }
  | { name: "question"; id: string }
  | { name: "challenge"; id: string; candidate: AnswerableCandidate }
  | { name: "footprint" }
  | { name: "settings" };

async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "操作暂未完成，请重试。") as Error & {
      status?: number;
      requiresUnlock?: boolean;
    };
    err.status = res.status;
    err.requiresUnlock = Boolean(data.requiresUnlock);
    throw err;
  }
  return data as T;
}

export default function JinshanWorkspace() {
  const [state, setState] = useState<LeverStatePayload | null>(null);
  const [view, setView] = useState<ViewState>({ name: "home" });
  // D-048: 100% live unified Zhihu feeds (知乎热榜 + 动态知乎发现), zero hardcoded starters
  const [homeTab, setHomeTab] = useState<"hot" | "discover">("hot");

  // Unlock state for remote preview mode
  const [requiresUnlock, setRequiresUnlock] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlockBusy, setUnlockBusy] = useState(false);

  // Search, Hot List & Dynamic Discover state
  const [queryInput, setQueryInput] = useState("");
  const [searchRes, setSearchRes] = useState<LeverSearchResponse | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [hotRes, setHotRes] = useState<ZhihuHotResponse | null>(null);
  const [hotBusy, setHotBusy] = useState(false);
  const [discoverRes, setDiscoverRes] = useState<ZhihuDiscoverResponse | null>(null);
  const [discoverBusy, setDiscoverBusy] = useState(false);
  const [discoverBatch, setDiscoverBatch] = useState(0);

  // Granular non-blocking loading indicators & race-condition guards
  const [loadingAnswersId, setLoadingAnswersId] = useState<string | null>(null);
  const [loadingMoreId, setLoadingMoreId] = useState<string | null>(null);
  const [savingThought, setSavingThought] = useState(false);
  const [retryingComparisons, setRetryingComparisons] = useState(false);
  const [preparingTryUrl, setPreparingTryUrl] = useState<string | null>(null);
  const [submittingTryUrl, setSubmittingTryUrl] = useState<string | null>(null);
  const [loadingChushan, setLoadingChushan] = useState(false);
  const [submittingChallenge, setSubmittingChallenge] = useState(false);
  const [startingQuestion, setStartingQuestion] = useState(false);
  const [error, setError] = useState("");

  // Settings form state
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [modelInput, setModelInput] = useState("gpt-6.2-sol");
  const [effortInput, setEffortInput] = useState<
    "auto" | "none" | "low" | "medium" | "high" | "xhigh"
  >("medium");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");

  // Scroll restoration & race-condition cancellation refs
  const homeScrollRef = useRef<number>(0);
  const answersAbortRef = useRef<AbortController | null>(null);
  const searchSeqRef = useRef<number>(0);

  const refreshState = useCallback(async () => {
    try {
      const data = await apiJson<LeverStatePayload>("/api/lever/state");
      setState(data);
      setRequiresUnlock(false);
      if (!data.settingsLocked && data.model.model) {
        setModelInput(data.model.model);
        setEffortInput(
          (data.model.effort as
            | "auto"
            | "none"
            | "low"
            | "medium"
            | "high"
            | "xhigh") || "medium",
        );
      }
    } catch (err) {
      const e = err as Error & { requiresUnlock?: boolean };
      if (e.requiresUnlock) setRequiresUnlock(true);
      else setError(e.message);
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const activeExploration: LeverExploration | null = useMemo(() => {
    if (!state) return null;
    if (view.name === "question" || view.name === "challenge") {
      return state.explorations.find((e) => e.id === view.id) || null;
    }
    return null;
  }, [state, view]);

  const postAction = useCallback(
    async <T extends { state?: LeverStatePayload }>(
      payload: Record<string, unknown>,
      signal?: AbortSignal,
    ): Promise<T> => {
      const res = await apiJson<T>("/api/lever/action", {
        method: "POST",
        body: JSON.stringify(payload),
        signal,
      });
      if (res.state) setState(res.state);
      return res;
    },
    [],
  );

  // Progressively load real Zhihu answers whenever a question opens in pending state
  useEffect(() => {
    if (
      view.name !== "question" ||
      !activeExploration ||
      activeExploration.zhihuAnswersMode !== "pending"
    ) {
      return;
    }
    answersAbortRef.current?.abort();
    const ctrl = new AbortController();
    answersAbortRef.current = ctrl;
    const targetId = activeExploration.id;
    setLoadingAnswersId(targetId);

    void postAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      { type: "fetch_answers", id: targetId },
      ctrl.signal,
    )
      .catch(() => {})
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoadingAnswersId((cur) => (cur === targetId ? null : cur));
        }
      });

    return () => ctrl.abort();
  }, [view.name, activeExploration?.id, activeExploration?.zhihuAnswersMode, postAction]);

  const loadHot = useCallback(
    async (refresh = false) => {
      setHotBusy(true);
      try {
        const res = await postAction<{
          hot: ZhihuHotResponse;
          state: LeverStatePayload;
        }>({ type: "fetch_hot", refresh });
        setHotRes(res.hot);
        if (!refresh && (res.hot.mode !== "live_api" || res.hot.items.length === 0)) {
          setHomeTab("discover");
        }
      } catch {
        setHotRes({
          mode: "unavailable",
          items: [],
          checkedAt: Date.now(),
          note: "知乎热榜暂无法加载，可切换「知乎发现」或直接搜索。",
        });
      } finally {
        setHotBusy(false);
      }
    },
    [postAction],
  );

  const loadDiscover = useCallback(
    async (nextBatch: number, refresh = false) => {
      setDiscoverBusy(true);
      try {
        const res = await postAction<{
          discover: ZhihuDiscoverResponse;
          state: LeverStatePayload;
        }>({ type: "fetch_discover", batch: nextBatch, refresh });
        setDiscoverRes(res.discover);
        setDiscoverBatch(nextBatch);
      } catch {
        setDiscoverRes({
          mode: "unavailable",
          items: [],
          batch: nextBatch,
          checkedAt: Date.now(),
          note: "知乎发现暂无法加载，点「换一批」重试或直接搜索。",
        });
      } finally {
        setDiscoverBusy(false);
      }
    },
    [postAction],
  );

  // Load live Zhihu Hot List automatically on Home
  useEffect(() => {
    if (homeTab !== "hot" || hotRes || hotBusy || requiresUnlock || !state) return;
    void loadHot(false);
  }, [homeTab, hotRes, hotBusy, requiresUnlock, state, loadHot]);

  // Load live non-hot-list Zhihu Discover feed on demand
  useEffect(() => {
    if (
      homeTab !== "discover" ||
      discoverRes ||
      discoverBusy ||
      requiresUnlock ||
      !state
    ) {
      return;
    }
    void loadDiscover(0, false);
  }, [homeTab, discoverRes, discoverBusy, requiresUnlock, state, loadDiscover]);

  function navigateHome() {
    setError("");
    setView({ name: "home" });
    requestAnimationFrame(() => {
      window.scrollTo({ top: homeScrollRef.current, behavior: "auto" });
    });
  }

  function leaveHomeTo(next: ViewState) {
    if (view.name === "home") {
      homeScrollRef.current = window.scrollY;
    }
    setError("");
    setView(next);
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    if (!inviteCode.trim() || unlockBusy) return;
    setUnlockBusy(true);
    setUnlockError("");
    try {
      await apiJson("/api/unlock", {
        method: "POST",
        body: JSON.stringify({ code: inviteCode.trim() }),
      });
      setInviteCode("");
      await refreshState();
    } catch (err) {
      setUnlockError(err instanceof Error ? err.message : "口令验证失败。");
    } finally {
      setUnlockBusy(false);
    }
  }

  async function handleSearch() {
    const q = queryInput.trim();
    if (!q) return;
    const seq = ++searchSeqRef.current;
    setSearchBusy(true);
    setError("");
    if (view.name !== "home") {
      setView({ name: "home" });
    }
    try {
      const res = await postAction<{
        search: LeverSearchResponse;
        state: LeverStatePayload;
      }>({ type: "search_zhihu", query: q });
      if (seq === searchSeqRef.current) {
        setSearchRes(res.search);
      }
    } catch (err) {
      if (seq === searchSeqRef.current) {
        setError(err instanceof Error ? err.message : "搜索暂未完成，请重试。");
      }
    } finally {
      if (seq === searchSeqRef.current) setSearchBusy(false);
    }
  }

  async function handleOpenQuestion(params: {
    questionTitle: string;
    questionDetail?: string | null;
    questionUrl?: string | null;
    questionSource?:
      | "zhihu_starter"
      | "zhihu_discover"
      | "zhihu_search"
      | "zhihu_hot"
      | "zhihu_url"
      | "user_question";
    domainHint?: string | null;
  }) {
    if (startingQuestion) return;
    setStartingQuestion(true);
    setError("");
    try {
      const res = await postAction<{
        exploration: LeverExploration;
        state: LeverStatePayload;
      }>({
        type: "start_question",
        questionTitle: params.questionTitle,
        questionDetail: params.questionDetail || null,
        questionUrl: params.questionUrl || null,
        questionSource: params.questionSource,
        domainHint: params.domainHint || null,
      });
      leaveHomeTo({ name: "question", id: res.exploration.id });
    } catch (err) {
      setError(err instanceof Error ? err.message : "无法打开这个问题，请重试。");
    } finally {
      setStartingQuestion(false);
    }
  }

  if (requiresUnlock) {
    return (
      <main className="js-root" style={{ padding: "0 16px" }}>
        <div className="js-card js-unlock-card">
          <div className="js-row" style={{ gap: 10 }}>
            <img
              src="/kanshan/wave.gif"
              alt="刘看山"
              className="js-kanshan-avatar-sm"
            />
            <div>
              <span className="js-brand-zh">进山</span>{" "}
              <span className="js-brand-en">become</span>
            </div>
          </div>
          <h1 className="js-q-title" style={{ fontSize: 20 }}>
            输入口令开始体验
          </h1>
          <p className="js-muted">
            你的想法与足迹会独立保存在当前会话中，与他人互不可见。
          </p>
          <form onSubmit={handleUnlock} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <input
              type="password"
              className="js-input"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="输入体验口令"
              autoFocus
            />
            {unlockError && <p className="js-error">{unlockError}</p>}
            <button
              type="submit"
              className="js-btn js-btn-primary"
              disabled={unlockBusy || !inviteCode.trim()}
            >
              {unlockBusy ? "正在进入……" : "进入进山"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const recentFootprints = (state?.explorations || []).filter((e) =>
    Boolean(latestThoughtText(e)),
  );

  return (
    <div className="js-root">
      {/* Sticky Zhihu Blue-White Top Bar */}
      <nav className="js-nav" aria-label="主导航">
        <div className="js-nav-inner">
          <button type="button" className="js-brand" onClick={navigateHome}>
            <img
              src="/logo.svg"
              alt=""
              aria-hidden="true"
              className="js-brand-logo"
            />
            <span className="js-brand-zh">进山</span>
            <span className="js-brand-en">become</span>
          </button>

          <form
            className="js-nav-search"
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearch();
            }}
          >
            <input
              id="zhihu-global-search"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="搜知乎问题、粘贴链接，或问你想弄懂的事"
            />
            <button
              type="submit"
              className="js-nav-search-btn"
              disabled={searchBusy || !queryInput.trim()}
            >
              {searchBusy ? "搜索中" : "搜索"}
            </button>
          </form>

          <div className="js-nav-actions">
            <button
              type="button"
              className={`js-nav-link ${view.name === "footprint" ? "is-active" : ""}`}
              onClick={() => leaveHomeTo({ name: "footprint" })}
            >
              我的足迹
              {state && state.explorations.length > 0 && (
                <span className="js-count-pill">{state.explorations.length}</span>
              )}
            </button>
            {state && !state.settingsLocked && (
              <button
                type="button"
                className={`js-nav-link ${view.name === "settings" ? "is-active" : ""}`}
                onClick={() => {
                  setSettingsMsg("");
                  leaveHomeTo({ name: "settings" });
                }}
              >
                设置
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="js-main">
        {/* HOME VIEW: Authentic Zhihu 2-Column Feed */}
        {view.name === "home" && (
          <div className="js-two-col">
            <div className="js-feed-col">
              {/* Mobile-only Search Bar */}
              <form
                className="js-mobile-search"
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearch();
                }}
              >
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="搜知乎问题，或问你想弄懂的事"
                />
                <button
                  type="submit"
                  className="js-nav-search-btn"
                  disabled={searchBusy || !queryInput.trim()}
                >
                  {searchBusy ? "搜索中" : "搜索"}
                </button>
              </form>

              {state && !state.model.configured && !state.settingsLocked && (
                <div className="js-card js-search-banner" style={{ borderRadius: 10 }}>
                  <span style={{ fontSize: 14 }}>
                    尚未配置模型 API Key，对照与试一下功能需在「设置」中开启。
                  </span>
                  <button
                    type="button"
                    className="js-btn js-btn-soft"
                    style={{ minHeight: 34 }}
                    onClick={() => leaveHomeTo({ name: "settings" })}
                  >
                    去设置
                  </button>
                </div>
              )}

              {/* Live Search Results Panel (when user searched or pasted a Zhihu URL) */}
              {searchRes && (
                <section className="js-card" aria-label="知乎搜索结果">
                  <div className="js-search-banner">
                    <span style={{ fontSize: 14, fontWeight: 500 }}>
                      {searchRes.note}
                    </span>
                    <div className="js-row" style={{ gap: 8 }}>
                      {!extractZhihuQuestionUrl(searchRes.query) && (
                        <button
                          type="button"
                          className="js-btn js-btn-soft"
                          style={{ minHeight: 34, padding: "0 12px", fontSize: 13.5 }}
                          onClick={() =>
                            void handleOpenQuestion({
                              questionTitle: searchRes.query,
                              questionSource: "user_question",
                            })
                          }
                        >
                          直接按「{searchRes.query.slice(0, 14)}
                          {searchRes.query.length > 14 ? "…" : ""}」进入
                        </button>
                      )}
                      <button
                        type="button"
                        className="js-text-btn"
                        onClick={() => {
                          setSearchRes(null);
                          setQueryInput("");
                        }}
                      >
                        关闭
                      </button>
                    </div>
                  </div>

                  {searchRes.items.length > 0 && (
                    <div className="js-feed-list">
                      {searchRes.items.map((item) => {
                        const isPasted = Boolean(extractZhihuQuestionUrl(searchRes.query));
                        return (
                          <button
                            key={item.url}
                            type="button"
                            className="js-feed-item"
                            disabled={startingQuestion}
                            onClick={() => {
                              setSearchRes(null);
                              setQueryInput("");
                              void handleOpenQuestion({
                                questionTitle: item.title,
                                questionUrl: item.url,
                                questionSource: isPasted ? "zhihu_url" : "zhihu_search",
                              });
                            }}
                          >
                            <h3 className="js-feed-title">{item.title}</h3>
                            {item.excerpt && (
                              <p className="js-feed-excerpt">{item.excerpt}</p>
                            )}
                            <div className="js-feed-meta js-num">
                              <span>
                                {item.source === "unverified_link"
                                  ? "已识别链接，尚未核验"
                                  : isPasted
                                    ? "已识别知乎问题链接"
                                    : item.voteUpCount > 0
                                      ? `${item.voteUpCount} 赞同`
                                      : ""}
                              </span>
                              <span className="js-blue-cue">
                                带着想法进去看 <span className="js-arrow">→</span>
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {error && <p className="js-error">{error}</p>}

              {/* Main Unified Live Zhihu Feed Card (知乎热榜 | 知乎发现 + 换一批) */}
              <section className="js-card" aria-label="知乎问答流">
                <div className="js-tabs-bar" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeTab === "hot"}
                    className={`js-tab ${homeTab === "hot" ? "is-active" : ""}`}
                    onClick={() => setHomeTab("hot")}
                  >
                    知乎热榜
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={homeTab === "discover"}
                    className={`js-tab ${homeTab === "discover" ? "is-active" : ""}`}
                    onClick={() => setHomeTab("discover")}
                  >
                    知乎发现
                  </button>
                  <div className="js-tabs-right">
                    {homeTab === "hot" ? (
                      <button
                        type="button"
                        className="js-text-btn js-refresh-btn"
                        disabled={hotBusy}
                        onClick={() => void loadHot(true)}
                      >
                        {hotBusy ? "刷新中…" : "↻ 刷新"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="js-text-btn js-refresh-btn"
                        disabled={discoverBusy}
                        onClick={() => void loadDiscover(discoverBatch + 1, true)}
                      >
                        {discoverBusy ? "加载中…" : "↻ 换一批"}
                      </button>
                    )}
                  </div>
                </div>

                {homeTab === "discover" ? (
                  discoverBusy || !discoverRes ? (
                    <div className="js-skeleton-card">
                      <div className="js-skel js-skel-w90" />
                      <div className="js-skel js-skel-w60" />
                      <div className="js-skel js-skel-w90" />
                    </div>
                  ) : discoverRes.items.length > 0 ? (
                    <div className="js-feed-list">
                      {discoverRes.items.map((item) => (
                        <button
                          key={item.url}
                          type="button"
                          className="js-feed-item"
                          disabled={startingQuestion}
                          onClick={() =>
                            void handleOpenQuestion({
                              questionTitle: item.title,
                              questionUrl: item.url,
                              questionSource: "zhihu_discover",
                              domainHint: item.topicTag,
                            })
                          }
                        >
                          <h2 className="js-feed-title">{item.title}</h2>
                          <div className="js-feed-meta">
                            <span className="js-domain-chip">{item.topicTag}</span>
                            <span className="js-blue-cue">
                              带着想法进去看 <span className="js-arrow">→</span>
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="js-answer-card">
                      <p className="js-muted">
                        {discoverRes.note || "暂时未能拉取知乎推荐问题。"}
                      </p>
                      <div>
                        <button
                          type="button"
                          className="js-btn js-btn-soft"
                          onClick={() => void loadDiscover(discoverBatch + 1, true)}
                        >
                          换一批试试
                        </button>
                      </div>
                    </div>
                  )
                ) : hotBusy || !hotRes ? (
                  <div className="js-skeleton-card">
                    <div className="js-skel js-skel-w90" />
                    <div className="js-skel js-skel-w60" />
                    <div className="js-skel js-skel-w90" />
                  </div>
                ) : hotRes && hotRes.items.length > 0 ? (
                  <div className="js-feed-list">
                    {hotRes.items.map((item) => (
                      <button
                        key={item.url}
                        type="button"
                        className="js-feed-item"
                        disabled={startingQuestion}
                        onClick={() =>
                          void handleOpenQuestion({
                            questionTitle: item.title,
                            questionDetail: item.summary || null,
                            questionUrl: item.url,
                            questionSource: "zhihu_hot",
                            domainHint: "知乎热榜",
                          })
                        }
                      >
                        <div
                          style={{
                            display: "flex",
                            alignItems: "flex-start",
                            gap: 12,
                          }}
                        >
                          <span
                            className={`js-rank-num ${item.rank <= 3 ? "is-top" : ""}`}
                          >
                            {item.rank}
                          </span>
                          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                            <h2 className="js-feed-title">{item.title}</h2>
                            {item.summary && (
                              <p className="js-feed-excerpt">{item.summary}</p>
                            )}
                            <div className="js-feed-meta" style={{ justifyContent: "flex-end" }}>
                              <span className="js-blue-cue">
                                带着想法进去看 <span className="js-arrow">→</span>
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="js-answer-card">
                    <p className="js-muted">
                      {hotRes?.note || "知乎热榜暂时不可用，可切换「知乎发现」或直接搜索。"}
                    </p>
                  </div>
                )}
              </section>
            </div>

            {/* Right Sidebar: Cohesive Shanshui Liu Kanshan Brand Card + Single-Line Tagline */}
            <aside className="js-side-col" aria-label="关于进山">
              <section className="js-card js-kanshan-card">
                <div className="js-kanshan-banner">
                  <svg
                    className="js-banner-ridge"
                    viewBox="0 0 340 48"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M 0 48 L 0 34 C 55 18, 108 32, 168 20 C 228 8, 285 26, 340 14 L 340 48 Z"
                      fill="#DCEBFF"
                      opacity="0.55"
                    />
                    <path
                      d="M 0 48 L 0 40 C 78 28, 145 38, 222 26 C 278 18, 312 28, 340 24 L 340 48 Z"
                      fill="#E8F2FF"
                      opacity="0.82"
                    />
                  </svg>
                  <img
                    src="/kanshan/idle.gif"
                    alt="刘看山"
                    className="js-kanshan-avatar"
                  />
                  <p className="js-kanshan-tagline">
                    看山无数次，不如亲自进山一次。
                  </p>
                </div>
                <div className="js-three-stages">
                  <div className="js-stage-row">
                    <span className="js-stage-num js-num">01</span>
                    <div>
                      <strong>看山</strong>
                      <span>照常逛知乎，遇见让你好奇的真实问题</span>
                    </div>
                  </div>
                  <div className="js-stage-row">
                    <span className="js-stage-num js-num">02</span>
                    <div>
                      <strong>进山</strong>
                      <span>先留想法，看清分歧，亲手推演一下</span>
                    </div>
                  </div>
                  <div className="js-stage-row">
                    <span className="js-stage-num js-num">03</span>
                    <div>
                      <strong>出山</strong>
                      <span>带着新的理解，独立试答相关新问题</span>
                    </div>
                  </div>
                </div>
              </section>

              {recentFootprints.length > 0 && (
                <section className="js-card js-side-recent">
                  <h2 className="js-side-heading">继续上次的想法</h2>
                  {recentFootprints.slice(0, 3).map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      className="js-side-link"
                      onClick={() => leaveHomeTo({ name: "question", id: exp.id })}
                    >
                      {exp.questionTitle}
                    </button>
                  ))}
                </section>
              )}
            </aside>
          </div>
        )}

        {/* QUESTION STREAM PAGE */}
        {view.name === "question" && activeExploration && (
          <QuestionStreamPage
            exploration={activeExploration}
            loadingAnswers={loadingAnswersId === activeExploration.id}
            loadingMoreAnswers={loadingMoreId === activeExploration.id}
            savingThought={savingThought}
            retryingComparisons={retryingComparisons}
            preparingTryUrl={preparingTryUrl}
            submittingTryUrl={submittingTryUrl}
            loadingChushan={loadingChushan}
            error={error}
            onBack={navigateHome}
            onLoadMoreAnswers={async () => {
              setLoadingMoreId(activeExploration.id);
              try {
                await postAction({
                  type: "fetch_answers",
                  id: activeExploration.id,
                  loadMore: true,
                });
              } finally {
                setLoadingMoreId(null);
              }
            }}
            onSaveThought={async (thoughtText) => {
              setSavingThought(true);
              setError("");
              try {
                await postAction({
                  type: "save_thought",
                  id: activeExploration.id,
                  thoughtText,
                });
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "保存想法失败，请重试。",
                );
                throw err;
              } finally {
                setSavingThought(false);
              }
            }}
            onRetryComparisons={async () => {
              setRetryingComparisons(true);
              setError("");
              try {
                await postAction({
                  type: "retry_comparisons",
                  id: activeExploration.id,
                });
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "重试对照失败，请重试。",
                );
              } finally {
                setRetryingComparisons(false);
              }
            }}
            onPrepareTry={async (answerUrl) => {
              setPreparingTryUrl(answerUrl);
              try {
                await postAction({
                  type: "prepare_inline_try",
                  id: activeExploration.id,
                  answerUrl,
                });
              } finally {
                setPreparingTryUrl((cur) => (cur === answerUrl ? null : cur));
              }
            }}
            onSubmitTryPredict={async (answerUrl, selectedId) => {
              setSubmittingTryUrl(answerUrl);
              try {
                await postAction({
                  type: "submit_inline_try",
                  id: activeExploration.id,
                  answerUrl,
                  selectedId,
                });
              } finally {
                setSubmittingTryUrl((cur) => (cur === answerUrl ? null : cur));
              }
            }}
            onSubmitTryRewrite={async (answerUrl, rewriteText) => {
              setSubmittingTryUrl(answerUrl);
              try {
                await postAction({
                  type: "submit_inline_try",
                  id: activeExploration.id,
                  answerUrl,
                  rewriteText,
                });
              } finally {
                setSubmittingTryUrl((cur) => (cur === answerUrl ? null : cur));
              }
            }}
            onLoadChushan={async () => {
              setLoadingChushan(true);
              setError("");
              try {
                await postAction({
                  type: "load_answerable",
                  id: activeExploration.id,
                });
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "寻找新问题失败，请重试。",
                );
              } finally {
                setLoadingChushan(false);
              }
            }}
            onOpenChallenge={(candidate) => {
              setError("");
              setView({
                name: "challenge",
                id: activeExploration.id,
                candidate,
              });
              window.scrollTo({ top: 0, behavior: "auto" });
            }}
          />
        )}

        {/* SPOILER-FREE CHUSHAN CHALLENGE */}
        {view.name === "challenge" && activeExploration && (
          <ChushanChallenge
            originQuestion={activeExploration.questionTitle}
            demonstratedInsight={
              activeExploration.activeInsight ||
              activeExploration.review?.demonstratedInsight ||
              latestThoughtText(activeExploration)
            }
            candidate={view.candidate}
            existingAttempt={
              activeExploration.independentAttempts.find(
                (a) => a.questionUrl === view.candidate.url,
              ) || null
            }
            initialHintOpened={Boolean(
              activeExploration.openedHintUrls?.includes(view.candidate.url),
            )}
            busy={submittingChallenge}
            error={error}
            onBack={() => {
              setError("");
              setView({ name: "question", id: activeExploration.id });
            }}
            onHintOpened={() => {
              void postAction({
                type: "mark_hint_opened",
                id: activeExploration.id,
                questionUrl: view.candidate.url,
              }).catch(() => {});
            }}
            onSubmit={async (userAnswer, assistedByHint) => {
              setSubmittingChallenge(true);
              setError("");
              try {
                await postAction({
                  type: "submit_independent_answer",
                  id: activeExploration.id,
                  questionUrl: view.candidate.url,
                  questionTitle: view.candidate.title,
                  recommendationReason: view.candidate.reason,
                  userAnswer,
                  assistedByHint,
                });
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "提交未完成，请重试。",
                );
              } finally {
                setSubmittingChallenge(false);
              }
            }}
          />
        )}

        {/* FOOTPRINT TIMELINE */}
        {view.name === "footprint" && state && (
          <FootprintView
            explorations={state.explorations}
            onBack={navigateHome}
            onOpen={(id) => leaveHomeTo({ name: "question", id })}
            onDelete={async (id) => {
              await postAction({ type: "delete_exploration", id });
            }}
          />
        )}

        {/* SETTINGS DASHBOARD */}
        {view.name === "settings" && state && !state.settingsLocked && (
          <div className="js-single-col">
            <div className="js-q-topbar">
              <button type="button" className="js-text-btn" onClick={navigateHome}>
                ← 返回逛知乎
              </button>
            </div>

            <section className="js-card js-settings-status">
              <svg
                className="js-card-ridge-bg"
                viewBox="0 0 720 68"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M 0 68 L 0 46 C 120 20, 230 48, 355 24 C 480 4, 595 36, 720 14 L 720 68 Z"
                  fill="#E4F0FF"
                  opacity="0.52"
                />
                <path
                  d="M 0 68 L 0 56 C 155 38, 290 54, 445 34 C 560 20, 650 38, 720 28 L 720 68 Z"
                  fill="#EFF6FF"
                  opacity="0.88"
                />
              </svg>
              <div className="js-settings-status-top">
                <h1 className="js-q-title">模型与接口设置</h1>
                <span
                  className={`js-status-pill ${
                    state.zhihuStatus === "live_verified"
                      ? "is-ok"
                      : state.zhihuStatus === "configured"
                        ? "is-configured"
                        : "is-warn"
                  }`}
                >
                  <span className="js-status-dot" aria-hidden="true" />
                  知乎接口：
                  {state.zhihuStatus === "live_verified"
                    ? "已实时连接"
                    : state.zhihuStatus === "configured"
                      ? "已配置"
                      : "未配置"}
                </span>
              </div>

              <div className="js-quota-bar-wrap js-num">
                <div className="js-quota-bar-head">
                  <span>今日模型调用额度</span>
                  <strong>
                    {state.usage.today} / {state.usage.limit}
                  </strong>
                </div>
                <div className="js-quota-track" aria-hidden="true">
                  <div
                    className="js-quota-fill"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.round(
                          (state.usage.today / Math.max(1, state.usage.limit)) * 100,
                        ),
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </section>

            <section className="js-card js-question-card" style={{ gap: 16 }}>
              <form
                style={{ display: "flex", flexDirection: "column", gap: 16 }}
                onSubmit={async (e) => {
                  e.preventDefault();
                  setSettingsBusy(true);
                  setSettingsMsg("");
                  setError("");
                  try {
                    await postAction({
                      type: "settings",
                      apiKey: apiKeyInput.trim() || undefined,
                      model: modelInput.trim(),
                      effort: effortInput,
                    });
                    setApiKeyInput("");
                    setSettingsMsg("配置已验证并保存，后续推理立即生效。");
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "保存失败，请检查密钥。",
                    );
                  } finally {
                    setSettingsBusy(false);
                  }
                }}
              >
                <div>
                  <label className="js-label" htmlFor="js-key">
                    OpenAI API Key（留空保持当前密钥）
                  </label>
                  <input
                    id="js-key"
                    type="password"
                    className="js-input"
                    style={{ marginTop: 6 }}
                    value={apiKeyInput}
                    onChange={(e) => setApiKeyInput(e.target.value)}
                    placeholder={state.model.configured ? "已配置密钥（留空不变）" : "粘贴 sk-..."}
                  />
                </div>

                <div>
                  <label className="js-label" htmlFor="js-model">
                    模型 ID
                  </label>
                  <div className="js-row" style={{ marginTop: 6 }}>
                    <input
                      id="js-model"
                      type="text"
                      className="js-input"
                      style={{ flex: 1 }}
                      value={modelInput}
                      onChange={(e) => setModelInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="js-btn js-btn-secondary"
                      disabled={settingsBusy}
                      onClick={async () => {
                        setSettingsBusy(true);
                        setError("");
                        setSettingsMsg("");
                        try {
                          const res = await postAction<{
                            models: string[];
                            state?: LeverStatePayload;
                          }>({
                            type: "models",
                          });
                          setAvailableModels(res.models);
                          setSettingsMsg(`已读取 ${res.models.length} 个可用模型。`);
                        } catch (err) {
                          setError(
                            err instanceof Error ? err.message : "读取模型失败。",
                          );
                        } finally {
                          setSettingsBusy(false);
                        }
                      }}
                    >
                      读取可用模型
                    </button>
                  </div>
                  {availableModels.length > 0 && (
                    <select
                      className="js-input"
                      style={{ marginTop: 8 }}
                      value={modelInput}
                      onChange={(e) => setModelInput(e.target.value)}
                    >
                      {availableModels.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div>
                  <label className="js-label" htmlFor="js-effort">
                    推理强度（即时生效）
                  </label>
                  <select
                    id="js-effort"
                    className="js-input"
                    style={{ marginTop: 6 }}
                    value={effortInput}
                    onChange={(e) =>
                      setEffortInput(
                        e.target.value as
                          | "auto"
                          | "none"
                          | "low"
                          | "medium"
                          | "high"
                          | "xhigh",
                      )
                    }
                  >
                    <option value="auto">auto · 由模型自动决定</option>
                    <option value="low">low · 轻快响应（日常逛知乎最快）</option>
                    <option value="medium">medium · 深度与速度均衡</option>
                    <option value="high">high · 更深推理（等待稍长）</option>
                  </select>
                </div>

                {error && <p className="js-error">{error}</p>}
                {settingsMsg && <p className="js-success">{settingsMsg}</p>}

                <button
                  type="submit"
                  className="js-btn js-btn-primary"
                  style={{ alignSelf: "flex-start" }}
                  disabled={settingsBusy}
                >
                  {settingsBusy ? "正在验证并保存……" : "验证并保存"}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

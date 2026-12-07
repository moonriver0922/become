"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { parseHashRoute, serializeHashRoute } from "../../src/client/hash-router";
import { extractZhihuQuestionUrl } from "../../src/domain/general";
import {
  latestThoughtText,
  type AnswerableCandidate,
  type AnswerComparison,
  type LeverExploration,
} from "../../src/domain/lever";
import {
  cleanQuestionDetailDisplay,
  foldAtSentenceBoundary,
  formatAllExplorationsMarkdown,
} from "../../src/domain/thought-diff";
import type {
  LeverCompareStreamEvent,
  LeverStatePayload,
} from "../../src/server/lever-app";
import type {
  LeverSearchResponse,
  ZhihuDiscoverResponse,
  ZhihuHotResponse,
  ZhihuQuotaResponse,
} from "../../src/server/lever-zhihu";
import ChushanChallenge from "./ChushanChallenge";
import CommandPalette from "./CommandPalette";
import FootprintView, { explorationStage } from "./FootprintView";
import {
  IconArrowLeft,
  IconArrowRight,
  IconClose,
  IconCompass,
  IconLink,
  IconMountain,
  IconRefresh,
  IconSearch,
} from "./Icons";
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
  const [autoStartingTrailId, setAutoStartingTrailId] = useState<string | null>(
    null,
  );
  const [streamComparisons, setStreamComparisons] = useState<AnswerComparison[]>([]);
  const [streamStatusLabel, setStreamStatusLabel] = useState<string | null>(null);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [preparingTryUrl, setPreparingTryUrl] = useState<string | null>(null);
  const [submittingTryUrl, setSubmittingTryUrl] = useState<string | null>(null);
  const [askingFollowupUrl, setAskingFollowupUrl] = useState<string | null>(null);
  const [revealingCommunity, setRevealingCommunity] = useState(false);
  const [loadingChushan, setLoadingChushan] = useState(false);
  const [submittingChallenge, setSubmittingChallenge] = useState(false);
  const [startingQuestion, setStartingQuestion] = useState(false);
  const [error, setError] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [zhihuQuota, setZhihuQuota] = useState<ZhihuQuotaResponse | null>(null);
  const [quotaBusy, setQuotaBusy] = useState(false);

  // Settings form state
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [modelInput, setModelInput] = useState("gpt-6.2-sol");
  const [effortInput, setEffortInput] = useState<
    "auto" | "none" | "low" | "medium" | "high" | "xhigh"
  >("medium");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState("");

  // Scroll restoration, toast timer & race-condition cancellation refs
  const homeScrollRef = useRef<number>(0);
  const answersAbortRef = useRef<AbortController | null>(null);
  const compareAbortRef = useRef<AbortController | null>(null);
  const pendingAutoCompareIdRef = useRef<string | null>(null);
  const searchSeqRef = useRef<number>(0);
  const chushanPromiseRef = useRef<{ id: string; promise: Promise<void> } | null>(null);
  const tryPromiseMapRef = useRef<Map<string, Promise<void>>>(new Map());
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialHashAppliedRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(""), 2400);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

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

  // D-053 Leap 1 / R004: Real-time SSE progressive streaming consumer with AbortController cancel
  // and race guard aborting any stale background fetch_answers on the same exploration.
  const runCompareStream = useCallback(
    async (
      payload:
        | { type: "save_thought"; id: string; thoughtText: string }
        | { type: "retry_comparisons"; id: string },
    ): Promise<void> => {
      answersAbortRef.current?.abort();
      setLoadingAnswersId((cur) => (cur === payload.id ? null : cur));
      compareAbortRef.current?.abort();
      const ctrl = new AbortController();
      compareAbortRef.current = ctrl;
      setStreamComparisons([]);
      setStreamStatusLabel("正在读取你的想法并准备对照知乎回答…");

      try {
        const res = await fetch("/api/lever/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: ctrl.signal,
        });

        const contentType = res.headers.get("content-type") || "";
        if (!res.ok || !res.body || !contentType.includes("text/event-stream")) {
          // Graceful fallback to standard JSON action endpoint if SSE unavailable
          await postAction(payload, ctrl.signal);
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder("utf-8");
        let buffer = "";
        let terminalError: string | null = null;

        const handleEvent = (ev: LeverCompareStreamEvent) => {
          if (ev.type === "thought_saved") {
            setState(ev.state);
            setStreamStatusLabel("想法已保存，正在逐条对照知乎答主观点…");
          } else if (ev.type === "phase") {
            setStreamStatusLabel(
              ev.phase === "thinking"
                ? "正在梳理你的核心前提与答主分歧…"
                : "正在实时生成各条回答的观点对照…",
            );
          } else if (ev.type === "comparison") {
            setStreamComparisons((prev) => {
              if (prev.some((c) => c.answerUrl === ev.comparison.answerUrl)) {
                return prev;
              }
              return [...prev, ev.comparison];
            });
          } else if (ev.type === "done") {
            setState(ev.state);
          } else if (ev.type === "cancelled") {
            setState(ev.state);
          } else if (ev.type === "error") {
            terminalError = ev.error;
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split("\n\n");
          buffer = frames.pop() || "";
          for (const frame of frames) {
            const dataLines = frame
              .split("\n")
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.slice(5).trim());
            if (dataLines.length === 0) continue;
            try {
              const parsed = JSON.parse(
                dataLines.join("\n"),
              ) as LeverCompareStreamEvent;
              handleEvent(parsed);
            } catch {
              // Ignore malformed heartbeat frames
            }
          }
        }

        if (terminalError) {
          throw new Error(terminalError);
        }
      } catch (err) {
        if (ctrl.signal.aborted) {
          showToast("已停止等待，你的想法已妥善保存");
          return;
        }
        throw err;
      } finally {
        if (compareAbortRef.current === ctrl) {
          compareAbortRef.current = null;
        }
        setStreamComparisons([]);
        setStreamStatusLabel(null);
      }
    },
    [postAction, showToast],
  );

  const cancelCompareStream = useCallback(() => {
    pendingAutoCompareIdRef.current = null;
    setAutoStartingTrailId(null);
    compareAbortRef.current?.abort();
  }, []);

  const triggerRetryCompare = useCallback(
    async (id: string) => {
      setRetryingComparisons(true);
      setAutoStartingTrailId((cur) => (cur === id ? null : cur));
      setError("");
      try {
        await runCompareStream({
          type: "retry_comparisons",
          id,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "生成观点对照暂未完成，请重试。",
        );
      } finally {
        setRetryingComparisons(false);
      }
    },
    [runCompareStream],
  );

  // Progressively load real Zhihu answers whenever a question opens in pending state;
  // if the exploration already carries a seeded thought (e.g. Chushan -> 继续进山),
  // immediately stream the Mountain Trail via SSE once answers arrive!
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
      { type: "fetch_answers", id: targetId, skipAutoCompare: true },
      ctrl.signal,
    )
      .then((res) => {
        if (ctrl.signal.aborted) return;
        const shouldAutoStream =
          pendingAutoCompareIdRef.current === targetId ||
          Boolean(latestThoughtText(res.exploration));
        if (pendingAutoCompareIdRef.current === targetId) {
          pendingAutoCompareIdRef.current = null;
        }
        if (
          shouldAutoStream &&
          latestThoughtText(res.exploration) &&
          res.exploration.zhihuAnswers.length > 0 &&
          (res.exploration.answerComparisons || []).length === 0 &&
          !res.exploration.comparisonsError
        ) {
          void triggerRetryCompare(targetId);
        } else {
          setAutoStartingTrailId((cur) => (cur === targetId ? null : cur));
        }
      })
      .catch(() => {
        setAutoStartingTrailId((cur) => (cur === targetId ? null : cur));
      })
      .finally(() => {
        if (!ctrl.signal.aborted) {
          setLoadingAnswersId((cur) => (cur === targetId ? null : cur));
        }
      });

    return () => ctrl.abort();
  }, [
    view.name,
    activeExploration?.id,
    activeExploration?.zhihuAnswersMode,
    postAction,
    triggerRetryCompare,
  ]);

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

  // Sync view with URL hash on initial load & browser Back/Forward navigation
  const resolveViewFromHash = useCallback(
    (payload: LeverStatePayload, rawHash: string): ViewState => {
      const parsed = parseHashRoute(rawHash);
      if (parsed.name === "footprint") return { name: "footprint" };
      if (parsed.name === "settings" && !payload.settingsLocked) {
        return { name: "settings" };
      }
      if (parsed.name === "question") {
        const found = payload.explorations.find((e) => e.id === parsed.id);
        if (found) return { name: "question", id: found.id };
      }
      if (parsed.name === "challenge") {
        const found = payload.explorations.find((e) => e.id === parsed.id);
        if (found) {
          const cand =
            found.answerableCandidates.find((c) => c.url === parsed.candidateUrl) ||
            found.independentAttempts
              .filter((a) => a.questionUrl === parsed.candidateUrl)
              .map((a) => ({
                url: a.questionUrl,
                title: a.questionTitle,
                reason: a.recommendationReason,
                source: "live_api" as const,
              }))[0];
          if (cand) {
            return { name: "challenge", id: found.id, candidate: cand };
          }
          return { name: "question", id: found.id };
        }
      }
      return { name: "home" };
    },
    [],
  );

  useEffect(() => {
    if (!state || initialHashAppliedRef.current) return;
    initialHashAppliedRef.current = true;
    const restored = resolveViewFromHash(state, window.location.hash);
    if (restored.name !== "home") {
      setView(restored);
    }
  }, [state, resolveViewFromHash]);

  useEffect(() => {
    if (!state) return;
    const onHashChange = () => {
      setCmdOpen(false);
      setView(resolveViewFromHash(state, window.location.hash));
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [state, resolveViewFromHash]);

  const syncHashForView = useCallback((next: ViewState) => {
    try {
      const targetHash =
        next.name === "challenge"
          ? serializeHashRoute({
              name: "challenge",
              id: next.id,
              candidateUrl: next.candidate.url,
            })
          : serializeHashRoute(next);
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, "", targetHash);
      }
    } catch {}
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K opens Command Palette; "/" focuses search; "Esc" closes search panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        return;
      }
      const target = e.target as HTMLElement | null;
      const isEditing =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;
      if (e.key === "/" && !isEditing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const input = document.getElementById("zhihu-global-search");
        if (input) {
          e.preventDefault();
          input.focus();
        }
      } else if (e.key === "Escape" && searchRes && !isEditing) {
        setSearchRes(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [searchRes]);

  function navigateHome() {
    pendingAutoCompareIdRef.current = null;
    setAutoStartingTrailId(null);
    answersAbortRef.current?.abort();
    setLoadingAnswersId(null);
    compareAbortRef.current?.abort();
    setError("");
    const next: ViewState = { name: "home" };
    setView(next);
    syncHashForView(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: homeScrollRef.current, behavior: "auto" });
    });
  }

  function leaveHomeTo(next: ViewState) {
    if (view.name === "question" && (next.name !== "question" || next.id !== view.id)) {
      pendingAutoCompareIdRef.current = null;
      setAutoStartingTrailId(null);
      answersAbortRef.current?.abort();
      setLoadingAnswersId(null);
      compareAbortRef.current?.abort();
    }
    if (view.name === "home") {
      homeScrollRef.current = window.scrollY;
    }
    setError("");
    setView(next);
    syncHashForView(next);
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

    // D-053 Leap 5: 1-click direct entry whenever the user pastes a valid Zhihu question URL
    const pastedZhihuUrl = extractZhihuQuestionUrl(q);
    if (pastedZhihuUrl) {
      setQueryInput("");
      setSearchRes(null);
      await handleOpenQuestion({
        questionTitle: q,
        questionUrl: pastedZhihuUrl,
        questionSource: "zhihu_url",
      });
      return;
    }

    const seq = ++searchSeqRef.current;
    setSearchBusy(true);
    setError("");
    if (view.name !== "home") {
      const next: ViewState = { name: "home" };
      setView(next);
      syncHashForView(next);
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

  const loadZhihuQuota = useCallback(async () => {
    setQuotaBusy(true);
    try {
      const res = await postAction<{
        quota: ZhihuQuotaResponse;
        state: LeverStatePayload;
      }>({ type: "fetch_zhihu_quota" });
      setZhihuQuota(res.quota);
    } catch {
      setZhihuQuota(null);
    } finally {
      setQuotaBusy(false);
    }
  }, [postAction]);

  useEffect(() => {
    if (
      view.name !== "settings" ||
      !state ||
      state.settingsLocked ||
      !state.zhihuConfigured ||
      zhihuQuota ||
      quotaBusy
    ) {
      return;
    }
    void loadZhihuQuota();
  }, [view.name, state, zhihuQuota, quotaBusy, loadZhihuQuota]);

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
      | "user_question"
      | "followup";
    domainHint?: string | null;
    parentId?: string | null;
    initialThought?: string | null;
    autoCompare?: boolean;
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
        parentId: params.parentId || null,
        initialThought: params.initialThought || null,
      });
      const exp = res.exploration;
      const shouldAutoCompare =
        Boolean(params.autoCompare) &&
        Boolean(latestThoughtText(exp)) &&
        (exp.answerComparisons || []).length === 0 &&
        !exp.comparisonsError;
      leaveHomeTo({ name: "question", id: exp.id });
      if (shouldAutoCompare) {
        if (exp.zhihuAnswers.length > 0) {
          void triggerRetryCompare(exp.id);
        } else if (exp.zhihuAnswersMode === "pending") {
          pendingAutoCompareIdRef.current = exp.id;
          setAutoStartingTrailId(exp.id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "无法打开这个问题，请重试。");
    } finally {
      setStartingQuestion(false);
    }
  }

  const recentFootprints = useMemo(
    () =>
      (state?.explorations || []).filter((e) => Boolean(latestThoughtText(e))),
    [state?.explorations],
  );
  // D-053 Leap 5: Calm single-line "接着爬刚才那座山" resume strip for unfinished mountains
  const resumeMountain = useMemo(
    () =>
      recentFootprints.find((e) => e.independentAttempts.length === 0) || null,
    [recentFootprints],
  );
  const exploredByUrl = useMemo(() => {
    const map = new Map<string, LeverExploration>();
    for (const exp of state?.explorations || []) {
      if (exp.questionUrl && !map.has(exp.questionUrl)) {
        map.set(exp.questionUrl, exp);
      }
    }
    return map;
  }, [state?.explorations]);
  const detectedPastedUrl = useMemo(
    () => extractZhihuQuestionUrl(queryInput.trim()),
    [queryInput],
  );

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

  function handleExportAllFromPalette() {
    const list = state?.explorations || [];
    if (list.length === 0) return;
    try {
      const md = formatAllExplorationsMarkdown(list);
      const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `jinshan-footprints-${new Date().toISOString().slice(0, 10)}.md`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`已导出全部 ${list.length} 座山的 Markdown 笔记`);
    } catch {
      showToast("导出未完成，请重试");
    }
  }

  const discoverThemes = state?.discoverThemes || [
    "知乎推荐",
    "生活与常识",
    "职场与选择",
    "理财与消费",
    "思考与表达",
    "科技与AI",
  ];
  const activeDiscoverThemeIdx = discoverBatch % Math.max(1, discoverThemes.length);

  function handleRandomMountain() {
    const hotItems = hotRes?.items || [];
    const discoverItems = discoverRes?.items || [];
    const candidates =
      homeTab === "hot" && hotItems.length > 0
        ? hotItems.map((i) => ({
            title: i.title,
            detail: i.summary || null,
            url: i.url,
            source: "zhihu_hot" as const,
            domainHint: "知乎热榜",
          }))
        : discoverItems.length > 0
          ? discoverItems.map((i) => ({
              title: i.title,
              detail: null,
              url: i.url,
              source: "zhihu_discover" as const,
              domainHint: i.topicTag,
            }))
          : hotItems.map((i) => ({
              title: i.title,
              detail: i.summary || null,
              url: i.url,
              source: "zhihu_hot" as const,
              domainHint: "知乎热榜",
            }));
    if (candidates.length === 0) return;
    const fresh = candidates.filter((c) => !exploredByUrl.has(c.url));
    const pool = fresh.length > 0 ? fresh : candidates;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    void handleOpenQuestion({
      questionTitle: pick.title,
      questionDetail: pick.detail,
      questionUrl: pick.url,
      questionSource: pick.source,
      domainHint: pick.domainHint,
    });
  }

  function renderExploredBadge(url: string) {
    const existing = exploredByUrl.get(url);
    if (!existing) return null;
    const st = explorationStage(existing);
    const label =
      st === "chushan"
        ? "已出山"
        : st === "jinshan"
          ? "已进山"
          : latestThoughtText(existing)
            ? "已留想法"
            : "看过";
    return <span className={`js-stage-chip is-${st}`}>{label}</span>;
  }

  // D-053 R004/R005 Lockstep Zero-Bounce: stays split during editing, streaming, retry & comparisons (never collapses!)
  const isSplitQuestion =
    view.name === "question" &&
    Boolean(activeExploration) &&
    (Boolean(latestThoughtText(activeExploration!)) ||
      savingThought ||
      retryingComparisons ||
      autoStartingTrailId === activeExploration!.id) &&
    activeExploration!.zhihuAnswers.length > 0;

  return (
    <div className="js-root">
      {/* Sticky Zhihu Blue-White Top Bar */}
      <nav className="js-nav" aria-label="主导航">
        <div className={`js-nav-inner ${isSplitQuestion ? "is-split-mode" : ""}`}>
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
            className={`js-nav-search ${detectedPastedUrl ? "has-url" : ""}`}
            onSubmit={(e) => {
              e.preventDefault();
              void handleSearch();
            }}
          >
            <span className="js-nav-search-icon" aria-hidden="true">
              {detectedPastedUrl ? <IconLink size={15} /> : <IconSearch size={15} />}
            </span>
            <input
              id="zhihu-global-search"
              type="text"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="搜知乎问题、粘贴链接，或按 / 提问"
            />
            {detectedPastedUrl && (
              <span className="js-url-detected-pill">知乎链接</span>
            )}
            {queryInput && (
              <button
                type="button"
                className="js-nav-clear-btn"
                aria-label="清空搜索"
                onClick={() => {
                  setQueryInput("");
                  setSearchRes(null);
                }}
              >
                <IconClose size={13} />
              </button>
            )}
            <button
              type="submit"
              className="js-nav-search-btn"
              disabled={searchBusy || !queryInput.trim()}
            >
              {searchBusy ? "搜索中" : detectedPastedUrl ? "进山" : "搜索"}
            </button>
          </form>

          <div className="js-nav-actions">
            <button
              type="button"
              className="js-cmd-trigger"
              title="快速跳转与命令面板 (⌘K / Ctrl+K)"
              aria-label="打开命令面板"
              onClick={() => setCmdOpen(true)}
            >
              <span>⌘K</span>
            </button>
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

      <main className={`js-main ${isSplitQuestion ? "is-split-mode" : ""}`}>
        {/* HOME VIEW: Authentic Zhihu 2-Column Feed */}
        {view.name === "home" && (
          <div className="js-two-col">
            <div className="js-feed-col">
              {/* Mobile-only Search Bar (full parity with desktop URL pill & clear action) */}
              <form
                className={`js-mobile-search ${detectedPastedUrl ? "has-url" : ""}`}
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearch();
                }}
              >
                <span className="js-nav-search-icon" aria-hidden="true">
                  {detectedPastedUrl ? <IconLink size={15} /> : <IconSearch size={15} />}
                </span>
                <input
                  type="text"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="搜知乎问题、粘贴链接，或自由提问"
                />
                {detectedPastedUrl && (
                  <span className="js-url-detected-pill">链接</span>
                )}
                {queryInput && (
                  <button
                    type="button"
                    className="js-nav-clear-btn"
                    aria-label="清空搜索"
                    onClick={() => {
                      setQueryInput("");
                      setSearchRes(null);
                    }}
                  >
                    <IconClose size={13} />
                  </button>
                )}
                <button
                  type="submit"
                  className="js-nav-search-btn"
                  disabled={searchBusy || !queryInput.trim()}
                >
                  {searchBusy ? "搜索中" : detectedPastedUrl ? "进山" : "搜索"}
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

              {/* D-053 Leap 5: Calm single-line "接着爬刚才那座山" resume strip */}
              {resumeMountain && !searchRes && (
                <button
                  type="button"
                  className="js-card js-resume-strip"
                  onClick={() =>
                    leaveHomeTo({ name: "question", id: resumeMountain.id })
                  }
                >
                  <span className="js-resume-badge">
                    <IconMountain size={13} />
                    <span>接着爬刚才那座山</span>
                  </span>
                  <span className="js-resume-title">
                    {resumeMountain.questionTitle}
                  </span>
                  <span className="js-resume-go">
                    <span>继续</span>
                    <IconArrowRight size={13} />
                  </span>
                </button>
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
                          onClick={() => {
                            const freeQ = searchRes.query;
                            setSearchRes(null);
                            setQueryInput("");
                            void handleOpenQuestion({
                              questionTitle: freeQ,
                              questionSource: "user_question",
                            });
                          }}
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
                              <p className="js-feed-excerpt">
                                {
                                  foldAtSentenceBoundary(
                                    cleanQuestionDetailDisplay(item.excerpt).text,
                                    108,
                                  ).preview
                                }
                              </p>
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
                        <IconRefresh size={13} className={hotBusy ? "js-spin" : ""} />
                        <span>{hotBusy ? "刷新中…" : "刷新"}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="js-text-btn js-refresh-btn"
                        disabled={discoverBusy}
                        onClick={() => void loadDiscover(discoverBatch + 1, true)}
                      >
                        <IconRefresh size={13} className={discoverBusy ? "js-spin" : ""} />
                        <span>{discoverBusy ? "加载中…" : "换一批"}</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Direct Live Topic Pills for 「知乎发现」 */}
                {homeTab === "discover" && (
                  <div className="js-topic-pills-bar" role="navigation" aria-label="发现主题">
                    {discoverThemes.map((tag, idx) => (
                      <button
                        key={tag}
                        type="button"
                        className={`js-topic-pill ${activeDiscoverThemeIdx === idx ? "is-active" : ""}`}
                        disabled={discoverBusy}
                        onClick={() => void loadDiscover(idx, false)}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                )}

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
                            <div className="js-row" style={{ gap: 8 }}>
                              <span className="js-domain-chip">{item.topicTag}</span>
                              {renderExploredBadge(item.url)}
                            </div>
                            <span className="js-blue-cue">
                              <span>带着想法进去看</span>
                              <IconArrowRight size={13} />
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
                              <p className="js-feed-excerpt">
                                {
                                  foldAtSentenceBoundary(
                                    cleanQuestionDetailDisplay(item.summary).text,
                                    108,
                                  ).preview
                                }
                              </p>
                            )}
                            <div
                              className="js-feed-meta"
                              style={{
                                justifyContent: exploredByUrl.has(item.url)
                                  ? "space-between"
                                  : "flex-end",
                              }}
                            >
                              {renderExploredBadge(item.url)}
                              <span className="js-blue-cue">
                                <span>带着想法进去看</span>
                                <IconArrowRight size={13} />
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
                  {((hotRes?.items.length || 0) > 0 ||
                    (discoverRes?.items.length || 0) > 0) && (
                    <button
                      type="button"
                      className="js-btn js-btn-soft js-random-btn"
                      disabled={startingQuestion}
                      onClick={handleRandomMountain}
                    >
                      <IconCompass size={15} />
                      <span>随便挑一座山进去看</span>
                    </button>
                  )}
                </div>
              </section>

              {recentFootprints.length > 0 && (
                <section className="js-card js-side-recent">
                  <div className="js-row" style={{ justifyContent: "space-between" }}>
                    <h2 className="js-side-heading">继续上次的想法</h2>
                    <button
                      type="button"
                      className="js-text-btn"
                      style={{ fontSize: 12.5 }}
                      onClick={() => leaveHomeTo({ name: "footprint" })}
                    >
                      全部足迹
                    </button>
                  </div>
                  {recentFootprints.slice(0, 4).map((exp) => {
                    const st = explorationStage(exp);
                    return (
                      <button
                        key={exp.id}
                        type="button"
                        className="js-side-link js-side-recent-item"
                        onClick={() => leaveHomeTo({ name: "question", id: exp.id })}
                      >
                        <span
                          className={`js-fp-leg-dot is-${st}`}
                          aria-hidden="true"
                          style={{ marginTop: 6, flexShrink: 0 }}
                        />
                        <span>{exp.questionTitle}</span>
                      </button>
                    );
                  })}
                </section>
              )}
            </aside>
          </div>
        )}

        {/* QUESTION STREAM PAGE */}
        {view.name === "question" && activeExploration && (
          <QuestionStreamPage
            exploration={activeExploration}
            voiceAvailable={Boolean(state?.voiceAvailable)}
            loadingAnswers={loadingAnswersId === activeExploration.id}
            loadingMoreAnswers={loadingMoreId === activeExploration.id}
            savingThought={savingThought}
            retryingComparisons={retryingComparisons}
            autoStartingTrail={autoStartingTrailId === activeExploration.id}
            streamComparisons={streamComparisons}
            streamStatusLabel={streamStatusLabel}
            onCancelCompare={cancelCompareStream}
            preparingTryUrl={preparingTryUrl}
            submittingTryUrl={submittingTryUrl}
            askingFollowupUrl={askingFollowupUrl}
            loadingChushan={loadingChushan}
            error={error}
            onBack={navigateHome}
            onLoadMoreAnswers={async () => {
              setLoadingMoreId(activeExploration.id);
              setError("");
              try {
                await postAction({
                  type: "fetch_answers",
                  id: activeExploration.id,
                  loadMore: true,
                });
              } catch (err) {
                setError(
                  err instanceof Error
                    ? err.message
                    : "加载更多回答暂未完成，请重试。",
                );
              } finally {
                setLoadingMoreId(null);
              }
            }}
            onSaveThought={async (thoughtText) => {
              setSavingThought(true);
              setError("");
              try {
                await runCompareStream({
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
              await triggerRetryCompare(activeExploration.id);
            }}
            onPrepareTry={async (answerUrl) => {
              const targetId = activeExploration.id;
              const key = `${targetId}:${answerUrl}`;
              setPreparingTryUrl(answerUrl);
              try {
                const inflight = tryPromiseMapRef.current.get(key);
                if (inflight) {
                  await inflight;
                  return;
                }
                await postAction({
                  type: "prepare_inline_try",
                  id: targetId,
                  answerUrl,
                });
              } finally {
                setPreparingTryUrl((cur) => (cur === answerUrl ? null : cur));
              }
            }}
            onPrefetchTry={(answerUrl) => {
              const targetId = activeExploration.id;
              const key = `${targetId}:${answerUrl}`;
              if (
                preparingTryUrl === answerUrl ||
                tryPromiseMapRef.current.has(key)
              ) {
                return;
              }
              // Silent background pre-warm for spotlight stop (deduped against explicit click)
              const promise = postAction({
                type: "prepare_inline_try",
                id: targetId,
                answerUrl,
              }).then(() => undefined);
              tryPromiseMapRef.current.set(key, promise);
              void promise
                .catch(() => {})
                .finally(() => {
                  if (tryPromiseMapRef.current.get(key) === promise) {
                    tryPromiseMapRef.current.delete(key);
                  }
                });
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
            onAskFollowup={async (answerUrl, userQuestion) => {
              setAskingFollowupUrl(answerUrl);
              try {
                await postAction({
                  type: "ask_discrepancy_followup",
                  id: activeExploration.id,
                  answerUrl,
                  userQuestion,
                });
              } finally {
                setAskingFollowupUrl((cur) => (cur === answerUrl ? null : cur));
              }
            }}
            onLoadChushan={async (refresh = false) => {
              const targetId = activeExploration.id;
              setLoadingChushan(true);
              setError("");
              try {
                if (!refresh && chushanPromiseRef.current?.id === targetId) {
                  await chushanPromiseRef.current.promise;
                  return;
                }
                await postAction({
                  type: "load_answerable",
                  id: targetId,
                  refresh: Boolean(refresh),
                });
              } catch (err) {
                setError(
                  err instanceof Error ? err.message : "寻找新问题失败，请重试。",
                );
              } finally {
                setLoadingChushan(false);
              }
            }}
            onPrefetchChushan={() => {
              const targetId = activeExploration.id;
              if (loadingChushan || chushanPromiseRef.current?.id === targetId) {
                return;
              }
              const promise = postAction({
                type: "load_answerable",
                id: targetId,
              }).then(() => undefined);
              chushanPromiseRef.current = { id: targetId, promise };
              void promise
                .catch(() => {})
                .finally(() => {
                  if (chushanPromiseRef.current?.promise === promise) {
                    chushanPromiseRef.current = null;
                  }
                });
            }}
            onOpenChallenge={(candidate) => {
              const next: ViewState = {
                name: "challenge",
                id: activeExploration.id,
                candidate,
              };
              setError("");
              setView(next);
              syncHashForView(next);
              window.scrollTo({ top: 0, behavior: "auto" });
            }}
            onNotify={showToast}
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
            revealedCommunity={
              activeExploration.chushanRevealedAnswers?.[view.candidate.url] || null
            }
            initialHintOpened={Boolean(
              activeExploration.openedHintUrls?.includes(view.candidate.url),
            )}
            voiceAvailable={Boolean(state?.voiceAvailable)}
            busy={submittingChallenge}
            revealingCommunity={revealingCommunity}
            error={error}
            onBack={() => {
              const next: ViewState = {
                name: "question",
                id: activeExploration.id,
              };
              setError("");
              setView(next);
              syncHashForView(next);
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
                throw err;
              } finally {
                setSubmittingChallenge(false);
              }
            }}
            onRevealCommunity={async () => {
              setRevealingCommunity(true);
              try {
                await postAction({
                  type: "reveal_chushan_answers",
                  id: activeExploration.id,
                  questionUrl: view.candidate.url,
                });
              } finally {
                setRevealingCommunity(false);
              }
            }}
            onContinueAsNewMountain={async (seedThought) => {
              await handleOpenQuestion({
                questionTitle: view.candidate.title,
                questionUrl: view.candidate.url,
                questionSource: "followup",
                domainHint: "出山延伸",
                parentId: activeExploration.id,
                initialThought: seedThought || null,
                autoCompare: true,
              });
            }}
            onNotify={showToast}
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
            onNotify={showToast}
          />
        )}

        {/* SETTINGS DASHBOARD */}
        {view.name === "settings" && state && !state.settingsLocked && (
          <div className="js-single-col">
            <div className="js-q-topbar">
              <button type="button" className="js-text-btn" onClick={navigateHome}>
                <IconArrowLeft size={14} />
                <span>返回逛知乎</span>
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

              {/* Official Zero-Cost Zhihu Open Platform Live Quota Telemetry */}
              {state.zhihuConfigured && (
                <div className="js-zhihu-quota-section">
                  <div className="js-row" style={{ justifyContent: "space-between" }}>
                    <span className="js-label" style={{ marginBottom: 0 }}>
                      知乎开放平台今日剩余额度
                    </span>
                    <button
                      type="button"
                      className="js-text-btn"
                      style={{ fontSize: 12.5 }}
                      disabled={quotaBusy}
                      onClick={() => void loadZhihuQuota()}
                    >
                      <IconRefresh size={12} className={quotaBusy ? "js-spin" : ""} />
                      <span>{quotaBusy ? "刷新中…" : "刷新额度"}</span>
                    </button>
                  </div>
                  {zhihuQuota && zhihuQuota.items.length > 0 ? (
                    <div className="js-zhihu-quota-grid js-num">
                      {zhihuQuota.items.map((item) => {
                        const remainPct = Math.min(
                          100,
                          Math.round(
                            (item.remainingQuota / Math.max(1, item.totalQuota)) * 100,
                          ),
                        );
                        return (
                          <div key={item.apiId} className="js-zhihu-quota-tile">
                            <div className="js-zhihu-quota-row">
                              <span>{item.apiName}</span>
                              <strong>
                                剩 {item.remainingQuota} / {item.totalQuota}
                              </strong>
                            </div>
                            <div className="js-quota-track" aria-hidden="true">
                              <div
                                className={`js-quota-fill ${remainPct <= 20 ? "is-warn" : ""}`}
                                style={{ width: `${remainPct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="js-muted" style={{ fontSize: 12.5, margin: 0 }}>
                      {quotaBusy
                        ? "正在读取知乎开放平台实时额度……"
                        : zhihuQuota?.note || "点击「刷新额度」查看今日剩余次数。"}
                    </p>
                  )}
                </div>
              )}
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

      {toastMsg && (
        <div className="js-toast" role="status" aria-live="polite">
          {toastMsg}
        </div>
      )}

      <CommandPalette
        open={cmdOpen}
        explorations={state?.explorations || []}
        canPickRandom={
          (hotRes?.items.length || 0) > 0 || (discoverRes?.items.length || 0) > 0
        }
        onClose={() => setCmdOpen(false)}
        onOpenExploration={(id) => leaveHomeTo({ name: "question", id })}
        onAction={(key) => {
          if (key === "home_hot") {
            setHomeTab("hot");
            navigateHome();
          } else if (key === "home_discover") {
            setHomeTab("discover");
            navigateHome();
          } else if (key === "footprint") {
            leaveHomeTo({ name: "footprint" });
          } else if (key === "random_mountain") {
            handleRandomMountain();
          } else if (key === "export_all") {
            handleExportAllFromPalette();
          }
        }}
      />
    </div>
  );
}

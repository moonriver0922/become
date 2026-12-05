"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Explore from "./components/Explore";
import FrozenLesson from "./components/FrozenLesson";
import Studio from "./components/Studio";
import Growth from "./components/Growth";
import Settings from "./components/Settings";
import JudgeTour from "./components/JudgeTour";
import type { State } from "./components/types";
import type {
  ZhihuAnswerSummaryResult,
  ZhihuDiscoveryResult,
  ZhihuSearchResult,
} from "../src/server/zhihu/questions";
import type { SideAnswer } from "../src/domain/general";
import { clearInterest } from "../src/client/interest-draft";

export default function Become() {
  const [state, setState] = useState<State | null>(null),
    [page, setPage] = useState("explore"),
    [id, setId] = useState<string | null>(null),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [models, setModels] = useState<string[]>([]),
    [requiresUnlock, setRequiresUnlock] = useState(false),
    [inviteCode, setInviteCode] = useState(""),
    [unlockBusy, setUnlockBusy] = useState(false),
    [unlockError, setUnlockError] = useState("");
  const [archiveId,setArchiveId]=useState("");
  const [mapOrigin,setMapOrigin]=useState("");
  function restoreRoute(){
    const loc=new URLSearchParams(window.location.hash.slice(1));
    if(loc.has("lesson")){setArchiveId(loc.get("lesson") || "");setMapOrigin(loc.get("from") || "");setPage("archive");}
    else if(loc.has("map"))setPage("growth");
    else if(loc.has("active")){setId(loc.get("active"));setPage("studio");}
    else setPage(loc.get("page") || "explore");
  }
  useEffect(()=>{restoreRoute();window.addEventListener("hashchange",restoreRoute);return()=>window.removeEventListener("hashchange",restoreRoute);},[]);
  function navigate(target:string){window.location.hash=target==="growth"?"map=":target==="studio"&&id?"active="+encodeURIComponent(id):"page="+target;setPage(target);}
  function openArchive(sid:string){
    const from=new URLSearchParams(window.location.hash.slice(1)).get("map") || "";
    window.location.hash=new URLSearchParams({lesson:sid,from}).toString();
  }
  const controllers = useRef(new Map<string, AbortController>());
  const activeRequests = useRef(0),
    automated = useRef(new Set<string>());

  const update = useCallback((next: State) => {
    setState((prev) => {
      if (!prev) return next;
      return {
        ...next,
        sessions: next.sessions.map((s) => {
          const old = prev.sessions.find((o) => o.id === s.id);
          return old && old.version > s.version ? old : s;
        }),
      };
    });
  }, []);

  const refresh = useCallback(async () => {
    const response = await fetch("/api/state", { cache: "no-store" });
    const next = await response.json();
    if (response.status === 401 && next?.requiresUnlock) {
      setRequiresUnlock(true);
      setState(null);
      return;
    }
    if (!response.ok) throw Error(next.error || "读取失败");
    setRequiresUnlock(false);
    update(next);
  }, [update]);

  async function submitUnlock(e: React.FormEvent) {
    e.preventDefault();
    const clean = inviteCode.trim();
    if (!clean || unlockBusy) return;
    setUnlockBusy(true);
    setUnlockError("");
    try {
      const res = await fetch("/api/unlock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: clean }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockError(data.error || "口令校验失败，请重试。");
        return;
      }
      setInviteCode("");
      setRequiresUnlock(false);
      await refresh();
    } catch (err) {
      setUnlockError(
        err instanceof Error ? err.message : "连接中断，请稍后重试。",
      );
    } finally {
      setUnlockBusy(false);
    }
  }

  async function logoutPreview() {
    await fetch("/api/unlock", { method: "DELETE" }).catch(() => {});
    setState(null);
    setId(null);
    setPage("explore");
    setRequiresUnlock(true);
  }

  useEffect(() => {
    refresh().catch((e) => setMessage(e.message));
  }, [refresh]);

  const run = useCallback(
    async (
      action: string,
      sessionId: string | null,
      input: Record<string, unknown> = {},
    ) => {
      const quiet = action === "draft" || action === "story";
      if (!quiet) {
        activeRequests.current++;
        setBusy(true);
        setMessage("");
      }
      const operationId = crypto.randomUUID();
      const controller = new AbortController();
      controllers.current.set(operationId, controller);
      try {
        const response = await fetch("/api/action", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action,
            id: sessionId,
            input,
            operationId,
          }),
        });
        const result = await response.json();
        if (response.status === 401 && result?.requiresUnlock) {
          setRequiresUnlock(true);
          setState(null);
          return false as const;
        }
        if (!response.ok) throw Error(result.error || "操作未完成，请重试。");
        update(result.state);
        if (action === "cancel")
          controllers.current.get(String(input.requestId))?.abort();
        if (result.models) setModels(result.models);
        if (result.message) setMessage(result.message);
        if (result.result && ["create", "recall", "continue"].includes(action)) {
          if (action === "create") clearInterest(sessionStorage);
          window.location.hash="active="+encodeURIComponent(result.result.id);
          setId(result.result.id);
          setPage("studio");
        }
        if (action === "delete" && sessionId === id) {
          setId(null);
          setPage("growth");
        }
        if (action === "practice" && result.result && input.skipCoach !== true) {
          void run("coach", sessionId, {
            turnId: result.result.turnId,
            practiceId: result.state.sessions.find(
              (s: State["sessions"][number]) => s.id === sessionId,
            )?.practiceId,
          });
        }
      } catch (e) {
        if (!(e instanceof Error && e.name === "AbortError"))
          setMessage(e instanceof Error ? e.message : "操作未完成，请重试。");
        return false as const;
      } finally {
        controllers.current.delete(operationId);
        if (!quiet) {
          activeRequests.current--;
          setBusy(activeRequests.current > 0);
        }
      }
    },
    [id, update],
  );

  const probeZhihu = useCallback(
    async (
      query: string,
      nodeId?: string,
    ): Promise<ZhihuDiscoveryResult | undefined> => {
      const response = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "zhihu_discover",
          id: null,
          input: { query, ...(nodeId ? { nodeId } : {}) },
          operationId: crypto.randomUUID(),
        }),
      });
      const data = await response.json();
      if (!response.ok) return undefined;
      if (data.state) update(data.state);
      return data.zhihu as ZhihuDiscoveryResult | undefined;
    },
    [update],
  );

  const searchZhihu = useCallback(
    async (
      query: string,
      count = 6,
    ): Promise<ZhihuSearchResult | undefined> => {
      const response = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "zhihu_search",
          id: null,
          input: { query, count },
          operationId: crypto.randomUUID(),
        }),
      });
      const data = await response.json();
      if (!response.ok) return undefined;
      if (data.state) update(data.state);
      return data.zhihuSearch as ZhihuSearchResult | undefined;
    },
    [update],
  );

  const fetchZhihuAnswers = useCallback(
    async (
      questionUrl: string,
      limit = 3,
    ): Promise<ZhihuAnswerSummaryResult | undefined> => {
      const response = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "zhihu_answers",
          id: null,
          input: { questionUrl, limit },
          operationId: crypto.randomUUID(),
        }),
      });
      const data = await response.json();
      if (!response.ok) return undefined;
      return data.zhihuAnswers as ZhihuAnswerSummaryResult | undefined;
    },
    [],
  );

  const askSideQuestion = useCallback(
    async (
      sessionId: string,
      question: string,
      stepKind: string,
      userObjection?: string,
    ): Promise<
      { sideAnswer?: SideAnswer & { question: string }; error?: string }
    > => {
      try {
        const response = await fetch("/api/action", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "side_question",
            id: sessionId,
            input: {
              question,
              stepKind,
              ...(userObjection?.trim()
                ? { userObjection: userObjection.trim() }
                : {}),
            },
            operationId: crypto.randomUUID(),
          }),
        });
        const data = await response.json();
        if (data.state) update(data.state);
        if (!response.ok) {
          return { error: data.error || "追问未完成，请重试。" };
        }
        if (data.sideAnswer) {
          return { sideAnswer: data.sideAnswer };
        }
        return { error: data.message || "追问未完成，请稍后重试。" };
      } catch (e) {
        return {
          error: e instanceof Error ? e.message : "追问连接中断，请重试。",
        };
      }
    },
    [update],
  );

  const session = state?.sessions.find((s) => s.id === id);

  useEffect(() => {
    if (page!=="studio" || !session || session.pending || session.error || busy) return;
    const action =
      session.stage === "planning"
        ? "plan"
        : session.stage === "preparing"
          ? session.mode === "recall" && !session.recallAssisted
            ? "transfer"
            : "guide"
          : session.stage === "submitted"
            ? "evaluate"
            : null;
    if (!action) return;
    const key =
      session.id +
      ":" +
      action +
      ":" +
      (session.attempts.at(-1)?.id || "") +
      ":" +
      session.version;
    if (automated.current.has(key)) return;
    automated.current.add(key);
    void run(
      action,
      session.id,
      action === "evaluate" ? { attemptId: session.attempts.at(-1)?.id } : {},
    );
  }, [page, session, busy, run]);

  useEffect(() => {
    if (!busy && !state?.sessions.some((s) => s.pending)) return;
    const timer = setInterval(() => {
      void refresh().catch(() => {});
    }, 1800);
    return () => clearInterval(timer);
  }, [state, busy, refresh]);

  return (
    <div className="app-shell">
      <header>
        <button
          className="brand"
          onClick={() => navigate("explore")}
          aria-label="Become 首页"
        >
          become<span>↗</span>
        </button>
        <nav aria-label="主导航">
          <button
            className={page === "explore" ? "selected" : ""}
            onClick={() => navigate("explore")}
          >
            探索
          </button>
          {id && (
            <button
              className={page === "studio" ? "selected" : ""}
              onClick={() => navigate("studio")}
            >
              学习中
            </button>
          )}
          <button
            className={page === "growth" ? "selected" : ""}
            onClick={() => navigate("growth")}
          >
            成长
          </button>
        </nav>
        <div className="header-right">
          {!requiresUnlock && (
            <button
              className={
                "settings-link " + (page === "settings" ? "selected" : "")
              }
              onClick={() => navigate("settings")}
            >
              {state?.config.settingsLocked ? "状态" : "设置"}
            </button>
          )}
        </div>
      </header>
      <main className={page === "judge" ? "wide-main" : ""}>
        {message && (
          <div className="notice" role="status">
            {message}
            <button aria-label="关闭提示" onClick={() => setMessage("")}>
              ×
            </button>
          </div>
        )}
        {requiresUnlock ? (
          <section className="panel narrow preview-unlock-card" aria-label="试玩口令验证">
            <span className="eyebrow">Become · 朋友内测试玩</span>
            <h1>输入体验口令开始探索</h1>
            <p className="subtle">
              你的推演过程、判断演变与复盘记录会按当前浏览器会话独立保存，不会与主机或其他体验者混在一起。
            </p>
            <form onSubmit={(e) => void submitUnlock(e)} className="preview-unlock-form">
              <label htmlFor="preview-invite-code">体验口令</label>
              <input
                id="preview-invite-code"
                type="password"
                autoComplete="off"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="输入分享者发给你的体验口令"
                required
              />
              {unlockError && (
                <p role="alert" className="error">
                  {unlockError}
                </p>
              )}
              <button type="submit" disabled={unlockBusy || !inviteCode.trim()}>
                {unlockBusy ? "验证中…" : "进入体验 →"}
              </button>
            </form>
          </section>
        ) : !state ? (
          <div className="panel waiting">
            正在读取…
            <button
              className="text-button"
              onClick={() =>
                void refresh().catch((e) => setMessage(e.message))
              }
            >
              重试
            </button>
          </div>
        ) : page === "judge" ? (
          <JudgeTour
            nodes={state.progress?.nodes || []}
            onLiveZhihuProbe={probeZhihu}
            onExitToExplore={() => setPage("explore")}
          />
        ) : page === "settings" ? (
          <Settings
            state={state}
            run={run}
            busy={busy}
            models={models}
            onLogoutPreview={logoutPreview}
          />
        ) : page === "growth" ? (
          <Growth
            state={state}
            run={run}
            busy={busy}
            open={openArchive}
          />
        ) : page==="archive" ? (
          <FrozenLesson note={state.lessonNotes?.[archiveId]} s={state.sessions.find(s=>s.id===archiveId)} back={()=>{window.location.hash="map="+encodeURIComponent(mapOrigin);}} resume={()=>{window.location.hash="active="+encodeURIComponent(archiveId);}}/>
        ) : page === "studio" && session ? (
          <Studio
            key={session.id}
            onOpenSession={openArchive}
            session={session}
            allSessions={state.sessions}
            explorationPaths={state.explorationPaths}
            progress={state.progress}
            run={run}
            busy={busy || !!session.pending}
            configured={state.config.configured}
            onFetchZhihuAnswers={fetchZhihuAnswers}
            onSideQuestion={askSideQuestion}
            onFinishToExplore={() => {
              setId(null);
              navigate("explore");
            }}
            onOpenGrowth={() => navigate("growth")}
            onStartNode={(nodeId) =>
              void run("create", null, { nodeId, instantStart: true })
            }
          />
        ) : (
          <Explore
            run={run}
            busy={busy}
            configured={state.config.configured}
            curriculum={state.curriculum}
            progress={state.progress}
            onLiveZhihuProbe={probeZhihu}
            onLiveZhihuSearch={searchZhihu}
            openSession={(sid) => {
              window.location.hash="active="+encodeURIComponent(sid);
            }}
            openGrowth={() => navigate("growth")}
            openJudge={() => setPage("judge")}
          />
        )}
      </main>
      <footer className="minimal-footer">
        <span>好奇，看透原理，再回到真实问题。</span>
        <button
          type="button"
          className="text-button footer-judge-link"
          onClick={() => navigate("judge")}
        >
          评委导览
        </button>
      </footer>
    </div>
  );
}

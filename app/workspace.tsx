"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Explore from "./components/Explore";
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
    [models, setModels] = useState<string[]>([]);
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
    if (!response.ok) throw Error(next.error || "读取失败");
    update(next);
  }, [update]);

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
        if (!response.ok) throw Error(result.error || "操作未完成，请重试。");
        update(result.state);
        if (action === "cancel")
          controllers.current.get(String(input.requestId))?.abort();
        if (result.models) setModels(result.models);
        if (result.message) setMessage(result.message);
        if (result.result && ["create", "recall"].includes(action)) {
          if (action === "create") clearInterest(sessionStorage);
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
    if (!session || session.pending || session.error || busy) return;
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
  }, [session, busy, run]);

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
          onClick={() => setPage("explore")}
          aria-label="Become 首页"
        >
          become<span>↗</span>
        </button>
        <nav aria-label="主导航">
          <button
            className={page === "explore" ? "selected" : ""}
            onClick={() => setPage("explore")}
          >
            探索
          </button>
          {id && (
            <button
              className={page === "studio" ? "selected" : ""}
              onClick={() => setPage("studio")}
            >
              学习中
            </button>
          )}
          <button
            className={page === "growth" ? "selected" : ""}
            onClick={() => setPage("growth")}
          >
            成长
          </button>
        </nav>
        <div className="header-right">
          <button
            className={
              "settings-link " + (page === "settings" ? "selected" : "")
            }
            onClick={() => setPage("settings")}
          >
            设置
          </button>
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
        {!state ? (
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
          <Settings state={state} run={run} busy={busy} models={models} />
        ) : page === "growth" ? (
          <Growth
            state={state}
            run={run}
            busy={busy}
            open={(sid) => {
              setId(sid);
              setPage("studio");
            }}
          />
        ) : page === "studio" && session ? (
          <Studio
            session={session}
            allSessions={state.sessions}
            progress={state.progress}
            run={run}
            busy={busy || !!session.pending}
            configured={state.config.configured}
            onFetchZhihuAnswers={fetchZhihuAnswers}
            onSideQuestion={askSideQuestion}
            onFinishToExplore={() => {
              setId(null);
              setPage("explore");
            }}
            onOpenGrowth={() => setPage("growth")}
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
              setId(sid);
              setPage("studio");
            }}
            openGrowth={() => setPage("growth")}
            openJudge={() => setPage("judge")}
          />
        )}
      </main>
      <footer className="minimal-footer">
        <span>好奇，看透原理，再回到真实问题。</span>
        <button
          type="button"
          className="text-button footer-judge-link"
          onClick={() => setPage("judge")}
        >
          评委导览
        </button>
      </footer>
    </div>
  );
}

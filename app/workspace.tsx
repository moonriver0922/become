"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Explore from "./components/Explore";
import Studio from "./components/Studio";
import Growth from "./components/Growth";
import Settings from "./components/Settings";
import type { State } from "./components/types";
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
      if (action !== "draft") {
        activeRequests.current++;
        setBusy(true);
      }
      if (action !== "draft") setMessage("");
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
        if (action === "practice" && result.result) {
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
        if (action !== "draft") {
          activeRequests.current--;
          setBusy(activeRequests.current > 0);
        }
      }
    },
    [id, update],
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
        <button
          className={"settings-link " + (page === "settings" ? "selected" : "")}
          onClick={() => setPage("settings")}
        >
          设置
        </button>
      </header>
      <main>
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
              onClick={() => void refresh().catch((e) => setMessage(e.message))}
            >
              重试
            </button>
          </div>
        ) : page === "settings" ? (
          <Settings state={state} run={run} busy={busy} models={models} />
        ) : page === "growth" ? (
          <Growth
            state={state}
            run={run}
            busy={busy}
            open={(id) => {
              setId(id);
              setPage("studio");
            }}
          />
        ) : page === "studio" && session ? (
          <Studio
            session={session}
            run={run}
            busy={busy || !!session.pending}
          />
        ) : (
          <Explore
            run={run}
            busy={busy}
            configured={state.config.configured}
            curriculum={state.curriculum}
          />
        )}
      </main>
      <footer>好奇，理解，然后用起来。</footer>
    </div>
  );
}

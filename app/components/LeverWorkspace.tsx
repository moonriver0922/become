"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { AnswerableCandidate, LeverExploration } from "../../src/domain/lever";
import type { LeverStatePayload } from "../../src/server/lever-app";
import type { LeverSearchResponse } from "../../src/server/lever-zhihu";
import AnswerChallenge from "./AnswerChallenge";
import JourneyTimeline from "./JourneyTimeline";
import PracticeCanvas from "./PracticeCanvas";

type ViewState =
  | { name: "home" }
  | { name: "practice"; id: string }
  | { name: "challenge"; id: string; candidate: AnswerableCandidate }
  | { name: "journey" }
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
    const err = new Error(data.error || "请求暂未完成，请重试。") as Error & {
      status?: number;
      requiresUnlock?: boolean;
    };
    err.status = res.status;
    err.requiresUnlock = Boolean(data.requiresUnlock);
    throw err;
  }
  return data as T;
}

export default function LeverWorkspace() {
  const [state, setState] = useState<LeverStatePayload | null>(null);
  const [view, setView] = useState<ViewState>({ name: "home" });
  const [requiresUnlock, setRequiresUnlock] = useState(false);
  const [inviteCode, setInviteCode] = useState("");
  const [unlockError, setUnlockError] = useState("");
  const [unlockBusy, setUnlockBusy] = useState(false);

  const [queryInput, setQueryInput] = useState("");
  const [searchRes, setSearchRes] = useState<LeverSearchResponse | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState("");

  // Settings form state
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [modelInput, setModelInput] = useState("gpt-6.2-sol");
  const [effortInput, setEffortInput] = useState<
    "auto" | "none" | "low" | "medium" | "high" | "xhigh"
  >("medium");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [settingsMessage, setSettingsMessage] = useState("");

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
      if (e.requiresUnlock) {
        setRequiresUnlock(true);
      } else {
        setError(e.message);
      }
    }
  }, []);

  useEffect(() => {
    void refreshState();
  }, [refreshState]);

  const activeExploration: LeverExploration | null = useMemo(() => {
    if (!state) return null;
    if (view.name === "practice" || view.name === "challenge") {
      return state.explorations.find((e) => e.id === view.id) || null;
    }
    return null;
  }, [state, view]);

  const activeStarterHints = useMemo(() => {
    if (!state || !activeExploration?.questionUrl) return [];
    const hit = state.starters.find((s) => s.url === activeExploration.questionUrl);
    return hit?.beforeHints || [];
  }, [state, activeExploration]);

  async function runAction<T extends { state?: LeverStatePayload }>(
    label: string,
    payload: Record<string, unknown>,
  ): Promise<T> {
    setBusyAction(label);
    setError("");
    try {
      const res = await apiJson<T>("/api/lever/action", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (res.state) setState(res.state);
      return res;
    } catch (err) {
      const msg = err instanceof Error ? err.message : "操作暂未完成，请重试。";
      setError(msg);
      throw err;
    } finally {
      setBusyAction(null);
    }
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

  async function handleSearchZhihu() {
    const q = queryInput.trim();
    if (!q || searchBusy) return;
    setSearchBusy(true);
    setError("");
    try {
      const res = await apiJson<{
        search: LeverSearchResponse;
        state: LeverStatePayload;
      }>("/api/lever/action", {
        method: "POST",
        body: JSON.stringify({ type: "search_zhihu", query: q }),
      });
      setSearchRes(res.search);
      if (res.state) setState(res.state);
    } catch (err) {
      setError(err instanceof Error ? err.message : "搜索暂未完成，请重试。");
    } finally {
      setSearchBusy(false);
    }
  }

  async function handleStartQuestion(params: {
    questionTitle: string;
    questionUrl?: string | null;
    questionSource?:
      | "zhihu_starter"
      | "zhihu_search"
      | "zhihu_url"
      | "user_question"
      | "followup";
    domainHint?: string | null;
    parentId?: string | null;
  }) {
    const res = await runAction<{
      exploration: LeverExploration;
      state: LeverStatePayload;
    }>("start_question", {
      type: "start_question",
      questionTitle: params.questionTitle,
      questionUrl: params.questionUrl || null,
      questionSource: params.questionSource,
      domainHint: params.domainHint || null,
      parentId: params.parentId || null,
    });
    setView({ name: "practice", id: res.exploration.id });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmitBefore(beforeText: string, beforeUnsure: boolean) {
    if (!activeExploration) return;
    await runAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      "submit_before",
      {
        type: "submit_before",
        id: activeExploration.id,
        beforeText,
        beforeUnsure,
      },
    );
  }

  async function handleSubmitAfter(payload: {
    actionSelectedId: string | null;
    actionExploredIds: string[];
    actionNote: string;
    afterText: string;
  }) {
    if (!activeExploration) return;
    await runAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      "submit_after",
      {
        type: "submit_after",
        id: activeExploration.id,
        ...payload,
      },
    );
    // Immediately look up real Zhihu "现在，轮到你回答了" candidates based on demonstrated insight
    void runAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      "load_answerable",
      {
        type: "load_answerable",
        id: activeExploration.id,
      },
    ).catch(() => {});
  }

  async function handleLoadAnswerable() {
    if (!activeExploration) return;
    await runAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      "load_answerable",
      {
        type: "load_answerable",
        id: activeExploration.id,
      },
    );
  }

  async function handleSubmitIndependent(userAnswer: string) {
    if (view.name !== "challenge") return;
    await runAction<{ exploration: LeverExploration; state: LeverStatePayload }>(
      "submit_independent_answer",
      {
        type: "submit_independent_answer",
        id: view.id,
        questionUrl: view.candidate.url,
        questionTitle: view.candidate.title,
        recommendationReason: view.candidate.reason,
        userAnswer,
      },
    );
  }

  async function handleDelete(id: string) {
    await runAction("delete_exploration", {
      type: "delete_exploration",
      id,
    });
  }

  async function handleLoadModels() {
    setSettingsMessage("");
    const res = await runAction<{ models: string[]; state: LeverStatePayload }>(
      "models",
      { type: "models" },
    );
    setAvailableModels(res.models);
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSettingsMessage("");
    await runAction("settings", {
      type: "settings",
      apiKey: apiKeyInput.trim() || undefined,
      model: modelInput.trim(),
      effort: effortInput,
    });
    setApiKeyInput("");
    setSettingsMessage("配置已验证并保存。");
  }

  if (requiresUnlock) {
    return (
      <main className="lv-root">
        <div className="lv-unlock-wrap">
          <div className="lv-brand-lg">become.</div>
          <h1>请输入试玩口令</h1>
          <p className="lv-muted-note">
            你的探索记录将独立保存在当前浏览器会话中，与他人互不可见。
          </p>
          <form className="lv-form" onSubmit={handleUnlock}>
            <input
              type="password"
              className="lv-input"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="输入口令"
              autoFocus
            />
            {unlockError && <p className="lv-error">{unlockError}</p>}
            <button
              type="submit"
              className="lv-btn lv-btn-primary"
              disabled={unlockBusy || !inviteCode.trim()}
            >
              {unlockBusy ? "正在进入……" : "进入 Become"}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <div className="lv-root">
      <nav className="lv-nav" aria-label="主导航">
        <div className="lv-nav-inner">
          <button
            type="button"
            className="lv-brand"
            onClick={() => {
              setError("");
              setView({ name: "home" });
            }}
          >
            become.
          </button>
          <div className="lv-nav-links">
            <button
              type="button"
              className={`lv-nav-btn ${view.name === "journey" ? "is-active" : ""}`}
              onClick={() => {
                setError("");
                setView({ name: "journey" });
              }}
            >
              我的探索
              {state && state.explorations.length > 0 && (
                <span className="lv-nav-count">{state.explorations.length}</span>
              )}
            </button>
            {state && !state.settingsLocked && (
              <button
                type="button"
                className={`lv-nav-btn ${view.name === "settings" ? "is-active" : ""}`}
                onClick={() => {
                  setError("");
                  setSettingsMessage("");
                  setView({ name: "settings" });
                }}
              >
                设置
              </button>
            )}
          </div>
        </div>
      </nav>

      <main className="lv-main">
        {view.name === "home" && (
          <div className="lv-shell lv-home-shell">
            <header className="lv-hero">
              <h1>今天，你想真正弄懂什么？</h1>
              <p className="lv-hero-sub">
                知乎有很多人的答案。试着让其中一些，成为你自己的理解。
              </p>
            </header>

            {state && !state.model.configured && !state.settingsLocked && (
              <div className="lv-notice-banner">
                <span>尚未配置模型 API Key，请先打开右上角「设置」完成验证。</span>
                <button
                  type="button"
                  className="lv-btn lv-btn-secondary"
                  onClick={() => setView({ name: "settings" })}
                >
                  前往设置
                </button>
              </div>
            )}

            <section className="lv-intake-box" aria-label="输入问题或搜索知乎">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSearchZhihu();
                }}
              >
                <input
                  id="zhihu-intake-input"
                  type="text"
                  className="lv-intake-input"
                  value={queryInput}
                  onChange={(e) => setQueryInput(e.target.value)}
                  placeholder="输入你的问题、关键词，或粘贴知乎问题链接"
                  disabled={searchBusy || Boolean(busyAction)}
                />
                <div className="lv-intake-actions">
                  <button
                    type="submit"
                    className="lv-btn lv-btn-primary"
                    disabled={searchBusy || Boolean(busyAction) || !queryInput.trim()}
                  >
                    {searchBusy ? "正在检索知乎问题……" : "搜知乎真实问题"}
                  </button>
                  <button
                    type="button"
                    className="lv-btn lv-btn-secondary"
                    disabled={searchBusy || Boolean(busyAction) || !queryInput.trim()}
                    onClick={() =>
                      void handleStartQuestion({
                        questionTitle: queryInput.trim(),
                      })
                    }
                  >
                    直接带着这个问题开始
                  </button>
                </div>
              </form>
              {error && <p className="lv-error">{error}</p>}

              {searchRes && (
                <div className="lv-search-results">
                  <div className="lv-search-head">
                    <span className="lv-small-label">{searchRes.note}</span>
                    <button
                      type="button"
                      className="lv-text-btn"
                      onClick={() => setSearchRes(null)}
                    >
                      收起
                    </button>
                  </div>
                  {searchRes.items.length > 0 && (
                    <div className="lv-search-list">
                      {searchRes.items.map((item) => (
                        <button
                          key={item.url}
                          type="button"
                          className="lv-search-item"
                          disabled={Boolean(busyAction)}
                          onClick={() =>
                            void handleStartQuestion({
                              questionTitle: item.title,
                              questionUrl: item.url,
                              questionSource: "zhihu_search",
                            })
                          }
                        >
                          <div className="lv-search-item-title">{item.title}</div>
                          {item.excerpt && (
                            <p className="lv-search-item-excerpt">{item.excerpt}</p>
                          )}
                          <span className="lv-search-item-cta">
                            {item.voteUpCount > 0 ? `${item.voteUpCount} 赞同 · ` : ""}
                            进入微实践 →
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* 4 REAL VERIFIED CROSS-DOMAIN ZHIHU STARTERS */}
            <section className="lv-starters-section" aria-label="从一次好奇开始">
              <div className="lv-section-head">
                <h2>从一次好奇开始</h2>
                <span className="lv-inline-hint">
                  以下均为已核验的知乎真实问题，与自由提问进入同一套微实践机制
                </span>
              </div>

              <div className="lv-starters-grid">
                {(state?.starters || []).map((starter) => (
                  <button
                    key={starter.id}
                    type="button"
                    className="lv-starter-card"
                    disabled={Boolean(busyAction)}
                    onClick={() =>
                      void handleStartQuestion({
                        questionTitle: starter.title,
                        questionUrl: starter.url,
                        questionSource: "zhihu_starter",
                        domainHint: starter.domain,
                      })
                    }
                  >
                    <span className="lv-starter-domain">{starter.domain}</span>
                    <strong className="lv-starter-title">{starter.title}</strong>
                    <span className="lv-starter-cue">{starter.actionCue} →</span>
                  </button>
                ))}
              </div>
            </section>

            {/* QUIET RECENT CONTINUATION */}
            {state && state.explorations.length > 0 && (
              <section className="lv-recent-strip" aria-label="最近的探索">
                <span className="lv-small-label">继续上次的思考</span>
                <div className="lv-recent-list">
                  {state.explorations.slice(0, 2).map((exp) => (
                    <button
                      key={exp.id}
                      type="button"
                      className="lv-recent-item"
                      onClick={() => setView({ name: "practice", id: exp.id })}
                    >
                      <span>{exp.questionTitle}</span>
                      <span className="lv-inline-hint">
                        {exp.stage === "reviewed"
                          ? "回看记录 →"
                          : exp.stage === "direct_fact"
                            ? "查看解答 →"
                            : "继续 →"}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <footer className="lv-footer">
              <span>从一个想问的问题，到一个能回答的问题。</span>
              <span>Less consuming. More becoming.</span>
            </footer>
          </div>
        )}

        {view.name === "practice" && activeExploration && (
          <PracticeCanvas
            exploration={activeExploration}
            starterHints={activeStarterHints}
            busyAction={busyAction}
            error={error}
            onBack={() => {
              setError("");
              setView({ name: "home" });
            }}
            onSubmitBefore={handleSubmitBefore}
            onSubmitAfter={handleSubmitAfter}
            onLoadAnswerable={handleLoadAnswerable}
            onOpenChallenge={(candidate) => {
              setError("");
              setView({
                name: "challenge",
                id: activeExploration.id,
                candidate,
              });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onAskFollowUp={(q) =>
              handleStartQuestion({
                questionTitle: q,
                questionSource: "followup",
                parentId: activeExploration.id,
              })
            }
          />
        )}

        {view.name === "challenge" && activeExploration?.review && (
          <AnswerChallenge
            originQuestion={activeExploration.questionTitle}
            demonstratedInsight={activeExploration.review.demonstratedInsight}
            candidate={view.candidate}
            existingAttempt={
              activeExploration.independentAttempts.find(
                (a) => a.questionUrl === view.candidate.url,
              ) || null
            }
            busy={busyAction === "submit_independent_answer"}
            error={error}
            onBack={() => {
              setError("");
              setView({ name: "practice", id: activeExploration.id });
            }}
            onSubmit={handleSubmitIndependent}
          />
        )}

        {view.name === "journey" && state && (
          <JourneyTimeline
            explorations={state.explorations}
            onBack={() => setView({ name: "home" })}
            onOpen={(id) => {
              setError("");
              setView({ name: "practice", id });
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            onDelete={handleDelete}
          />
        )}

        {view.name === "settings" && state && !state.settingsLocked && (
          <div className="lv-shell lv-settings-shell">
            <div className="lv-topbar-row">
              <button
                type="button"
                className="lv-text-btn"
                onClick={() => setView({ name: "home" })}
              >
                ← 返回首页
              </button>
            </div>
            <section className="lv-card lv-stage-card">
              <h1>模型与运行设置</h1>
              <p className="lv-muted-note">
                今日已用 {state.usage.today} / {state.usage.limit} 次模型调用 · 知乎实时接口：
                {state.zhihuConfigured ? "已启用" : "未检测到凭证"}
              </p>
              <form className="lv-form" onSubmit={handleSaveSettings}>
                <label className="lv-field-label" htmlFor="settings-key">
                  OpenAI API Key（留空保留已保存密钥）
                </label>
                <input
                  id="settings-key"
                  type="password"
                  className="lv-input"
                  value={apiKeyInput}
                  onChange={(e) => setApiKeyInput(e.target.value)}
                  placeholder={state.model.configured ? "已保存密钥（留空不变）" : "粘贴 sk-..."}
                />

                <label className="lv-field-label" htmlFor="settings-model">
                  模型 ID
                </label>
                <div className="lv-inline-form">
                  <input
                    id="settings-model"
                    type="text"
                    className="lv-input"
                    value={modelInput}
                    onChange={(e) => setModelInput(e.target.value)}
                  />
                  <button
                    type="button"
                    className="lv-btn lv-btn-secondary"
                    disabled={Boolean(busyAction)}
                    onClick={() => void handleLoadModels()}
                  >
                    读取可用模型
                  </button>
                </div>
                {availableModels.length > 0 && (
                  <select
                    className="lv-input"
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

                <label className="lv-field-label" htmlFor="settings-effort">
                  推理强度
                </label>
                <select
                  id="settings-effort"
                  className="lv-input"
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
                  <option value="auto">auto</option>
                  <option value="low">low</option>
                  <option value="medium">medium</option>
                  <option value="high">high</option>
                </select>

                {error && <p className="lv-error">{error}</p>}
                {settingsMessage && <p className="lv-success">{settingsMessage}</p>}

                <button
                  type="submit"
                  className="lv-btn lv-btn-primary"
                  disabled={Boolean(busyAction)}
                >
                  {busyAction === "settings" ? "正在验证并保存……" : "验证并保存"}
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

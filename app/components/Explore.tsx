"use client";
import { useState, useRef, useEffect } from "react";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { CatalogEntry } from "../../src/server/finance-pack";
import type {
  ZhihuDiscoveryResult,
  ZhihuSearchResult,
} from "../../src/server/zhihu/questions";

type MinimalCatalogItem = Pick<CatalogEntry, "id" | "name" | "prerequisites"> &
  Partial<Omit<CatalogEntry, "id" | "name" | "prerequisites">>;

const TIER_LABEL: Record<string, string> = {
  unseen: "未开始",
  guided: "已学机制",
  recognized: "已辨识",
  independent: "已通过检验",
  retained: "隔日已稳固",
};

const FLAGSHIP_ORDER = [
  "FIN-APR-IRR",
  "FIN-LEVERAGE",
  "FIN-PROFIT",
  "FIN-PE",
];

export default function Explore({
  run,
  busy,
  configured,
  curriculum = [],
  progress,
  onLiveZhihuProbe,
  onLiveZhihuSearch,
  openSession,
  openGrowth,
}: {
  run: Run;
  busy: boolean;
  configured: boolean;
  curriculum?: MinimalCatalogItem[];
  progress?: LearnerProgressSummary;
  onLiveZhihuProbe?: (
    query: string,
    nodeId?: string,
  ) => Promise<ZhihuDiscoveryResult | undefined>;
  onLiveZhihuSearch?: (
    query: string,
    count?: number,
  ) => Promise<ZhihuSearchResult | undefined>;
  openSession?: (id: string) => void;
  openGrowth?: () => void;
  openJudge?: () => void;
}) {
  const [topic, setTopic] = useState(""),
    [minutes, setMinutes] = useState(10),
    [depth, setDepth] = useState("practical");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [zhihuQuery, setZhihuQuery] = useState<string>("");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSearch, setLiveSearch] = useState<ZhihuSearchResult | null>(null);
  const [liveZhihu, setLiveZhihu] = useState<ZhihuDiscoveryResult | null>(null);
  const currentTopic = useRef(topic);
  currentTopic.current = topic;
  useEffect(() => setTopic(loadInterest(sessionStorage)), []);

  function changeTopic(value: string) {
    currentTopic.current = value;
    setTopic(value);
    saveInterest(sessionStorage, value);
  }

  const nextAction = progress?.nextAction || null;
  const nodeStatusById = new Map(
    (progress?.nodes || []).map((n) => [n.id, n]),
  );

  const rawCards: MinimalCatalogItem[] =
    progress && progress.nodes.length > 0 ? progress.nodes : curriculum;
  const allCards: MinimalCatalogItem[] = [...rawCards].sort((a, b) => {
    const fa = FLAGSHIP_ORDER.indexOf(a.id);
    const fb = FLAGSHIP_ORDER.indexOf(b.id);
    if (fa !== -1 || fb !== -1) {
      if (fa === -1) return 1;
      if (fb === -1) return -1;
      return fa - fb;
    }
    return (a.level ?? 2) - (b.level ?? 2);
  });

  const primaryCards = allCards.slice(0, 4);
  const overflowCards = allCards.slice(4);

  function launchNode(node: MinimalCatalogItem) {
    void run("create", null, {
      nodeId: node.id,
      instantStart: true,
      ...(node.zhihuHook?.url ? { questionUrl: node.zhihuHook.url } : {}),
      preferences: { minutes, depth },
    });
  }

  async function runZhihuSearch(query: string) {
    const clean = query.trim();
    if (!clean) return;
    setLiveLoading(true);
    try {
      if (onLiveZhihuSearch) {
        const res = await onLiveZhihuSearch(clean, 6);
        if (res) {
          setLiveSearch(res);
          setLiveZhihu(null);
        }
      } else if (onLiveZhihuProbe) {
        const res = await onLiveZhihuProbe(clean);
        if (res) {
          setLiveZhihu(res);
          setLiveSearch(null);
        }
      }
    } finally {
      setLiveLoading(false);
    }
  }

  function handleNextAction() {
    if (!nextAction) return;
    if (nextAction.kind === "resume" && nextAction.sessionId && openSession) {
      openSession(nextAction.sessionId);
      return;
    }
    if (
      nextAction.kind === "recall" &&
      nextAction.sessionId &&
      nextAction.recallId
    ) {
      void run("recall", nextAction.sessionId, {
        recallId: nextAction.recallId,
      });
      return;
    }
    if (
      (nextAction.kind === "next_node" || nextAction.kind === "consolidate") &&
      nextAction.nodeId
    ) {
      void run("create", null, {
        nodeId: nextAction.nodeId,
        instantStart: true,
        ...(nextAction.zhihuHook?.url
          ? { questionUrl: nextAction.zhihuHook.url }
          : {}),
        preferences: { minutes, depth },
      });
      return;
    }
    if (nextAction.kind === "explore_more" && openGrowth) {
      openGrowth();
    }
  }

  function renderScenarioCard(n: MinimalCatalogItem) {
    const st = nodeStatusById.get(n.id);
    const statusBadge =
      st && st.status !== "unseen"
        ? st.needsConsolidation
          ? "需巩固"
          : TIER_LABEL[st.status]
        : null;
    return (
      <button
        type="button"
        className="curiosity-card minimal-scenario-card"
        key={n.id}
        disabled={busy || voiceBusy || !configured}
        onClick={() => launchNode(n)}
      >
        <strong className="curiosity-headline">
          {n.hookHeadline || n.name}
        </strong>
        {n.zhihuHook ? (
          <span className="scenario-meta">{n.zhihuHook.title}</span>
        ) : n.hookSubtitle ? (
          <span className="scenario-meta">{n.hookSubtitle}</span>
        ) : n.prerequisites.length > 0 ? (
          <span className="scenario-meta">
            前置：{n.prerequisites.join("、")}
          </span>
        ) : null}
        {statusBadge && (
          <span className="pill status-pill minimal-card-status">
            {statusBadge}
          </span>
        )}
      </button>
    );
  }

  return (
    <section className="hero minimal-explore">
      {nextAction && (
        <div
          className="next-action-banner"
          role="region"
          aria-label="继续上次进度"
        >
          <div>
            <h2>{nextAction.headline}</h2>
            <p className="subtle">{nextAction.reason}</p>
          </div>
          <button
            disabled={
              busy ||
              voiceBusy ||
              (!configured &&
                nextAction.kind !== "resume" &&
                nextAction.kind !== "explore_more")
            }
            onClick={handleNextAction}
          >
            {nextAction.ctaLabel}
          </button>
        </div>
      )}

      <div className="hero-intro minimal-hero-intro">
        <h1>先弄清眼前这件事</h1>
      </div>

      <form
        className="explore-form explore-command-bar"
        onSubmit={(e) => {
          e.preventDefault();
          void run("create", null, { topic, preferences: { minutes, depth } });
        }}
      >
        <label className="sr-only" htmlFor="interest">
          想学的内容
        </label>
        <div className="command-input-row">
          <textarea
            id="interest"
            maxLength={1000}
            value={topic}
            onChange={(e) => changeTopic(e.target.value)}
            placeholder="贴一段文章、知乎链接，或写下此刻想弄明白的问题"
            required
            rows={2}
          />
          <button
            className="command-submit-btn"
            disabled={busy || voiceBusy || !topic.trim() || !configured}
          >
            开始
          </button>
        </div>
        <details className="command-options-toggle">
          <summary>
            {minutes} 分钟 ·{" "}
            {depth === "overview"
              ? "先有概念"
              : depth === "deep"
                ? "深入推敲"
                : "能用起来"}{" "}
            · 语音
          </summary>
          <div className="command-options-body">
            <VoiceInput
              disabled={busy}
              onActiveChange={setVoiceBusy}
              onText={(text) => {
                const next = [currentTopic.current.trimEnd(), text]
                  .filter(Boolean)
                  .join("\n");
                if (next.length > 1000) return false;
                changeTopic(next);
                return true;
              }}
            />
            <div className="preferences">
              <label>
                时长
                <select
                  aria-label="学习时长"
                  value={minutes}
                  onChange={(e) => setMinutes(Number(e.target.value))}
                >
                  <option value={5}>5 分钟</option>
                  <option value={10}>10 分钟</option>
                  <option value={20}>20 分钟</option>
                  <option value={40}>40 分钟</option>
                </select>
              </label>
              <label>
                深度
                <select
                  aria-label="学习深度"
                  value={depth}
                  onChange={(e) => setDepth(e.target.value)}
                >
                  <option value="overview">先有概念</option>
                  <option value="practical">能用起来</option>
                  <option value="deep">深入推敲</option>
                </select>
              </label>
            </div>
          </div>
        </details>
      </form>

      {allCards.length > 0 && (
        <div className="finance-entry">
          <div className="curiosity-grid minimal-scenario-grid">
            {primaryCards.map((n) => renderScenarioCard(n))}
          </div>
          {overflowCards.length > 0 && (
            <details className="more-topics-drawer">
              <summary>查看其余 {overflowCards.length} 个现实情境</summary>
              <div className="curiosity-grid minimal-scenario-grid more-topics-grid">
                {overflowCards.map((n) => renderScenarioCard(n))}
              </div>
            </details>
          )}
        </div>
      )}

      {(onLiveZhihuSearch || onLiveZhihuProbe) && (
        <div className="minimal-zhihu-search" aria-label="搜索知乎讨论">
          <form
            className="zhihu-search-form"
            onSubmit={(e) => {
              e.preventDefault();
              void runZhihuSearch(zhihuQuery);
            }}
          >
            <label className="sr-only" htmlFor="zhihu-search-input">
              搜索知乎讨论
            </label>
            <input
              id="zhihu-search-input"
              type="search"
              value={zhihuQuery}
              maxLength={120}
              onChange={(e) => setZhihuQuery(e.target.value)}
              placeholder="搜一条知乎真实讨论，例如：提前还房贷、美元定存、债基下跌"
            />
            <button
              type="submit"
              className="secondary"
              disabled={liveLoading || !zhihuQuery.trim() || !configured}
            >
              {liveLoading ? "检索中…" : "搜知乎"}
            </button>
          </form>

          {liveSearch && liveSearch.items.length > 0 && (
            <div className="live-zhihu-list">
              {liveSearch.items.slice(0, 4).map((q) => (
                <div className="live-zhihu-item zhihu-content-card" key={q.url}>
                  <button
                    type="button"
                    className="live-zhihu-launch"
                    disabled={busy || voiceBusy || !configured}
                    onClick={() =>
                      void run("create", null, {
                        topic: q.excerpt
                          ? `${q.title}\n社区公开摘要：${q.excerpt}\n${q.questionUrl || q.url}`
                          : `${q.title} ${q.questionUrl || q.url}`,
                        preferences: { minutes, depth },
                      })
                    }
                  >
                    <div className="zhihu-content-body">
                      <strong>{q.title}</strong>
                      {q.excerpt && (
                        <p className="zhihu-excerpt">{q.excerpt}</p>
                      )}
                    </div>
                    <span>进入 →</span>
                  </button>
                  <a
                    className="text-link"
                    href={q.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    原帖 ↗
                  </a>
                </div>
              ))}
            </div>
          )}

          {!liveSearch && liveZhihu && liveZhihu.items.length > 0 && (
            <div className="live-zhihu-list">
              {liveZhihu.items.slice(0, 3).map((q) => (
                <div className="live-zhihu-item" key={q.url}>
                  <button
                    type="button"
                    className="live-zhihu-launch"
                    disabled={busy || voiceBusy || !configured}
                    onClick={() =>
                      void run("create", null, {
                        topic: `${q.title} ${q.url}`,
                        preferences: { minutes, depth },
                      })
                    }
                  >
                    <strong>{q.title}</strong>
                    <span>进入 →</span>
                  </button>
                  <a
                    className="text-link"
                    href={q.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    原帖 ↗
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!configured && (
        <p className="subtle">在右上角「设置」连接模型服务后即可开始。</p>
      )}
    </section>
  );
}

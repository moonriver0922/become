"use client";
import { useState, useRef, useEffect } from "react";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { CatalogEntry } from "../../src/server/finance-pack";
import type { ZhihuDiscoveryResult } from "../../src/server/zhihu/questions";

type MinimalCatalogItem = Pick<CatalogEntry, "id" | "name" | "prerequisites"> &
  Partial<Omit<CatalogEntry, "id" | "name" | "prerequisites">>;

const TIER_LABEL: Record<string, string> = {
  guided: "已获透镜",
  independent: "已独立验证",
  retained: "隔天已内化",
};

const LIVE_ZHIHU_TOPICS = [
  { label: "杠杆 ETF 亏钱", query: "杠杆 ETF 亏损" },
  { label: "高股息陷阱", query: "高股息 价值陷阱" },
  { label: "财报与现金流", query: "净利润 现金流" },
  { label: "定投还是抄底", query: "指数 定投 抄底" },
];

export default function Explore({
  run,
  busy,
  configured,
  curriculum = [],
  progress,
  onLiveZhihuProbe,
  openSession,
  openGrowth,
  openJudge,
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
  openSession?: (id: string) => void;
  openGrowth?: () => void;
  openJudge?: () => void;
}) {
  const [topic, setTopic] = useState(""),
    [minutes, setMinutes] = useState(10),
    [depth, setDepth] = useState("practical");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [stageFilter, setStageFilter] = useState<"all" | "beginner" | "advanced">(
    "all",
  );
  const [liveTopic, setLiveTopic] = useState<string>("");
  const [liveLoading, setLiveLoading] = useState(false);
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

  // Use the full L1->L4 ladder from progress.nodes when present, falling back to curriculum
  const allCards: MinimalCatalogItem[] =
    progress && progress.nodes.length > 0 ? progress.nodes : curriculum;
  const hasTierSplit =
    allCards.some((c) => (c.level ?? 2) <= 1) &&
    allCards.some((c) => (c.level ?? 2) >= 2);
  const visibleCards =
    stageFilter === "beginner"
      ? allCards.filter((c) => (c.level ?? 2) <= 1)
      : stageFilter === "advanced"
        ? allCards.filter((c) => (c.level ?? 2) >= 2)
        : allCards;

  function launchNode(node: MinimalCatalogItem) {
    void run("create", null, {
      nodeId: node.id,
      instantStart: true,
      ...(node.zhihuHook?.url ? { questionUrl: node.zhihuHook.url } : {}),
      preferences: { minutes, depth },
    });
  }

  async function fetchZhihuLive(label: string, query: string) {
    if (!onLiveZhihuProbe) return;
    setLiveTopic(label);
    setLiveLoading(true);
    try {
      const res = await onLiveZhihuProbe(query);
      if (res) setLiveZhihu(res);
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

  return (
    <section className="hero">
      {nextAction && (
        <div
          className="next-action-banner"
          role="region"
          aria-label="继续你的成长路径"
        >
          <div>
            <span className="eyebrow">
              {nextAction.kind === "recall"
                ? "到期隔天回访"
                : nextAction.kind === "resume"
                  ? "继续上次探索"
                  : nextAction.kind === "consolidate"
                    ? "优先巩固"
                    : "下一步推荐"}
            </span>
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

      <div className="hero-intro">
        <h1>今天，想拆穿什么反直觉问题？</h1>
        <p className="subtle">从真实市场和生活困惑切入，5 分钟看透底层逻辑，不用死啃术语。</p>
      </div>

      {allCards.length > 0 && (
        <div className="finance-entry">
          <div className="row entry-head-row">
            <span className="eyebrow">真实场景分阶探索 · L1 破冰 → L4 排雷</span>
            {openJudge && (
              <button
                type="button"
                className="text-button"
                onClick={openJudge}
              >
                3 分钟评委导览 ↗
              </button>
            )}
          </div>
          {hasTierSplit && (
            <div className="stage-filter-bar" role="tablist" aria-label="按阶段筛选问题">
              {(
                [
                  ["all", "全部问题"],
                  ["beginner", "L1 新手破冰"],
                  ["advanced", "L2–L4 进阶排雷"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={stageFilter === key}
                  className={
                    "stage-filter-btn " + (stageFilter === key ? "active" : "")
                  }
                  onClick={() => setStageFilter(key)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <div className="curiosity-grid">
            {visibleCards.map((n, idx) => {
              const st = nodeStatusById.get(n.id);
              const statusBadge =
                st && st.status !== "unseen"
                  ? st.needsConsolidation
                    ? "待巩固"
                    : TIER_LABEL[st.status]
                  : null;
              const isFeatured =
                stageFilter === "all" && visibleCards.length >= 5 && idx === 0;
              const level = n.level ?? 2;
              return (
                <button
                  type="button"
                  className={
                    "curiosity-card" + (isFeatured ? " featured-hook" : "")
                  }
                  key={n.id}
                  disabled={busy || voiceBusy || !configured}
                  onClick={() => launchNode(n)}
                >
                  <div className="curiosity-card-top">
                    <span className={"stage-pill level-" + level}>
                      {n.stageLabel || n.name}
                    </span>
                    {isFeatured && !statusBadge && (
                      <span className="pill hot-pill">热门实战</span>
                    )}
                    {statusBadge && (
                      <span className="pill status-pill">{statusBadge}</span>
                    )}
                  </div>
                  <strong className="curiosity-headline">
                    {n.hookHeadline || n.name}
                  </strong>
                  {n.zhihuHook && (
                    <span className="zhihu-chip">
                      知乎 · {n.zhihuHook.title}
                    </span>
                  )}
                  {n.prerequisites.length > 0 && (
                    <span className="curiosity-prereq">
                      前置：{n.prerequisites.join("、")}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {onLiveZhihuProbe && (
        <div className="live-zhihu-strip" aria-label="从知乎实时发现真实问题">
          <div className="live-zhihu-head">
            <span className="eyebrow">知乎现场热议 · 点一个主题拉真问题开拆</span>
            <div className="live-zhihu-chips">
              {LIVE_ZHIHU_TOPICS.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  className={
                    "chip-toggle " + (liveTopic === t.label ? "active" : "")
                  }
                  disabled={liveLoading || busy || !configured}
                  onClick={() => void fetchZhihuLive(t.label, t.query)}
                >
                  {liveLoading && liveTopic === t.label ? "拉取中…" : t.label}
                </button>
              ))}
            </div>
          </div>
          {liveZhihu && liveZhihu.items.length > 0 && (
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
                    <span>拆这道真题 →</span>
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

      <form
        className="explore-form"
        onSubmit={(e) => {
          e.preventDefault();
          void run("create", null, { topic, preferences: { minutes, depth } });
        }}
      >
        <span className="eyebrow">或者 · 输入任何想弄懂的问题</span>
        <label className="sr-only" htmlFor="interest">
          想学的内容
        </label>
        <textarea
          id="interest"
          maxLength={1000}
          value={topic}
          onChange={(e) => changeTopic(e.target.value)}
          placeholder="输入一个概念、困惑，或粘贴一条知乎问题链接……"
          required
          rows={3}
        />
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
        <div className="form-footer">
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
          <button disabled={busy || voiceBusy || !topic.trim() || !configured}>
            开始探索 <span aria-hidden>↗</span>
          </button>
        </div>
      </form>
      {!configured && (
        <p className="subtle">
          先到设置中连接服务，或直接点击右上角「评委导览」体验完整流程。
        </p>
      )}
    </section>
  );
}

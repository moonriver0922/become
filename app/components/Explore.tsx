"use client";
import { useState, useRef, useEffect } from "react";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
import type {
  LearnerLevel,
  LearnerProgressSummary,
} from "../../src/domain/learner-model";
import type { CatalogEntry } from "../../src/server/finance-pack";
import type {
  ZhihuDiscoveryResult,
  ZhihuSearchResult,
} from "../../src/server/zhihu/questions";
import { getNodeDebateHook } from "../../src/domain/debate-hooks";

type MinimalCatalogItem = Pick<CatalogEntry, "id" | "name" | "prerequisites"> &
  Partial<Omit<CatalogEntry, "id" | "name" | "prerequisites">>;

const TIER_LABEL: Record<string, string> = {
  unseen: "未开始",
  guided: "已学机制",
  recognized: "已辨识",
  independent: "已通过检验",
  retained: "隔日已稳固",
};

const LEVEL_SUBTITLE: Record<number, string> = {
  1: "直觉反差",
  2: "账本与回报",
  3: "结构与成本",
  4: "估值与周期",
};

const LEVEL_ZHIHU_TOPICS: Record<
  LearnerLevel,
  { label: string; query: string }[]
> = {
  1: [
    { label: "杠杆 ETF 损耗", query: "杠杆 ETF 亏损" },
    { label: "债基为什么跌", query: "债券基金 为什么会跌" },
    { label: "存款与通胀", query: "通货膨胀 存款 购买力" },
    { label: "股价与市值", query: "股价低 估值低 市值" },
  ],
  2: [
    { label: "分期与储蓄险 IRR", query: "分期 实际年化利率 IRR 储蓄险" },
    { label: "美元存款与汇率", query: "美元定期存款 汇率风险" },
    { label: "利润与现金流", query: "净利润 现金流 应收账款" },
    { label: "杠杆 ETF 损耗", query: "杠杆 ETF 亏损" },
  ],
  3: [
    { label: "高股息与除息", query: "高股息 除息 陷阱" },
    { label: "指数与主动费率", query: "指数基金 主动基金 费率" },
    { label: "增发摊薄 EPS", query: "增发 摊薄 每股收益" },
    { label: "美元存款与汇率", query: "美元定期存款 汇率风险" },
  ],
  4: [
    { label: "周期股低市盈率", query: "周期股 市盈率 估值陷阱" },
    { label: "分散与相关性", query: "分散投资 相关性 资产配置" },
    { label: "高股息与除息", query: "高股息 除息 陷阱" },
    { label: "指数与主动费率", query: "指数基金 主动基金 费率" },
  ],
};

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
  const [stageFilter, setStageFilter] = useState<"all" | 1 | 2 | 3 | 4>("all");
  const [liveTopic, setLiveTopic] = useState<string>("");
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
  const levelProfile = progress?.levelProfile || null;
  const currentLevel: LearnerLevel = levelProfile?.current ?? 1;
  const nodeStatusById = new Map(
    (progress?.nodes || []).map((n) => [n.id, n]),
  );

  // Use the full Lv.1->Lv.4 library from progress.nodes when present, falling back to curriculum
  const rawCards: MinimalCatalogItem[] =
    progress && progress.nodes.length > 0 ? progress.nodes : curriculum;
  const allCards: MinimalCatalogItem[] = [...rawCards].sort((a, b) => {
    const la = a.level ?? 2;
    const lb = b.level ?? 2;
    // Soft guidance: surface current-level unseen cards first without hard-locking other levels
    if (currentLevel > 1) {
      const aMatch = la === currentLevel ? 0 : la < currentLevel ? 2 : 1;
      const bMatch = lb === currentLevel ? 0 : lb < currentLevel ? 2 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
    }
    if (la !== lb) return la - lb;
    if (a.id === "FIN-LEVERAGE") return -1;
    if (b.id === "FIN-LEVERAGE") return 1;
    return 0;
  });
  const hasTierSplit =
    allCards.some((c) => (c.level ?? 2) === 1) &&
    allCards.some((c) => (c.level ?? 2) >= 2);
  const visibleCards =
    stageFilter === "all"
      ? allCards
      : allCards.filter((c) => (c.level ?? 2) === stageFilter);

  const zhihuChips = LEVEL_ZHIHU_TOPICS[currentLevel];

  function launchNode(node: MinimalCatalogItem) {
    void run("create", null, {
      nodeId: node.id,
      instantStart: true,
      ...(node.zhihuHook?.url ? { questionUrl: node.zhihuHook.url } : {}),
      preferences: { minutes, depth },
    });
  }

  async function fetchZhihuLive(label: string, query: string) {
    setLiveTopic(label);
    setLiveLoading(true);
    try {
      if (onLiveZhihuSearch) {
        const res = await onLiveZhihuSearch(query, 6);
        if (res) {
          setLiveSearch(res);
          setLiveZhihu(null);
        }
      } else if (onLiveZhihuProbe) {
        const res = await onLiveZhihuProbe(query);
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

  const primaryCards =
    stageFilter === "all" ? visibleCards.slice(0, 4) : visibleCards;
  const overflowCards =
    stageFilter === "all" ? visibleCards.slice(4) : [];

  function renderTopicCard(
    n: MinimalCatalogItem,
    idx: number,
    allowFeatured: boolean,
  ) {
    const st = nodeStatusById.get(n.id);
    const statusBadge =
      st && st.status !== "unseen"
        ? st.needsConsolidation
          ? "需巩固"
          : TIER_LABEL[st.status]
        : null;
    const isFeatured =
      allowFeatured && stageFilter === "all" && visibleCards.length >= 4 && idx === 0;
    const level = n.level ?? 2;
    const debateHook = isFeatured ? getNodeDebateHook(n.id) : null;
    return (
      <button
        type="button"
        className={"curiosity-card" + (isFeatured ? " featured-hook" : "")}
        key={n.id}
        disabled={busy || voiceBusy || !configured}
        onClick={() => launchNode(n)}
      >
        <div className="curiosity-card-top">
          <div className="card-tags-left">
            <span className={"stage-pill level-" + level}>
              {`Lv.${level} · ${LEVEL_SUBTITLE[level] || n.name}`}
            </span>
            {n.domainTag && (
              <span className="domain-tag-chip">{n.domainTag}</span>
            )}
          </div>
          {statusBadge && (
            <span className="pill status-pill">{statusBadge}</span>
          )}
        </div>
        <strong className="curiosity-headline">
          {n.hookHeadline || n.name}
        </strong>
        {debateHook && (
          <span className="featured-debate-quote">
            <em>常见流行说法 · 编辑归纳</em>
            {debateHook.popularClaim}
          </span>
        )}
        {n.zhihuHook && (
          <span className="zhihu-chip">
            {isFeatured ? "拆解这条流行说法的隐含前提 →" : `知乎 · ${n.zhihuHook.title}`}
          </span>
        )}
        {!isFeatured && n.prerequisites.length > 0 && (
          <span className="curiosity-prereq">
            建议前置：{n.prerequisites.join("、")}
          </span>
        )}
      </button>
    );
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
        <h1>挑一个知乎真实争议，把底层机制看清</h1>
        <p className="subtle">
          拆解流行观点里的隐含前提，代入自己的真实数字推演，再带着站得住的判断回到讨论。
        </p>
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
            placeholder="粘贴一条知乎问题链接，或输入此刻想弄懂的现实困惑（如：提前还房贷划算吗？）"
            required
            rows={2}
          />
          <button
            className="command-submit-btn"
            disabled={busy || voiceBusy || !topic.trim() || !configured}
          >
            开始探索 <span aria-hidden>↗</span>
          </button>
        </div>
        <details className="command-options-toggle">
          <summary>语音输入与学习节奏（{minutes} 分钟 · {depth === "overview" ? "先有概念" : depth === "deep" ? "深入推敲" : "能用起来"}）</summary>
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

      {levelProfile && (
        <div
          className="level-strip level-strip-compact"
          role="region"
          aria-label="当前成长等级与术语深度"
        >
          <div className="level-compact-left">
            <span className={"stage-pill level-" + levelProfile.current}>
              {levelProfile.title}
            </span>
            <span className="level-meta-count">
              已通过检验 {levelProfile.verifiedTotal} / {allCards.length} 主题
            </span>
            <span className="level-compact-sep" aria-hidden="true">·</span>
            <span className="level-compact-rule">{levelProfile.terminologyRule}</span>
          </div>
          <div className="level-compact-right">
            <div className="level-steps-mini" aria-label="四阶认知进度">
              {levelProfile.levels.map((lv) => (
                <button
                  key={lv.level}
                  type="button"
                  className={
                    "level-step-pill " +
                    (lv.level === levelProfile.current ? "current " : "") +
                    (stageFilter === lv.level ? "filtered" : "")
                  }
                  onClick={() =>
                    setStageFilter((cur) => (cur === lv.level ? "all" : lv.level))
                  }
                >
                  <strong>Lv.{lv.level}</strong>
                  <span>
                    {lv.verifiedCount}/{lv.totalNodes}
                  </span>
                </button>
              ))}
            </div>
            {openGrowth && (
              <button
                type="button"
                className="text-button"
                onClick={openGrowth}
              >
                成长脉络 →
              </button>
            )}
          </div>
        </div>
      )}

      {allCards.length > 0 && (
        <div className="finance-entry">
          <div className="row entry-head-row">
            <span className="eyebrow">
              今日焦点与分阶探索 · Lv.1 直觉反差 → Lv.4 估值与周期（共 {allCards.length} 个主题）
            </span>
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
            <div className="stage-filter-bar" role="tablist" aria-label="按等级筛选问题">
              {(
                [
                  ["all", `推荐焦点（${allCards.length} 主题）`],
                  [1, "Lv.1 直觉反差"],
                  [2, "Lv.2 账本与回报"],
                  [3, "Lv.3 结构与成本"],
                  [4, "Lv.4 估值与周期"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={String(key)}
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
            {primaryCards.map((n, idx) => renderTopicCard(n, idx, true))}
          </div>
          {overflowCards.length > 0 && (
            <details className="more-topics-drawer">
              <summary>
                展开其余 {overflowCards.length} 个分阶主题（覆盖 Lv.1 直觉反差 → Lv.4 估值与周期）
              </summary>
              <div className="curiosity-grid more-topics-grid">
                {overflowCards.map((n, idx) => renderTopicCard(n, idx, false))}
              </div>
            </details>
          )}
        </div>
      )}

      {(onLiveZhihuSearch || onLiveZhihuProbe) && (
        <div className="live-zhihu-strip" aria-label="从知乎实时发现真实问题与文章">
          <div className="live-zhihu-head">
            <span className="eyebrow">
              知乎真实讨论 · 按 Lv.{currentLevel} 推荐或直接站内搜索
            </span>
            <div className="live-zhihu-chips">
              {zhihuChips.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  className={
                    "chip-toggle " + (liveTopic === t.label ? "active" : "")
                  }
                  disabled={liveLoading || busy || !configured}
                  onClick={() => void fetchZhihuLive(t.label, t.query)}
                >
                  {liveLoading && liveTopic === t.label ? "检索中…" : t.label}
                </button>
              ))}
            </div>
          </div>

          {onLiveZhihuSearch && (
            <form
              className="zhihu-search-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!zhihuQuery.trim()) return;
                void fetchZhihuLive(zhihuQuery.trim(), zhihuQuery.trim());
              }}
            >
              <label className="sr-only" htmlFor="zhihu-search-input">
                搜索知乎真实问答与专栏
              </label>
              <input
                id="zhihu-search-input"
                type="search"
                value={zhihuQuery}
                maxLength={120}
                onChange={(e) => setZhihuQuery(e.target.value)}
                placeholder="搜一个知乎话题，例如：提前还房贷、黄金避险、国债逆回购…"
              />
              <button
                type="submit"
                className="secondary"
                disabled={liveLoading || !zhihuQuery.trim() || !configured}
              >
                {liveLoading ? "检索中…" : "搜知乎"}
              </button>
            </form>
          )}

          {liveSearch && liveSearch.items.length > 0 && (
            <div className="live-zhihu-list">
              <p className="subtle zhihu-result-note">{liveSearch.note}</p>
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
                      <div className="zhihu-content-meta">
                        <span className="zhihu-type-tag">
                          {q.contentType === "Article" ? "知乎专栏" : "知乎问答"}
                        </span>
                        {q.voteUpCount > 0 && (
                          <span className="zhihu-votes">{q.voteUpCount} 赞</span>
                        )}
                        {q.authorName && (
                          <span className="zhihu-author">{q.authorName}</span>
                        )}
                      </div>
                      <strong>{q.title}</strong>
                      {q.excerpt && (
                        <p className="zhihu-excerpt">{q.excerpt}</p>
                      )}
                    </div>
                    <span>进入拆解 →</span>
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
                    <span>进入拆解 →</span>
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
        <p className="subtle">
          先到设置中连接服务，或直接点击右上角「评委导览」体验完整流程。
        </p>
      )}
    </section>
  );
}

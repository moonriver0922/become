"use client";
import { useState, useRef, useEffect } from "react";
import type { IntakeChoice } from "../../src/domain/continuous-exploration";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { CatalogEntry } from "../../src/server/finance-pack";
import {
  FINANCE_PILLARS,
  FINANCE_TAXONOMY_MODULES,
  PILLAR_01_EXPLORATION_CHAIN,
  RELATION_LABELS,
  formatKnowledgeCoordinate,
  getModuleTaxonomy,
  matchZhihuUrlToModule,
  type FinancePillarId,
} from "../../src/domains/finance/taxonomy";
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

// All 4 flagship cards carry exact-match verified Zhihu discussions (D-036 v1.1 Zhihu-first hero)
const FLAGSHIP_ORDER = [
  "FIN-PROFIT",
  "FIN-BOND-RATE",
  "FIN-DIVIDEND-TRAP",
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
  const [activePillar, setActivePillar] = useState<FinancePillarId | "all">(
    "all",
  );
  const [showKnowledgeMap, setShowKnowledgeMap] = useState(false);
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [zhihuQuery, setZhihuQuery] = useState<string>("");
  const [liveLoading, setLiveLoading] = useState(false);
  const [liveSearch, setLiveSearch] = useState<ZhihuSearchResult | null>(null);
  const [liveZhihu, setLiveZhihu] = useState<ZhihuDiscoveryResult | null>(null);
  const [intake,setIntake]=useState<IntakeChoice|null>(null);
  const [resolving,setResolving]=useState(false);
  const [intakeError,setIntakeError]=useState("");
  const [supplement,setSupplement]=useState("");
  const currentTopic = useRef(topic);
  currentTopic.current = topic;
  useEffect(() => setTopic(loadInterest(sessionStorage)), []);

  function changeTopic(value: string) {
    setIntake(null); setSupplement(""); setIntakeError("");
    currentTopic.current = value;
    setTopic(value);
    saveInterest(sessionStorage, value);
  }

  const matchedZhihu = matchZhihuUrlToModule(topic);
  const nextAction = progress?.nextAction || null;
  const nodeStatusById = new Map(
    (progress?.nodes || []).map((n) => [n.id, n]),
  );

  const rawCards: MinimalCatalogItem[] =
    progress && progress.nodes.length > 0 ? progress.nodes : curriculum;
  const cardById = new Map(rawCards.map((c) => [c.id, c]));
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

  const filteredCards =
    activePillar === "all"
      ? allCards
      : allCards.filter((c) => getModuleTaxonomy(c.id)?.pillarId === activePillar);

  const primaryCards =
    activePillar === "all" ? filteredCards.slice(0, 4) : filteredCards;
  const overflowCards = activePillar === "all" ? filteredCards.slice(4) : [];

  function launchNode(node: MinimalCatalogItem, overrideUrl?: string) {
    const zhihuUrl =
      overrideUrl ||
      node.zhihuHook?.url ||
      getModuleTaxonomy(node.id)?.primaryZhihu?.url;
    void run("create", null, {
      nodeId: node.id,
      instantStart: true,
      ...(zhihuUrl ? { questionUrl: zhihuUrl } : {}),
      preferences: { minutes, depth },
    });
  }

  function launchNodeById(nodeId: string, overrideUrl?: string) {
    const item = cardById.get(nodeId);
    if (item) {
      launchNode(item, overrideUrl);
      return;
    }
    const tax = getModuleTaxonomy(nodeId);
    if (tax && (tax.status === "active" || nodeId === "FIN-BALANCE-WC")) {
      void run("create", null, {
        nodeId,
        instantStart: true,
        ...(overrideUrl || tax.primaryZhihu?.url
          ? { questionUrl: overrideUrl || tax.primaryZhihu?.url }
          : {}),
        preferences: { minutes, depth },
      });
    }
  }

  function startResolved(res: IntakeChoice, nodeId?: string) {
    void run("create", null, {
      ...(nodeId ? { nodeId, instantStart: true } : {}),
      topic: [res.title, res.url].filter(Boolean).join(" "),
      ...(res.url ? { questionUrl: res.url, questionTitle: res.title } : {}),
      intakeTitle: res.title,
      intakeCandidates: res.candidates,
      intakeDemand: res.demand,
      preferences: { minutes, depth },
    });
  }
  async function startQuestion(value: string, suggestedTitle = "") {
    if (resolving) return;
    setResolving(true);
    setIntakeError("");
    try {
      const response = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "resolve_question",
          id: null,
          input: { topic: value },
          operationId: crypto.randomUUID(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.intake)
        throw Error(data.error || "问题暂时无法定位，请重试。");
      const res: IntakeChoice = data.intake;
      if (res.kind === "resolved") startResolved(res, res.candidates[0]);
      else if (res.kind === "general") startResolved(res);
      else {
        setIntake(res);
        if (res.kind === "need_title") setSupplement(suggestedTitle);
      }
    } catch (e) {
      setIntakeError(e instanceof Error ? e.message : "暂时无法读取问题。");
    } finally {
      setResolving(false);
    }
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
    const tax = getModuleTaxonomy(n.id);
    const coord = formatKnowledgeCoordinate(n.id);
    const statusBadge =
      st && st.status !== "unseen"
        ? st.needsConsolidation
          ? "需巩固"
          : TIER_LABEL[st.status]
        : null;
    const zhihuAnchor = n.zhihuHook || tax?.primaryZhihu || null;
    const primaryRel = tax?.relations[0] || null;
    return (
      <article className="curiosity-card minimal-scenario-card" key={n.id}>
        <button
          type="button"
          className="scenario-card-trigger"
          disabled={busy || voiceBusy || !configured}
          onClick={() => launchNode(n)}
        >
          {(coord || statusBadge) && (
            <div className="scenario-card-top">
              {coord && <span className="scenario-coord">{coord}</span>}
              {statusBadge && (
                <span className="pill status-pill minimal-card-status">
                  {statusBadge}
                </span>
              )}
            </div>
          )}
          <strong className="curiosity-headline">
            {zhihuAnchor?.title || n.hookHeadline || n.name}
          </strong>
          {zhihuAnchor ? (
            <span className="scenario-meta">{n.hookHeadline || n.name}</span>
          ) : n.hookSubtitle ? (
            <span className="scenario-meta">{n.hookSubtitle}</span>
          ) : n.prerequisites.length > 0 ? (
            <span className="scenario-meta">
              前置：{n.prerequisites.join("、")}
            </span>
          ) : null}
        </button>
        {(zhihuAnchor || primaryRel) && (
          <div className="scenario-card-foot">
            {primaryRel && (
              <span className="scenario-rel-cue">
                {RELATION_LABELS[primaryRel.type]} · {primaryRel.targetTitle}
              </span>
            )}
            {zhihuAnchor && (
              <a
                className="text-link scenario-zhihu-link"
                href={zhihuAnchor.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                知乎原帖 ↗
              </a>
            )}
          </div>
        )}
      </article>
    );
  }

  const activePillarMeta =
    activePillar === "all"
      ? null
      : FINANCE_PILLARS.find((p) => p.id === activePillar) || null;
  const activePillarPlanned =
    activePillar === "all"
      ? []
      : FINANCE_TAXONOMY_MODULES.filter(
          (m) => m.pillarId === activePillar && m.status !== "active",
        );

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
        <p className="explore-sublead">
          从知乎的一个真实问题出发，在实践中搭起自己的知识体系。
        </p>
      </div>

      <form
        className="explore-form explore-command-bar"
        onSubmit={(e) => {
          e.preventDefault();
          void startQuestion(intake?.kind==="need_title" ? supplement+" "+intake.url : topic);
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
            placeholder="贴入知乎问题链接，或写下此刻想弄明白的问题"
            required
            rows={2}
          />
          <button
            className="command-submit-btn"
            disabled={busy || voiceBusy || resolving || !topic.trim() || (intake?.kind==="need_title" && !supplement.trim())}
          >
            开始
          </button>
        </div>
        {intakeError && <p role="alert">{intakeError}</p>}
        {resolving && <p role="status">正在定位这个问题…</p>}
        {intake?.kind==="need_title" && <label>这条链接的题目是什么？<input autoFocus value={supplement} maxLength={200} onChange={e=>setSupplement(e.target.value)} placeholder="粘贴原题，或者用自己的话描述"/></label>}
        {intake?.kind==="choose" && <div className="intake-angles"><strong>你想先弄清哪一面？</strong>{intake.candidates.map(id=><button key={id} type="button" className="secondary" onClick={()=>startResolved(intake,id)}>{id==="FIN-PROFIT"?"为什么盈利却没钱可用":"应收和存货怎样影响经营现金"}</button>)}<button type="button" className="text-button" onClick={()=>startResolved(intake)}>按我的问题自由探索</button></div>}
        {matchedZhihu && (
          <p className="zhihu-coord-match" role="status">
            已识别知乎问题对应坐标：
            <strong>{formatKnowledgeCoordinate(matchedZhihu.module.id)}</strong>
            （点击「开始」直接进入对应实践台）
          </p>
        )}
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
          <div
            className="explore-taxonomy-bar"
            role="region"
            aria-label="金融知识领域筛选与脉络"
          >
            <div className="pillar-filter-row" role="tablist" aria-label="按金融知识域筛选">
              <button
                type="button"
                role="tab"
                aria-selected={activePillar === "all"}
                className={
                  "pillar-chip " + (activePillar === "all" ? "active" : "")
                }
                onClick={() => setActivePillar("all")}
              >
                精选知乎真问题
              </button>
              {FINANCE_PILLARS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={activePillar === p.id}
                  className={
                    "pillar-chip " + (activePillar === p.id ? "active" : "")
                  }
                  onClick={() => setActivePillar(p.id)}
                >
                  {p.code} {p.title}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="text-button knowledge-map-toggle"
              aria-expanded={showKnowledgeMap}
              onClick={() => setShowKnowledgeMap((v) => !v)}
            >
              {showKnowledgeMap ? "收起知识脉络" : "查看知识脉络"}
            </button>
          </div>

          {showKnowledgeMap && (
            <section
              className="knowledge-map-panel"
              aria-label="金融知识脉络与探索网络"
            >
              <div className="knowledge-map-head">
                <div>
                  <span className="workbench-eyebrow">
                    领域 01 · 企业与财务连续问题网络
                  </span>
                  <h2>如何真正看懂一家企业？</h2>
                  <p className="subtle">
                    知识脉络帮你定位当前问题的前置与延伸，而非要求按顺序打卡；你可以从任意一条知乎真问题切入。
                  </p>
                </div>
              </div>

              <ol className="pillar-chain-list">
                {PILLAR_01_EXPLORATION_CHAIN.map((modId, idx) => {
                  const mod = getModuleTaxonomy(modId);
                  if (!mod) return null;
                  const st = nodeStatusById.get(mod.id);
                  const partial = mod.id === "FIN-BALANCE-WC";
                  const isActive = mod.status === "active" || partial;
                  return (
                    <li
                      key={mod.id}
                      className={
                        "pillar-chain-node " +
                        (isActive ? "is-active" : "is-planned")
                      }
                    >
                      <div className="pillar-chain-meta">
                        <span className="chain-step-num">0{idx + 1}</span>
                        <strong>{mod.formalConceptZh}</strong>
                        <span className="chain-status-tag">
                          {partial ? "应收与存货练习已开放" : !isActive
                            ? "规划中枢纽"
                            : st && st.status !== "unseen"
                              ? TIER_LABEL[st.status]
                              : "可探索"}
                        </span>
                      </div>
                      <p className="chain-question">{mod.coreQuestion}</p>
                      <div className="chain-node-foot">
                        <span className="subtle">{mod.bibliographyCoordinate}</span>
                        <div className="chain-node-actions">
                          {mod.primaryZhihu && (
                            <a
                              className="text-link"
                              href={mod.primaryZhihu.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              知乎原帖 ↗
                            </a>
                          )}
                          {isActive ? (
                            <button
                              type="button"
                              className="text-button"
                              disabled={busy || !configured}
                              onClick={() => launchNodeById(mod.id)}
                            >
                              进入实践 →
                            </button>
                          ) : mod.primaryZhihu ? (
                            <button
                              type="button"
                              className="text-button"
                              disabled={busy || !configured}
                              onClick={() =>
                                void run("create", null, {
                                  topic: `${mod.primaryZhihu!.title} ${mod.primaryZhihu!.url}`,
                                  preferences: { minutes, depth },
                                })
                              }
                            >
                              以知乎问题自由探索 →
                            </button>
                          ) : null}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              <div className="pillar-overview-grid">
                {FINANCE_PILLARS.map((p) => {
                  const activeCount = FINANCE_TAXONOMY_MODULES.filter(
                    (m) => m.pillarId === p.id && m.status === "active",
                  ).length;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={
                        "pillar-overview-card " +
                        (activePillar === p.id ? "selected" : "")
                      }
                      onClick={() => setActivePillar(p.id)}
                    >
                      <span className="pillar-overview-code">
                        {p.code} {p.title}
                      </span>
                      <strong>{p.coreQuestion}</strong>
                      <span className="subtle">
                        当前覆盖 {activeCount} 个真实问题
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="subtle knowledge-map-footnote">
                当前有 12 个完整实践节点。营运资本已开放应收与存货练习，其余范围见各节点说明。
              </p>
            </section>
          )}

          {activePillarMeta && (
            <div className="pillar-context-strip">
              <strong>
                {activePillarMeta.code} {activePillarMeta.title}
              </strong>
              <span>{activePillarMeta.coreQuestion}</span>
              <span className="subtle">{activePillarMeta.capabilityGoal}</span>
            </div>
          )}

          <div className="curiosity-grid minimal-scenario-grid">
            {primaryCards.map((n) => renderScenarioCard(n))}
          </div>

          {activePillarPlanned.length > 0 && (
            <div className="planned-hub-strip">
              <span className="subtle">该域后续主题</span>
              {activePillarPlanned.map((m) => (
                <span key={m.id} className="planned-hub-chip">
                  {m.formalConceptZh}
                  {m.id === "FIN-BALANCE-WC" && <button className="text-button" type="button" disabled={busy} onClick={()=>launchNodeById(m.id)}>做应收与存货练习</button>}
                  {m.primaryZhihu && (
                    <>
                      {" · "}
                      <a
                        className="text-link"
                        href={m.primaryZhihu.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        关联知乎 ↗
                      </a>
                    </>
                  )}
                </span>
              ))}
            </div>
          )}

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
                    onClick={() => { const input=q.contentType==="Answer" && q.questionUrl ? q.questionUrl : q.contentType==="Question" ? q.title+" "+q.url : q.title; changeTopic(input); void startQuestion(input, q.contentType==="Answer"?q.title:""); }}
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
                      startQuestion(q.title+" "+q.url)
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
    </section>
  );
}

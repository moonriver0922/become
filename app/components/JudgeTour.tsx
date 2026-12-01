"use client";
import { useMemo, useState } from "react";
import {
  buildJudgeProfileProgress,
  JUDGE_LEV_ANTI_RESKIN,
  JUDGE_LEV_GRADING_PRESETS,
  JUDGE_LEV_HOOK,
  JUDGE_LEV_ORIGIN,
  JUDGE_LEV_STORY,
  JUDGE_LEV_TARGET,
  JUDGE_LEV_XRAY_SOURCES,
  runJudgeLeverageCheck,
  type JudgeProfileKey,
} from "../../src/domain/judge-sandbox";
import { buildZhihuDraft } from "../../src/domain/general";
import type { CatalogNodeRef } from "../../src/domain/learner-model";
import type { ZhihuDiscoveryResult } from "../../src/server/zhihu/questions";
import AssessmentResult from "./AssessmentResult";
import HighlightedText from "./HighlightedText";

const ACTS = [
  { id: 0, title: "一 · 真问题切入", sub: "知乎原题 → 知识图谱" },
  { id: 1, title: "二 · 5 步原理微课", sub: "类比 · 原理 · 案例 · 辨析 · 透镜" },
  { id: 2, title: "三 · 防换皮与量化反馈", sub: "网关拦截 + 分档对比" },
  { id: 3, title: "四 · 跨会话与 24h 演化", sub: "多画像调度 + 推题变化" },
  { id: 4, title: "五 · 首尾呼应回知乎", sub: "验证原话 → 回答草稿" },
];

const TIER_BADGE: Record<string, string> = {
  unseen: "待探索",
  guided: "已获透镜",
  independent: "独立验证",
  retained: "隔天已内化",
};

export default function JudgeTour({
  nodes,
  onLiveZhihuProbe,
  onExitToExplore,
}: {
  nodes: CatalogNodeRef[];
  onLiveZhihuProbe: (
    query: string,
    nodeId?: string,
  ) => Promise<ZhihuDiscoveryResult | undefined>;
  onExitToExplore: () => void;
}) {
  const [act, setAct] = useState(0);
  const [showXray, setShowXray] = useState(true);
  const [liveResult, setLiveResult] = useState<ZhihuDiscoveryResult | null>(
    null,
  );
  const [probing, setProbing] = useState(false);

  // Act 2 interactive 5-step state
  const [hookPick, setHookPick] = useState<"A" | "B" | null>(null);
  const [cardStep, setCardStep] = useState(0);
  const [checkPicks, setCheckPicks] = useState<Record<string, "A" | "B">>({});

  // Act 3 interactive state
  const [reskinView, setReskinView] = useState<"vetoed" | "approved">("vetoed");
  const [selectedStance, setSelectedStance] = useState(
    JUDGE_LEV_GRADING_PRESETS.strong.stance,
  );
  const [prose, setProse] = useState(JUDGE_LEV_GRADING_PRESETS.weak.prose);
  const [graded, setGraded] = useState(() =>
    runJudgeLeverageCheck(JUDGE_LEV_GRADING_PRESETS.weak.prose),
  );

  // Act 4 multi-profile state
  const [profile, setProfile] = useState<JudgeProfileKey>("intermediate");
  const profileView = useMemo(
    () => buildJudgeProfileProgress(nodes, profile),
    [nodes, profile],
  );

  // Act 5 draft state
  const [copied, setCopied] = useState(false);
  const echoDraft = useMemo(
    () =>
      buildZhihuDraft({
        questionTitle: JUDGE_LEV_ORIGIN.title,
        stance: selectedStance,
        checkpoints: JUDGE_LEV_STORY.lens.checkpoints.slice(0, 2),
        reasoning: graded.eligible
          ? prose
          : JUDGE_LEV_GRADING_PRESETS.strong.prose,
      }),
    [selectedStance, prose, graded.eligible],
  );

  async function runProbe() {
    setProbing(true);
    try {
      const res = await onLiveZhihuProbe("杠杆 ETF 亏损", "FIN-LEVERAGE");
      if (res) setLiveResult(res);
    } finally {
      setProbing(false);
    }
  }

  function applyPreset(kind: "weak" | "partial" | "strong") {
    const p = JUDGE_LEV_GRADING_PRESETS[kind];
    setSelectedStance(p.stance);
    setProse(p.prose);
    setGraded(runJudgeLeverageCheck(p.prose));
  }

  return (
    <section className="judge-tour">
      <div className="judge-banner" role="region" aria-label="评委导览沙盒说明">
        <div>
          <span className="eyebrow">🎯 评委 3 分钟专门通道 · 独立演示沙盒</span>
          <h1>亲手验证 Become 的六大闭环与底层机制</h1>
          <p className="subtle">
            本沙盒完全隔离本地真实数据库（零写入），3 分钟即可直观看清权威源冻结、防换皮网关、分档量化引证与跨会话确定性调度。
          </p>
        </div>
        <div className="judge-banner-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => setShowXray((v) => !v)}
          >
            {showXray ? "收起透视镜" : "展开透视镜 🔍"}
          </button>
          <button
            type="button"
            className="text-button"
            onClick={onExitToExplore}
          >
            返回真实体验 →
          </button>
        </div>
      </div>

      <div className="judge-act-nav" role="tablist" aria-label="评委导览五幕">
        {ACTS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={act === item.id}
            className={"judge-act-btn " + (act === item.id ? "active" : "")}
            onClick={() => setAct(item.id)}
          >
            <strong>{item.title}</strong>
            <span>{item.sub}</span>
          </button>
        ))}
      </div>

      <div className={"judge-layout " + (showXray ? "with-xray" : "")}>
        <div className="judge-main">
          {act === 0 && (
            <div className="panel">
              <h2>去术语、抓真实痛点：从 L1 杠杆震荡困惑切入</h2>
              <div className="echo-question-card">
                <div>
                  <span className="stage-pill level-1">L1 · 新手破冰</span>{" "}
                  <span className="kw-pill">知乎实测原题</span>
                  <p className="question">{JUDGE_LEV_ORIGIN.title}</p>
                </div>
                <a
                  className="secondary-link"
                  href={JUDGE_LEV_ORIGIN.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看知乎原帖 ↗
                </a>
              </div>
              <p className="prose">
                <HighlightedText text="不让新手一上来就啃枯燥财报术语：首页先用【2 倍杠杆产品（如两倍做多海力士 7709）跌 10% 再涨 10% 怎么还亏钱】抓住真实好奇心，0ms 打开直觉破冰，再按 L1→L4 逐阶进阶。" />
              </p>
              <div className="judge-probe-row">
                <button
                  type="button"
                  className="secondary"
                  disabled={probing}
                  onClick={() => void runProbe()}
                >
                  {probing ? "调用官方 Zhihu CLI…" : "实测一次官方知乎问题发现 ↗"}
                </button>
                <button type="button" onClick={() => setAct(1)}>
                  进入幕二：5 步原理微课 →
                </button>
              </div>
              {liveResult && (
                <div className="probe-result">
                  <p className="subtle">{liveResult.note}</p>
                  <ul>
                    {liveResult.items.slice(0, 3).map((q) => (
                      <li key={q.url}>
                        <a
                          href={q.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {q.title} ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {act === 1 && (
            <div className="panel">
              <div className="story-stepper">
                {[
                  "0. 破冰",
                  "1. 亲手算账",
                  "2. 底层原理",
                  "3. 市场解剖",
                  "4. 两轮辨析",
                  "5. 思维透镜",
                ].map((label, i) => (
                  <button
                    key={label}
                    type="button"
                    className={"step-pill " + (cardStep === i ? "active" : "")}
                    onClick={() => setCardStep(i)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {cardStep === 0 && (
                <div className="story-stage">
                  <p className="prose hook-scenario">{JUDGE_LEV_HOOK.scenario}</p>
                  <h2>{JUDGE_LEV_HOOK.prompt}</h2>
                  <div className="binary-options">
                    <button
                      type="button"
                      className={
                        "binary-option " +
                        (hookPick === "A" ? "chosen-good" : "")
                      }
                      onClick={() => {
                        setHookPick("A");
                        setCardStep(1);
                      }}
                    >
                      <strong>A</strong>
                      <span>{JUDGE_LEV_HOOK.optionA}</span>
                    </button>
                    <button
                      type="button"
                      className={
                        "binary-option " +
                        (hookPick === "B" ? "chosen-good" : "")
                      }
                      onClick={() => {
                        setHookPick("B");
                        setCardStep(1);
                      }}
                    >
                      <strong>B</strong>
                      <span>{JUDGE_LEV_HOOK.optionB}</span>
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 1 && (
                <div className="story-stage">
                  <h2>{JUDGE_LEV_STORY.analogyTitle}</h2>
                  <p className="prose story-body">
                    <HighlightedText text={JUDGE_LEV_STORY.analogyBody} />
                  </p>
                  {JUDGE_LEV_STORY.analogyHighlights && (
                    <div className="metric-strip">
                      {JUDGE_LEV_STORY.analogyHighlights.map((m, i) => (
                        <div className={"metric-card tone-" + m.tone} key={i}>
                          <span className="metric-label">{m.label}</span>
                          <strong className="metric-value">{m.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(2)}>
                      看底层原理 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 2 && (
                <div className="story-stage">
                  <h2>{JUDGE_LEV_STORY.mechanismTitle}</h2>
                  <p className="prose">{JUDGE_LEV_STORY.mechanismSummary}</p>
                  {JUDGE_LEV_STORY.mechanismPoints && (
                    <ol className="mechanism-points">
                      {JUDGE_LEV_STORY.mechanismPoints.map((pt, i) => (
                        <li key={i}>
                          <HighlightedText text={pt} />
                        </li>
                      ))}
                    </ol>
                  )}
                  <div className="material-table contrast-table">
                    <table>
                      <thead>
                        <tr>
                          <th>维度</th>
                          <th>表面直觉</th>
                          <th>底层机制</th>
                        </tr>
                      </thead>
                      <tbody>
                        {JUDGE_LEV_STORY.contrastRows.map((r, idx) => (
                          <tr key={idx}>
                            <th>{r.label}</th>
                            <td className="cell-surface">
                              <HighlightedText text={r.surface} />
                            </td>
                            <td className="cell-reality">
                              <HighlightedText text={r.reality} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="key-rule-box">
                    <p>
                      <HighlightedText text={JUDGE_LEV_STORY.keyRule} />
                    </p>
                  </div>
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(3)}>
                      看 3 步真实市场解剖 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 3 && JUDGE_LEV_STORY.caseWalkthrough && (
                <div className="story-stage">
                  <h2>{JUDGE_LEV_STORY.caseWalkthrough.title}</h2>
                  <p className="prose">
                    {JUDGE_LEV_STORY.caseWalkthrough.context}
                  </p>
                  <div className="case-flow">
                    {JUDGE_LEV_STORY.caseWalkthrough.steps.map((st, idx) => (
                      <div className="case-step-card" key={idx}>
                        <span className="kw-pill">{st.tag}</span>
                        <h3>{st.headline}</h3>
                        <p>
                          <HighlightedText text={st.detail} />
                        </p>
                      </div>
                    ))}
                  </div>
                  <div className="key-rule-box">
                    <p>
                      <HighlightedText
                        text={JUDGE_LEV_STORY.caseWalkthrough.verdict}
                      />
                    </p>
                  </div>
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(4)}>
                      做两轮照妖镜辨析 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 4 && (
                <div className="story-stage">
                  <h2>两轮递进式辨析</h2>
                  {JUDGE_LEV_STORY.checks.map((chk, idx) => {
                    const picked = checkPicks[chk.id];
                    const hit = picked === chk.recommended;
                    return (
                      <div className="binary-check-card" key={chk.id}>
                        <p className="prose">
                          <span className="kw-pill">辨析 {idx + 1}</span>{" "}
                          <HighlightedText text={chk.scenario} />
                        </p>
                        <p className="question">{chk.prompt}</p>
                        <div className="binary-options">
                          <button
                            type="button"
                            className={
                              "binary-option " +
                              (picked === "A"
                                ? chk.recommended === "A"
                                  ? "chosen-good"
                                  : "chosen-warn"
                                : "")
                            }
                            onClick={() =>
                              setCheckPicks((p) => ({ ...p, [chk.id]: "A" }))
                            }
                          >
                            <strong>A</strong>
                            <span>
                              <HighlightedText text={chk.optionA} />
                            </span>
                          </button>
                          <button
                            type="button"
                            className={
                              "binary-option " +
                              (picked === "B"
                                ? chk.recommended === "B"
                                  ? "chosen-good"
                                  : "chosen-warn"
                                : "")
                            }
                            onClick={() =>
                              setCheckPicks((p) => ({ ...p, [chk.id]: "B" }))
                            }
                          >
                            <strong>B</strong>
                            <span>
                              <HighlightedText text={chk.optionB} />
                            </span>
                          </button>
                        </div>
                        {picked && (
                          <div
                            className={
                              "practice-signal " + (hit ? "ready" : "developing")
                            }
                          >
                            <span className="signal-icon">
                              {hit ? "✓" : "↗"}
                            </span>
                            <div>
                              <h3>{hit ? "判断准确" : "换个角度看"}</h3>
                              <p>
                                <HighlightedText
                                  text={
                                    picked === "A"
                                      ? chk.feedbackA
                                      : chk.feedbackB
                                  }
                                />
                              </p>
                              <p className="takeaway-line">
                                <HighlightedText text={chk.takeaway} />
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(5)}>
                      收下思维透镜卡 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 5 && (
                <div className="story-stage">
                  <article className="lens-card featured-lens">
                    <div className="row">
                      <h2>{JUDGE_LEV_STORY.lens.title}</h2>
                      <span className="pill status-pill">收入成长卡册</span>
                    </div>
                    <p className="lens-principle">
                      <HighlightedText text={JUDGE_LEV_STORY.lens.corePrinciple} />
                    </p>
                    <div className="lens-compare">
                      <div className="compare-trap">
                        <span className="compare-label trap">易踩的坑</span>
                        <p>
                          <HighlightedText text={JUDGE_LEV_STORY.lens.trap} />
                        </p>
                      </div>
                      <div className="compare-truth">
                        <span className="compare-label truth">底层真相</span>
                        <p>
                          <HighlightedText text={JUDGE_LEV_STORY.lens.truth} />
                        </p>
                      </div>
                    </div>
                    <ul className="lens-checks">
                      {JUDGE_LEV_STORY.lens.checkpoints.map((cp, i) => (
                        <li key={i}>
                          <HighlightedText text={cp} />
                        </li>
                      ))}
                    </ul>
                  </article>
                  <div className="actions">
                    <button type="button" onClick={() => setAct(2)}>
                      进入幕三：防换皮与量化反馈 →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {act === 2 && (
            <div className="panel">
              <h2>1) 双层防换皮网关对照</h2>
              <div className="stance-grid">
                <button
                  type="button"
                  className={
                    "stance-pill " + (reskinView === "vetoed" ? "selected" : "")
                  }
                  onClick={() => setReskinView("vetoed")}
                >
                  ❌ 被拦截的伪迁移（换皮算术题）
                </button>
                <button
                  type="button"
                  className={
                    "stance-pill " +
                    (reskinView === "approved" ? "selected" : "")
                  }
                  onClick={() => setReskinView("approved")}
                >
                  ✅ 通过审计的真实社区排雷
                </button>
              </div>

              {reskinView === "vetoed" ? (
                <div className="veto-box">
                  <strong>{JUDGE_LEV_ANTI_RESKIN.vetoedCandidate.title}</strong>
                  <p className="prose">
                    {JUDGE_LEV_ANTI_RESKIN.vetoedCandidate.prompt}
                  </p>
                  <ul>
                    {JUDGE_LEV_ANTI_RESKIN.vetoedCandidate.vetoReasons.map(
                      (r, i) => (
                        <li key={i}>{r}</li>
                      ),
                    )}
                  </ul>
                </div>
              ) : (
                <div className="approved-box">
                  <strong>
                    {JUDGE_LEV_ANTI_RESKIN.approvedTransfer.title}
                  </strong>
                  <p className="prose">
                    {JUDGE_LEV_ANTI_RESKIN.approvedTransfer.material}
                  </p>
                </div>
              )}

              <h2 className="subhead-gap">
                2) 亲手试：3 档量化评分与对错差异对照
              </h2>
              <div className="judge-probe-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("weak")}
                >
                  {JUDGE_LEV_GRADING_PRESETS.weak.label}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("partial")}
                >
                  {JUDGE_LEV_GRADING_PRESETS.partial.label}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("strong")}
                >
                  {JUDGE_LEV_GRADING_PRESETS.strong.label}
                </button>
              </div>

              <label>
                你的 2~3 句原话理由（可直接修改，实时看档位与对错分栏变化）
                <textarea
                  rows={3}
                  value={prose}
                  onChange={(e) => {
                    setProse(e.target.value);
                    setGraded(runJudgeLeverageCheck(e.target.value));
                  }}
                />
              </label>

              <AssessmentResult
                quantized={graded.quantized}
                eligible={graded.eligible}
              />

              <div className="actions">
                <button type="button" onClick={() => setAct(3)}>
                  进入幕四：切换 L1→L4 阶梯与 24h 演化 →
                </button>
              </div>
            </div>
          )}

          {act === 3 && (
            <div className="panel">
              <h2>一键切换画像，观察 L1→L4 确定性调度与推题变化</h2>
              <div className="stance-grid profile-switcher">
                {(
                  [
                    ["novice", "🌱 L1 新手（0 节点）"],
                    ["intermediate", "🧭 L1–L3 已通关 → 冲 L4"],
                    ["due24h_pass", "⏱️ 24h 回访通过"],
                    ["due24h_fail", "🔁 24h 回访波动"],
                  ] as [JudgeProfileKey, string][]
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={
                      "stance-pill " + (profile === key ? "selected" : "")
                    }
                    onClick={() => setProfile(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <p className="prose profile-caption">
                {profileView.profileCaption}
              </p>

              <div className="node-chain">
                {profileView.summary.nodes.map((node, idx) => (
                  <div
                    key={node.id}
                    className={
                      "node-step " +
                      node.status +
                      (node.needsConsolidation ? " consolidate" : "")
                    }
                  >
                    <div className="node-step-head">
                      <span className={"stage-pill level-" + (node.level ?? 2)}>
                        {node.stageLabel || `L${idx + 1}`}
                      </span>
                      <span className="pill node-badge">
                        {node.needsConsolidation
                          ? "待巩固"
                          : TIER_BADGE[node.status]}
                      </span>
                    </div>
                    <strong>{node.name}</strong>
                  </div>
                ))}
              </div>

              {profileView.summary.nextAction && (
                <div className="next-action-banner compact-banner">
                  <div>
                    <span className="eyebrow">确定性调度动作</span>
                    <h3>{profileView.summary.nextAction.headline}</h3>
                    <p className="subtle">
                      {profileView.summary.nextAction.reason}
                    </p>
                  </div>
                </div>
              )}

              <div className="matched-questions-box">
                <span className="eyebrow">当前能力画像匹配的知乎原题</span>
                {profileView.matchedQuestions.map((q) => (
                  <div className="echo-question-card" key={q.url}>
                    <p className="question">{q.title}</p>
                    <a
                      className="secondary-link"
                      href={q.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      打开原题 ↗
                    </a>
                  </div>
                ))}
              </div>

              <div className="actions">
                <button type="button" onClick={() => setAct(4)}>
                  进入幕五：回流知乎贡献 →
                </button>
              </div>
            </div>
          )}

          {act === 4 && (
            <div className="panel">
              <h2>首尾呼应：带着验证过的判断回到知乎</h2>
              <div className="echo-question-card">
                <p className="question">{JUDGE_LEV_ORIGIN.title}</p>
                <a
                  className="secondary-link"
                  href={JUDGE_LEV_ORIGIN.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  去起点原帖 ↗
                </a>
              </div>
              <div className="echo-question-card">
                <p className="question">{JUDGE_LEV_TARGET.title}</p>
                <a
                  className="secondary-link"
                  href={JUDGE_LEV_TARGET.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  去新匹配原帖 ↗
                </a>
              </div>
              <label>
                个人知乎回答草稿
                <textarea rows={6} readOnly value={echoDraft} />
              </label>
              <div className="echo-actions">
                <button
                  type="button"
                  className="secondary"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(echoDraft);
                      setCopied(true);
                    } catch {
                      alert("请手动选中复制。");
                    }
                  }}
                >
                  {copied ? "✓ 已复制草稿" : "复制草稿"}
                </button>
                <button type="button" onClick={onExitToExplore}>
                  退出沙盒，开始真实体验 →
                </button>
              </div>
            </div>
          )}
        </div>

        {showXray && (
          <aside className="xray-panel" aria-label="系统机制透视镜">
            <span className="eyebrow">🔍 系统机制透视镜</span>
            <h3>非 Prompt 工程保障</h3>

            <div className="xray-card">
              <strong>1. 权威源原文冻结</strong>
              {JUDGE_LEV_XRAY_SOURCES.map((s) => (
                <div className="xray-source-block" key={s.url}>
                  <p>
                    {s.issuer} · {s.title}
                  </p>
                  <ul className="xray-list">
                    {s.passageHashes.map((h) => (
                      <li key={h}>
                        <code>{h}</code>
                      </li>
                    ))}
                  </ul>
                  <p>{s.whyLocalCanonical}</p>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">
                    核验官方原文 ↗
                  </a>
                </div>
              ))}
            </div>

            <div className="xray-card">
              <strong>2. 事务与防放水边界</strong>
              <ul className="xray-list">
                <li>SQLite <code>BEGIN IMMEDIATE</code> 原子事务 + 幂等哈希</li>
                <li>生成租约防并发覆盖，原始作答与任务快照不可篡改</li>
                <li>评估器严格校验用户自写原话子串，并由程序派生分档</li>
              </ul>
            </div>

            <div className="xray-card">
              <strong>3. 数据隔离与诚实底线</strong>
              <ul className="xray-list">
                <li>评委沙盒只读隔离，零写入 <code>.data/become.sqlite</code></li>
                <li>真实模式强制实际 24h 间隔，不虚构人类留存或自动发帖</li>
              </ul>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}

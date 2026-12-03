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
import { getNodeDebateHook } from "../../src/domain/debate-hooks";
import type { CatalogNodeRef } from "../../src/domain/learner-model";
import type { ZhihuDiscoveryResult } from "../../src/server/zhihu/questions";
import AssessmentResult from "./AssessmentResult";
import { LeveragePathExplorer } from "./ConceptExplorer";
import HighlightedText from "./HighlightedText";

const ACTS = [
  { id: 0, title: "一 · 现象切入", sub: "知乎原题 → 机制主题" },
  { id: 1, title: "二 · 机制推演", sub: "交互模拟 · 机制 · 案例 · 小测辨析 · 本课结论卡" },
  { id: 2, title: "三 · 新题检验与评分", sub: "防换皮审计 + 反极性量化对照" },
  { id: 3, title: "四 · 等级与 24h 回访", sub: "Lv.1→Lv.4 状态 + 24h 调度" },
  { id: 4, title: "五 · 回到原问题", sub: "验证判断 → 回答草稿" },
];

const TIER_BADGE: Record<string, string> = {
  unseen: "未开始",
  guided: "已学机制",
  recognized: "已辨识",
  independent: "已通过检验",
  retained: "隔日已稳固",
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

  // Act 5 draft state: NEVER silently swap failing user prose with a pre-written winning sample
  const levDebateHook = getNodeDebateHook("FIN-LEVERAGE");
  const [copied, setCopied] = useState(false);
  const echoDraft = useMemo(
    () =>
      buildZhihuDraft({
        questionTitle: JUDGE_LEV_ORIGIN.title,
        popularClaim: levDebateHook?.popularClaim,
        hiddenPremise: graded.eligible ? levDebateHook?.hiddenPremise : null,
        stance: selectedStance,
        checkpoints: graded.eligible
          ? JUDGE_LEV_STORY.lens.checkpoints.slice(0, 2)
          : [],
        reasoning: prose.trim() || "（尚未填写个人论证）",
      }),
    [selectedStance, prose, graded.eligible, levDebateHook],
  );
  const sampleFormatDraft = useMemo(
    () =>
      buildZhihuDraft({
        questionTitle: JUDGE_LEV_ORIGIN.title,
        popularClaim: levDebateHook?.popularClaim,
        hiddenPremise: levDebateHook?.hiddenPremise,
        stance: JUDGE_LEV_GRADING_PRESETS.strong.stance,
        checkpoints: JUDGE_LEV_STORY.lens.checkpoints.slice(0, 2),
        reasoning: JUDGE_LEV_GRADING_PRESETS.strong.prose,
      }),
    [levDebateHook],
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

  function applyPreset(kind: "inverted" | "weak" | "partial" | "strong") {
    const p = JUDGE_LEV_GRADING_PRESETS[kind];
    setSelectedStance(p.stance);
    setProse(p.prose);
    setGraded(runJudgeLeverageCheck(p.prose));
  }

  return (
    <section className="judge-tour">
      <div className="judge-banner" role="region" aria-label="评委导览沙盒说明">
        <div>
          <span className="eyebrow">评委 3 分钟专门通道 · 独立演示沙盒</span>
          <h1>验证 Become 的学习闭环与系统边界</h1>
          <p className="subtle">
            本沙盒完全隔离本地数据库（零写入），3 分钟内可逐项检验一手信源冻结、交互推演、防换皮审计、分档评估与跨会话调度。
          </p>
        </div>
        <div className="judge-banner-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => setShowXray((v) => !v)}
          >
            {showXray ? "收起透视镜" : "展开透视镜"}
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
              <h2>从具体市场现象切入：单日两倍杠杆的路径损耗</h2>
              <div className="echo-question-card">
                <div>
                  <span className="stage-pill level-1">Lv.1 · 直觉反差</span>{" "}
                  <span className="kw-pill">知乎原题</span>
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
                <HighlightedText text="不从抽象定义讲起：首页先用【两倍做多海力士（7709）这类 2 倍杠杆产品】在震荡中的直觉反差切入，零等待展开直觉起步、自定义数字推演与课中反例追问，再按 Lv.1→Lv.4 逐阶深入。" />
              </p>
              {levDebateHook && (
                <div className="debate-premise-card">
                  <span className="eyebrow">Become × 知乎核心张力 · 常见说法拆解（编辑归纳）</span>
                  <p className="debate-claim-line">
                    <strong>常见流行说法：</strong>
                    {levDebateHook.popularClaim}
                  </p>
                  <p className="debate-premise-line">
                    <strong>它悄悄省略的前提：</strong>
                    <HighlightedText text={levDebateHook.hiddenPremise} />
                  </p>
                </div>
              )}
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
                  进入幕二：交互推演与机制 →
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
                  "0. 直觉起步",
                  "1. 现象模拟",
                  "2. 核心机制",
                  "3. 案例解剖",
                  "4. 小测辨析",
                  "5. 本课结论卡",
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
                  <LeveragePathExplorer />
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(2)}>
                      看核心机制 →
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
                      做两轮情境辨析 →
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
                      收下本课结论卡 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 5 && (
                <div className="story-stage">
                  <article className="lens-card featured-lens">
                    <div className="row">
                      <h2>{JUDGE_LEV_STORY.lens.title}</h2>
                      <span className="pill status-pill">记入成长档案</span>
                    </div>
                    <p className="lens-principle">
                      <HighlightedText text={JUDGE_LEV_STORY.lens.corePrinciple} />
                    </p>
                    <div className="lens-compare">
                      <div className="compare-trap">
                        <span className="compare-label trap">常见误判</span>
                        <p>
                          <HighlightedText text={JUDGE_LEV_STORY.lens.trap} />
                        </p>
                      </div>
                      <div className="compare-truth">
                        <span className="compare-label truth">实际机制</span>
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
                  被拦截：换皮算术题
                </button>
                <button
                  type="button"
                  className={
                    "stance-pill " +
                    (reskinView === "approved" ? "selected" : "")
                  }
                  onClick={() => setReskinView("approved")}
                >
                  通过审计：社区论证拆解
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
                2) 亲手试：反极性拦截 + 4 档量化评分与对错差异对照
              </h2>
              <p className="subtle">
                注：导览沙盒采用本地规则核验（含反极性拦截）以便零密钥演示；正式学习页由后端模型结合原句精确引用与确定性规则共同核查。
              </p>
              <div className="judge-probe-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("inverted")}
                >
                  {JUDGE_LEV_GRADING_PRESETS.inverted.label}
                </button>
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
                  进入幕四：切换 Lv.1→Lv.4 阶梯与 24h 演化 →
                </button>
              </div>
            </div>
          )}

          {act === 3 && (
            <div className="panel">
              <h2>切换学习者画像，观察跨会话确定性调度变化</h2>
              <div className="stance-grid profile-switcher">
                {(
                  [
                    ["novice", "01 初始画像（0 节点）"],
                    ["intermediate", "02 进阶画像（已完成前序）"],
                    ["due24h_pass", "03 24h 回访通过"],
                    ["due24h_fail", "04 24h 回访波动"],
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
                        {`Lv.${node.level ?? idx + 1}`}
                      </span>
                      <span className="pill node-badge">
                        {node.needsConsolidation
                          ? "需巩固"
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
              {!graded.eligible && (
                <div className="sandbox-unverified-gate" role="status">
                  <strong>你在幕三提交的作答尚未通过核验（当前 {graded.quantized.score}%）</strong>
                  <p>
                    系统不会用范文替换你的原话。请返回幕三修正论证后再生成可发布的个人回答草稿。
                  </p>
                  <button
                    type="button"
                    className="secondary"
                    onClick={() => setAct(2)}
                  >
                    ← 返回幕三修正我的论证
                  </button>
                </div>
              )}
              <label>
                {graded.eligible
                  ? "个人知乎回答草稿（基于你已通过核验的原话生成）"
                  : "你当前的未通过原话草稿（未替换范文）"}
                <textarea rows={5} readOnly value={echoDraft} />
              </label>
              {!graded.eligible && (
                <details className="sandbox-sample-disclosure">
                  <summary>仅预览通过核验后的范例草稿格式（非你的作答）</summary>
                  <textarea rows={5} readOnly value={sampleFormatDraft} />
                </details>
              )}
              <div className="echo-actions">
                <button
                  type="button"
                  className="secondary"
                  disabled={!graded.eligible}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(echoDraft);
                      setCopied(true);
                    } catch {
                      alert("请手动选中复制。");
                    }
                  }}
                >
                  {!graded.eligible
                    ? "通过幕三核验后可复制"
                    : copied
                      ? "✓ 已复制草稿"
                      : "复制草稿"}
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
            <span className="eyebrow">系统机制透视镜</span>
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

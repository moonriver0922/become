"use client";
import { useMemo, useState } from "react";
import {
  buildJudgeProfileProgress,
  JUDGE_ANTI_RESKIN,
  JUDGE_GRADING_PRESETS,
  JUDGE_HOOK,
  JUDGE_ORIGIN_QUESTION,
  JUDGE_STORY,
  JUDGE_TARGET_QUESTION,
  JUDGE_XRAY_SOURCES,
  runJudgeQuoteCheck,
  type JudgeProfileKey,
} from "../../src/domain/judge-sandbox";
import { buildZhihuDraft } from "../../src/domain/general";
import type { CatalogNodeRef } from "../../src/domain/learner-model";
import type { ZhihuDiscoveryResult } from "../../src/server/zhihu/questions";

const ACTS = [
  { id: 0, title: "一 · 知乎真问题切入", sub: "真实社区议题 → 知识图谱" },
  { id: 1, title: "二 · 剥洋葱原理微课", sub: "0 打字负担学透底层机制" },
  { id: 2, title: "三 · 防换皮与引证评估", sub: "程序网关 + 原文子串校验" },
  { id: 3, title: "四 · 跨会话与 24h 演化", sub: "多画像调度 + 差异化推题" },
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

  // Act 2 interactive state
  const [hookPick, setHookPick] = useState<"A" | "B" | null>(null);
  const [cardStep, setCardStep] = useState(0);
  const [checkPick, setCheckPick] = useState<"A" | "B" | null>(null);

  // Act 3 interactive state
  const [reskinView, setReskinView] = useState<"vetoed" | "approved">("vetoed");
  const [selectedStance, setSelectedStance] = useState(
    JUDGE_GRADING_PRESETS.strong.stance,
  );
  const [prose, setProse] = useState(JUDGE_GRADING_PRESETS.weak.prose);
  const [graded, setGraded] = useState(() =>
    runJudgeQuoteCheck(JUDGE_GRADING_PRESETS.weak.prose),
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
        questionTitle: JUDGE_ORIGIN_QUESTION.title,
        stance: selectedStance,
        checkpoints: JUDGE_STORY.lens.checkpoints.slice(0, 2),
        reasoning: graded.eligible ? prose : JUDGE_GRADING_PRESETS.strong.prose,
      }),
    [selectedStance, prose, graded.eligible],
  );

  async function runProbe() {
    setProbing(true);
    try {
      const res = await onLiveZhihuProbe("净利润 现金流", "FIN-PROFIT");
      if (res) setLiveResult(res);
    } finally {
      setProbing(false);
    }
  }

  function applyPreset(kind: "weak" | "strong") {
    const p = JUDGE_GRADING_PRESETS[kind];
    setSelectedStance(p.stance);
    setProse(p.prose);
    setGraded(runJudgeQuoteCheck(p.prose));
  }

  return (
    <section className="judge-tour">
      <div className="judge-banner" role="region" aria-label="评委导览沙盒说明">
        <div>
          <span className="eyebrow">🎯 评委 3 分钟全链路专门通道 · 独立演示沙盒</span>
          <h1>看穿 Become 的六大闭环与底层硬核机制</h1>
          <p className="subtle">
            正常用户按天渐进积累；本通道完全隔离本地真实数据库（零写入、零污染），让你在 3 分钟内亲手验证：
            <strong>这不是 Prompt 包装，而是由权威源冻结、防换皮网关、原文引证与确定性状态机驱动的长期学习系统。</strong>
          </p>
        </div>
        <div className="judge-banner-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => setShowXray((v) => !v)}
          >
            {showXray ? "收起机制透视镜" : "展开机制透视镜 🔍"}
          </button>
          <button type="button" className="text-button" onClick={onExitToExplore}>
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
              <span className="eyebrow">幕一 · 从鲜活知乎真实争议切入，告别教材目录</span>
              <h2>真实社区困惑如何锚定到稳定知识图谱？</h2>
              <div className="echo-question-card">
                <div>
                  <span className="caption">官方 zhihu-cli 实测核验的真实提问</span>
                  <p className="question">{JUDGE_ORIGIN_QUESTION.title}</p>
                  <p className="caption">{JUDGE_ORIGIN_QUESTION.reason}</p>
                </div>
                <a
                  className="secondary-link"
                  href={JUDGE_ORIGIN_QUESTION.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看知乎原帖 ↗
                </a>
              </div>
              <p className="prose">
                普通用户下班后不想看到“第 2 章：财务报表基础”，但会对“为什么公司账面净赚几个亿却没现金？”天然产生好奇。
                点击卡片后，系统将其映射到有向无环知识图谱（DAG）节点「企业盈利与现金」，并诚实标注前置基础节点「股票与每股价格」。
              </p>
              <div className="judge-probe-row">
                <button
                  type="button"
                  className="secondary"
                  disabled={probing}
                  onClick={() => void runProbe()}
                >
                  {probing
                    ? "正在调用官方 Zhihu CLI…"
                    : "实时测试一次官方知乎问题发现 ↗"}
                </button>
                <button type="button" onClick={() => setAct(1)}>
                  进入幕二：体验 0 打字剥洋葱微课 →
                </button>
              </div>
              {liveResult && (
                <div className="probe-result">
                  <span className="caption">
                    返回模式：{liveResult.mode === "live_api" ? "知乎开放平台实时接口" : "已核验本地种子库"} · {liveResult.note}
                  </span>
                  <ul>
                    {liveResult.items.slice(0, 3).map((q) => (
                      <li key={q.url}>
                        <a href={q.url} target="_blank" rel="noopener noreferrer">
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
              <span className="eyebrow">幕二 · 低摩擦「剥洋葱式交互微课」（亲手点 3 下）</span>
              <div className="story-stepper">
                {["0. 直觉破冰", "1. 两本账拆解", "2. 照妖镜辨析", "3. 思维透镜卡"].map(
                  (label, i) => (
                    <button
                      key={label}
                      type="button"
                      className={"step-pill " + (cardStep === i ? "active" : "")}
                      onClick={() => setCardStep(i)}
                    >
                      {label}
                    </button>
                  ),
                )}
              </div>

              {cardStep === 0 && (
                <div className="story-stage">
                  <p className="prose hook-scenario">{JUDGE_HOOK.scenario}</p>
                  <h2>{JUDGE_HOOK.prompt}</h2>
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
                      <span>{JUDGE_HOOK.optionA}</span>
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
                      <span>{JUDGE_HOOK.optionB}</span>
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 1 && (
                <div className="story-stage">
                  <h2>{JUDGE_STORY.analogyTitle}</h2>
                  <p className="prose">{JUDGE_STORY.analogyBody}</p>
                  <div className="material-table contrast-table">
                    <table>
                      <thead>
                        <tr>
                          <th>维度</th>
                          <th>常见直觉 / 表象</th>
                          <th>底层真实机制</th>
                        </tr>
                      </thead>
                      <tbody>
                        {JUDGE_STORY.contrastRows.map((r, idx) => (
                          <tr key={idx}>
                            <th>{r.label}</th>
                            <td>{r.surface}</td>
                            <td>{r.reality}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="key-rule-box">
                    <span className="eyebrow">一句话底层定律</span>
                    <p>{JUDGE_STORY.keyRule}</p>
                  </div>
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(2)}>
                      继续：1 秒照妖镜辨析 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 2 && (
                <div className="story-stage">
                  <p className="prose">{JUDGE_STORY.checks[0].scenario}</p>
                  <h2>{JUDGE_STORY.checks[0].prompt}</h2>
                  <div className="binary-options">
                    <button
                      type="button"
                      className={
                        "binary-option " +
                        (checkPick === "A" ? "chosen-warn" : "")
                      }
                      onClick={() => setCheckPick("A")}
                    >
                      <strong>A</strong>
                      <span>{JUDGE_STORY.checks[0].optionA}</span>
                    </button>
                    <button
                      type="button"
                      className={
                        "binary-option " +
                        (checkPick === "B" ? "chosen-good" : "")
                      }
                      onClick={() => setCheckPick("B")}
                    >
                      <strong>B</strong>
                      <span>{JUDGE_STORY.checks[0].optionB}</span>
                    </button>
                  </div>
                  {checkPick && (
                    <div
                      className={
                        "practice-signal " +
                        (checkPick === "B" ? "ready" : "developing")
                      }
                    >
                      <span className="signal-icon">
                        {checkPick === "B" ? "✓" : "↗"}
                      </span>
                      <div>
                        <h3>
                          {checkPick === "B"
                            ? "抓住关键分水岭了！（0 等待即时反馈）"
                            : "这个直觉很常见，立刻点破盲区："}
                        </h3>
                        <p>
                          {checkPick === "A"
                            ? JUDGE_STORY.checks[0].feedbackA
                            : JUDGE_STORY.checks[0].feedbackB}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="actions">
                    <button type="button" onClick={() => setCardStep(3)}>
                      查看沉淀的「思维透镜卡」 →
                    </button>
                  </div>
                </div>
              )}

              {cardStep === 3 && (
                <div className="story-stage">
                  <article className="lens-card featured-lens">
                    <div className="row">
                      <h2>{JUDGE_STORY.lens.title}</h2>
                      <span className="pill status-pill">自动收纳进成长卡册</span>
                    </div>
                    <p className="lens-principle">
                      {JUDGE_STORY.lens.corePrinciple}
                    </p>
                    <ul className="lens-checks">
                      {JUDGE_STORY.lens.checkpoints.map((cp, i) => (
                        <li key={i}>{cp}</li>
                      ))}
                    </ul>
                  </article>
                  <div className="actions">
                    <button type="button" onClick={() => setAct(2)}>
                      进入幕三：验证防换皮与原文引证评估 →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {act === 2 && (
            <div className="panel">
              <span className="eyebrow">幕三 · 为什么这不是“随便聊两句就夸你学会了”</span>
              <h2>1) 双层防换皮网关对照</h2>
              <div className="stance-grid">
                <button
                  type="button"
                  className={
                    "stance-pill " + (reskinView === "vetoed" ? "selected" : "")
                  }
                  onClick={() => setReskinView("vetoed")}
                >
                  ❌ 被拦截的伪迁移（换皮题）
                </button>
                <button
                  type="button"
                  className={
                    "stance-pill " +
                    (reskinView === "approved" ? "selected" : "")
                  }
                  onClick={() => setReskinView("approved")}
                >
                  ✅ 通过审计的真实跨场景迁移
                </button>
              </div>

              {reskinView === "vetoed" ? (
                <div className="veto-box">
                  <strong>{JUDGE_ANTI_RESKIN.vetoedCandidate.title}</strong>
                  <p className="prose">{JUDGE_ANTI_RESKIN.vetoedCandidate.prompt}</p>
                  <ul>
                    {JUDGE_ANTI_RESKIN.vetoedCandidate.vetoReasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="approved-box">
                  <strong>{JUDGE_ANTI_RESKIN.approvedTransfer.title}</strong>
                  <p className="caption">
                    迁移维度：{JUDGE_ANTI_RESKIN.approvedTransfer.changedDimensions.join(" · ")}
                  </p>
                  <p className="prose">{JUDGE_ANTI_RESKIN.approvedTransfer.material}</p>
                </div>
              )}

              <h2 className="subhead-gap">2) 亲手测试「原文逐字引证」防放水校验</h2>
              <p className="subtle">
                注意：即便选对了立场按钮，评估器也<strong>绝不把预设立场文字当成用户证据</strong>，只验证你亲手写/说的原话子串。
              </p>
              <div className="judge-probe-row">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("weak")}
                >
                  {JUDGE_GRADING_PRESETS.weak.label}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => applyPreset("strong")}
                >
                  {JUDGE_GRADING_PRESETS.strong.label}
                </button>
              </div>

              <label>
                你的 2~3 句原话理由（可直接修改并实时重测）
                <textarea
                  rows={3}
                  value={prose}
                  onChange={(e) => {
                    setProse(e.target.value);
                    setGraded(runJudgeQuoteCheck(e.target.value));
                  }}
                />
              </label>

              <div
                className={
                  "practice-signal " + (graded.eligible ? "ready" : "rethink")
                }
              >
                <span className="signal-icon">
                  {graded.eligible ? "✓" : "↺"}
                </span>
                <div>
                  <h3>{graded.headline}</h3>
                  <p>{graded.nextAction}</p>
                </div>
              </div>

              <div className="judge-criteria-list">
                {graded.criteria.map((c, idx) => (
                  <div className="criterion" key={idx}>
                    <strong>
                      {c.status === "met" ? "✓" : "未达标"} · {c.label}
                    </strong>
                    <p className="subtle">{c.feedback}</p>
                    {c.quote && <blockquote>原话引证：「{c.quote}」</blockquote>}
                  </div>
                ))}
              </div>

              <div className="actions">
                <button type="button" onClick={() => setAct(3)}>
                  进入幕四：切换多画像与 24h 时间状态 →
                </button>
              </div>
            </div>
          )}

          {act === 3 && (
            <div className="panel">
              <span className="eyebrow">幕四 · 确定性状态机与「时间 / 画像切换器」</span>
              <h2>一键对比：不同证据状态如何改变调度与知乎推题</h2>
              <p className="subtle">
                以下全部由生产级确定性引擎 <code>deriveLearnerProgress()</code> 实时派生（沙盒只读预览，不写入真实用户库）。
              </p>
              <div className="stance-grid profile-switcher">
                {(
                  [
                    ["novice", "🌱 新手画像（0 节点）"],
                    ["intermediate", "🧭 进阶画像（已掌握利润+EPS）"],
                    ["due24h_pass", "⏱️ 24h 回访通过 → 已内化"],
                    ["due24h_fail", "🔁 24h 回访波动 → 待巩固"],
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
                      <span className="node-index">{idx + 1}</span>
                      <span className="pill node-badge">
                        {node.needsConsolidation
                          ? "待巩固"
                          : TIER_BADGE[node.status]}
                      </span>
                    </div>
                    <strong>{node.name}</strong>
                    <span className="caption">
                      独立 {node.independentCount} · 内化 {node.retainedCount}
                    </span>
                  </div>
                ))}
              </div>

              {profileView.summary.nextAction && (
                <div className="next-action-banner compact-banner">
                  <div>
                    <span className="eyebrow">确定性调度器输出动作（非随机推荐）</span>
                    <h3>{profileView.summary.nextAction.headline}</h3>
                    <p className="subtle">
                      {profileView.summary.nextAction.reason}
                    </p>
                  </div>
                </div>
              )}

              <div className="matched-questions-box">
                <span className="eyebrow">该能力画像匹配的知乎真实问题</span>
                {profileView.matchedQuestions.map((q) => (
                  <div className="echo-question-card" key={q.url}>
                    <div>
                      <p className="question">{q.title}</p>
                      <span className="caption">{q.reason}</span>
                    </div>
                    <a
                      className="secondary-link"
                      href={q.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      打开知乎原题 ↗
                    </a>
                  </div>
                ))}
              </div>

              <div className="actions">
                <button type="button" onClick={() => setAct(4)}>
                  进入幕五：首尾呼应回流知乎 →
                </button>
              </div>
            </div>
          )}

          {act === 4 && (
            <div className="panel">
              <span className="eyebrow">幕五 · 首尾呼应：从“刷回答的人”成为“有底气的回答者”</span>
              <h2>带着验证过的判断，回到真实知乎社区</h2>
              <div className="echo-question-card">
                <div>
                  <span className="caption">起点原问题（闭环回响）</span>
                  <p className="question">{JUDGE_ORIGIN_QUESTION.title}</p>
                </div>
                <a
                  className="secondary-link"
                  href={JUDGE_ORIGIN_QUESTION.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  去知乎原帖 ↗
                </a>
              </div>
              <div className="echo-question-card">
                <div>
                  <span className="caption">新鲜匹配的同类实战问题（独立防泄题）</span>
                  <p className="question">{JUDGE_TARGET_QUESTION.title}</p>
                </div>
                <a
                  className="secondary-link"
                  href={JUDGE_TARGET_QUESTION.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  去知乎新帖 ↗
                </a>
              </div>
              <label>
                基于你的已验证原话自动整理的知乎回答草稿（绝不代编未表达观点）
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
                  {copied ? "✓ 已复制草稿" : "一键复制草稿"}
                </button>
                <button type="button" onClick={onExitToExplore}>
                  退出导览沙盒，开始真实体验 →
                </button>
              </div>
            </div>
          )}
        </div>

        {showXray && (
          <aside className="xray-panel" aria-label="系统机制透视镜">
            <span className="eyebrow">🔍 系统机制透视镜 (Architecture X-Ray)</span>
            <h3>当前步骤的底层工程保障</h3>

            <div className="xray-card">
              <strong>1. 权威源原文冻结（非幻觉生成）</strong>
              {JUDGE_XRAY_SOURCES.map((s) => (
                <div key={s.url}>
                  <p className="caption">
                    {s.issuer} · {s.title}（{s.version}）
                  </p>
                  <p className="caption">检索引擎：{s.retriever}</p>
                  <ul className="xray-list">
                    {s.passageHashes.map((h) => (
                      <li key={h}>
                        <code>{h}</code>
                      </li>
                    ))}
                  </ul>
                  <p className="caption">{s.whyLocalCanonical}</p>
                  <a
                    className="caption"
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    核验官方原文页面 ↗
                  </a>
                </div>
              ))}
            </div>

            <div className="xray-card">
              <strong>2. 事务与防篡改边界</strong>
              <ul className="xray-list">
                <li>SQLite <code>BEGIN IMMEDIATE</code> 原子事务 + 操作幂等哈希</li>
                <li>生成租约防并发覆盖，取消立即失效迟到回包</li>
                <li>原始作答与任务快照冻结，源语料更新不追溯改判历史</li>
                <li>评估器严格校验学习者自写原话子串，不采信空泛表态或预设按钮</li>
              </ul>
            </div>

            <div className="xray-card">
              <strong>3. 诚实边界与数据隔离</strong>
              <ul className="xray-list">
                <li>本评委沙盒完全只读隔离，不写入 <code>.data/become.sqlite</code></li>
                <li>真实模式强制 24 小时实际间隔，绝不用前端模拟时间冒充人类留存</li>
                <li>知乎贡献坚持自愿手动复制跳转，绝不自动发帖或虚报发布数</li>
              </ul>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}

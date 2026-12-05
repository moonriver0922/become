"use client";
import { useEffect, useRef, useState } from "react";
import {
  detectProfitIntuitionPosture,
  formatSignedWan,
  profitSandboxNudge,
  profitSandboxSummary,
  simulateProfitSandbox,
  type ProfitSandboxMode,
} from "../../src/domain/profit-sandbox";
import { buildCognitiveDiary } from "../../src/domain/learner-model";
import { practiceSignal } from "../../src/domain/practice-feedback";
import { scoreAssessment } from "../../src/domain/assessment-feedback";
import { hasBackupTransfer } from "../../src/domains/finance/backup-transfers";
import type { PublicSession, SideAnswer } from "../../src/domain/general";
import type { ZhihuAnswerSummaryResult } from "../../src/server/zhihu/questions";
import HighlightedText from "./HighlightedText";
import SourceDisclosure from "./SourceDisclosure";
import TaskMaterial from "./TaskMaterial";
import VoiceInput from "./VoiceInput";
import type { Run } from "./types";

type SideQuestionHandler = (
  sessionId: string,
  question: string,
  stepKind: string,
) => Promise<{ sideAnswer?: SideAnswer & { question: string }; error?: string }>;

const PROFIT_FACT_CARDS = [
  { label: "确认收入", value: "1,000 万" },
  { label: "已付成本", value: "600 万" },
  { label: "客户账期", value: "90 天" },
];

const QUICK_HUNCHES = [
  "账面已经赚了 400 万，货都发了钱早晚会到账",
  "账面利润多了 400 万，但现金已经先少了 600 万",
];

const CURIOSITY_NEXT = [
  {
    nodeId: "FIN-DIVIDEND-TRAP",
    question: "行情页写着股息率 8%，买进去靠分红养老靠谱吗？",
    why: "账面派息高，背后的自由现金流真的撑得住吗",
  },
  {
    nodeId: "FIN-PE",
    question: "软件显示市盈率不到 3 倍，这时候抄底一定安全吗？",
    why: "当利润处在周期高点，账面低倍数会不会同样在误导判断",
  },
];

const DIARY_STATUS_LABEL: Record<string, string> = {
  observed: "已记录",
  verified: "已独立验证",
  partial: "阶段记录",
  gap: "尚未证成",
  pending: "待验证",
};

const MODE_STAGE_LABEL: Record<ProfitSandboxMode, string> = {
  credit_90d: "动手推演后",
  default_200: "面对坏账反例后",
  prepay_500: "面对预收款反例后",
};

export function ProfitDiagnosticBeat({
  session: s,
  run,
  busy,
}: {
  session: PublicSession;
  run: Run;
  busy: boolean;
}) {
  const [text, setText] = useState(s.draft || "");
  const [voiceBusy, setVoiceBusy] = useState(false);

  function submitIntuition(value: string) {
    const clean = value.trim();
    if (!clean || busy || voiceBusy) return;
    void run("diagnose", s.id, { text: clean, instantGuide: true });
  }

  return (
    <div className="practice-workbench">
      <div className="workbench-head">
        <span className="workbench-eyebrow">正在弄明白的问题</span>
        <h1>为什么一家公司赚了钱，却可能发不出工资？</h1>
      </div>

      <section className="panel workbench-card" aria-label="初始经营情境与直觉">
        <div className="workbench-section-label">你的经营任务</div>
        <p className="workbench-task-copy">
          你是这家公司的经营者。刚给大客户交付了一笔大订单，但<strong>周五必须发员工工资</strong>，客户货款还没结清。根据下面这组示例数据，先判断公司眼下最核心的问题是什么，以及你还想核查什么。
        </p>

        <div className="profit-kpi-row" role="list" aria-label="示例经营数据">
          {PROFIT_FACT_CARDS.map((card) => (
            <div className="profit-kpi-card" key={card.label} role="listitem">
              <span className="profit-kpi-label">{card.label}</span>
              <strong className="profit-kpi-value">{card.value}</strong>
            </div>
          ))}
        </div>

        <form
          className="workbench-intuition-form"
          onSubmit={(e) => {
            e.preventDefault();
            submitIntuition(text);
          }}
        >
          <label htmlFor="profit-initial-intuition" className="workbench-prompt">
            先别查资料，如果你是老板，周五发薪前最担心的是什么？
          </label>
          <textarea
            id="profit-initial-intuition"
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="写一句你此刻最真实的想法，用来记录你判断的起点"
          />
          <div className="workbench-intuition-actions">
            <VoiceInput
              disabled={busy}
              onActiveChange={setVoiceBusy}
              onText={(spoken) => {
                const next = [text.trimEnd(), spoken].filter(Boolean).join("\n");
                if (next.length > 1000) return false;
                setText(next);
                return true;
              }}
            />
            <button type="submit" disabled={busy || voiceBusy || !text.trim()}>
              记下起点判断，进入实践台 →
            </button>
          </div>
        </form>

        <div className="workbench-quick-hunches">
          <span className="subtle">或者先挑一个接近你直觉的说法：</span>
          <div className="quick-hunch-row">
            {QUICK_HUNCHES.map((hunch) => (
              <button
                key={hunch}
                type="button"
                className="secondary hunch-chip"
                disabled={busy || voiceBusy}
                onClick={() => submitIntuition(hunch)}
              >
                {hunch}
              </button>
            ))}
            <button
              type="button"
              className="text-button"
              disabled={busy || voiceBusy}
              onClick={() => submitIntuition("先让我动手试一下")}
            >
              我没头绪，先直接动手试一下
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export function ProfitPracticeBeat({
  session: s,
  run,
  busy,
  configured = true,
  onFetchZhihuAnswers,
  onFinishToExplore,
  onPersonalSummary,
}: {
  session: PublicSession;
  run: Run;
  busy: boolean;
  configured?: boolean;
  onFetchZhihuAnswers?: (
    questionUrl: string,
    limit?: number,
  ) => Promise<ZhihuAnswerSummaryResult | undefined>;
  onFinishToExplore?: () => void;
  onPersonalSummary?: (summary: string) => void;
}) {
  // Real path divergence driven by Beat 1 intuition (no visible mode buttons!)
  const posture = detectProfitIntuitionPosture(s.diagnosis);
  const initialMode: ProfitSandboxMode =
    posture === "lag_aware" ? "default_200" : "credit_90d";

  const [mode, setMode] = useState<ProfitSandboxMode>(initialMode);
  const [collectedWan, setCollectedWan] = useState<number>(0);
  const [hasDragged, setHasDragged] = useState(false);
  const latestSavedJudgment =
    s.judgmentHistory && s.judgmentHistory.length > 1
      ? s.judgmentHistory.at(-1)!.text
      : "";
  const [judgment, setJudgment] = useState(s.draft || latestSavedJudgment || "");
  const [savedToast, setSavedToast] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [showZhihu, setShowZhihu] = useState(posture === "lag_aware");
  const [debate, setDebate] = useState<ZhihuAnswerSummaryResult | null>(null);
  const [debateLoading, setDebateLoading] = useState(false);
  const [localHintNote, setLocalHintNote] = useState("");
  const [advancing, setAdvancing] = useState(false);
  const recordedModesRef = useRef<Set<string>>(new Set(s.exploredModes || []));

  const sandbox = simulateProfitSandbox(collectedWan, mode);
  const latestTurn = s.turns.at(-1);
  const latestCoach = latestTurn?.response
    ? practiceSignal(latestTurn.response)
    : null;
  const history = s.judgmentHistory || [];

  // Record explored sandbox mode durably on backend once per mode
  function markModeExplored(modeKey: string) {
    if (recordedModesRef.current.has(modeKey)) return;
    recordedModesRef.current.add(modeKey);
    void run("record_judgment", s.id, { exploredMode: modeKey });
  }

  // If lag_aware user branched straight into counter-example + Zhihu application, load Zhihu answers smoothly
  useEffect(() => {
    if (
      posture === "lag_aware" &&
      showZhihu &&
      !debate &&
      !debateLoading &&
      s.originQuestion?.url &&
      onFetchZhihuAnswers
    ) {
      setDebateLoading(true);
      void onFetchZhihuAnswers(s.originQuestion.url, 3)
        .then((res) => {
          if (res) setDebate(res);
        })
        .finally(() => setDebateLoading(false));
    }
  }, [posture, showZhihu, debate, debateLoading, s.originQuestion?.url, onFetchZhihuAnswers]);

  useEffect(() => {
    if (onPersonalSummary && (hasDragged || mode !== "credit_90d")) {
      onPersonalSummary(profitSandboxSummary(sandbox));
    }
  }, [hasDragged, mode, collectedWan, onPersonalSummary, sandbox]);

  // Persist working draft safely when pausing typing
  useEffect(() => {
    if (judgment === (s.draft || "") || !s.practiceId || busy) return;
    const timer = setTimeout(() => {
      void run("draft", s.id, {
        stage: "practice",
        practiceId: s.practiceId,
        afterTurnId: s.turns.at(-1)?.id ?? null,
        text: judgment,
      });
    }, 900);
    return () => clearTimeout(timer);
  }, [judgment, s.draft, s.id, s.practiceId, s.turns, busy, run]);

  async function saveJudgmentRevision(customStageLabel?: string) {
    const clean = judgment.trim();
    if (!clean || busy) return;
    const label =
      customStageLabel ||
      (showZhihu ? "对照知乎讨论后" : MODE_STAGE_LABEL[mode]);
    await run("record_judgment", s.id, {
      text: clean,
      stageLabel: label,
      exploredMode: `${mode}:${sandbox.collectedWan}万`,
    });
    setSavedToast("已记入你的判断演变");
    setTimeout(() => setSavedToast(""), 2400);
  }

  async function askBecomeHint() {
    if (!configured) {
      setLocalHintNote(
        "当前未连接模型服务：可先操作沙盘与反例，再直接保存判断或进入内置独立检验。",
      );
      return;
    }
    if (busy || voiceBusy || !s.practiceId) return;
    setLocalHintNote("");
    const snapshot = profitSandboxSummary(sandbox);
    const cleanDraft = judgment.trim();
    const body = cleanDraft
      ? `当前推演：${snapshot}\n\n我的判断：${cleanDraft}`
      : `当前推演：${snapshot}\n\n我的起点想法：${s.diagnosis || "尚未下结论"}。请不要直接告诉我答案，给我一个最小切入点让我继续自己验证。`;
    await run("practice", s.id, {
      practiceId: s.practiceId,
      text: body,
      exploredMode: `${mode}:${sandbox.collectedWan}万`,
      ...(cleanDraft
        ? {
            judgmentText: cleanDraft,
            stageLabel: showZhihu ? "对照知乎讨论后" : MODE_STAGE_LABEL[mode],
          }
        : {}),
    });
  }

  function switchMode(nextMode: ProfitSandboxMode) {
    setLocalHintNote("");
    setMode(nextMode);
    markModeExplored(nextMode);
  }

  function cycleCounterExample() {
    const next: ProfitSandboxMode =
      mode === "credit_90d"
        ? "default_200"
        : mode === "default_200"
          ? "prepay_500"
          : "credit_90d";
    switchMode(next);
  }

  async function toggleZhihuDebate() {
    const nextOpen = !showZhihu;
    setShowZhihu(nextOpen);
    if (nextOpen) markModeExplored("zhihu_critique");
    if (
      nextOpen &&
      !debate &&
      !debateLoading &&
      s.originQuestion?.url &&
      onFetchZhihuAnswers
    ) {
      setDebateLoading(true);
      try {
        const res = await onFetchZhihuAnswers(s.originQuestion.url, 3);
        if (res) setDebate(res);
      } finally {
        setDebateLoading(false);
      }
    }
  }

  async function saveAndExitCalmly() {
    const clean = judgment.trim();
    if (clean) {
      await run("record_judgment", s.id, {
        text: clean,
        stageLabel: showZhihu ? "对照知乎讨论后" : MODE_STAGE_LABEL[mode],
        exploredMode: `${mode}:${sandbox.collectedWan}万`,
      });
    }
    onFinishToExplore?.();
  }

  async function startChallenge(useBackup = false) {
    if (busy || advancing || !s.practiceId) return;
    setAdvancing(true);
    try {
      const cleanDraft = judgment.trim();
      // ALWAYS persist latest revised judgment into durable judgmentHistory BEFORE transfer clears s.draft!
      await run("record_judgment", s.id, {
        ...(cleanDraft
          ? {
              text: cleanDraft,
              stageLabel: showZhihu
                ? "对照知乎讨论后"
                : MODE_STAGE_LABEL[mode],
            }
          : {}),
        exploredMode: `${mode}:${sandbox.collectedWan}万`,
      });
      if (s.turns.length === 0) {
        const recordText = cleanDraft
          ? `当前推演：${profitSandboxSummary(sandbox)}\n\n${cleanDraft}`
          : `当前推演：${profitSandboxSummary(sandbox)}`;
        await run("practice", s.id, {
          practiceId: s.practiceId,
          text: recordText,
          skipCoach: true,
        });
      }
      await run(useBackup ? "fallback_transfer" : "transfer", s.id);
    } finally {
      setAdvancing(false);
    }
  }

  const cashTone =
    sandbox.netCashFlowWan > 0
      ? "positive"
      : sandbox.netCashFlowWan < 0
        ? "negative"
        : "neutral";
  const profitTone =
    sandbox.accrualProfitWan > 0
      ? "positive"
      : sandbox.accrualProfitWan < 0
        ? "negative"
        : "neutral";

  return (
    <div className="practice-workbench">
      <div className="workbench-head">
        <span className="workbench-eyebrow">正在解决的经营问题</span>
        <h1>为什么一家公司赚了钱，却可能发不出工资？</h1>
      </div>

      <section className="panel workbench-card" aria-label="经营实践台">
        <div className="workbench-card-top">
          <div>
            <div className="workbench-section-label">经营沙盘与反例验证</div>
            <p className="workbench-task-copy compact">
              周五必须发放工资，但客户尚未结清货款。通过调整收款与极端反例，先弄清真正卡点，再列出拍板前必须核查的依据。
            </p>
          </div>
          <div className="sandbox-mode-tabs" role="tablist" aria-label="切换推演情境">
            <button
              type="button"
              role="tab"
              aria-selected={mode === "credit_90d"}
              className={"mode-tab " + (mode === "credit_90d" ? "active" : "")}
              onClick={() => switchMode("credit_90d")}
            >
              90 天账期
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "default_200"}
              className={"mode-tab " + (mode === "default_200" ? "active" : "")}
              onClick={() => switchMode("default_200")}
            >
              违约坏账
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "prepay_500"}
              className={"mode-tab " + (mode === "prepay_500" ? "active" : "")}
              onClick={() => switchMode("prepay_500")}
            >
              未发货预收
            </button>
          </div>
        </div>

        <div className="profit-kpi-row compact" role="list" aria-label="当前经营设定">
          <div className="profit-kpi-card" role="listitem">
            <span className="profit-kpi-label">确认收入</span>
            <strong className="profit-kpi-value">
              {sandbox.revenueWan.toLocaleString("zh-CN")} 万
            </strong>
          </div>
          <div className="profit-kpi-card" role="listitem">
            <span className="profit-kpi-label">已付成本</span>
            <strong className="profit-kpi-value">
              {sandbox.paidCostWan.toLocaleString("zh-CN")} 万
            </strong>
          </div>
          <div className="profit-kpi-card" role="listitem">
            <span className="profit-kpi-label">当前状态</span>
            <strong className="profit-kpi-value small">
              {sandbox.paymentTermsLabel}
            </strong>
          </div>
        </div>

        <div className="profit-slider-card">
          {mode === "credit_90d" ? (
            <div className="profit-slider-control">
              <div className="profit-slider-head">
                <label htmlFor="profit-collected-slider">客户当前已支付</label>
                <strong className="slider-current-val">
                  {sandbox.collectedWan.toLocaleString("zh-CN")} 万元
                </strong>
              </div>
              <input
                id="profit-collected-slider"
                type="range"
                min={0}
                max={1000}
                step={50}
                value={collectedWan}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setCollectedWan(val);
                  setHasDragged(true);
                  if (val > 0) markModeExplored("credit_90d_dragged");
                }}
              />
              <div className="profit-slider-ticks" aria-hidden="true">
                <span>0 万（未回款）</span>
                <span>600 万（收回已付成本）</span>
                <span>1,000 万（全额到账）</span>
              </div>
            </div>
          ) : (
            <div className="counter-mode-banner" role="status">
              <strong>{sandbox.modeLabel}</strong>
              <span>
                客户实际支付：{sandbox.collectedWan.toLocaleString("zh-CN")} 万元
              </span>
            </div>
          )}

          <div className="profit-outcome-grid">
            <div className={"profit-outcome-box tone-" + profitTone}>
              <span className="profit-outcome-label">本笔业务账面利润</span>
              <strong className="profit-outcome-number">
                {formatSignedWan(sandbox.accrualProfitWan)}
              </strong>
              <span className="profit-outcome-sub">
                {mode === "credit_90d"
                  ? "按发货交付时点确认（利润表）"
                  : mode === "default_200"
                    ? "计提 800 万坏账后转亏"
                    : "尚未发货，暂不确认收入"}
              </span>
            </div>

            <div className={"profit-outcome-box tone-" + cashTone}>
              <span className="profit-outcome-label">本笔业务净现金流</span>
              <strong className="profit-outcome-number">
                {formatSignedWan(sandbox.netCashFlowWan)}
              </strong>
              <span className="profit-outcome-sub">
                {mode === "credit_90d"
                  ? `应收账款余额 ${sandbox.receivablesWan.toLocaleString("zh-CN")} 万`
                  : mode === "default_200"
                    ? "实收 200 万 − 已付 600 万"
                    : `预收合同负债 ${sandbox.prepaymentLiabilityWan.toLocaleString("zh-CN")} 万`}
              </span>
            </div>
          </div>

          <p className="profit-sandbox-footnote">{sandbox.footnote}</p>
        </div>

        <div className="become-catalyst-bar" role="region" aria-label="Become 引导">
          <div className="catalyst-head">
            <span className="catalyst-brand">Become</span>
            {s.turns.length > 1 && (
              <details className="catalyst-history-toggle">
                <summary>更早的推演记录（{s.turns.length - 1}）</summary>
                <div className="catalyst-history-list">
                  {s.turns.slice(0, -1).map((t) => (
                    <div key={t.id} className="catalyst-history-item">
                      <p className="subtle">你：{t.text}</p>
                      {t.response && (
                        <p>
                          <HighlightedText text={t.response.feedback} />
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>

          {latestTurn?.response && latestCoach ? (
            <div className="catalyst-coach-body">
              <p className="catalyst-headline">{latestCoach.headline}</p>
              <p className="catalyst-text">
                <HighlightedText text={latestTurn.response.feedback} />
              </p>
              {latestTurn.response.hint && latestCoach.verdict !== "ready" && (
                <p className="catalyst-hint">
                  <HighlightedText text={latestTurn.response.hint} />
                </p>
              )}
            </div>
          ) : (
            <p className="catalyst-text">
              <HighlightedText
                text={profitSandboxNudge(sandbox, hasDragged, posture)}
              />
            </p>
          )}

          {localHintNote && <p className="subtle">{localHintNote}</p>}

          <div className="catalyst-actions">
            <button
              type="button"
              className="secondary"
              disabled={busy || voiceBusy || advancing}
              onClick={() => void askBecomeHint()}
            >
              给我一点提示
            </button>
            <button
              type="button"
              className="secondary"
              disabled={busy || advancing}
              onClick={cycleCounterExample}
            >
              {mode === "credit_90d"
                ? "我想试个反例"
                : mode === "default_200"
                  ? "再试反向反例（预收款）"
                  : "回到 90 天账期"}
            </button>
            {s.originQuestion && (
              <button
                type="button"
                className="secondary"
                disabled={debateLoading}
                onClick={() => void toggleZhihuDebate()}
              >
                {showZhihu ? "收起知乎实战场" : "拿判断去审知乎高赞"}
              </button>
            )}
          </div>

          {showZhihu && s.originQuestion && (
            <div className="catalyst-zhihu-drawer">
              <div className="catalyst-zhihu-head">
                <span>现实讨论场：{s.originQuestion.title}</span>
                <a
                  className="text-link"
                  href={s.originQuestion.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看知乎原帖 ↗
                </a>
              </div>
              <p className="zhihu-apply-prompt">
                用你刚形成的判断去审下面这些真实回答：哪一句指出了关键机制，哪一句省略了账期、坏账或经营现金流核验？看到新线索可直接更新到下方「我的判断」。
              </p>
              {debateLoading && <p className="subtle">正在读取公开回答摘要…</p>}
              {debate && debate.items.length > 0 ? (
                <div className="debate-list">
                  {debate.items.map((item, idx) => (
                    <article className="debate-item" key={item.url}>
                      <span className="debate-index">公开回答 {idx + 1}</span>
                      <p>{item.summary}</p>
                      <a
                        className="text-link"
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        原文 ↗
                      </a>
                    </article>
                  ))}
                </div>
              ) : (
                !debateLoading && (
                  <p className="subtle">
                    暂未拉取到公开回答摘要，可直接点右上角打开知乎原帖对照。
                  </p>
                )
              )}
              <SourceDisclosure sources={s.sources} />
            </div>
          )}
        </div>

        {/* Living Artifact: persistent evolution of the learner's own judgment */}
        <div className="living-artifact-panel" aria-label="持续演化的个人判断">
          <div className="living-artifact-head">
            <div className="workbench-section-label">我的判断（持续演化）</div>
            {savedToast && <span className="saved-pill">{savedToast}</span>}
          </div>

          {history.length > 0 && (
            <ol className="judgment-timeline">
              {history.map((rev, idx) => (
                <li
                  key={rev.id}
                  className={
                    "judgment-rev " + (idx === history.length - 1 ? "latest" : "")
                  }
                >
                  <span className="rev-stage">{rev.stageLabel}</span>
                  <p>{rev.text}</p>
                </li>
              ))}
            </ol>
          )}

          <label className="sr-only" htmlFor="profit-working-judgment">
            更新你对这个经营问题的判断
          </label>
          <textarea
            id="profit-working-judgment"
            rows={3}
            maxLength={4000}
            value={judgment}
            onChange={(e) => setJudgment(e.target.value)}
            placeholder="随着推演不断修正你的判断：公司眼下真正的卡点是什么？周五发薪拍板前，你还必须核查哪几项（现金余额、账龄、坏账风险、经营现金流）？"
          />
          {s.error && (
            <p role="alert" className="error">
              {s.error}
            </p>
          )}
          <div className="workbench-artifact-actions">
            <div className="workbench-left-tools">
              <VoiceInput
                disabled={busy || advancing}
                onActiveChange={setVoiceBusy}
                onText={(spoken) => {
                  const next = [judgment.trimEnd(), spoken]
                    .filter(Boolean)
                    .join("\n");
                  if (next.length > 4000) return false;
                  setJudgment(next);
                  return true;
                }}
              />
              <button
                type="button"
                className="secondary"
                disabled={busy || advancing || !judgment.trim()}
                onClick={() => void saveJudgmentRevision()}
              >
                保存这一版判断
              </button>
            </div>
            <div className="workbench-submit-group">
              {s.error && hasBackupTransfer(s.nodeId) && (
                <button
                  type="button"
                  className="secondary"
                  disabled={busy || advancing}
                  onClick={() => void startChallenge(true)}
                >
                  换用内置新情境检验（0 秒）
                </button>
              )}
              <button
                type="button"
                disabled={busy || voiceBusy || advancing}
                onClick={() => void startChallenge(false)}
              >
                {s.error
                  ? "重新生成新情境检验 →"
                  : "换一个新情境，独立验一验这份判断 →"}
              </button>
            </div>
          </div>
          {onFinishToExplore && (
            <div className="workbench-quiet-exit">
              <button
                type="button"
                className="text-button"
                disabled={busy || advancing}
                onClick={() => void saveAndExitCalmly()}
              >
                先保留这份判断，改天继续
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

type InquiryState = {
  loading: boolean;
  answer?: SideAnswer;
  error?: string;
};

export function ProfitFinishDiaryBeat({
  session: s,
  allSessions,
  attempt: a,
  busy,
  configured = true,
  run,
  onSideQuestion,
  onFinishToExplore,
  onOpenGrowth,
  onStartNode,
  draftDrawer,
}: {
  session: PublicSession;
  allSessions?: Array<{
    id: string;
    parentId?: string | null;
    evidence: Array<{ kind: string }>;
    needsConsolidation?: boolean;
  }>;
  attempt: PublicSession["attempts"][number];
  busy: boolean;
  configured?: boolean;
  run: Run;
  onSideQuestion?: SideQuestionHandler;
  onFinishToExplore?: () => void;
  onOpenGrowth?: () => void;
  onStartNode?: (nodeId: string) => void;
  draftDrawer: React.ReactNode;
}) {
  const diary = buildCognitiveDiary(s, allSessions);
  const assessment = a.assessment;
  const quantized = assessment
    ? scoreAssessment(assessment, { assisted: a.assisted })
    : null;
  const [inquiries, setInquiries] = useState<Record<string, InquiryState>>({});
  const [followupNote, setFollowupNote] = useState("");
  const [followupSaved, setFollowupSaved] = useState(false);

  const usedStructuredBoard = Boolean(
    a.reviewBoard &&
      (a.stance || (a.selectedOptionIds && a.selectedOptionIds.length > 0)),
  );
  const selectedIds = new Set(a.selectedOptionIds || []);
  const statusBadge = assessment
    ? assessment.eligible
      ? "已通过独立检验"
      : assessment.verdict === "pass" && !a.assisted
        ? "已辨识"
        : quantized?.tierLabel || "尚未证成"
    : "记录中";

  async function askWhyItem(key: string, label: string, systemWhy: string) {
    if (!onSideQuestion) return;
    if (!configured) {
      setInquiries((prev) => ({
        ...prev,
        [key]: {
          loading: false,
          error: "当前未连接模型服务，暂无法发起深入追问。",
        },
      }));
      return;
    }
    setInquiries((prev) => ({ ...prev, [key]: { loading: true } }));
    const prompt = `我刚做完「${a.task.title}」，但不太理解为什么「${label}」被判为有偏差或漏掉了（提示说：${systemWhy}）。请用一个具体数字反例帮我拆开看清，不要直接背标准答案。`;
    const res = await onSideQuestion(s.id, prompt, "review_inquiry");
    if (res.sideAnswer) {
      setInquiries((prev) => ({
        ...prev,
        [key]: { loading: false, answer: res.sideAnswer },
      }));
    } else {
      setInquiries((prev) => ({
        ...prev,
        [key]: {
          loading: false,
          error: res.error || "追问暂时没连上，请再试一次。",
        },
      }));
    }
  }

  async function appendRevisionFromReview() {
    const clean = followupNote.trim();
    if (!clean || busy) return;
    await run("record_judgment", s.id, {
      text: clean,
      stageLabel: "复盘追问后",
    });
    setFollowupNote("");
    setFollowupSaved(true);
    setTimeout(() => setFollowupSaved(false), 2600);
  }

  const hasOpenInquiry = Object.values(inquiries).some((v) => v.answer);
  const history = s.judgmentHistory || [];

  return (
    <div className="workbench-finish-stack">
      {assessment && quantized && (
        <section
          className="inplace-review-card"
          aria-label="原位对照与深入追问"
        >
          <div className="inplace-review-head">
            <span
              className={
                "tier-badge " +
                (assessment.eligible
                  ? "tier-mastered"
                  : assessment.verdict === "pass" && !a.assisted
                    ? "tier-recognized"
                    : "tier-" + quantized.tier)
              }
            >
              {statusBadge}
            </span>
            <h2>{quantized.headline}</h2>
            <p className="subtle">{assessment.summary}</p>
          </div>

          <div className="inplace-case-box">
            <span className="workbench-section-label">刚才面对的新情境</span>
            <strong>{a.task.title}</strong>
            {a.task.context && <p className="subtle">{a.task.context}</p>}
            <TaskMaterial material={a.task.material} tables={a.task.tables} />
            <p className="inplace-case-q">{a.task.question}</p>
          </div>

          {usedStructuredBoard && a.reviewBoard && (
            <div className="inplace-options-review">
              {a.task.stanceOptions && a.task.stanceOptions.length > 0 && (
                <div className="inplace-group">
                  <span className="workbench-section-label">判断方向对照</span>
                  <div className="inplace-option-list">
                    {a.task.stanceOptions.map((st, idx) => {
                      const picked = a.stance === st;
                      const isRight = a.reviewBoard!.recommendedStance === st;
                      const stateCls =
                        picked && isRight
                          ? "rev-correct"
                          : picked && !isRight
                            ? "rev-wrong"
                            : !picked && isRight
                              ? "rev-missed"
                              : "rev-neutral";
                      const inqKey = `stance-${idx}`;
                      const inq = inquiries[inqKey];
                      return (
                        <div key={st} className={"inplace-opt " + stateCls}>
                          <div className="inplace-opt-row">
                            <span className="inplace-mark" aria-hidden="true">
                              {picked && isRight
                                ? "✓"
                                : picked && !isRight
                                  ? "✕"
                                  : isRight
                                    ? "○"
                                    : "·"}
                            </span>
                            <div className="inplace-opt-main">
                              <div className="inplace-opt-title">{st}</div>
                              <div className="inplace-opt-meta">
                                {picked && isRight && (
                                  <span className="opt-tag good">你选对了</span>
                                )}
                                {picked && !isRight && (
                                  <span className="opt-tag bad">
                                    你的选择 · 方向偏了
                                  </span>
                                )}
                                {!picked && isRight && (
                                  <span className="opt-tag missed">
                                    更站得住的方向
                                  </span>
                                )}
                              </div>
                            </div>
                            {picked && !isRight && onSideQuestion && (
                              <button
                                type="button"
                                className="text-button why-btn"
                                disabled={inq?.loading}
                                onClick={() =>
                                  void askWhyItem(
                                    inqKey,
                                    st,
                                    `更站得住的判断方向是「${a.reviewBoard!.recommendedStance || ""}」`,
                                  )
                                }
                              >
                                {inq?.loading
                                  ? "拆解中…"
                                  : inq?.answer
                                    ? "换个角度再拆一次"
                                    : "我不理解，为什么？"}
                              </button>
                            )}
                          </div>
                          {inq?.answer && (
                            <div className="inline-why-reply" role="status">
                              <span className="catalyst-brand">Become</span>
                              <p>
                                <HighlightedText text={inq.answer.answer} />
                              </p>
                              <p className="inline-why-takeaway">
                                <HighlightedText text={inq.answer.takeaway} />
                              </p>
                            </div>
                          )}
                          {inq?.error && <p className="subtle">{inq.error}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {a.reviewBoard.options.length > 0 && (
                <div className="inplace-group">
                  <span className="workbench-section-label">
                    原选项逐条对照（绿为站得住，红为混淆项，虚线为漏看的关键依据）
                  </span>
                  <div className="inplace-option-list">
                    {a.reviewBoard.options.map((opt) => {
                      const picked = selectedIds.has(opt.id);
                      const stateCls =
                        picked && !opt.isTrap
                          ? "rev-correct"
                          : picked && opt.isTrap
                            ? "rev-wrong"
                            : !picked && !opt.isTrap
                              ? "rev-missed"
                              : "rev-avoided";
                      const canAskWhy =
                        (picked && opt.isTrap) || (!picked && !opt.isTrap);
                      const inqKey = `opt-${opt.id}`;
                      const inq = inquiries[inqKey];
                      return (
                        <div key={opt.id} className={"inplace-opt " + stateCls}>
                          <div className="inplace-opt-row">
                            <span className="inplace-mark" aria-hidden="true">
                              {picked && !opt.isTrap
                                ? "✓"
                                : picked && opt.isTrap
                                  ? "✕"
                                  : !picked && !opt.isTrap
                                    ? "!"
                                    : "–"}
                            </span>
                            <div className="inplace-opt-main">
                              <div className="inplace-opt-title">{opt.text}</div>
                              <div className="inplace-opt-meta">
                                {picked && !opt.isTrap && (
                                  <span className="opt-tag good">
                                    已选 · 站得住
                                  </span>
                                )}
                                {picked && opt.isTrap && (
                                  <span className="opt-tag bad">
                                    已选 · 混淆项
                                  </span>
                                )}
                                {!picked && !opt.isTrap && (
                                  <span className="opt-tag missed">
                                    漏看了这条关键依据
                                  </span>
                                )}
                                {!picked && opt.isTrap && (
                                  <span className="opt-tag muted">
                                    未选 · 已避开混淆项
                                  </span>
                                )}
                              </div>
                              {(picked || !opt.isTrap) && (
                                <p className="inplace-opt-why">
                                  <HighlightedText text={opt.why} />
                                </p>
                              )}
                            </div>
                            {canAskWhy && onSideQuestion && (
                              <button
                                type="button"
                                className="text-button why-btn"
                                disabled={inq?.loading}
                                onClick={() =>
                                  void askWhyItem(inqKey, opt.text, opt.why)
                                }
                              >
                                {inq?.loading
                                  ? "拆解中…"
                                  : inq?.answer
                                    ? "换个角度再拆一次"
                                    : "我不理解，为什么？"}
                              </button>
                            )}
                          </div>
                          {inq?.answer && (
                            <div className="inline-why-reply" role="status">
                              <span className="catalyst-brand">Become</span>
                              <p>
                                <HighlightedText text={inq.answer.answer} />
                              </p>
                              <p className="inline-why-takeaway">
                                <HighlightedText text={inq.answer.takeaway} />
                              </p>
                            </div>
                          )}
                          {inq?.error && <p className="subtle">{inq.error}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Path B prose review — also supports clicking any unmet item for "我不理解，为什么？" */}
          {(a.learnerProse?.trim() || !usedStructuredBoard) && (
            <div className="inplace-prose-review">
              <span className="workbench-section-label">你写下的判断</span>
              <blockquote className="inplace-user-prose">
                {a.learnerProse?.trim() || a.text}
              </blockquote>
              <div className="inplace-option-list">
                {assessment.criteria.map((c) => {
                  const met = c.status === "met";
                  const inqKey = `crit-${c.id}`;
                  const inq = inquiries[inqKey];
                  return (
                    <div
                      key={c.id}
                      className={
                        "inplace-opt " +
                        (met
                          ? "rev-correct"
                          : c.status === "needs_work"
                            ? "rev-wrong"
                            : "rev-missed")
                      }
                    >
                      <div className="inplace-opt-row">
                        <span className="inplace-mark" aria-hidden="true">
                          {met ? "✓" : c.status === "needs_work" ? "✕" : "!"}
                        </span>
                        <div className="inplace-opt-main">
                          <div className="inplace-opt-title">
                            <HighlightedText text={c.description} />
                          </div>
                          {c.quote && met && (
                            <p className="inplace-quote-line">
                              原话：「{c.quote}」
                            </p>
                          )}
                          <p className="inplace-opt-why">
                            <HighlightedText text={c.feedback} />
                          </p>
                        </div>
                        {!met && onSideQuestion && (
                          <button
                            type="button"
                            className="text-button why-btn"
                            disabled={inq?.loading}
                            onClick={() =>
                              void askWhyItem(inqKey, c.description, c.feedback)
                            }
                          >
                            {inq?.loading
                              ? "拆解中…"
                              : inq?.answer
                                ? "换个角度再拆一次"
                                : "我不理解，为什么？"}
                          </button>
                        )}
                      </div>
                      {inq?.answer && (
                        <div className="inline-why-reply" role="status">
                          <span className="catalyst-brand">Become</span>
                          <p>
                            <HighlightedText text={inq.answer.answer} />
                          </p>
                          <p className="inline-why-takeaway">
                            <HighlightedText text={inq.answer.takeaway} />
                          </p>
                        </div>
                      )}
                      {inq?.error && <p className="subtle">{inq.error}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {hasOpenInquiry && (
            <div className="post-inquiry-revise">
              <label htmlFor="post-inquiry-note">
                刚想通了什么？记回你的判断演变（不改动上面已冻结的检验记录）
              </label>
              <div className="inline">
                <input
                  id="post-inquiry-note"
                  value={followupNote}
                  maxLength={1000}
                  onChange={(e) => setFollowupNote(e.target.value)}
                  placeholder="例如：应收账款不等于可用现金，还得看回款账龄和坏账风险"
                />
                <button
                  type="button"
                  className="secondary"
                  disabled={busy || !followupNote.trim()}
                  onClick={() => void appendRevisionFromReview()}
                >
                  记入判断演变
                </button>
              </div>
              {followupSaved && (
                <p className="subtle">已追加到下方「我的认知演变」。</p>
              )}
            </div>
          )}
        </section>
      )}

      <section
        className="cognitive-diary-card"
        aria-label="本次个人认知演变日记"
      >
        <div className="diary-head">
          <span className="workbench-eyebrow">我的认知演变</span>
          <h3>为什么一家公司赚了钱，却可能发不出工资？</h3>
        </div>

        {history.length > 1 && (
          <details className="diary-evolution-drawer">
            <summary>查看完整判断轨迹（{history.length} 次修订）</summary>
            <ol className="judgment-timeline compact">
              {history.map((rev, idx) => (
                <li
                  key={rev.id}
                  className={
                    "judgment-rev " + (idx === history.length - 1 ? "latest" : "")
                  }
                >
                  <span className="rev-stage">{rev.stageLabel}</span>
                  <p>{rev.text}</p>
                </li>
              ))}
            </ol>
          </details>
        )}

        <ol className="diary-step-list">
          {diary.steps.map((st, idx) => (
            <li key={st.key} className={"diary-step status-" + st.status}>
              <div className="diary-step-meta">
                <span className="diary-step-num">{idx + 1}</span>
                <strong>{st.label}</strong>
                <span className={"diary-status-tag status-" + st.status}>
                  {DIARY_STATUS_LABEL[st.status] || st.status}
                </span>
              </div>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {draftDrawer}

      <section className="curiosity-bridge" aria-label="顺着这个逻辑的延伸好奇">
        <span className="workbench-eyebrow">顺着这个逻辑，你可能会好奇</span>
        <div className="curiosity-bridge-grid">
          {CURIOSITY_NEXT.map((item) => (
            <button
              key={item.nodeId}
              type="button"
              className="curiosity-bridge-card"
              disabled={busy || !onStartNode}
              onClick={() => onStartNode?.(item.nodeId)}
            >
              <strong>{item.question}</strong>
              <span>{item.why}</span>
            </button>
          ))}
        </div>
        <div className="finish-actions compact">
          {onFinishToExplore && (
            <button
              type="button"
              className="secondary"
              onClick={onFinishToExplore}
            >
              返回首页
            </button>
          )}
          {onOpenGrowth && (
            <button
              type="button"
              className="text-button"
              onClick={onOpenGrowth}
            >
              查看成长档案 →
            </button>
          )}
          <button
            type="button"
            className="text-button"
            disabled={busy}
            onClick={() => void run("retry", s.id)}
          >
            换一道新情境再验一次
          </button>
        </div>
      </section>
    </div>
  );
}

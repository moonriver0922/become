"use client";
import { useEffect, useState } from "react";
import {
  formatSignedWan,
  profitSandboxNudge,
  profitSandboxSummary,
  simulateProfitSandbox,
  type ProfitSandboxMode,
} from "../../src/domain/profit-sandbox";
import { buildCognitiveDiary } from "../../src/domain/learner-model";
import { practiceSignal } from "../../src/domain/practice-feedback";
import { hasBackupTransfer } from "../../src/domains/finance/backup-transfers";
import type { PublicSession } from "../../src/domain/general";
import type { ZhihuAnswerSummaryResult } from "../../src/server/zhihu/questions";
import HighlightedText from "./HighlightedText";
import SourceDisclosure from "./SourceDisclosure";
import VoiceInput from "./VoiceInput";
import type { Run } from "./types";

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
        <div className="workbench-section-label">你的任务</div>
        <p className="workbench-task-copy">
          你是这家公司的经营者。刚给大客户交付了一笔大订单，周五就要发员工工资。根据下面这组示例经营数据，先凭直觉判断公司当前面临的主要问题。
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
            先别查资料，如果你是老板，现在最担心的是什么？
          </label>
          <textarea
            id="profit-initial-intuition"
            rows={2}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="写一句你此刻最真实的想法，用来记录「最初的我」"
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
              记下直觉，开始动手推演 →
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
  const [mode, setMode] = useState<ProfitSandboxMode>("credit_90d");
  const [collectedWan, setCollectedWan] = useState<number>(0);
  const [hasDragged, setHasDragged] = useState(false);
  const [judgment, setJudgment] = useState(s.draft || "");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [showZhihu, setShowZhihu] = useState(false);
  const [debate, setDebate] = useState<ZhihuAnswerSummaryResult | null>(null);
  const [debateLoading, setDebateLoading] = useState(false);
  const [localHintNote, setLocalHintNote] = useState("");
  const [advancing, setAdvancing] = useState(false);

  const sandbox = simulateProfitSandbox(collectedWan, mode);
  const latestTurn = s.turns.at(-1);
  const latestCoach = latestTurn?.response
    ? practiceSignal(latestTurn.response)
    : null;

  useEffect(() => {
    if (onPersonalSummary && (hasDragged || mode !== "credit_90d")) {
      onPersonalSummary(profitSandboxSummary(sandbox));
    }
  }, [hasDragged, mode, collectedWan, onPersonalSummary, sandbox]);

  // Persist working judgment draft safely when user pauses typing
  useEffect(() => {
    if (judgment === (s.draft || "") || !s.practiceId || busy) return;
    const timer = setTimeout(() => {
      void run("draft", s.id, {
        stage: "practice",
        practiceId: s.practiceId,
        afterTurnId: s.turns.at(-1)?.id ?? null,
        text: judgment,
      });
    }, 800);
    return () => clearTimeout(timer);
  }, [judgment, s.draft, s.id, s.practiceId, s.turns, busy, run]);

  async function askBecomeHint() {
    if (!configured) {
      setLocalHintNote(
        "当前未连接模型服务：可先拖动上方滑杆并切到反例对比，再直接进入内置独立检验。",
      );
      return;
    }
    if (busy || voiceBusy || !s.practiceId) return;
    setLocalHintNote("");
    const snapshot = profitSandboxSummary(sandbox);
    const body = judgment.trim()
      ? `当前推演：${snapshot}\n\n我的初步判断：${judgment.trim()}`
      : `当前推演：${snapshot}\n\n我的初始直觉：${s.diagnosis || "尚未下结论"}。请不要直接告诉我答案，给我一个最小切入点让我继续自己验证。`;
    await run("practice", s.id, {
      practiceId: s.practiceId,
      text: body,
    });
  }

  function cycleCounterExample() {
    setLocalHintNote("");
    setMode((prev) =>
      prev === "credit_90d"
        ? "default_200"
        : prev === "default_200"
          ? "prepay_500"
          : "credit_90d",
    );
  }

  async function toggleZhihuDebate() {
    const nextOpen = !showZhihu;
    setShowZhihu(nextOpen);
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

  async function startChallenge(useBackup = false) {
    if (busy || advancing || !s.practiceId) return;
    setAdvancing(true);
    try {
      const cleanDraft = judgment.trim();
      if (s.turns.length === 0) {
        const recordText = cleanDraft
          ? `当前推演：${profitSandboxSummary(sandbox)}\n\n${cleanDraft}`
          : `当前推演：${profitSandboxSummary(sandbox)}`;
        await run("practice", s.id, {
          practiceId: s.practiceId,
          text: recordText,
          skipCoach: true,
        });
      } else if (cleanDraft && cleanDraft !== (s.draft || "")) {
        await run("draft", s.id, {
          stage: "practice",
          practiceId: s.practiceId,
          afterTurnId: s.turns.at(-1)?.id ?? null,
          text: cleanDraft,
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
        <span className="workbench-eyebrow">正在弄明白的问题</span>
        <h1>为什么一家公司赚了钱，却可能发不出工资？</h1>
      </div>

      <section className="panel workbench-card" aria-label="动手推演沙盘">
        <div className="workbench-card-top">
          <div>
            <div className="workbench-section-label">动手推演</div>
            <p className="workbench-task-copy compact">
              你是这家公司的经营者。改变客户收款进度或切换反例，观察账面利润与净现金流各自怎么变化。
            </p>
          </div>
          {mode !== "credit_90d" && (
            <button
              type="button"
              className="text-button"
              onClick={() => setMode("credit_90d")}
            >
              回到 90 天账期
            </button>
          )}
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
                  setCollectedWan(Number(e.target.value));
                  setHasDragged(true);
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
                text={profitSandboxNudge(sandbox, hasDragged)}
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
                  ? "再试一个反向反例（预收款）"
                  : "回到 90 天账期"}
            </button>
            {s.originQuestion && (
              <button
                type="button"
                className="secondary"
                disabled={debateLoading}
                onClick={() => void toggleZhihuDebate()}
              >
                {showZhihu ? "收起知乎讨论" : "看看知乎怎么吵"}
              </button>
            )}
          </div>

          {showZhihu && s.originQuestion && (
            <div className="catalyst-zhihu-drawer">
              <div className="catalyst-zhihu-head">
                <span>知乎相关讨论：{s.originQuestion.title}</span>
                <a
                  className="text-link"
                  href={s.originQuestion.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  查看原帖 ↗
                </a>
              </div>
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

        <div className="workbench-artifact-box">
          <div className="workbench-section-label">我的判断</div>
          <label className="sr-only" htmlFor="profit-working-judgment">
            写下你对这个问题的判断
          </label>
          <textarea
            id="profit-working-judgment"
            rows={3}
            maxLength={4000}
            value={judgment}
            onChange={(e) => setJudgment(e.target.value)}
            placeholder="把你刚才推演出的结论写在这里：账面赚了 400 万为什么发不出工资？要看清一家公司盈利质量，还需要核查什么？"
          />
          {s.error && (
            <p role="alert" className="error">
              {s.error}
            </p>
          )}
          <div className="workbench-artifact-actions">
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
                {s.error ? "重新生成独立检验 →" : "去独立检验我的判断 →"}
              </button>
            </div>
          </div>
          {onFinishToExplore && (
            <div className="workbench-quiet-exit">
              <button
                type="button"
                className="text-button"
                disabled={busy || advancing}
                onClick={onFinishToExplore}
              >
                先保留当前推演，返回首页
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export function ProfitFinishDiaryBeat({
  session: s,
  busy,
  run,
  onFinishToExplore,
  onOpenGrowth,
  onStartNode,
  draftDrawer,
  originalDrawer,
}: {
  session: PublicSession;
  busy: boolean;
  run: Run;
  onFinishToExplore?: () => void;
  onOpenGrowth?: () => void;
  onStartNode?: (nodeId: string) => void;
  draftDrawer: React.ReactNode;
  originalDrawer: React.ReactNode;
}) {
  const diary = buildCognitiveDiary(s);

  return (
    <div className="workbench-finish-stack">
      <section
        className="cognitive-diary-card"
        aria-label="本次个人认知演变日记"
      >
        <div className="diary-head">
          <span className="workbench-eyebrow">我的认知演变</span>
          <h3>为什么一家公司赚了钱，却可能发不出工资？</h3>
        </div>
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
      {originalDrawer}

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

"use client";
import { practiceSignal } from "../../src/domain/practice-feedback";
import { scoreAssessment } from "../../src/domain/assessment-feedback";
import { useEffect, useState } from "react";
import {
  buildZhihuDraft,
  type MentalLens,
  type PublicSession,
  type SideAnswer,
  type StoryGuide,
} from "../../src/domain/general";
import {
  DEFAULT_COUNTER_QUESTIONS,
  getNodeDebateHook,
} from "../../src/domain/debate-hooks";
import { hasBackupTransfer } from "../../src/domains/finance/backup-transfers";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { Run } from "./types";
import Answer from "./Answer";
import AssessmentResult from "./AssessmentResult";
import ConceptExplorer, { HAS_CONCEPT_EXPLORER } from "./ConceptExplorer";
import HighlightedText, { GlossaryTermChip } from "./HighlightedText";
import { extractGlossaryTerms } from "../../src/domain/glossary";
import type { ZhihuAnswerSummaryResult } from "../../src/server/zhihu/questions";
import SourceDisclosure from "./SourceDisclosure";
import TaskMaterial from "./TaskMaterial";
import VoiceInput from "./VoiceInput";
import {
  calculate,
  hasNumericalMaterial,
  type TaskTable,
} from "../../src/domain/task-presentation";

function TaskCard({
  task,
  hideNote = false,
}: {
  task: {
    title: string;
    context: string;
    material: string;
    question: string;
    resourceNote: string;
    tables?: TaskTable[];
  };
  hideNote?: boolean;
}) {
  return (
    <div className="task task-card-clean">
      <h2 className="task-title">{task.title}</h2>
      {task.context && <p className="task-context">{task.context}</p>}
      <TaskMaterial material={task.material} tables={task.tables} />
      <div className="task-prompt-bar">
        <p>{task.question}</p>
      </div>
      {!hideNote && task.resourceNote && (
        <details className="task-note-disclosure">
          <summary>材料说明</summary>
          <p className="subtle">{task.resourceNote}</p>
        </details>
      )}
    </div>
  );
}

type SideQuestionHandler = (
  sessionId: string,
  question: string,
  stepKind: string,
) => Promise<{ sideAnswer?: SideAnswer & { question: string }; error?: string }>;

function SideInquiryBox({
  sessionId,
  nodeId,
  stepKind,
  configured,
  onSideQuestion,
}: {
  sessionId: string;
  nodeId?: string | null;
  stepKind: string;
  configured: boolean;
  onSideQuestion?: SideQuestionHandler;
}) {
  const [draft, setDraft] = useState("");
  const [asking, setAsking] = useState(false);
  const [err, setErr] = useState("");
  const [qaList, setQaList] = useState<Array<SideAnswer & { question: string }>>(
    [],
  );

  useEffect(() => {
    setQaList([]);
    setDraft("");
    setErr("");
    setAsking(false);
  }, [sessionId]);

  const hook = getNodeDebateHook(nodeId);
  const quickQuestions = hook?.counterQuestions || DEFAULT_COUNTER_QUESTIONS;

  async function submitQuestion(text: string) {
    const clean = text.trim();
    if (!clean || asking || !onSideQuestion) return;
    setAsking(true);
    setErr("");
    try {
      const res = await onSideQuestion(sessionId, clean, stepKind);
      if (res.sideAnswer) {
        setQaList((prev) => [...prev, res.sideAnswer!]);
        setDraft("");
      } else {
        setErr(res.error || "追问未完成，请稍后重试。");
      }
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="side-inquiry-box" role="region" aria-label="课中反例与追问">
      <div className="side-inquiry-head">
        <span className="eyebrow">等等，我有个反问</span>
        <span className="side-inquiry-note">
          针对这一步提出反例或边界疑问（不计入新题检验）
        </span>
      </div>
      <div className="side-inquiry-chips">
        {quickQuestions.map((q) => (
          <button
            key={q}
            type="button"
            className="side-chip"
            disabled={asking || !configured || !onSideQuestion}
            onClick={() => void submitQuestion(q)}
          >
            {q}
          </button>
        ))}
      </div>
      <form
        className="side-inquiry-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(draft);
        }}
      >
        <input
          type="text"
          maxLength={280}
          value={draft}
          disabled={asking || !configured || !onSideQuestion}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            configured
              ? "输入你的反问或边界假设，例如：如果利率降到 1% 会怎样？"
              : "连接模型服务后可随时发起课中追问"
          }
        />
        <button
          type="submit"
          className="secondary"
          disabled={asking || !draft.trim() || !configured || !onSideQuestion}
        >
          {asking ? "思考中…" : "追问 →"}
        </button>
      </form>
      {err && <p className="error side-inquiry-error">{err}</p>}
      {qaList.length > 0 && (
        <div className="side-qa-list">
          {qaList.map((item, idx) => (
            <div className="side-qa-card" key={idx}>
              <p className="side-qa-q">追问：{item.question}</p>
              <p className="side-qa-a">
                <HighlightedText text={item.answer} />
              </p>
              <p className="side-qa-takeaway">
                <strong>边界结论：</strong>
                <HighlightedText text={item.takeaway} />
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StoryCardDeck({
  session: s,
  story,
  run,
  busy,
  configured = true,
  onSideQuestion,
  onFinishToExplore,
}: {
  session: PublicSession;
  story: StoryGuide;
  run: Run;
  busy: boolean;
  configured?: boolean;
  onSideQuestion?: SideQuestionHandler;
  onFinishToExplore?: () => void;
}) {
  const hasCase = Boolean(story.caseWalkthrough?.steps?.length);
  const stepsMeta = hasCase
    ? [
        { id: 0, label: "1. 现象", kind: "analogy" as const },
        { id: 1, label: "2. 机制", kind: "mechanism" as const },
        { id: 2, label: "3. 案例解剖", kind: "case" as const },
        { id: 3, label: "4. 小测辨析", kind: "checks" as const },
        { id: 4, label: "5. 本课结论卡", kind: "lens" as const },
      ]
    : [
        { id: 0, label: "1. 现象", kind: "analogy" as const },
        { id: 1, label: "2. 机制", kind: "mechanism" as const },
        { id: 2, label: "3. 小测辨析", kind: "checks" as const },
        { id: 3, label: "4. 本课结论卡", kind: "lens" as const },
      ];

  const checkStepIdx = stepsMeta.find((m) => m.kind === "checks")!.id;
  const lensStepIdx = stepsMeta.find((m) => m.kind === "lens")!.id;

  const [step, setStep] = useState(
    Math.min(s.storyProgress?.step ?? 0, lensStepIdx),
  );
  const [answers, setAnswers] = useState<Record<string, "A" | "B">>(
    s.storyProgress?.checkAnswers || {},
  );
  const [showOptionalPractice, setShowOptionalPractice] = useState(false);

  useEffect(() => {
    setStep(Math.min(s.storyProgress?.step ?? 0, lensStepIdx));
    setAnswers(s.storyProgress?.checkAnswers || {});
    setShowOptionalPractice(false);
  }, [s.id, s.practiceId, lensStepIdx]);

  const allChecksAnswered = story.checks.every(
    (c) => answers[c.id] === "A" || answers[c.id] === "B",
  );
  const maxReachable = allChecksAnswered ? lensStepIdx : checkStepIdx;
  const activeKind = stepsMeta[step]?.kind || "analogy";
  const debateHook = getNodeDebateHook(s.nodeId);

  function goStep(next: number, extra: Record<string, unknown> = {}) {
    setStep(next);
    void run("story", s.id, {
      practiceId: s.practiceId,
      step: next,
      ...extra,
    });
  }

  function pickCheck(checkId: string, choice: "A" | "B") {
    const next = { ...answers, [checkId]: choice };
    setAnswers(next);
    void run("story", s.id, {
      practiceId: s.practiceId,
      step: checkStepIdx,
      checkId,
      choice,
    });
  }

  async function collectAndAdvance() {
    if (!s.storyProgress?.lensCollectedAt) {
      await run("story", s.id, {
        practiceId: s.practiceId,
        step: lensStepIdx,
        collectLens: true,
      });
    }
    void run("transfer", s.id);
  }

  async function collectAndFallback() {
    if (!s.storyProgress?.lensCollectedAt) {
      await run("story", s.id, {
        practiceId: s.practiceId,
        step: lensStepIdx,
        collectLens: true,
      });
    }
    void run("fallback_transfer", s.id);
  }

  async function collectAndFinish() {
    if (!s.storyProgress?.lensCollectedAt) {
      await run("story", s.id, {
        practiceId: s.practiceId,
        step: lensStepIdx,
        collectLens: true,
      });
    }
    onFinishToExplore?.();
  }

  return (
    <div className="panel story-deck">
      <div className="story-stepper" role="tablist" aria-label="原理拆解步骤">
        {stepsMeta.map((m) => (
          <button
            key={m.label}
            type="button"
            role="tab"
            aria-selected={step === m.id}
            className={
              "step-pill " +
              (step === m.id ? "active" : m.id < step ? "done" : "")
            }
            disabled={m.id > maxReachable && m.id > step}
            onClick={() => goStep(m.id)}
          >
            {m.label}
          </button>
        ))}
      </div>

      {activeKind === "analogy" && (
        <div className="story-stage" key="stage-analogy">
          <h2>{story.analogyTitle}</h2>
          <p className="prose story-body">
            <HighlightedText text={story.analogyBody} />
          </p>
          <ConceptExplorer nodeId={s.nodeId} />
          {(!s.nodeId || !HAS_CONCEPT_EXPLORER.has(s.nodeId)) &&
            story.analogyHighlights &&
            story.analogyHighlights.length > 0 && (
              <div className="metric-strip">
                {story.analogyHighlights.map((m, idx) => (
                  <div className={"metric-card tone-" + m.tone} key={idx}>
                    <span className="metric-label">{m.label}</span>
                    <strong className="metric-value">{m.value}</strong>
                  </div>
                ))}
              </div>
            )}
          <div className="actions">
            <button type="button" onClick={() => goStep(1)}>
              看核心机制 →
            </button>
          </div>
        </div>
      )}

      {activeKind === "mechanism" && (
        <div className="story-stage" key="stage-mechanism">
          <h2>{story.mechanismTitle}</h2>
          <p className="prose">
            <HighlightedText text={story.mechanismSummary} />
          </p>
          <p className="glossary-hint">
            提示：点击下方带虚线下划线的术语，可直接弹出释义卡并跳转维基百科。
          </p>
          {story.mechanismPoints && story.mechanismPoints.length > 0 && (
            <ol className="mechanism-points">
              {story.mechanismPoints.map((pt, idx) => (
                <li key={idx}>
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
                {story.contrastRows.map((row, idx) => (
                  <tr key={idx}>
                    <th>{row.label}</th>
                    <td className="cell-surface">
                      <HighlightedText text={row.surface} />
                    </td>
                    <td className="cell-reality">
                      <HighlightedText text={row.reality} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="key-rule-box">
            <span className="eyebrow">核心机制</span>
            <p>
              <HighlightedText text={story.keyRule} />
            </p>
          </div>
          {debateHook && (
            <div className="debate-premise-card">
              <span className="eyebrow">拆开常见说法里的隐含前提（编辑归纳）</span>
              <p className="debate-claim-line">
                <strong>常见流行说法：</strong>
                {debateHook.popularClaim}
              </p>
              <p className="debate-premise-line">
                <strong>省略的前提：</strong>
                <HighlightedText text={debateHook.hiddenPremise} />
              </p>
            </div>
          )}
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(0)}
            >
              ← 上一步
            </button>
            <button type="button" onClick={() => goStep(2)}>
              {hasCase ? "看真实案例解剖 →" : "进入小测辨析 →"}
            </button>
          </div>
        </div>
      )}

      {activeKind === "case" && story.caseWalkthrough && (
        <div className="story-stage" key="stage-case">
          <h2>{story.caseWalkthrough.title}</h2>
          <p className="prose">
            <HighlightedText text={story.caseWalkthrough.context} />
          </p>
          <div className="case-flow">
            {story.caseWalkthrough.steps.map((st, idx) => (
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
              <HighlightedText text={story.caseWalkthrough.verdict} />
            </p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(1)}
            >
              ← 回看原理
            </button>
            <button type="button" onClick={() => goStep(checkStepIdx)}>
              进入小测辨析 →
            </button>
          </div>
        </div>
      )}

      {(activeKind === "analogy" ||
        activeKind === "mechanism" ||
        activeKind === "case") && (
        <SideInquiryBox
          sessionId={s.id}
          nodeId={s.nodeId}
          stepKind={activeKind}
          configured={configured}
          onSideQuestion={onSideQuestion}
        />
      )}

      {activeKind === "checks" && (
        <div className="story-stage" key="stage-checks">
          <h2>用真实情境验一下直觉</h2>
          {story.checks.map((chk, idx) => {
            const picked = answers[chk.id];
            const hit = picked === chk.recommended;
            return (
              <div className="binary-check-card" key={chk.id}>
                <p className="prose">
                  <span className="kw-pill">辨析 {idx + 1}</span>{" "}
                  <HighlightedText text={chk.scenario} />
                </p>
                <p className="question prose">{chk.prompt}</p>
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
                    onClick={() => pickCheck(chk.id, "A")}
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
                    onClick={() => pickCheck(chk.id, "B")}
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
                    role="status"
                  >
                    <span className="signal-icon" aria-hidden="true">
                      {hit ? "✓" : "↗"}
                    </span>
                    <div>
                      <h3>{hit ? "判断准确" : "换个角度看"}</h3>
                      <p>
                        <HighlightedText
                          text={picked === "A" ? chk.feedbackA : chk.feedbackB}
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
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(checkStepIdx - 1)}
            >
              ← 上一步
            </button>
            <button
              type="button"
              disabled={!allChecksAnswered}
              onClick={() => goStep(lensStepIdx, { collectLens: true })}
            >
              {allChecksAnswered ? "收下本课结论卡 →" : "先完成上面的小测辨析"}
            </button>
          </div>
        </div>
      )}

      {activeKind === "lens" && (
        <div className="story-stage" key="stage-lens">
          <article className="lens-card featured-lens">
            <div className="row">
              <h2>{story.lens.title}</h2>
              <span className="pill status-pill">已记入成长档案</span>
            </div>
            <p className="lens-principle">
              <HighlightedText text={story.lens.corePrinciple} />
            </p>
            <div className="lens-compare">
              <div className="compare-trap">
                <span className="compare-label trap">常见误判</span>
                <p>
                  <HighlightedText text={story.lens.trap} />
                </p>
              </div>
              <div className="compare-truth">
                <span className="compare-label truth">实际机制</span>
                <p>
                  <HighlightedText text={story.lens.truth} />
                </p>
              </div>
            </div>
            <ul className="lens-checks">
              {story.lens.checkpoints.map((cp, idx) => (
                <li key={idx}>
                  <HighlightedText text={cp} />
                </li>
              ))}
            </ul>
          </article>
          {s.error && (
            <p role="alert" className="error">
              {s.error}
            </p>
          )}
          <div className="actions lens-exit-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(checkStepIdx)}
            >
              ← 回看小测辨析
            </button>
            <button
              type="button"
              disabled={busy || !!s.pending}
              onClick={() => void collectAndAdvance()}
            >
              {s.error ? "重新生成新题检验 →" : "进入新题检验 →"}
            </button>
            {s.error && hasBackupTransfer(s.nodeId) && (
              <button
                type="button"
                className="secondary"
                disabled={busy || !!s.pending}
                onClick={() => void collectAndFallback()}
              >
                换用内置新题检验（0 秒）
              </button>
            )}
            <button
              type="button"
              className="text-button"
              disabled={busy || !!s.pending}
              onClick={() => void collectAndFinish()}
            >
              收下结论卡，先结束本轮
            </button>
          </div>
        </div>
      )}

      <div className="story-footer-tools">
        <details
          className="optional-deep-practice"
          open={showOptionalPractice}
          onToggle={(e) => setShowOptionalPractice(e.currentTarget.open)}
        >
          <summary>想再加练一道自由文字题？（可选）</summary>
          <TaskCard task={s.guide!.practice} />
          <Answer
            key={s.id + ":" + s.practiceId + ":optional:" + s.turns.length}
            session={s}
            run={run}
            action="practice"
            task={s.guide!.practice}
            label="提交练习"
            busy={busy}
          />
        </details>
        {s.nodeId && (
          <button
            type="button"
            className="text-button"
            disabled={busy || !!s.pending}
            onClick={() => void run("refresh_guide", s.id)}
          >
            换一套 AI 实时生成案例 ↻
          </button>
        )}
      </div>
    </div>
  );
}

function ScaffoldedIndependent({
  session: s,
  task,
  lens,
  run,
  busy,
}: {
  session: PublicSession;
  task: NonNullable<PublicSession["task"]>;
  lens: MentalLens | null;
  run: Run;
  busy: boolean;
}) {
  const stances = task.stanceOptions || [];
  const diagnosticChoices = task.diagnosticChoices || [];
  const hasDiagnosticBoard = diagnosticChoices.length > 0;
  const [stance, setStance] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [checkpoints, setCheckpoints] = useState<string[]>([]);
  const [prose, setProse] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [expression, setExpression] = useState("");
  const [calcResult, setCalcResult] = useState("");

  useEffect(() => {
    setStance("");
    setSelectedIds([]);
    setCheckpoints([]);
    setProse("");
  }, [s.id, task.id]);

  function toggleOptionId(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  function toggleCheckpoint(cp: string) {
    setCheckpoints((prev) =>
      prev.includes(cp) ? prev.filter((x) => x !== cp) : [...prev, cp],
    );
  }

  const chosenReasonTexts = hasDiagnosticBoard
    ? diagnosticChoices
        .filter((c) => selectedIds.includes(c.id))
        .map((c) => c.text)
    : checkpoints;

  const hasStructuredPick =
    (stances.length === 0 || Boolean(stance)) &&
    (hasDiagnosticBoard
      ? selectedIds.length > 0
      : stances.length > 0 || checkpoints.length > 0);
  const canSubmit = !busy && !voiceBusy && (hasStructuredPick || Boolean(prose.trim()));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    const cleanProse = prose.trim();
    const fallbackReasoning =
      cleanProse ||
      (chosenReasonTexts.length
        ? chosenReasonTexts.join("；")
        : stance || "已完成结构化判断。");
    const composed = buildZhihuDraft({
      stance: stance || null,
      checkpoints: chosenReasonTexts,
      reasoning: cleanProse ? cleanProse : fallbackReasoning,
    });
    void run("submit", s.id, {
      taskId: task.id,
      text: composed,
      stance: stance || undefined,
      selectedCheckpoints: chosenReasonTexts,
      ...(hasDiagnosticBoard ? { selectedOptionIds: selectedIds } : {}),
      ...(cleanProse ? { learnerProse: cleanProse } : {}),
    });
  }

  return (
    <form className="scaffolded-form" onSubmit={handleSubmit}>
      {stances.length > 0 && (
        <div className="scaffold-step">
          <div className="scaffold-step-head">
            <span className="step-num">1</span>
            <strong>你的判断</strong>
          </div>
          <div className="stance-cards">
            {stances.map((opt) => (
              <button
                type="button"
                key={opt}
                className={
                  "stance-card-option " + (stance === opt ? "selected" : "")
                }
                onClick={() => setStance(opt)}
              >
                <span className="radio-dot" aria-hidden="true">
                  {stance === opt ? "●" : "○"}
                </span>
                <span>{opt}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {hasDiagnosticBoard ? (
        <div className="scaffold-step">
          <div className="scaffold-step-head">
            <span className="step-num">{stances.length > 0 ? "2" : "1"}</span>
            <strong>挑出站得住的依据</strong>
            <span className="step-hint-tag">内含混淆项 · 勿全选</span>
          </div>
          <div className="choice-check-list">
            {diagnosticChoices.map((opt) => {
              const active = selectedIds.includes(opt.id);
              return (
                <button
                  type="button"
                  key={opt.id}
                  className={
                    "choice-check-card " + (active ? "active" : "")
                  }
                  onClick={() => toggleOptionId(opt.id)}
                >
                  <span className="check-box-icon" aria-hidden="true">
                    {active ? "✓" : ""}
                  </span>
                  <span>{opt.text}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        lens &&
        lens.checkpoints.length > 0 && (
          <div className="scaffold-step">
            <div className="scaffold-step-head">
              <span className="step-num">{stances.length > 0 ? "2" : "1"}</span>
              <strong>选择支撑你判断的要点</strong>
            </div>
            <div className="choice-check-list">
              {lens.checkpoints.map((cp) => {
                const active = checkpoints.includes(cp);
                return (
                  <button
                    type="button"
                    key={cp}
                    className={
                      "choice-check-card " + (active ? "active" : "")
                    }
                    onClick={() => toggleCheckpoint(cp)}
                  >
                    <span className="check-box-icon" aria-hidden="true">
                      {active ? "✓" : ""}
                    </span>
                    <span>
                      <HighlightedText text={cp} />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )
      )}

      {hasNumericalMaterial(task) && (
        <details className="scratchpad">
          <summary>计算草稿</summary>
          <div className="inline">
            <input
              aria-label="计算草稿算式"
              value={expression}
              maxLength={200}
              onChange={(e) => setExpression(e.target.value)}
              placeholder="输入算式，支持括号和四则运算"
            />
            <button
              type="button"
              className="secondary"
              onClick={() => {
                try {
                  setCalcResult(String(calculate(expression)));
                } catch (err) {
                  setCalcResult(
                    err instanceof Error ? err.message : "请检查算式。",
                  );
                }
              }}
            >
              计算
            </button>
          </div>
          {calcResult && (
            <output className="calculation-result" aria-live="polite">
              {calcResult}
            </output>
          )}
        </details>
      )}

      <div className="scaffold-step">
        <div className="scaffold-step-head">
          <span className="step-num">
            {stances.length > 0 && (hasDiagnosticBoard || (lens && lens.checkpoints.length > 0))
              ? "3"
              : "2"}
          </span>
          <strong>用自己的话补写或口述 1–2 句理由</strong>
          <span className="step-hint-tag">
            填写并通过核验 → 计入「已通过检验」与 Lv 晋升；留空仅交选项 → 记为「已辨识」
          </span>
        </div>
        <div className="optional-prose-inner">
          <label className="sr-only" htmlFor="scaffold-prose">
            补充自己的理由（可选）
          </label>
          <textarea
            id="scaffold-prose"
            rows={2}
            maxLength={8000}
            value={prose}
            onChange={(e) => setProse(e.target.value)}
            placeholder="用自己的话解释为什么成立或不成立（填 1–2 句可冲击「已通过检验」；留空也能直接提交选项记为「已辨识」）。"
          />
          <VoiceInput
            disabled={busy}
            onActiveChange={setVoiceBusy}
            onText={(text) => {
              const next = [prose.trimEnd(), text].filter(Boolean).join("\n");
              if (next.length > 8000) return false;
              setProse(next);
              return true;
            }}
          />
        </div>
      </div>

      <div className="actions">
        <button disabled={!canSubmit}>
          {prose.trim()
            ? "提交原话，冲击「已通过检验」 →"
            : hasDiagnosticBoard
              ? "提交选项，先完成「已辨识」 →"
              : "提交，查看量化反馈 →"}
        </button>
      </div>
    </form>
  );
}

export default function Studio({
  session: s,
  progress,
  run,
  busy,
  configured = true,
  onFetchZhihuAnswers,
  onSideQuestion,
  onFinishToExplore,
  onOpenGrowth,
}: {
  session: PublicSession;
  progress?: LearnerProgressSummary;
  run: Run;
  busy: boolean;
  configured?: boolean;
  onFetchZhihuAnswers?: (
    questionUrl: string,
    limit?: number,
  ) => Promise<ZhihuAnswerSummaryResult | undefined>;
  onSideQuestion?: SideQuestionHandler;
  onFinishToExplore?: () => void;
  onOpenGrowth?: () => void;
}) {
  const [extraPractice, setExtraPractice] = useState(false);
  const [debate, setDebate] = useState<ZhihuAnswerSummaryResult | null>(null);
  const [debateLoading, setDebateLoading] = useState(false);
  const latestResponse = s.turns.at(-1)?.response;
  const ready =
    !!latestResponse && practiceSignal(latestResponse).verdict === "ready";
  useEffect(
    () => setExtraPractice(false),
    [s.id, s.practiceId, s.turns.length],
  );
  useEffect(() => {
    setDebate(null);
    setDebateLoading(false);
  }, [s.id, s.originQuestion?.url]);

  async function loadCommunityDebate() {
    if (!onFetchZhihuAnswers || !s.originQuestion?.url || debate || debateLoading)
      return;
    setDebateLoading(true);
    try {
      const res = await onFetchZhihuAnswers(s.originQuestion.url, 3);
      if (res) setDebate(res);
    } finally {
      setDebateLoading(false);
    }
  }
  const a = s.attempts.at(-1),
    index = [
      "planning",
      "diagnostic",
      "preparing",
      "practice",
      "independent",
      "submitted",
      "complete",
    ].indexOf(s.stage);
  const generation =
    s.stage === "planning"
      ? "plan"
      : s.stage === "preparing"
        ? s.mode === "recall" && !s.recallAssisted
          ? "transfer"
          : "guide"
        : s.stage === "submitted"
          ? "evaluate"
          : null;

  const debateHook = getNodeDebateHook(s.nodeId);
  const echoQuestion = s.targetQuestion || s.originQuestion;
  const autoDraft =
    a && !a.contribution.text
      ? buildZhihuDraft({
          questionTitle: echoQuestion?.title,
          popularClaim: debateHook?.popularClaim,
          hiddenPremise: debateHook?.hiddenPremise,
          stance: a.stance,
          checkpoints: a.selectedCheckpoints,
          reasoning: a.learnerProse || a.text,
        })
      : a?.contribution.text || "";

  const quantized = a?.assessment
    ? scoreAssessment(a.assessment, { assisted: a.assisted })
    : null;

  return (
    <section className="studio">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            {s.mode === "recall" ? "24 小时回访" : "本次探索"}
          </span>
          <h1>{s.plan?.title || s.topic}</h1>
        </div>
        <span className="pill">
          {s.plan?.minutes || s.preferences.minutes} 分钟
        </span>
      </div>

      {s.originQuestion && (
        <div className="origin-question-stack">
          <div className="origin-question-bar">
            <span className="kw-pill">知乎原题</span>
            <a
              href={s.originQuestion.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {s.originQuestion.title} ↗
            </a>
          </div>
          {onFetchZhihuAnswers && (
            <details
              className="community-debate-box"
              onToggle={(e) => {
                if (e.currentTarget.open) void loadCommunityDebate();
              }}
            >
              <summary>知乎原帖正在讨论什么（展开查看社区观点摘要）</summary>
              {debateLoading && (
                <p className="subtle">正在从知乎读取公开回答摘要…</p>
              )}
              {debate && debate.items.length > 0 && (
                <div className="debate-list">
                  {debate.items.map((item, idx) => (
                    <article className="debate-item" key={item.url}>
                      <span className="debate-index">观点 {idx + 1}</span>
                      <p>{item.summary}</p>
                      <a
                        className="text-link"
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        查看该回答 ↗
                      </a>
                    </article>
                  ))}
                  <p className="subtle debate-disclaimer">{debate.note}</p>
                </div>
              )}
              {debate && debate.items.length === 0 && !debateLoading && (
                <p className="subtle">{debate.note}</p>
              )}
            </details>
          )}
        </div>
      )}

      <div className="progress" aria-label="学习进度">
        {["直觉起步", "机制推演", "新题检验", "收官复盘"].map((t, i) => (
          <span
            key={t}
            className={
              (index >= 6 ? 3 : index >= 4 ? 2 : index >= 2 ? 1 : 0) === i
                ? "active"
                : ""
            }
          >
            {t}
          </span>
        ))}
      </div>
      {s.plan && <p className="goal">{s.plan.goal}</p>}
      <SourceDisclosure sources={s.sources} />
      {s.readingBrief && s.stage !== "independent" && (
        <details className="reading-brief-box">
          <summary>延伸短文 · {s.readingBrief.title}</summary>
          <div className="reading-brief-body">
            <p className="reading-brief-lead">{s.readingBrief.lead}</p>
            {s.readingBrief.paragraphs.map((para, idx) => (
              <p key={idx}>{para}</p>
            ))}
            <p className="reading-brief-takeaway">
              <strong>核心要点：</strong>
              {s.readingBrief.takeaway}
            </p>
            <a
              className="text-link"
              href={s.readingBrief.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              参考权威出处：{s.readingBrief.sourceLabel} ↗
            </a>
          </div>
        </details>
      )}

      {s.pending ? (
        <div className="panel waiting" role="status">
          <span className="spinner" />{" "}
          {s.pending.operation === "evaluate"
            ? "正在核对你的判断与依据…"
            : s.pending.operation === "transfer"
              ? "正在生成并核验跨场景新题（约 20 秒）…"
              : s.pending.operation === "coach"
                ? "正在核对你的思路…"
                : "正在准备原理与案例卡片…"}
          <button
            className="text-button"
            onClick={() =>
              void run("cancel", s.id, { requestId: s.pending!.requestId })
            }
          >
            停止
          </button>
        </div>
      ) : generation ? (
        <div className="panel waiting">
          <p>{s.error || "正在准备…"}</p>
          {s.error && (
            <div className="actions">
              <button
                disabled={busy}
                onClick={() =>
                  void run(generation, s.id, {
                    ...(generation === "evaluate" ? { attemptId: a?.id } : {}),
                  })
                }
              >
                重试
              </button>
              {onFinishToExplore && (
                <button
                  type="button"
                  className="text-button"
                  onClick={onFinishToExplore}
                >
                  先返回首页
                </button>
              )}
            </div>
          )}
        </div>
      ) : null}

      {s.stage === "diagnostic" && (
        <div className="panel diagnostic-panel">
          {debateHook && (
            <div className="card0-debate-banner">
              <span className="eyebrow">常见流行说法 · 编辑归纳 · 先听再判</span>
              <p>{debateHook.popularClaim}</p>
            </div>
          )}
          {s.plan?.diagnosticChoice ? (
            <div className="binary-hook">
              <p className="prose hook-scenario">
                <HighlightedText text={s.plan.diagnosticChoice.scenario} />
              </p>
              <h2>{s.plan.diagnosticChoice.prompt}</h2>
              <div className="binary-options">
                <button
                  type="button"
                  className="binary-option"
                  disabled={busy}
                  onClick={() =>
                    void run("diagnose", s.id, {
                      text: `直觉选择 A：${s.plan!.diagnosticChoice!.optionA}`,
                      instantGuide: true,
                    })
                  }
                >
                  <strong>A</strong>
                  <span>{s.plan.diagnosticChoice.optionA}</span>
                </button>
                <button
                  type="button"
                  className="binary-option"
                  disabled={busy}
                  onClick={() =>
                    void run("diagnose", s.id, {
                      text: `直觉选择 B：${s.plan!.diagnosticChoice!.optionB}`,
                      instantGuide: true,
                    })
                  }
                >
                  <strong>B</strong>
                  <span>{s.plan.diagnosticChoice.optionB}</span>
                </button>
              </div>
              <details className="optional-prose-box">
                <summary>补充自己的直觉或语音（可选，点上方 A/B 已可直接开始）</summary>
                <Answer
                  session={s}
                  run={run}
                  action="diagnose"
                  key={s.id + ":diagnostic"}
                  label="从这里开始"
                  busy={busy}
                />
              </details>
            </div>
          ) : (
            <>
              <h2>{s.plan?.diagnosticQuestion}</h2>
              <Answer
                session={s}
                run={run}
                action="diagnose"
                key={s.id + ":diagnostic"}
                label="从这里开始"
                busy={busy}
              />
            </>
          )}
        </div>
      )}

      {s.stage === "practice" && s.guide && (
        s.guide.story ? (
          <StoryCardDeck
            session={s}
            story={s.guide.story}
            run={run}
            busy={busy}
            configured={configured}
            onSideQuestion={onSideQuestion}
            onFinishToExplore={onFinishToExplore}
          />
        ) : (
          <div className="panel">
            <span className="eyebrow">理解一下，再动手</span>
            <h2>{s.guide.insight}</h2>
            <p className="prose">{s.guide.explanation}</p>
            <details>
              <summary>看一个例子</summary>
              <p className="prose">{s.guide.example}</p>
            </details>
            <TaskCard task={s.guide.practice} />
            {s.turns.length > 1 && (
              <details className="practice-history">
                <summary>前几次尝试（{s.turns.length - 1}）</summary>
                {s.turns.slice(0, -1).map((t) => (
                  <div className="past-turn" key={t.id}>
                    <p className="prose">{t.text}</p>
                    <p className="subtle prose">
                      {t.response?.feedback || "反馈未完成"}
                    </p>
                  </div>
                ))}
              </details>
            )}
            {s.turns.slice(-1).map((t) => (
              <div className="turn" key={t.id}>
                <p className="caption">你的尝试</p>
                <p className="prose">{t.text}</p>
                {t.response ? (
                  <>
                    <div
                      className={
                        "practice-signal " + practiceSignal(t.response).verdict
                      }
                      role="status"
                    >
                      <span className="signal-icon" aria-hidden="true">
                        {practiceSignal(t.response).verdict === "ready"
                          ? "✓"
                          : practiceSignal(t.response).verdict === "rethink"
                            ? "↺"
                            : "↗"}
                      </span>
                      <div>
                        <h3>{practiceSignal(t.response).headline}</h3>
                        {practiceSignal(t.response).highlight && (
                          <p>{practiceSignal(t.response).highlight}</p>
                        )}
                      </div>
                    </div>
                    <details>
                      <summary>看具体反馈</summary>
                      <p className="prose">{t.response.feedback}</p>
                      {t.response.hint && (
                        <p className="subtle prose">{t.response.hint}</p>
                      )}
                    </details>
                  </>
                ) : (
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void run("coach", s.id, {
                        practiceId: s.practiceId,
                        turnId: t.id,
                      })
                    }
                  >
                    获得反馈
                  </button>
                )}
              </div>
            ))}
            {s.error && (
              <p role="alert" className="error">
                {ready
                  ? "练习已经答在点上。下一步任务暂未生成，可以点“下一步”继续。"
                  : s.error}
              </p>
            )}
            {s.turns.length < 8 && (!ready || extraPractice) && (
              <Answer
                key={s.id + ":" + s.practiceId + ":" + s.turns.length}
                session={s}
                run={run}
                action="practice"
                task={s.guide.practice}
                label={s.turns.length ? "再试一下" : "提交练习"}
                busy={busy}
              />
            )}{" "}
            {ready && !extraPractice && s.turns.length < 8 && (
              <button
                className="text-button"
                onClick={() => setExtraPractice(true)}
              >
                我想再练一次
              </button>
            )}
            {s.turns.length > 0 && (
              <div className="actions">
                <button
                  className={ready ? "" : "secondary"}
                  disabled={busy || !!s.pending}
                  onClick={() => void run("transfer", s.id)}
                >
                  {ready ? "下一步：独立应用 →" : "先独立试试 →"}
                </button>
              </div>
            )}
          </div>
        )
      )}

      {s.stage === "independent" && s.task && (
        <div className="panel">
          {s.mentalLens && (
            <details className="pinned-lens">
              <summary>查看本课结论卡 · {s.mentalLens.title}</summary>
              <ul className="lens-checks compact">
                {s.mentalLens.checkpoints.map((cp, i) => (
                  <li key={i}>
                    <HighlightedText text={cp} />
                  </li>
                ))}
              </ul>
            </details>
          )}
          {s.error && (
            <p role="alert" className="error">
              {s.error}
            </p>
          )}
          <TaskCard task={s.task} hideNote />
          {(s.task.stanceOptions && s.task.stanceOptions.length > 0) ||
          (s.task.diagnosticChoices && s.task.diagnosticChoices.length > 0) ? (
            <ScaffoldedIndependent
              session={s}
              task={s.task}
              lens={s.mentalLens}
              run={run}
              busy={busy}
            />
          ) : (
            <Answer
              session={s}
              run={run}
              action="submit"
              key={s.id + ":independent:" + s.task.id}
              task={s.task}
              label="提交，查看反馈"
              input={{ taskId: s.task.id }}
              busy={busy}
            />
          )}
          <div className="independent-aux">
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void run("help", s.id, { taskId: s.task!.id })}
            >
              需要帮助
            </button>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void run("transfer", s.id)}
            >
              换一道新题
            </button>
            {s.error && hasBackupTransfer(s.nodeId) && (
              <button
                type="button"
                className="text-button"
                disabled={busy}
                onClick={() => void run("fallback_transfer", s.id)}
              >
                换用内置新题检验（0 秒）
              </button>
            )}
            {onFinishToExplore && (
              <button
                type="button"
                className="text-button"
                onClick={onFinishToExplore}
              >
                先结束本轮，返回首页
              </button>
            )}
            {s.task.resourceNote && (
              <details className="inline-note-disclosure">
                <summary>材料说明</summary>
                <p className="subtle">{s.task.resourceNote}</p>
              </details>
            )}
          </div>
        </div>
      )}

      {(s.stage === "submitted" || s.stage === "complete") && a && (
        <div className="panel">
          {a.assessment && quantized && (
            <>
              <AssessmentResult
                quantized={quantized}
                eligible={a.assessment.eligible}
                recognized={
                  a.assessment.verdict === "pass" &&
                  !a.assessment.eligible &&
                  !a.assisted
                }
                nextAction={a.assessment.nextAction}
                expression={a.assessment.expression}
              />

              {(() => {
                const unlockedTerms = extractGlossaryTerms(
                  [
                    s.mentalLens?.corePrinciple || "",
                    s.mentalLens?.truth || "",
                    s.guide?.story?.keyRule || "",
                    ...(s.guide?.story?.mechanismPoints || []),
                    s.guide?.story?.caseWalkthrough?.verdict || "",
                  ],
                  4,
                );
                const passed = a.assessment.verdict === "pass";
                const isRecognized =
                  passed && !a.assessment.eligible && !a.assisted;
                const elapsedMin = Math.round(
                  Math.max(0, a.createdAt - s.createdAt) / 60000,
                );
                const elapsedLabel =
                  elapsedMin >= 1 ? ` · 本次用时约 ${elapsedMin} 分钟` : "";
                const userAnswerText =
                  a.learnerProse?.trim() ||
                  (a.selectedCheckpoints && a.selectedCheckpoints.length > 0
                    ? `选出的依据：${a.selectedCheckpoints.join("；")}`
                    : a.text.trim());
                return (
                  <div
                    className="mastery-recap-card"
                    role="region"
                    aria-label="本次前后作答对照"
                  >
                    <span className="eyebrow">
                      本次前后对照 · 起点直觉 vs 本次实际作答{elapsedLabel}
                    </span>
                    <div className="recap-grid">
                      <div className="recap-col recap-before">
                        <span className="recap-label">起点的初始直觉（你的原话）</span>
                        <p>{s.diagnosis.trim() || "直接进入机制推演"}</p>
                      </div>
                      <div
                        className={
                          "recap-col " +
                          (passed && a.assessment.eligible
                            ? "recap-after"
                            : "recap-pending")
                        }
                      >
                        <span className="recap-label">
                          {passed
                            ? a.assessment.eligible
                              ? "本次新题检验 · 你的实际作答（已通过检验）"
                              : isRecognized
                                ? "本次新题检验 · 你的实际作答（已辨识 · 仅选项通过）"
                                : "本次新题检验 · 你的实际作答（辅助通过 · 待独立复检）"
                            : "本次新题检验 · 你的实际作答（尚未过关）"}
                        </span>
                        {a.stance && (
                          <p className="recap-user-stance">
                            <strong>你的判断：</strong>
                            {a.stance}
                          </p>
                        )}
                        <p>{userAnswerText}</p>
                        {!passed && quantized.gaps.length > 0 && (
                          <div className="recap-unmet-box">
                            <span className="recap-unmet-title">
                              以下要点本次尚未证成：
                            </span>
                            <ul>
                              {quantized.gaps.slice(0, 3).map((g) => (
                                <li key={g.id}>{g.description}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                    {(s.mentalLens || s.guide?.story?.caseWalkthrough?.title) && (
                      <div className="recap-ref-divider">
                        <span className="recap-label">
                          本课结论卡（教材对照，不代表自动掌握）
                        </span>
                        {s.mentalLens && (
                          <p className="recap-case-ref">
                            <strong>{s.mentalLens.title}：</strong>
                            <HighlightedText text={s.mentalLens.corePrinciple} />
                          </p>
                        )}
                        {s.guide?.story?.caseWalkthrough?.title && (
                          <p className="recap-case-ref">
                            现实案例参考：{s.guide.story.caseWalkthrough.title}
                          </p>
                        )}
                      </div>
                    )}
                    {unlockedTerms.length > 0 && (
                      <div className="recap-terms">
                        <span className="recap-label">
                          本课涉及的术语词条（点击查看释义与维基百科）
                        </span>
                        <div className="recap-term-list">
                          {unlockedTerms.map((entry) => (
                            <GlossaryTermChip
                              key={entry.id}
                              label={entry.term}
                              entry={entry}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="zhihu-echo-panel">
                <span className="eyebrow">首尾呼应 · 回到知乎</span>
                {echoQuestion && (
                  <div className="echo-question-card">
                    <p className="question">{echoQuestion.title}</p>
                    <a
                      className="secondary-link"
                      href={echoQuestion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      去知乎原题 ↗
                    </a>
                  </div>
                )}
                <SavedText
                  key={a.id + "contribution:" + a.contribution.text.length}
                  label="知乎回答草稿"
                  value={autoDraft}
                  savedValue={a.contribution.text}
                  save={(text) =>
                    run("contribution", s.id, { attemptId: a.id, text })
                  }
                />
                <div className="echo-actions">
                  {(a.contribution.text || autoDraft) && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={async () => {
                        const textToCopy = a.contribution.text || autoDraft;
                        if (!a.contribution.text) {
                          await run("contribution", s.id, {
                            attemptId: a.id,
                            text: textToCopy,
                          });
                        }
                        try {
                          await navigator.clipboard.writeText(textToCopy);
                          await run("copied", s.id, { attemptId: a.id });
                        } catch {
                          alert("未能复制，请选中文字手动复制。");
                        }
                      }}
                    >
                      {a.contribution.copiedAt ? "✓ 已复制草稿" : "复制回答草稿"}
                    </button>
                  )}
                  {s.originQuestion &&
                    s.targetQuestion &&
                    s.originQuestion.url !== s.targetQuestion.url && (
                      <a
                        className="text-button"
                        href={s.originQuestion.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        打开起点原问题 ↗
                      </a>
                    )}
                </div>
              </div>

              <details>
                <summary>查看原题与原始作答</summary>
                <TaskCard task={a.task} />
                <p className="prose original">{a.text}</p>
                <SavedText
                  key={a.id + "revision"}
                  label="回看修订笔记"
                  value={a.revision}
                  savedValue={a.revision}
                  save={(text) =>
                    run("revision", s.id, { attemptId: a.id, text })
                  }
                />
              </details>

              <div
                className="session-finish-card"
                role="region"
                aria-label="本轮学习收官与当前路线图位置"
              >
                <div className="finish-head">
                  <div>
                    <span className="eyebrow">本轮收官 · 学习路线图位置</span>
                    <h3>
                      {a.assessment.verdict === "pass" && a.assessment.eligible
                        ? "这一轮已通过新题检验，可以告一段落"
                        : a.assessment.verdict === "pass" && !a.assisted
                          ? "已完成选项辨识；可先收尾，或补写原话升级通过"
                          : "本轮记录已保存，可先收尾或换题巩固"}
                    </h3>
                  </div>
                  <span className="pill status-pill">
                    {a.assessment.verdict === "pass" && a.assessment.eligible
                      ? "已通过检验"
                      : a.assessment.verdict === "pass" && !a.assisted
                        ? "已辨识 · 暂不计入晋升"
                        : a.assessment.verdict === "pass"
                          ? "辅助通过 · 待独立复检"
                          : "本次未过关"}
                  </span>
                </div>
                <p className="finish-summary">
                  本轮完成主题：<strong>{s.plan?.title || s.topic}</strong>
                  {s.recalls.some((r) => !r.completedAt) && (
                    <>
                      {" "}
                      · 已预约 24 小时后隔天回访（
                      {new Date(
                        s.recalls.find((r) => !r.completedAt)!.dueAt,
                      ).toLocaleString("zh-CN", {
                        month: "numeric",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      解锁）
                    </>
                  )}
                </p>

                {progress && (
                  <div className="finish-roadmap-block">
                    <div className="finish-roadmap-strip" aria-label="四阶学习路线图进度">
                      {progress.levelProfile.levels.map((lv) => (
                        <div
                          key={lv.level}
                          className={
                            "finish-roadmap-step " +
                            (lv.level === progress.levelProfile.current
                              ? "current"
                              : lv.level < progress.levelProfile.current
                                ? "completed"
                                : "")
                          }
                        >
                          <span className="roadmap-lv">Lv.{lv.level}</span>
                          <strong>{lv.subtitle}</strong>
                          <span className="roadmap-count">
                            {lv.verifiedCount} / {lv.totalNodes}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="subtle finish-roadmap-note">
                      当前位于 <strong>{progress.levelProfile.title}</strong>（已验证{" "}
                      {progress.levelProfile.verifiedTotal} / {progress.nodes.length}{" "}
                      个主题）· {progress.levelProfile.nextMilestoneText}
                    </p>
                  </div>
                )}

                <div className="finish-actions">
                  {onFinishToExplore && (
                    <button type="button" onClick={onFinishToExplore}>
                      完成本次学习，返回首页
                    </button>
                  )}
                  {onOpenGrowth && (
                    <button
                      type="button"
                      className="secondary"
                      onClick={onOpenGrowth}
                    >
                      查看我的成长档案 →
                    </button>
                  )}
                  <button
                    type="button"
                    className="text-button"
                    disabled={busy}
                    onClick={() => void run("retry", s.id)}
                  >
                    {a.assessment.verdict === "pass" &&
                    !a.assessment.eligible &&
                    !a.assisted
                      ? "再换一道新题，用原话冲击「已通过检验」"
                      : "再换一道新题巩固"}
                  </button>
                </div>
              </div>
            </>
          )}
          {!a.assessment && (
            <details open>
              <summary>本次题目与原始作答</summary>
              <TaskCard task={a.task} />
              <p className="prose original">{a.text}</p>
            </details>
          )}
        </div>
      )}

      {s.attempts.length > 1 && (
        <details className="panel">
          <summary>更早的尝试（{s.attempts.length - 1}）</summary>
          {s.attempts.slice(0, -1).map((a) => (
            <details key={a.id}>
              <summary>
                {a.task.title} ·{" "}
                {new Date(a.createdAt).toLocaleDateString("zh-CN")}
              </summary>
              <p className="prose">{a.text}</p>
              <p>{a.assessment?.summary}</p>
              {a.revision && <p className="prose">修改：{a.revision}</p>}
            </details>
          ))}
        </details>
      )}
    </section>
  );
}

function SavedText({
  label,
  value,
  savedValue,
  save,
}: {
  label: string;
  value: string;
  savedValue: string;
  save: (text: string) => Promise<void>;
}) {
  const [text, setText] = useState(value);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(text);
      }}
    >
      <label>
        {label}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={4}
          maxLength={16000}
        />
      </label>
      <button
        className="secondary"
        disabled={text === savedValue || !text.trim()}
      >
        保存
      </button>
    </form>
  );
}

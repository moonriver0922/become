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
import { formatKnowledgeCoordinate } from "../../src/domains/finance/taxonomy";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { Run } from "./types";
import Answer from "./Answer";
import AssessmentResult from "./AssessmentResult";
import ConceptExplorer, { HAS_CONCEPT_EXPLORER } from "./ConceptExplorer";
import WorkingCapitalPractice from "./WorkingCapitalPractice";
import {ContinueLearning,PersonalPathMap} from "./ExplorationPath";
import {isPilotNode,workingCapitalNode,type Continuation} from "../../src/domain/continuous-exploration";
import HighlightedText from "./HighlightedText";
import type { ZhihuAnswerSummaryResult } from "../../src/server/zhihu/questions";
import SourceDisclosure from "./SourceDisclosure";
import TaskMaterial from "./TaskMaterial";
import VoiceInput from "./VoiceInput";
import {
  ProfitDiagnosticBeat,
  ProfitFinishDiaryBeat,
  ProfitPracticeBeat,
} from "./ProfitPracticeWorkbench";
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
      <h2 className="task-title"><HighlightedText text={task.title} neutral/></h2>
      {task.context && <p className="task-context"><HighlightedText text={task.context} neutral/></p>}
      <TaskMaterial material={task.material} tables={task.tables} />
      <div className="task-prompt-bar">
        <p><HighlightedText text={task.question} neutral/></p>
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
  userObjection?: string,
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
    <details className="side-inquiry-toggle" aria-label="课中反问">
      <summary>对这一步有疑问？提个反问</summary>
      <div className="side-inquiry-box">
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
                : "连接模型服务后可随时追问"
            }
          />
          <button
            type="submit"
            className="secondary"
            disabled={asking || !draft.trim() || !configured || !onSideQuestion}
          >
            {asking ? "思考中…" : "追问"}
          </button>
        </form>
        {err && <p className="error side-inquiry-error">{err}</p>}
        {qaList.length > 0 && (
          <div className="side-qa-list">
            {qaList.map((item, idx) => (
              <div className="side-qa-card" key={idx}>
                <p className="side-qa-q">{item.question}</p>
                <p className="side-qa-a">
                  <HighlightedText text={item.answer} />
                </p>
                <p className="side-qa-takeaway">
                  <HighlightedText text={item.takeaway} />
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}

function StoryCardDeck({
  session: s,
  story,
  run,
  busy,
  configured = true,
  personalSummary,
  onPersonalSummary,
  onSideQuestion,
  onFinishToExplore,
}: {
  session: PublicSession;
  story: StoryGuide;
  run: Run;
  busy: boolean;
  configured?: boolean;
  personalSummary?: string | null;
  onPersonalSummary?: (summary: string) => void;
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

  useEffect(() => {
    setStep(Math.min(s.storyProgress?.step ?? 0, lensStepIdx));
    setAnswers(s.storyProgress?.checkAnswers || {});
  }, [s.id, s.practiceId, lensStepIdx]);

  const allChecksAnswered = story.checks.every(
    (c) => answers[c.id] === "A" || answers[c.id] === "B",
  );
  const maxReachable = allChecksAnswered ? lensStepIdx : checkStepIdx;
  const activeKind = stepsMeta[step]?.kind || "analogy";

  function goStep(next: number, extra: Record<string, unknown> = {}) {
    setStep(next);
    void run("story", s.id, {
      practiceId: s.practiceId,
      step: next,
      ...extra,
    });
  }

  function pickCheck(checkId: string, choice: "A" | "B") {
    setAnswers((prev) => ({ ...prev, [checkId]: choice }));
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
          <ConceptExplorer
            nodeId={s.nodeId}
            onPersonalSummary={onPersonalSummary}
          />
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
            <p>
              <HighlightedText text={story.keyRule} />
            </p>
          </div>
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
            <h2>{story.lens.title}</h2>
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
          {personalSummary && (
            <p className="personal-calc-carry">你的测算：{personalSummary}</p>
          )}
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
              ← 回看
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
    </div>
  );
}

function ScaffoldedIndependent({
  session: s,
  task,
  lens,
  personalSummary,
  alwaysShowTools = false,
  pathBFirst = false,
  run,
  busy,
}: {
  session: PublicSession;
  task: NonNullable<PublicSession["task"]>;
  lens: MentalLens | null;
  personalSummary?: string | null;
  alwaysShowTools?: boolean;
  pathBFirst?: boolean;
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
  const [scaffoldOpened, setScaffoldOpened] = useState(false);
  const [expression, setExpression] = useState("");
  const [calcResult, setCalcResult] = useState("");

  useEffect(() => {
    setStance("");
    setSelectedIds([]);
    setCheckpoints([]);
    setProse("");
    setScaffoldOpened(false);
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
      ...(pathBFirst && scaffoldOpened ? { scaffoldOpened: true } : {}),
    });
  }

  const structuredScaffold = (
    <>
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
                <span><HighlightedText text={opt} neutral/></span>
              </button>
            ))}
          </div>
        </div>
      )}

      {hasDiagnosticBoard ? (
        <div className="scaffold-step">
          <div className="scaffold-step-head">
            <span className="step-num">{stances.length > 0 ? "2" : "1"}</span>
            <strong>支撑依据</strong>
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
                  <span><HighlightedText text={opt.text} neutral/></span>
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
    </>
  );

  const scratchpadBlock = (alwaysShowTools || hasNumericalMaterial(task)) && (
    <details className="scratchpad" open={alwaysShowTools}>
      <summary>中性计算草稿</summary>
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
  );

  return (
    <form className="scaffolded-form" onSubmit={handleSubmit}>
      {personalSummary && (
        <p className="personal-calc-carry">你刚才的测算：{personalSummary}</p>
      )}

      {pathBFirst ? (
        <>
          <div className="scaffold-step path-b-primary">
            <div className="scaffold-step-head">
              <strong>用你自己的话写出判断与核验项</strong>
            </div>
            <div className="optional-prose-inner">
              <label className="sr-only" htmlFor="scaffold-prose">
                写出你的独立判断
              </label>
              <textarea
                id="scaffold-prose"
                rows={4}
                maxLength={8000}
                value={prose}
                onChange={(e) => setProse(e.target.value)}
                placeholder="直接说说你的判断：这条说法站得住吗？核心机制是什么，拍板前还需要核查哪张表或哪项数据？"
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

          {(stances.length > 0 || hasDiagnosticBoard) && (
            <details
              className="path-a-scaffold"
              onToggle={(e) => {
                if (e.currentTarget.open && !s.scaffoldSeen) {
                  setScaffoldOpened(true);
                  void run("expose_scaffold",s.id,{taskId:task.id});
                }
              }}
            >
              <summary>暂时没头绪？展开几个争议观点帮我找切入点</summary>
              <div className="path-a-scaffold-body">
                <p className="subtle">
                  你可以借下面的观点理顺切入点；展开参考后无论直接勾选还是整理成自己的话，都会获得完整点评并如实记为「参考观点后完成」（如需纯独立能力证据，之后可一键换一道未曝光的新情境）。
                </p>
                {s.scaffoldSeen ? structuredScaffold : <span role="status">正在记录本次参考…</span>}
              </div>
            </details>
          )}

          {scratchpadBlock}
        </>
      ) : (
        <>
          {structuredScaffold}
          {scratchpadBlock}
          <div className="scaffold-step">
            <div className="scaffold-step-head">
              <span className="step-num">
                {stances.length > 0 &&
                (hasDiagnosticBoard || (lens && lens.checkpoints.length > 0))
                  ? "3"
                  : "2"}
              </span>
              <strong>用自己的话写一两句理由</strong>
              <span className="subtle-inline">选填</span>
            </div>
            <div className="optional-prose-inner">
              <label className="sr-only" htmlFor="scaffold-prose">
                补充自己的理由（选填）
              </label>
              <textarea
                id="scaffold-prose"
                rows={2}
                maxLength={8000}
                value={prose}
                onChange={(e) => setProse(e.target.value)}
                placeholder="为什么这么判断？"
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
        </>
      )}

      <div className="actions">
        <button disabled={!canSubmit}>提交</button>
      </div>
    </form>
  );
}

export default function Studio({
  session: s,
  allSessions,
  explorationPaths,
  progress,
  run,
  busy,
  configured = true,
  onFetchZhihuAnswers,
  onSideQuestion,
  onFinishToExplore,
  onOpenGrowth,
  onStartNode,
  onOpenSession,
}: {
  onOpenSession?: (id:string)=>void;
  session: PublicSession;
  allSessions?: PublicSession[];
  explorationPaths?: Record<string,Continuation>;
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
  onStartNode?: (nodeId: string) => void;
}) {
  const [extraPractice, setExtraPractice] = useState(false);
  const [debate, setDebate] = useState<ZhihuAnswerSummaryResult | null>(null);
  const [debateLoading, setDebateLoading] = useState(false);
  const [personalSummary, setPersonalSummary] = useState<string | null>(null);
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
    setPersonalSummary(null);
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

  const echoQuestion = s.originQuestion || s.targetQuestion;
  const autoDraft =
    a && !a.contribution.text
      ? buildZhihuDraft({
          questionTitle: echoQuestion?.title,
          personalSummary,
          stance: a.stance,
          checkpoints: a.selectedCheckpoints,
          reasoning:
            a.learnerProse?.trim() ||
            (a.selectedCheckpoints && a.selectedCheckpoints.length > 0
              ? a.selectedCheckpoints.join("；")
              : a.text),
        })
      : a?.contribution.text || "";

  const quantized = a?.assessment
    ? scoreAssessment(a.assessment, { assisted: a.assisted })
    : null;
  const isProfitPracticeSpace = s.nodeId === "FIN-PROFIT";
  const knowledgeCoordinate = formatKnowledgeCoordinate(s.nodeId);
  const hasReferenceDrawer = Boolean(
    !isProfitPracticeSpace && !(s.stage === "independent" && isPilotNode(s.nodeId)) &&
      (s.originQuestion ||
        s.sources ||
        (s.readingBrief && s.stage !== "independent")),
  );

  return (
    <section
      className={
        "studio minimal-studio" +
        (isProfitPracticeSpace ? " practice-space-studio" : "")
      }
    >
      {(isPilotNode(s.nodeId) || s.continuation) && !["independent","submitted"].includes(s.stage) && <div className="question-origin">
        {s.originQuestion && <a href={s.originQuestion.url} target="_blank" rel="noreferrer">{s.originQuestion.source==="user_pasted"?"你带来的知乎问题":"知乎原题"} · {s.originQuestion.title} ↗</a>}
        {!s.originQuestion && <p>{s.topic}</p>}
        {s.continuation && <><small>{s.continuation.reason}</small><blockquote>{s.continuation.judgment}</blockquote><h2>{s.continuation.followUp}</h2></>}
      </div>}
      {(!isProfitPracticeSpace ||
        (s.stage !== "diagnostic" && s.stage !== "practice")) && (
        <div className="section-heading minimal-studio-head">
          <div className="studio-title-stack">
            {knowledgeCoordinate && (
              <span className="workbench-eyebrow knowledge-coord-crumb">
                金融学 · {knowledgeCoordinate}
              </span>
            )}
            <h1>
              {isProfitPracticeSpace
                ? "为什么一家公司赚了钱，却可能发不出工资？"
                : s.plan?.title || s.topic}
            </h1>
          </div>
          {hasReferenceDrawer && (
            <details
              className="reference-drawer"
              onToggle={(e) => {
                if (
                  e.currentTarget.open &&
                  s.originQuestion &&
                  onFetchZhihuAnswers
                ) {
                  void loadCommunityDebate();
                }
              }}
            >
              <summary>参考与原帖</summary>
              <div className="reference-drawer-body">
                {s.originQuestion && (
                  <div className="reference-block">
                    <a
                      className="text-link"
                      href={s.originQuestion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      知乎原帖：{s.originQuestion.title} ↗
                    </a>
                    {debateLoading && (
                      <p className="subtle">正在读取公开回答摘要…</p>
                    )}
                    {debate && debate.items.length > 0 && (
                      <div className="debate-list">
                        {debate.items.map((item, idx) => (
                          <article className="debate-item" key={item.url}>
                            <span className="debate-index">回答 {idx + 1}</span>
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
                    )}
                  </div>
                )}
                {s.readingBrief && s.stage !== "independent" && (
                  <div className="reference-block">
                    <strong>延伸短文 · {s.readingBrief.title}</strong>
                    <p>{s.readingBrief.lead}</p>
                    {s.readingBrief.paragraphs.map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                    <p className="reading-brief-takeaway">
                      {s.readingBrief.takeaway}
                    </p>
                    <a
                      className="text-link"
                      href={s.readingBrief.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.readingBrief.sourceLabel} ↗
                    </a>
                  </div>
                )}
                <SourceDisclosure sources={s.sources} />
              </div>
            </details>
          )}
        </div>
      )}

      {!isProfitPracticeSpace && (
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

      {s.stage === "diagnostic" &&
        (isProfitPracticeSpace ? (
          <ProfitDiagnosticBeat session={s} run={run} busy={busy} />
        ) : (
          <div className="panel diagnostic-panel">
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
                <summary>或者写一句你自己的想法</summary>
                <Answer
                  session={s}
                  run={run}
                  action="diagnose"
                  key={s.id + ":diagnostic"}
                  label="开始"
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
                label="开始"
                busy={busy}
              />
            </>
          )}
        </div>
        ))}

      {s.stage === "practice" && s.guide &&
        (s.nodeId === workingCapitalNode ? <WorkingCapitalPractice key={s.id} session={s} run={run} busy={busy} onFinish={onFinishToExplore}/> : isProfitPracticeSpace ? (
          <ProfitPracticeBeat
            session={s}
            run={run}
            busy={busy}
            configured={configured}
            onFetchZhihuAnswers={onFetchZhihuAnswers}
            onFinishToExplore={onFinishToExplore}
            onPersonalSummary={setPersonalSummary}
          />
        ) : s.guide.story ? (
          <StoryCardDeck
            session={s}
            story={s.guide.story}
            run={run}
            busy={busy}
            configured={configured}
            personalSummary={personalSummary}
            onPersonalSummary={setPersonalSummary}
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
          {isPilotNode(s.nodeId) ? (
            <div className="challenge-boundary-banner" role="status">
              <strong>独立检验</strong>
              <span>
                已收起探索过程与 AI 提示，以下由你独立判断（中性计算草稿与术语查询仍可随时使用）。
              </span>
            </div>
          ) : (
            s.mentalLens && (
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
            )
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
              lens={isProfitPracticeSpace ? null : s.mentalLens}
              personalSummary={isProfitPracticeSpace ? null : personalSummary}
              alwaysShowTools={isProfitPracticeSpace}
              pathBFirst={isPilotNode(s.nodeId)}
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
            {s.error && isPilotNode(s.nodeId) && s.mode!=="recall" && <button className="text-button" disabled={busy} onClick={()=>void run("resume_practice",s.id,{taskId:s.task!.id})}>结束这道检验，回到实践继续探索</button>}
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

      {s.stage === "practice" && isPilotNode(s.nodeId) && s.judgmentHistory.length>0 && onOpenSession && <details><summary>在地图里看这次探索</summary><PersonalPathMap paths={explorationPaths} sessions={allSessions || [s]} open={onOpenSession}/></details>}
      {s.stage === "complete" && isPilotNode(s.nodeId) && <>
        <ContinueLearning session={s} run={run} busy={busy}/>
        {onOpenSession && <PersonalPathMap paths={explorationPaths} sessions={allSessions || [s]} open={onOpenSession}/>}
        {s.originQuestion && <p><a href={s.originQuestion.url} target="_blank" rel="noreferrer">带着我的判断，回知乎回答原问题 ↗</a></p>}
      </>}
      {(s.stage === "submitted" || s.stage === "complete") && a && (
        <div className="panel">
          {a.assessment && quantized && (
            <>
              {!isProfitPracticeSpace && (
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
              )}

              {(() => {
                const draftDrawer = (
                  <details className="finish-extra-drawer">
                    <summary>整理为回复草稿</summary>
                    <div className="zhihu-echo-panel">
                      {a.assessment.verdict !== "pass" && (
                        <p className="subtle">
                          本次检验尚未过关，草稿仅保留你当前作答，建议对照上方差异项核对后再发。
                        </p>
                      )}
                      {echoQuestion && (
                        <div className="echo-question-card">
                          <p className="question">{echoQuestion.title}</p>
                          <a
                            className="secondary-link"
                            href={echoQuestion.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            原帖 ↗
                          </a>
                        </div>
                      )}
                      <SavedText
                        key={
                          a.id +
                          "contribution:" +
                          a.contribution.text.length +
                          ":" +
                          (personalSummary || "")
                        }
                        label="回复草稿"
                        value={autoDraft}
                        savedValue={a.contribution.text}
                        copied={Boolean(a.contribution.copiedAt)}
                        save={(text) =>
                          run("contribution", s.id, { attemptId: a.id, text })
                        }
                        onCopy={async (liveText) => {
                          if (liveText !== a.contribution.text) {
                            await run("contribution", s.id, {
                              attemptId: a.id,
                              text: liveText,
                            });
                          }
                          try {
                            await navigator.clipboard.writeText(liveText);
                            await run("copied", s.id, { attemptId: a.id });
                          } catch {
                            alert("未能复制，请选中文字手动复制。");
                          }
                        }}
                      />
                    </div>
                  </details>
                );
                const originalDrawer = (
                  <details className="finish-extra-drawer">
                    <summary>查看原题与作答记录</summary>
                    <TaskCard task={a.task} />
                    <p className="prose original">{a.text}</p>
                    <SavedText
                      key={a.id + "revision"}
                      label="修订笔记"
                      value={a.revision}
                      savedValue={a.revision}
                      save={(text) =>
                        run("revision", s.id, { attemptId: a.id, text })
                      }
                    />
                  </details>
                );

                if (isProfitPracticeSpace) {
                  return (
                    <ProfitFinishDiaryBeat
                      session={s}
                      allSessions={allSessions}
                      attempt={a}
                      busy={busy}
                      configured={configured}
                      run={run}
                      onSideQuestion={onSideQuestion}
                      onFinishToExplore={onFinishToExplore}
                      onOpenGrowth={onOpenGrowth}
                      onStartNode={onStartNode}
                      draftDrawer={draftDrawer}
                    />
                  );
                }

                const passed = a.assessment.verdict === "pass";
                const isRecognized =
                  passed && !a.assessment.eligible && !a.assisted;
                const diagnosisClean = s.diagnosis.trim();
                const isPresetChoice = diagnosisClean.startsWith("直觉选择 ");
                const elapsedMin = Math.round(
                  Math.max(0, a.createdAt - s.createdAt) / 60000,
                );
                const elapsedLabel =
                  elapsedMin >= 1 ? ` · 用时约 ${elapsedMin} 分钟` : "";
                const userAnswerText =
                  a.learnerProse?.trim() ||
                  (a.selectedCheckpoints && a.selectedCheckpoints.length > 0
                    ? a.selectedCheckpoints.join("；")
                    : a.text.trim());
                return (
                  <>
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
                          <span className="recap-label">
                            {isPresetChoice ? "起点的直觉选择" : "起点的初始直觉"}
                          </span>
                          <p>{diagnosisClean || "直接进入机制推演"}</p>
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
                                ? "本次新题检验 · 已通过检验"
                                : isRecognized
                                  ? "本次新题检验 · 已辨识"
                                  : "本次新题检验 · 辅助通过"
                              : "本次新题检验 · 尚未过关"}
                          </span>
                          {a.stance && (
                            <p className="recap-user-stance">
                              <strong>判断：</strong>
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
                    </div>

                    <div
                      className="session-finish-card"
                      role="region"
                      aria-label="本轮学习收官与当前路线图位置"
                    >
                      <div className="finish-head">
                        <div>
                          <span className="eyebrow">本轮收官 · 学习路线图位置</span>
                          <h3>
                            {a.assessment.verdict === "pass" &&
                            a.assessment.eligible
                              ? "这一轮已经完成"
                              : a.assessment.verdict === "pass" && !a.assisted
                                ? "已完成本轮辨识"
                                : "本轮记录已保存"}
                          </h3>
                        </div>
                      </div>
                      <p className="finish-summary">
                        <strong>{s.plan?.title || s.topic}</strong>
                        {progress && (
                          <>
                            {" "}
                            · 当前 {progress.levelProfile.title}（已通过{" "}
                            {progress.levelProfile.verifiedTotal} /{" "}
                            {progress.nodes.length}）
                          </>
                        )}
                        {s.recalls.some((r) => !r.completedAt) && (
                          <>
                            {" "}
                            · 24 小时回访将于{" "}
                            {new Date(
                              s.recalls.find((r) => !r.completedAt)!.dueAt,
                            ).toLocaleString("zh-CN", {
                              month: "numeric",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            解锁
                          </>
                        )}
                      </p>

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
                          换一道新题
                        </button>
                      </div>
                    </div>

                    {draftDrawer}
                    {originalDrawer}
                  </>
                );
              })()}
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
  copied = false,
  save,
  onCopy,
}: {
  label: string;
  value: string;
  savedValue: string;
  copied?: boolean;
  save: (text: string) => Promise<void | false>;
  onCopy?: (liveText: string) => Promise<void>;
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
      <div className="actions">
        <button
          className="secondary"
          disabled={text === savedValue || !text.trim()}
        >
          保存
        </button>
        {onCopy && (
          <button
            type="button"
            className="secondary"
            disabled={!text.trim()}
            onClick={() => void onCopy(text)}
          >
            {copied && text === savedValue ? "✓ 已复制" : "复制草稿"}
          </button>
        )}
      </div>
    </form>
  );
}

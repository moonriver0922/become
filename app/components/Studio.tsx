"use client";
import { practiceSignal } from "../../src/domain/practice-feedback";
import { useEffect, useState } from "react";
import {
  buildZhihuDraft,
  type MentalLens,
  type PublicSession,
  type StoryGuide,
} from "../../src/domain/general";
import type { Run } from "./types";
import Answer from "./Answer";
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
}: {
  task: {
    title: string;
    context: string;
    material: string;
    question: string;
    resourceNote: string;
    tables?: TaskTable[];
  };
}) {
  return (
    <div className="task">
      <h2>{task.title}</h2>
      <p className="prose">{task.context}</p>
      <TaskMaterial material={task.material} tables={task.tables} />
      <p className="question prose">{task.question}</p>
      <details>
        <summary>材料说明</summary>
        <p className="caption">{task.resourceNote}</p>
      </details>
    </div>
  );
}

function StoryCardDeck({
  session: s,
  story,
  run,
  busy,
}: {
  session: PublicSession;
  story: StoryGuide;
  run: Run;
  busy: boolean;
}) {
  const [step, setStep] = useState(s.storyProgress?.step ?? 0);
  const [answers, setAnswers] = useState<Record<string, "A" | "B">>(
    s.storyProgress?.checkAnswers || {},
  );
  const [showOptionalPractice, setShowOptionalPractice] = useState(false);

  useEffect(() => {
    setStep(s.storyProgress?.step ?? 0);
    setAnswers(s.storyProgress?.checkAnswers || {});
    setShowOptionalPractice(false);
  }, [s.id, s.practiceId]);

  const allChecksAnswered = story.checks.every(
    (c) => answers[c.id] === "A" || answers[c.id] === "B",
  );
  const maxReachable = allChecksAnswered ? 3 : 2;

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
      step: 2,
      checkId,
      choice,
    });
  }

  async function collectAndAdvance() {
    await run("story", s.id, {
      practiceId: s.practiceId,
      step: 3,
      collectLens: true,
    });
    void run("transfer", s.id);
  }

  const labels = ["1. 生活直觉", "2. 底层机制", "3. 照妖镜辨析", "4. 思维透镜"];

  return (
    <div className="panel story-deck">
      <div className="story-stepper" role="tablist" aria-label="原理拆解步骤">
        {labels.map((label, idx) => (
          <button
            key={label}
            type="button"
            role="tab"
            aria-selected={step === idx}
            className={
              "step-pill " +
              (step === idx ? "active" : idx < step ? "done" : "")
            }
            disabled={idx > maxReachable && idx > step}
            onClick={() => goStep(idx)}
          >
            {label}
          </button>
        ))}
      </div>

      {step === 0 && (
        <div className="story-stage" key="stage-0">
          <span className="eyebrow">第一步 · 顺着你的直觉拆开看</span>
          <h2>{story.analogyTitle}</h2>
          <p className="prose story-body">{story.analogyBody}</p>
          <div className="actions">
            <button type="button" onClick={() => goStep(1)}>
              继续剥开底层机制 →
            </button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="story-stage" key="stage-1">
          <span className="eyebrow">第二步 · 看穿表象背后的运行规律</span>
          <h2>{story.mechanismTitle}</h2>
          <p className="prose">{story.mechanismSummary}</p>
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
                {story.contrastRows.map((row, idx) => (
                  <tr key={idx}>
                    <th>{row.label}</th>
                    <td>{row.surface}</td>
                    <td>{row.reality}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="key-rule-box">
            <span className="eyebrow">一句话底层定律</span>
            <p>{story.keyRule}</p>
          </div>
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(0)}
            >
              ← 回到类比
            </button>
            <button type="button" onClick={() => goStep(2)}>
              用现实案例试一试 →
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="story-stage" key="stage-2">
          <span className="eyebrow">第三步 · 1 秒照妖镜辨析（零打字负担）</span>
          <h2>把原理放回现实争议，点一下看穿透点拨</h2>
          {story.checks.map((chk, idx) => {
            const picked = answers[chk.id];
            const hit = picked === chk.recommended;
            return (
              <div className="binary-check-card" key={chk.id}>
                <p className="caption">辨析 {idx + 1}</p>
                <p className="prose">{chk.scenario}</p>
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
                    <span>{chk.optionA}</span>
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
                    <span>{chk.optionB}</span>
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
                      <h3>{hit ? "抓住关键分水岭了！" : "这个直觉很有代表性，换个角度看："}</h3>
                      <p>
                        {picked === "A" ? chk.feedbackA : chk.feedbackB}
                      </p>
                      <p className="caption">核心要点：{chk.takeaway}</p>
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
              onClick={() => goStep(1)}
            >
              ← 回看机制表
            </button>
            <button
              type="button"
              disabled={!allChecksAnswered}
              onClick={() => goStep(3, { collectLens: true })}
            >
              {allChecksAnswered
                ? "收下你的「思维透镜卡」 →"
                : "先点选上面的现实辨析"}
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="story-stage" key="stage-3">
          <span className="eyebrow">第四步 · 可带走的思维武器已解锁</span>
          <article className="lens-card featured-lens">
            <div className="row">
              <h2>{story.lens.title}</h2>
              <span className="pill status-pill">已收录进我的成长</span>
            </div>
            <p className="lens-principle">{story.lens.corePrinciple}</p>
            <div className="lens-compare">
              <div>
                <span className="caption">容易踩的直觉坑</span>
                <p>{story.lens.trap}</p>
              </div>
              <div>
                <span className="caption">底层真实逻辑</span>
                <p>{story.lens.truth}</p>
              </div>
            </div>
            <div className="lens-checkpoints-box">
              <span className="caption">看问题时的实操抓手</span>
              <ul className="lens-checks">
                {story.lens.checkpoints.map((cp, idx) => (
                  <li key={idx}>{cp}</li>
                ))}
              </ul>
            </div>
          </article>
          {s.error && (
            <p role="alert" className="error">
              思维透镜已解锁。下一步实战任务暂未生成，可以点击下方按钮重试。
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              className="secondary"
              onClick={() => goStep(2)}
            >
              ← 回看辨析
            </button>
            <button
              type="button"
              disabled={busy || !!s.pending}
              onClick={() => void collectAndAdvance()}
            >
              带着这副透镜，去拆解真实问题 →
            </button>
          </div>
        </div>
      )}

      <details
        className="optional-deep-practice"
        open={showOptionalPractice}
        onToggle={(e) => setShowOptionalPractice(e.currentTarget.open)}
      >
        <summary>想再做一道自由文字练习让 AI 教练点拨？（可选，不影响进入下一步）</summary>
        <TaskCard task={s.guide!.practice} />
        <Answer
          key={s.id + ":" + s.practiceId + ":optional:" + s.turns.length}
          session={s}
          run={run}
          action="practice"
          task={s.guide!.practice}
          label="提交给 AI 教练看看"
          busy={busy}
        />
      </details>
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
  const [stance, setStance] = useState("");
  const [checkpoints, setCheckpoints] = useState<string[]>([]);
  const [prose, setProse] = useState("");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const [expression, setExpression] = useState("");
  const [calcResult, setCalcResult] = useState("");

  useEffect(() => {
    setStance("");
    setCheckpoints([]);
    setProse("");
  }, [s.id, task.id]);

  function toggleCheckpoint(cp: string) {
    setCheckpoints((prev) =>
      prev.includes(cp) ? prev.filter((x) => x !== cp) : [...prev, cp],
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (voiceBusy || !prose.trim()) return;
    const composed = buildZhihuDraft({
      stance: stance || null,
      checkpoints,
      reasoning: prose.trim(),
    });
    void run("submit", s.id, {
      taskId: task.id,
      text: composed,
      stance: stance || undefined,
      selectedCheckpoints: checkpoints,
      learnerProse: prose.trim(),
    });
  }

  return (
    <form className="scaffolded-form" onSubmit={handleSubmit}>
      {stances.length > 0 && (
        <div className="scaffold-step">
          <span className="eyebrow">第 1 步 · 先点选你的核心判断（1 秒定调）</span>
          <div className="stance-grid">
            {stances.map((opt) => (
              <button
                type="button"
                key={opt}
                className={"stance-pill " + (stance === opt ? "selected" : "")}
                onClick={() => setStance(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {lens && lens.checkpoints.length > 0 && (
        <div className="scaffold-step">
          <span className="eyebrow">第 2 步 · 勾选你调用的思维透镜抓手（可选支架）</span>
          <div className="checkpoint-chips">
            {lens.checkpoints.map((cp) => {
              const active = checkpoints.includes(cp);
              return (
                <button
                  type="button"
                  key={cp}
                  className={"chip-toggle " + (active ? "active" : "")}
                  onClick={() => toggleCheckpoint(cp)}
                >
                  {active ? "✓ " : "＋ "}
                  {cp}
                </button>
              );
            })}
          </div>
        </div>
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
        <label htmlFor="scaffold-prose">
          第 {lens ? "3" : "2"} 步 · 用大白话写或说出 2~3 句核心理由（评估仅依据你的原话引证）
        </label>
        <textarea
          id="scaffold-prose"
          rows={3}
          maxLength={8000}
          value={prose}
          onChange={(e) => setProse(e.target.value)}
          placeholder="不用写长文：点出最关键的逻辑漏洞，并说明下一步该核查什么证据即可（支持语音口述）。"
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

      <div className="actions">
        <button
          disabled={
            busy ||
            voiceBusy ||
            !prose.trim() ||
            (stances.length > 0 && !stance)
          }
        >
          提交判断，回看精准反馈 →
        </button>
      </div>
    </form>
  );
}

export default function Studio({
  session: s,
  run,
  busy,
}: {
  session: PublicSession;
  run: Run;
  busy: boolean;
}) {
  const [extraPractice, setExtraPractice] = useState(false);
  const latestResponse = s.turns.at(-1)?.response;
  const ready =
    !!latestResponse && practiceSignal(latestResponse).verdict === "ready";
  useEffect(
    () => setExtraPractice(false),
    [s.id, s.practiceId, s.turns.length],
  );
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

  const echoQuestion = s.targetQuestion || s.originQuestion;
  const autoDraft =
    a && !a.contribution.text
      ? buildZhihuDraft({
          questionTitle: echoQuestion?.title,
          stance: a.stance,
          checkpoints: a.selectedCheckpoints,
          reasoning: a.learnerProse || a.text,
        })
      : a?.contribution.text || "";

  return (
    <section className="studio">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            {s.mode === "recall" ? "24 小时延迟回访" : "本次探索"}
          </span>
          <h1>{s.plan?.title || s.topic}</h1>
        </div>
        <span className="pill">
          {s.plan?.minutes || s.preferences.minutes} 分钟
        </span>
      </div>

      {s.originQuestion && (
        <div className="origin-question-bar">
          <span className="caption">源起知乎真实问题</span>
          <a
            href={s.originQuestion.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {s.originQuestion.title} ↗
          </a>
        </div>
      )}

      <div className="progress" aria-label="学习进度">
        {["直觉破冰", "原理微课", "独立实战", "回响与贡献"].map((t, i) => (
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

      {s.pending ? (
        <div className="panel waiting" role="status">
          <span className="spinner" />{" "}
          {s.pending.operation === "evaluate"
            ? "正在对照你的原话做精准引证反馈…"
            : s.pending.operation === "transfer"
              ? "正在为你准备跨场景独立实战任务…"
              : s.pending.operation === "coach"
                ? "正在核对你的思路…"
                : "正在为你展开剥洋葱原理卡片…"}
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
          )}
        </div>
      ) : null}

      {s.stage === "diagnostic" && (
        <div className="panel diagnostic-panel">
          <span className="eyebrow">2 秒直觉破冰 · 不用打字</span>
          <p className="subtle">{s.plan?.why}</p>
          {s.plan?.diagnosticChoice ? (
            <div className="binary-hook">
              <p className="prose hook-scenario">
                {s.plan.diagnosticChoice.scenario}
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
                    })
                  }
                >
                  <strong>B</strong>
                  <span>{s.plan.diagnosticChoice.optionB}</span>
                </button>
              </div>
              <details>
                <summary>或者，用自己的话补充直觉（可选）</summary>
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
          <span className="eyebrow">独立实战 · 带着思维透镜拆解新场景</span>
          {s.mentalLens && (
            <details className="pinned-lens" open>
              <summary>已装备思维透镜：{s.mentalLens.title}</summary>
              <p className="caption">{s.mentalLens.corePrinciple}</p>
              <ul className="lens-checks compact">
                {s.mentalLens.checkpoints.map((cp, i) => (
                  <li key={i}>{cp}</li>
                ))}
              </ul>
            </details>
          )}
          <TaskCard task={s.task} />
          {s.task.stanceOptions && s.task.stanceOptions.length > 0 ? (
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
              label="提交，回看我的理解"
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
              还需要一点帮助
            </button>
            <button
              className="text-button"
              disabled={busy}
              onClick={() => void run("transfer", s.id)}
            >
              换一道新场景
            </button>
          </div>
        </div>
      )}

      {(s.stage === "submitted" || s.stage === "complete") && a && (
        <div className="panel">
          <details open={s.stage === "submitted"}>
            <summary>查看这次题目与原始作答</summary>
            <TaskCard task={a.task} />
            <p className="caption">原始作答（不可覆盖存档）</p>
            <p className="prose original">{a.text}</p>
          </details>
          {a.assessment && (
            <>
              <div className="result">
                <span className="eyebrow">
                  {a.assessment.eligible ? "独立应用 · 已记录能力证据" : "本次精准反馈"}
                </span>
                <h2>{a.assessment.summary}</h2>
                <p className="prose">{a.assessment.nextAction}</p>
              </div>
              <details open>
                <summary>原文精确引证明细（对照你的原话）</summary>
                {a.assessment.criteria.map((c) => (
                  <div key={c.id} className="criterion">
                    <strong>
                      {c.status === "met"
                        ? "✓"
                        : c.status === "needs_work"
                          ? "待巩固"
                          : "待确认"}{" "}
                      · {c.description}
                    </strong>
                    <p className="subtle">{c.feedback}</p>
                    {c.quote && <blockquote>「{c.quote}」</blockquote>}
                  </div>
                ))}
                {a.assessment.expression && (
                  <p className="caption">表达建议：{a.assessment.expression}</p>
                )}
              </details>

              <div className="zhihu-echo-panel">
                <span className="eyebrow">首尾呼应 · 带着你的判断回到知乎</span>
                <h3>整理你的个人见解草稿（自愿手动分享，不自动发布）</h3>
                {echoQuestion && (
                  <div className="echo-question-card">
                    <div>
                      <span className="caption">
                        {s.targetQuestion ? "匹配的知乎真实待答问题" : "最初吸引你的知乎原问题"}
                      </span>
                      <p className="question">{echoQuestion.title}</p>
                    </div>
                    <a
                      className="secondary-link"
                      href={echoQuestion.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      去知乎原问题 ↗
                    </a>
                  </div>
                )}
                <SavedText
                  key={a.id + "contribution:" + a.contribution.text.length}
                  label="我的知乎回答草稿（基于你刚才的真实原话整理，可自由润色）"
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
                        也看看起点原问题 ↗
                      </a>
                    )}
                </div>
              </div>

              <details>
                <summary>回看后的单独修订笔记（不覆盖原始证据）</summary>
                <SavedText
                  key={a.id + "revision"}
                  label="回看后的修改"
                  value={a.revision}
                  savedValue={a.revision}
                  save={(text) =>
                    run("revision", s.id, { attemptId: a.id, text })
                  }
                />
              </details>
              <div className="actions">
                <button disabled={busy} onClick={() => void run("retry", s.id)}>
                  再换一个新场景练练
                </button>
              </div>
            </>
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
      <button className="secondary" disabled={text === savedValue || !text.trim()}>
        保存草稿
      </button>
    </form>
  );
}

"use client";
import { practiceSignal } from "../../src/domain/practice-feedback";
import { useEffect, useState } from "react";
import type { PublicSession } from "../../src/domain/general";
import type { Run } from "./types";
import Answer from "./Answer";
import SourceDisclosure from "./SourceDisclosure";
import TaskMaterial from "./TaskMaterial";
import type { TaskTable } from "../../src/domain/task-presentation";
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
  return (
    <section className="studio">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            {s.mode === "recall" ? "延迟回访" : "本次探索"}
          </span>
          <h1>{s.plan?.title || s.topic}</h1>
        </div>
        <span className="pill">
          {s.plan?.minutes || s.preferences.minutes} 分钟
        </span>
      </div>
      <div className="progress" aria-label="学习进度">
        {["找到起点", "理解与练习", "独立应用", "回看结果"].map((t, i) => (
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
            ? "正在认真阅读你的作答…"
            : s.pending.operation === "transfer"
              ? "正在设计新的应用任务…"
              : s.pending.operation === "coach"
                ? "正在核对你的思路…"
                : "正在准备适合你的下一步…"}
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
        <div className="panel">
          <p className="subtle">{s.plan?.why}</p>
          <h2>{s.plan?.diagnosticQuestion}</h2>
          <Answer
            session={s}
            run={run}
            action="diagnose"
            key={s.id + ":diagnostic"}
            label="从这里开始"
            busy={busy}
          />
        </div>
      )}
      {s.stage === "practice" && s.guide && (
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
      )}
      {s.stage === "independent" && s.task && (
        <div className="panel">
          <span className="eyebrow">独立应用</span>
          <TaskCard task={s.task} />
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
            换一道任务
          </button>
        </div>
      )}
      {(s.stage === "submitted" || s.stage === "complete") && a && (
        <div className="panel">
          <details open={s.stage === "submitted"}>
            <summary>查看这次题目与原始作答</summary>
            <TaskCard task={a.task} />
            <p className="caption">原始作答</p>
            <p className="prose original">{a.text}</p>
          </details>
          {a.assessment && (
            <>
              <div className="result">
                <span className="eyebrow">
                  {a.assessment.eligible ? "独立应用 · 已记录" : "本次反馈"}
                </span>
                <h2>{a.assessment.summary}</h2>
                <p className="prose">{a.assessment.nextAction}</p>
              </div>
              <details>
                <summary>看具体反馈</summary>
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
                    {c.quote && <blockquote>{c.quote}</blockquote>}
                  </div>
                ))}
                {a.assessment.expression && (
                  <p className="caption">表达：{a.assessment.expression}</p>
                )}
              </details>
              <details>
                <summary>修改与分享</summary>
                <SavedText
                  key={a.id + "revision"}
                  label="回看后的修改"
                  value={a.revision}
                  save={(text) =>
                    run("revision", s.id, { attemptId: a.id, text })
                  }
                />
                <SavedText
                  key={a.id + "contribution"}
                  label="自己的分享草稿"
                  value={a.contribution.text}
                  save={(text) =>
                    run("contribution", s.id, { attemptId: a.id, text })
                  }
                />
                {a.contribution.text && (
                  <button
                    className="secondary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(
                          a.contribution.text,
                        );
                        await run("copied", s.id, { attemptId: a.id });
                      } catch {
                        alert("未能复制，请选中文字手动复制。");
                      }
                    }}
                  >
                    {a.contribution.copiedAt ? "已复制草稿" : "复制草稿"}
                  </button>
                )}
              </details>
              <div className="actions">
                <button disabled={busy} onClick={() => void run("retry", s.id)}>
                  再换一个任务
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
  save,
}: {
  label: string;
  value: string;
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
          rows={3}
          maxLength={16000}
        />
      </label>
      <button className="secondary" disabled={text === value}>
        保存
      </button>
    </form>
  );
}

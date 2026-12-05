import type { PublicSession } from "../../src/domain/general";
import SourceDisclosure from "./SourceDisclosure";
export default function FrozenLesson({
  s,
  back,
  resume,
  note,
}: {
  note?: { judgment: string; material: string };
  s?: PublicSession;
  back: () => void;
  resume: () => void;
}) {
  if (!s)
    return (
      <article className="panel">
        <h1>这堂课的记录已不可用</h1>
        <button onClick={back}>返回知识图谱</button>
      </article>
    );
  const c = s.closedRound,
    w = s.roundWork,
    a = s.attempts.at(-1);
  return (
    <article className="panel frozen-lesson">
      <button className="text-button" onClick={back}>
        ← 返回知识图谱
      </button>
      <p className="eyebrow">
        原课记录 · {new Date(s.createdAt).toLocaleString("zh-CN")}
      </p>
      <h1>{s.topic}</h1>
      {s.originQuestion && (
        <a href={s.originQuestion.url} target="_blank" rel="noreferrer">
          {s.originQuestion.title} ↗
        </a>
      )}
      {s.continuation && (
        <section>
          <h2>从上一课带来的问题</h2>
          <blockquote>{s.continuation.judgment}</blockquote>
          <p>{s.continuation.followUp}</p>
        </section>
      )}
      <h2>{s.guide?.insight || s.plan?.title || "这堂课的材料"}</h2>
      <p>
        {c?.material ||
          note?.material ||
          s.guide?.practice.material ||
          s.task?.material ||
          s.plan?.diagnosticQuestion}
      </p>
      {w?.case && w.choice != null && (
        <p>
          {w.case.question}　{w.case.choices[w.choice]}
        </p>
      )}
      {s.workingCapitalInputs && (
        <p>
          应收净增加 {s.workingCapitalInputs.receivables} 万元，存货净增加{" "}
          {s.workingCapitalInputs.inventory} 万元。
        </p>
      )}
      {c?.condition && (
        <p>
          {c.condition}　{c.result}
        </p>
      )}
      {s.guide?.story && (
        <details>
          <summary>
            当时的原理卡 · 第 {(s.storyProgress?.step || 0) + 1} 步
          </summary>
          <p>{s.guide.story.analogyBody}</p>
          <p>{s.guide.story.mechanismSummary}</p>
          {s.guide.story.caseWalkthrough?.steps.map((st) => (
            <p key={st.tag}>
              {st.headline}　{st.detail}
            </p>
          ))}
        </details>
      )}
      <h2>我当时的判断</h2>
      {s.judgmentHistory.map((j) => (
        <blockquote key={j.id}>
          <small>{j.stageLabel}</small>
          <p>{j.text}</p>
        </blockquote>
      ))}
      {!s.judgmentHistory.length && (
        <blockquote>
          {c?.judgment ||
            note?.judgment ||
            s.turns.at(-1)?.text ||
            s.diagnosis ||
            s.draft ||
            "当时尚未留下判断。"}
        </blockquote>
      )}
      {a && (
        <section>
          <h2>当时的检验</h2>
          <p>{a.task.question}</p>
          <blockquote>{a.learnerProse || a.text}</blockquote>
        </section>
      )}
      {c && (
        <section>
          <h2>本轮结论</h2>
          <p>{c.takeaway}</p>
        </section>
      )}
      {s.sources && (
        <details>
          <summary>原课依据</summary>
          <SourceDisclosure sources={s.sources} />
        </details>
      )}
      {s.stage !== "complete" && <button onClick={resume}>继续上这堂课</button>}
    </article>
  );
}

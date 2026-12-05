"use client";
import { pathPrompts } from "../../src/domains/finance/framework";
import { resolveEntry } from "../../src/client/resolve-entry";
import type { IntakeChoice } from "../../src/domain/continuous-exploration";
import { useState } from "react";
import type {
  AnswerClue,
  Continuation,
} from "../../src/domain/continuous-exploration";
import type { PublicSession } from "../../src/domain/general";
import {
  isPilotNode,
  nextInvestigation,
  profitNode,
  workingCapitalNode,
} from "../../src/domain/continuous-exploration";
import type { Run } from "./types";

export function ContinueLearning({
  session: s,
  run,
  busy,
  judgment,
  clue,
  inputs,alternateCondition,
}: {
  session: PublicSession;
  run: Run;
  busy: boolean;
  judgment?: string;
  clue?: AnswerClue | null;
  alternateCondition?:boolean;
  inputs?: PublicSession["workingCapitalInputs"];
}) {
  const [question, setQuestion] = useState("");
  const node = s.nodeId;
  const [choice,setChoice]=useState<IntakeChoice|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(false);
  const prior =
    judgment?.trim() ||
    s.attempts.at(-1)?.learnerProse ||
    s.judgmentHistory.at(-1)?.text ||
    s.diagnosis;
  const suggestion = s.closedRound?.suggested || (node && pathPrompts[node]) || (isPilotNode(node) ? nextInvestigation(node,prior,"").followUp : "如果改变一个关键条件，我刚才的判断还成立吗？");
  async function proceed(res:IntakeChoice,nodeId?:string) {
    await run("continue",s.id,{routeConfirmed:true,routeNode:nodeId,intakeObjectives:res.objectiveIds,coverageNote:res.coverageNote,alternateCondition,followUp:res.title,judgment:prior,questionUrl:res.url,questionTitle:res.threadTitle,...(clue?{clue}:{}),...(inputs?{workingCapitalInputs:inputs}:{})});
  }
  async function submit() {
    setLoading(true);setError("");
    try {
      const res=await resolveEntry(question.trim() || suggestion,{id:s.id,judgment:prior});
      if(res.kind==="choose") setChoice(res);
      else if(res.kind==="need_title") setError("请在链接前补上问题标题。");
      else await proceed(res,res.candidates[0]);
    } catch(e) {setError(e instanceof Error?e.message:"暂时无法继续");}
    finally {setLoading(false);}
  }
  return (
    <form
      className="panel continue-learning"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <h3>接下来你想弄明白什么？</h3>
      <label htmlFor={"followup-" + s.id}>
        沿着这次判断继续，或写下自己的问题
      </label>
      <input
        id={"followup-" + s.id}
        value={question}
        maxLength={600}
        placeholder={suggestion}
        onChange={(e) => {setChoice(null);setQuestion(e.target.value);}}
      />
      <button disabled={busy || loading}>{loading?"正在定位问题…":"带着这个问题继续"}</button>
      {error && <p role="alert">{error}</p>}
      {choice && <div><p>你想先弄清哪一面？</p>{choice.candidates.map(id=><button type="button" key={id} disabled={busy} onClick={()=>void proceed(choice,id)}>{choice.labels?.[id] || id}</button>)}<button type="button" onClick={()=>void proceed(choice)}>按原问题自由探索</button></div>}
    </form>
  );
}
function latestJudgment(s: PublicSession) {
  return (
    s.judgmentHistory.at(-1)?.text ||
    s.attempts.at(-1)?.learnerProse ||
    s.diagnosis
  );
}
export function PersonalPathMap({
  sessions,
  paths = {},
  open,
}: {
  sessions: PublicSession[];
  paths?: Record<string, Continuation>;
  open: (id: string) => void;
}) {
  const [selected, select] = useState<string | null>(null);
  const current = sessions.filter((s) => isPilotNode(s.nodeId));
  const byId = new Map(current.map((s) => [s.id, s]));
  const crossings = current.filter(
    (s) =>
      s.continuationFromId &&
      byId.has(s.continuationFromId) &&
      byId.get(s.continuationFromId)?.nodeId !== s.nodeId,
  );
  const edgeStatus = current.some((s) => s.connectionQuote)
    ? "已独立说明"
    : crossings.length
      ? "亲自探索过"
      : "可探索";
  const details =
    selected === "edge"
      ? current.filter((s) => crossings.includes(s) || s.connectionQuote)
      : current.filter((s) => s.nodeId === selected);
  function node(id: string, title: string) {
    const history = current.filter((s) => s.nodeId === id);
    const evidence = history.flatMap((s) => s.evidence);
    const state = evidence.some((e) => e.kind === "Retained")
      ? "隔日已稳固"
      : evidence.length
        ? "已独立检验"
        : history.some((s) => s.hasSavedJudgment || s.attempts.length)
          ? "已留下判断"
          : history.length
            ? "已到访"
            : "未探索";
    return (
      <button
        type="button"
        data-level={state}
        aria-pressed={selected === id}
        onClick={() => select(selected === id ? null : id)}
      >
        <strong>{title}</strong>
        <small>{state}</small>
      </button>
    );
  }
  return (
    <section className="panel personal-path">
      <h3>我的知识地图</h3>
      <div className="path-nodes">
        {node(profitNode, "利润与现金流")}
        <button
          className="path-edge"
          aria-pressed={selected === "edge"}
          onClick={() => select(selected === "edge" ? null : "edge")}
        >
          <span>利润怎样变成现金</span>
          <small>{edgeStatus}</small>
        </button>
        {node(workingCapitalNode, "营运资本")}
      </div>
      {selected && (
        <div className="path-history" aria-live="polite">
          {!details.length && (
            <p>
              {selected === "edge"
                ? "在利润与现金流和营运资本之间继续探索，这里会留下经过。"
                : "这里还没有你的学习记录。"}
            </p>
          )}
          {details.map((s) => {
            const path = paths[s.id] || s.continuation;
            const previous = path && byId.get(path.fromId);
            return (
              <article key={s.id}>
                {previous && (
                  <>
                    <p>
                      从「
                      {previous.originQuestion ? (
                        <a
                          href={previous.originQuestion.url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {previous.originQuestion.title}
                        </a>
                      ) : (
                        previous.topic
                      )}
                      」出发
                    </p>
                    <blockquote>{path!.judgment}</blockquote>
                    <p>{path!.followUp}</p>
                  </>
                )}
                {s.originQuestion && (
                  <a
                    href={s.originQuestion.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {s.originQuestion.title} ↗
                  </a>
                )}
                {latestJudgment(s) && <p>{latestJudgment(s)}</p>}
                {s.connectionQuote && (
                  <blockquote>
                    你独立说明了这条联系 · {s.connectionQuote}
                  </blockquote>
                )}
                {s.attempts.map((a) => (
                  <details key={a.id}>
                    <summary>
                      查看这次检验 ·{" "}
                      {a.assessment?.eligible
                        ? "已独立检验"
                        : a.assisted || a.scaffoldOpened
                          ? "用过参考"
                          : "已尝试"}
                    </summary>
                    <p>{a.task.title}</p>
                    <p>{a.learnerProse || a.text}</p>
                  </details>
                ))}
                {s.judgmentHistory
                  .filter((j) => j.clue)
                  .map((j) => (
                    <details key={j.id}>
                      <summary>我用过的知乎线索</summary>
                      <a
                        href={j.clue!.answerUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        回答原文 ↗
                      </a>
                      <p>公开摘要 · {j.clue!.summary}</p>
                      <p>我的判断 · {j.text}</p>
                    </details>
                  ))}
                <button className="text-button" onClick={() => open(s.id)}>
                  打开这次探索
                </button>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

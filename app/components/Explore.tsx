"use client";
import { useState, useRef, useEffect } from "react";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
export default function Explore({
  run,
  busy,
  configured,
  curriculum = [],
}: {
  run: Run;
  busy: boolean;
  configured: boolean;
  curriculum?: { id: string; name: string; prerequisites: string[] }[];
}) {
  const [topic, setTopic] = useState(""),
    [minutes, setMinutes] = useState(10),
    [depth, setDepth] = useState("practical");
  const [voiceBusy, setVoiceBusy] = useState(false);
  const currentTopic = useRef(topic);
  currentTopic.current = topic;
  useEffect(() => setTopic(loadInterest(sessionStorage)), []);
  function changeTopic(value: string) {
    currentTopic.current = value;
    setTopic(value);
    saveInterest(sessionStorage, value);
  }
  return (
    <section className="hero">
      <span className="eyebrow">从好奇开始</span>
      <h1>今天，想弄懂什么？</h1>
      <p className="subtle">把一个兴趣，变成一次用得上的理解。</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run("create", null, { topic, preferences: { minutes, depth } });
        }}
      >
        <label className="sr-only" htmlFor="interest">
          想学的内容
        </label>
        <textarea
          id="interest"
          autoFocus
          maxLength={1000}
          value={topic}
          onChange={(e) => changeTopic(e.target.value)}
          placeholder="一个概念、一项技能，或一个一直没想明白的判断……"
          required
          rows={3}
        />
        <VoiceInput
          disabled={busy}
          onActiveChange={setVoiceBusy}
          onText={(text) => {
            const next = [currentTopic.current.trimEnd(), text]
              .filter(Boolean)
              .join("\n");
            if (next.length > 1000) return false;
            changeTopic(next);
            return true;
          }}
        />
        <div className="form-footer">
          <div className="preferences">
            <label>
              时长
              <select
                aria-label="学习时长"
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
              >
                <option value={5}>5 分钟</option>
                <option value={10}>10 分钟</option>
                <option value={20}>20 分钟</option>
                <option value={40}>40 分钟</option>
              </select>
            </label>
            <label>
              深度
              <select
                aria-label="学习深度"
                value={depth}
                onChange={(e) => setDepth(e.target.value)}
              >
                <option value="overview">先有概念</option>
                <option value="practical">能用起来</option>
                <option value="deep">深入推敲</option>
              </select>
            </label>
          </div>
          <button disabled={busy || voiceBusy || !topic.trim() || !configured}>
            开始探索 <span aria-hidden>↗</span>
          </button>
        </div>
      </form>
      {curriculum.length > 0 && (
        <div className="finance-entry">
          <span className="eyebrow">股票与企业估值 · 从这里入门</span>
          <div className="finance-nodes">
            {curriculum.map((n) => (
              <button
                className="secondary"
                key={n.id}
                disabled={busy || voiceBusy || !configured}
                onClick={() =>
                  void run("create", null, {
                    nodeId: n.id,
                    preferences: { minutes, depth },
                  })
                }
              >
                <strong>{n.name}</strong>
                <span className="caption">
                  建议先了解：{n.prerequisites.join("、")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {!configured && <p className="subtle">先到设置中连接学习服务。</p>}
    </section>
  );
}

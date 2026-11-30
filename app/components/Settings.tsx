"use client";
import { useState } from "react";
import type { State, Run } from "./types";
export default function Settings({
  state,
  run,
  busy,
  models,
}: {
  state: State;
  run: Run;
  busy: boolean;
  models: string[];
}) {
  const [model, setModel] = useState(state.config.model),
    [effort, setEffort] = useState<string>(state.config.effort),
    [key, setKey] = useState("");
  return (
    <section className="panel narrow">
      <span className="eyebrow">本机设置</span>
      <h1>学习服务</h1>
      <p className="subtle">更换配置前会先验证连接。</p>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await run("settings", null, { model, effort, key });
          setKey("");
        }}
      >
        <label>
          模型 ID
          <div className="inline">
            <input
              aria-label="模型 ID"
              list="models"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              required
            />
            <button
              className="secondary"
              type="button"
              disabled={busy}
              onClick={() => void run("models", null)}
            >
              获取可用模型
            </button>
          </div>
        </label>
        <datalist id="models">
          {models.map((m) => (
            <option key={m} value={m} />
          ))}
        </datalist>
        <label>
          思考等级
          <select value={effort} onChange={(e) => setEffort(e.target.value)}>
            <option value="auto">自动（模型默认）</option>
            <option value="none">None</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="xhigh">XHigh</option>
          </select>
        </label>
        <label>
          OpenAI API Key
          <input
            type="password"
            autoComplete="off"
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder={
              state.config.configured ? "已配置 · 留空继续使用" : "sk-…"
            }
          />
        </label>
        <p className="caption">
          官方 API · 以连接验证为准；较高思考等级可能需要更长等待。
        </p>
        <button disabled={busy}>{busy ? "正在验证…" : "验证并保存"}</button>
      </form>
      <details>
        <summary>用量与接入</summary>
        <p className="subtle">
          今天已发起 {state.usage} / {state.config.dailyLimit} 次请求（UTC
          日期）。一次学习包含多次请求。
        </p>
        <p className="subtle">
          知乎实时问题推荐尚未开放。当前版本可整理自己的分享草稿，由你手动发布。
        </p>
      </details>
    </section>
  );
}

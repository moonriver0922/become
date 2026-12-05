"use client";
import { useState } from "react";
import type { State, Run } from "./types";
export default function Settings({
  state,
  run,
  busy,
  models,
  onLogoutPreview,
}: {
  state: State;
  run: Run;
  busy: boolean;
  models: string[];
  onLogoutPreview?: () => Promise<void>;
}) {
  const [model, setModel] = useState(state.config.model),
    [effort, setEffort] = useState<string>(state.config.effort),
    [key, setKey] = useState("");

  if (state.config.settingsLocked) {
    return (
      <section className="panel narrow">
        <span className="eyebrow">远程试玩模式</span>
        <h1>服务状态</h1>
        <p className="subtle">
          模型服务已由主机统一配置，远程试玩期间已锁定密钥与模型参数，无法修改。你在当前浏览器中的探索进度、判断演变与复盘记录已独立隔离保存。
        </p>
        <p className="subtle">
          服务连接：{state.config.configured ? "已就绪" : "暂未连接"} · 今日共享额度已用{" "}
          {state.usage} / {state.config.dailyLimit} 次（UTC 日期）。
        </p>
        {state.config.previewMode && onLogoutPreview && (
          <div className="actions">
            <button
              type="button"
              className="secondary"
              disabled={busy}
              onClick={() => void onLogoutPreview()}
            >
              退出试玩口令
            </button>
          </div>
        )}
      </section>
    );
  }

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
          知乎实时检索与回答摘要在主机已配置凭证时按需读取，回复草稿由你手动复制发布。
        </p>
      </details>
    </section>
  );
}

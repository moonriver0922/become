"use client";
import { useEffect, useState } from "react";
import type { PublicSession, ZhihuLink } from "../../src/domain/general";
import type { Run } from "./types";

function Reply({
  s,
  target,
  run,
  busy,
}: {
  s: PublicSession;
  target: ZhihuLink;
  run: Run;
  busy: boolean;
}) {
  const saved = s.replyDraft?.targetUrl === target.url ? s.replyDraft.text : "";
  const [text, setText] = useState(saved);
  const [copied, setCopied] = useState(false);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState("");
  async function compose() {
    setMaking(true);
    setError("");
    try {
      const r = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "preview_reply",
          id: s.id,
          input: { targetUrl: target.url },
          operationId: crypto.randomUUID(),
        }),
      });
      const data = await r.json();
      if (!r.ok || data.reply?.targetUrl !== target.url)
        throw Error(data.error || "请重新核对回复对象。");
      setText(data.reply.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : "草稿暂不可用");
    } finally {
      setMaking(false);
    }
  }
  const prior =
    s.judgmentHistory.at(-1)?.text || s.turns.at(-1)?.text || s.diagnosis;
  return (
    <div className="thread-reply">
      <h4>写给「{target.title}」</h4>
      {prior && (
        <details>
          <summary>回看我在练习中的判断</summary>
          <blockquote>{prior}</blockquote>
        </details>
      )}
      {prior && !text.trim() && ["practice", "complete"].includes(s.stage) && (
        <button
          disabled={making || busy}
          className="secondary"
          onClick={() => void compose()}
        >
          {making ? "正在整理…" : "用我的判断起草"}
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      <label>
        回复草稿
        <textarea
          disabled={making}
          value={text}
          onChange={(e) => {
            setCopied(false);
            setText(e.target.value);
          }}
          placeholder="针对原帖中的事实，写下你现在的判断，以及还需核实的条件。"
        />
      </label>
      <div className="row">
        <button
          disabled={busy || !text.trim() || text === saved}
          onClick={() =>
            void run("save_reply", s.id, { targetUrl: target.url, text })
          }
        >
          保存这篇草稿
        </button>
        <button
          className="secondary"
          disabled={!text.trim()}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "已复制" : "复制草稿"}
        </button>
        <a href={target.url} target="_blank" rel="noreferrer">
          打开选中的原帖 ↗
        </a>
      </div>
    </div>
  );
}
export default function RelatedQuestions({
  s,
  run,
  busy,
}: {
  s: PublicSession;
  run: Run;
  busy: boolean;
}) {
  const [items, setItems] = useState<ZhihuLink[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const ctl = new AbortController();
    setLoading(true);
    setItems([]);
    fetch("/api/action", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctl.signal,
      body: JSON.stringify({
        action: "related_questions",
        operationId: crypto.randomUUID(),
        id: s.id,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!ctl.signal.aborted) setItems(data?.related?.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!ctl.signal.aborted) setLoading(false);
      });
    return () => ctl.abort();
  }, [s.id]);
  const extraItems = items.filter((q) => q.url !== s.originQuestion?.url);
  const rows = s.originQuestion ? [s.originQuestion, ...extraItems] : items;
  const previewRows = (extraItems.length > 0 ? extraItems : rows).slice(0, 2);
  return (
    <section id="reply-threads" className="related-questions-strip" aria-label="相关知乎讨论">
      <div className="related-preview-bar">
        <span className="related-preview-label">知乎也在讨论</span>
        {previewRows.length > 0 ? (
          <div className="related-preview-links">
            {previewRows.map((q) => (
              <a
                key={q.url}
                href={q.url}
                target="_blank"
                rel="noreferrer"
                className="related-preview-link"
              >
                {q.title} ↗
              </a>
            ))}
          </div>
        ) : (
          <span className="subtle related-preview-empty" role="status">
            {loading
              ? "正在匹配相关知乎原帖…"
              : "暂未匹配到可核对的知乎原帖，可沿自己的问题继续。"}
          </span>
        )}
      </div>
      <details
        className="thread-context"
        open={Boolean(s.replyQuestion)}
      >
        <summary>
          {s.replyQuestion
            ? "正在起草知乎回复"
            : rows.length > 0
              ? `查看 ${rows.length} 条原帖与起草回复`
              : "查看知乎原帖与回复草稿"}
        </summary>
        <div className="panel related-questions">
          <h3>知乎上也有人问</h3>
          {rows.length === 0 && (
            <p className="subtle" role="status">
              {loading
                ? "正在查找相关原帖…"
                : "暂未找到能核对的相关原帖，你可以沿自己的问题继续。"}
            </p>
          )}
          {rows.map((q) => (
            <article key={q.url}>
              <div>
                <a href={q.url} target="_blank" rel="noreferrer">
                  {q.title} ↗
                </a>
                <p className="subtle">
                  {q.url === s.originQuestion?.url
                    ? "同一问题 · 本次探索的原帖"
                    : (s.replyQuestion?.url === q.url
                        ? "应用机会"
                        : /进一步|延伸|拓展/.test(q.reason || "")
                          ? "进一步探索"
                          : q.source === "live_api"
                            ? "实时相邻参考"
                            : "相关原理") +
                      (q.reason ? " · " + q.reason : "")}
                </p>
              </div>
              <button
                type="button"
                className="text-button"
                disabled={busy || q.url === s.replyQuestion?.url}
                onClick={() => void run("select_thread", s.id, { url: q.url })}
              >
                {q.url === s.replyQuestion?.url
                  ? "已选为回复对象"
                  : "准备回答这题"}
              </button>
            </article>
          ))}
          {!!s.savedReplyTargets?.length && (
            <details>
              <summary>我保存过的回复</summary>
              {s.savedReplyTargets.map((q) => (
                <p key={q.url}>
                  <button
                    disabled={busy}
                    className="text-button"
                    onClick={() =>
                      void run("select_thread", s.id, { url: q.url })
                    }
                  >
                    {q.title}
                  </button>
                </p>
              ))}
            </details>
          )}
          {s.replyQuestion && (
            <>
              <Reply
                key={s.id + s.replyQuestion.url}
                s={s}
                target={s.replyQuestion}
                run={run}
                busy={busy}
              />
              <button
                className="text-button"
                disabled={busy}
                onClick={() => void run("select_thread", s.id, { url: null })}
              >
                收起草稿，沿我的问题继续
              </button>
            </>
          )}
        </div>
      </details>
    </section>
  );
}

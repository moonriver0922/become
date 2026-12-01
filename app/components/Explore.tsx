"use client";
import { useState, useRef, useEffect } from "react";
import type { Run } from "./types";
import VoiceInput from "./VoiceInput";
import { loadInterest, saveInterest } from "../../src/client/interest-draft";
import type { LearnerProgressSummary } from "../../src/domain/learner-model";
import type { CatalogEntry } from "../../src/server/finance-pack";

type MinimalCatalogItem = Pick<CatalogEntry, "id" | "name" | "prerequisites"> &
  Partial<Omit<CatalogEntry, "id" | "name" | "prerequisites">>;

const TIER_LABEL: Record<string, string> = {
  guided: "已获透镜",
  independent: "已独立验证",
  retained: "隔天已内化",
};

export default function Explore({
  run,
  busy,
  configured,
  curriculum = [],
  progress,
  openSession,
  openGrowth,
  openJudge,
}: {
  run: Run;
  busy: boolean;
  configured: boolean;
  curriculum?: MinimalCatalogItem[];
  progress?: LearnerProgressSummary;
  openSession?: (id: string) => void;
  openGrowth?: () => void;
  openJudge?: () => void;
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

  const nextAction = progress?.nextAction || null;
  const nodeStatusById = new Map(
    (progress?.nodes || []).map((n) => [n.id, n]),
  );

  function launchNode(node: MinimalCatalogItem) {
    void run("create", null, {
      nodeId: node.id,
      instantStart: true,
      ...(node.zhihuHook?.url ? { questionUrl: node.zhihuHook.url } : {}),
      preferences: { minutes, depth },
    });
  }

  function handleNextAction() {
    if (!nextAction) return;
    if (nextAction.kind === "resume" && nextAction.sessionId && openSession) {
      openSession(nextAction.sessionId);
      return;
    }
    if (
      nextAction.kind === "recall" &&
      nextAction.sessionId &&
      nextAction.recallId
    ) {
      void run("recall", nextAction.sessionId, {
        recallId: nextAction.recallId,
      });
      return;
    }
    if (
      (nextAction.kind === "next_node" || nextAction.kind === "consolidate") &&
      nextAction.nodeId
    ) {
      void run("create", null, {
        nodeId: nextAction.nodeId,
        instantStart: true,
        ...(nextAction.zhihuHook?.url
          ? { questionUrl: nextAction.zhihuHook.url }
          : {}),
        preferences: { minutes, depth },
      });
      return;
    }
    if (nextAction.kind === "explore_more" && openGrowth) {
      openGrowth();
    }
  }

  return (
    <section className="hero">
      {nextAction && (
        <div className="next-action-banner" role="region" aria-label="继续你的成长路径">
          <div>
            <span className="eyebrow">
              {nextAction.kind === "recall"
                ? "到期隔天回访"
                : nextAction.kind === "resume"
                  ? "接着上次继续"
                  : nextAction.kind === "consolidate"
                    ? "优先巩固"
                    : "为你安排的下一步"}
            </span>
            <h2>{nextAction.headline}</h2>
            <p className="subtle">{nextAction.reason}</p>
          </div>
          <button
            disabled={busy || voiceBusy || (!configured && nextAction.kind !== "resume" && nextAction.kind !== "explore_more")}
            onClick={handleNextAction}
          >
            {nextAction.ctaLabel}
          </button>
        </div>
      )}

      <div className="hero-intro">
        <span className="eyebrow">从真实好奇开始</span>
        <h1>今天，想看穿什么问题？</h1>
        <p className="subtle">
          不用一上来写长篇大论。点几下剥开底层逻辑，带走一张思维透镜，再回到真实问题验证自己的判断。
        </p>
      </div>

      {curriculum.length > 0 && (
        <div className="finance-entry">
          <div className="row">
            <div>
              <span className="eyebrow">知乎真实困惑 · 商业与财富避坑</span>
              <p className="caption">
                每个入口绑定真实知乎提问与权威准则，点击即刻用 2 秒直觉破冰。
              </p>
            </div>
            {openJudge && (
              <button
                type="button"
                className="text-button"
                onClick={openJudge}
              >
                3 分钟评委导览 ↗
              </button>
            )}
          </div>
          <div className="curiosity-grid">
            {curriculum.map((n) => {
              const st = nodeStatusById.get(n.id);
              const statusBadge =
                st && st.status !== "unseen"
                  ? st.needsConsolidation
                    ? "待巩固"
                    : TIER_LABEL[st.status]
                  : null;
              return (
                <button
                  type="button"
                  className="curiosity-card"
                  key={n.id}
                  disabled={busy || voiceBusy || !configured}
                  onClick={() => launchNode(n)}
                >
                  <div className="curiosity-card-top">
                    <span className="pill subtle-pill">{n.name}</span>
                    {statusBadge && (
                      <span className="pill status-pill">{statusBadge}</span>
                    )}
                  </div>
                  <strong className="curiosity-headline">
                    {n.hookHeadline || n.name}
                  </strong>
                  {n.hookSubtitle && (
                    <span className="curiosity-sub">{n.hookSubtitle}</span>
                  )}
                  {n.zhihuHook && (
                    <span className="zhihu-chip">
                      知乎原题 · {n.zhihuHook.title}
                    </span>
                  )}
                  <div className="curiosity-meta">
                    {n.lensPreview && (
                      <span className="caption">带走：{n.lensPreview}</span>
                    )}
                    {n.prerequisites.length > 0 && (
                      <span className="caption">
                        建议先了解：{n.prerequisites.join("、")}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form
        className="explore-form"
        onSubmit={(e) => {
          e.preventDefault();
          void run("create", null, { topic, preferences: { minutes, depth } });
        }}
      >
        <span className="eyebrow">或者 · 任意话题自由探索</span>
        <label className="sr-only" htmlFor="interest">
          想学的内容
        </label>
        <textarea
          id="interest"
          maxLength={1000}
          value={topic}
          onChange={(e) => changeTopic(e.target.value)}
          placeholder="输入任何想弄懂的概念或困惑，也可以直接粘贴一条知乎问题链接……"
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
      {!configured && (
        <p className="subtle">
          先到设置中连接学习服务；若只是快速体验完整机制，可直接点击顶部「评委导览」。
        </p>
      )}
    </section>
  );
}

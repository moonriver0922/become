import type { PackZhihuQuestion } from "./curriculum";
import type { MentalLens, Session, ZhihuLink } from "./general";

export type NodeTier = "unseen" | "guided" | "independent" | "retained";

export type CatalogNodeRef = {
  id: string;
  name: string;
  core: boolean;
  level?: number;
  stageLabel?: string;
  prerequisites: string[];
  prerequisiteIds: string[];
  hookHeadline?: string;
  hookSubtitle?: string;
  lensPreview?: string;
  zhihuHook?: PackZhihuQuestion;
};

export type NodeProgress = {
  id: string;
  name: string;
  core: boolean;
  level?: number;
  stageLabel?: string;
  prerequisites: string[];
  prerequisiteIds: string[];
  status: NodeTier;
  needsConsolidation: boolean;
  prerequisitesMet: boolean;
  missingPrerequisites: string[];
  sessionCount: number;
  independentCount: number;
  retainedCount: number;
  latestSessionId: string | null;
  dueRecall: { sessionId: string; recallId: string; dueAt: number } | null;
  lens: MentalLens | null;
  hookHeadline?: string;
  hookSubtitle?: string;
  lensPreview?: string;
  zhihuHook?: PackZhihuQuestion;
};

export type CollectedLens = {
  id: string;
  sessionId: string;
  nodeId: string | null;
  topic: string;
  collectedAt: number;
  lens: MentalLens;
  originQuestion: ZhihuLink | null;
};

export type NextBestAction = {
  kind: "resume" | "recall" | "consolidate" | "next_node" | "explore_more";
  headline: string;
  reason: string;
  ctaLabel: string;
  sessionId?: string;
  recallId?: string;
  nodeId?: string;
  zhihuHook?: PackZhihuQuestion;
};

export type LearnerProgressSummary = {
  nodes: NodeProgress[];
  lensDeck: CollectedLens[];
  nextAction: NextBestAction | null;
  stats: {
    sessions: number;
    lenses: number;
    independent: number;
    retained: number;
    dueRecalls: number;
    drafts: number;
  };
};

const TIER_RANK: Record<NodeTier, number> = {
  unseen: 0,
  guided: 1,
  independent: 2,
  retained: 3,
};

function elevate(current: NodeTier, candidate: NodeTier): NodeTier {
  return TIER_RANK[candidate] > TIER_RANK[current] ? candidate : current;
}

export function deriveLearnerProgress(
  catalogNodes: CatalogNodeRef[],
  sessions: Session[],
  now: number = Date.now(),
): LearnerProgressSummary {
  const byNode = new Map<string, Session[]>();
  for (const s of sessions) {
    const nid = s.grounding?.node.id;
    if (!nid) continue;
    const arr = byNode.get(nid) || [];
    arr.push(s);
    byNode.set(nid, arr);
  }

  // First pass: compute raw demonstrated evidence per node
  const rawNodes = catalogNodes.map((n) => {
    const nodeSessions = (byNode.get(n.id) || []).sort(
      (a, b) => b.createdAt - a.createdAt,
    );
    let status: NodeTier = "unseen";
    let independentCount = 0;
    let retainedCount = 0;
    let needsConsolidation = false;
    let dueRecall: { sessionId: string; recallId: string; dueAt: number } | null =
      null;
    let lens: MentalLens | null = null;

    for (const s of nodeSessions) {
      if (s.guide?.story?.lens && !lens) lens = s.guide.story.lens;
      if (s.guide || s.storyProgress?.completedAt || s.turns.length > 0) {
        status = elevate(status, "guided");
      }
      if (s.needsConsolidation) needsConsolidation = true;
      for (const e of s.evidence) {
        if (e.kind === "Independent") {
          independentCount++;
          status = elevate(status, "independent");
        } else if (e.kind === "Retained") {
          retainedCount++;
          status = elevate(status, "retained");
        }
      }
      for (const r of s.recalls) {
        if (!r.completedAt && r.dueAt <= now) {
          if (!dueRecall || r.dueAt < dueRecall.dueAt) {
            dueRecall = { sessionId: s.id, recallId: r.id, dueAt: r.dueAt };
          }
        }
      }
    }

    // If a newer session achieved Retained or Independent cleanly after an older consolidation flag,
    // reflect only unresolved consolidation flags from sessions not superseded by a newer Retained pass.
    if (retainedCount > 0) {
      const latestRetainedAt = Math.max(
        ...nodeSessions.flatMap((s) =>
          s.evidence.filter((e) => e.kind === "Retained").map((e) => e.at),
        ),
      );
      needsConsolidation = nodeSessions.some(
        (s) => s.needsConsolidation && s.createdAt >= latestRetainedAt,
      );
    }

    return {
      ...n,
      status,
      needsConsolidation,
      sessionCount: nodeSessions.length,
      independentCount,
      retainedCount,
      latestSessionId: nodeSessions[0]?.id || null,
      dueRecall,
      lens,
    };
  });

  // Second pass: evaluate prerequisite readiness honestly
  const statusMap = new Map(rawNodes.map((n) => [n.id, n]));
  const nodes: NodeProgress[] = rawNodes.map((n) => {
    const missing = n.prerequisiteIds.filter((pid) => {
      const p = statusMap.get(pid);
      return (
        !p ||
        (p.status !== "independent" && p.status !== "retained") ||
        p.needsConsolidation
      );
    });
    return {
      ...n,
      prerequisitesMet: missing.length === 0,
      missingPrerequisites: missing.map(
        (pid) => statusMap.get(pid)?.name || pid,
      ),
    };
  });

  // Mental Lens Deck across BOTH Finance nodes and free exploration sessions
  const seenLens = new Set<string>();
  const lensDeck: CollectedLens[] = [];
  for (const s of [...sessions].sort((a, b) => b.createdAt - a.createdAt)) {
    const lens = s.guide?.story?.lens;
    if (!lens) continue;
    const key = s.grounding?.node.id || `session:${s.id}`;
    if (seenLens.has(key)) continue;
    seenLens.add(key);
    lensDeck.push({
      id: `lens:${s.id}`,
      sessionId: s.id,
      nodeId: s.grounding?.node.id || null,
      topic: s.plan?.title || s.topic,
      collectedAt: s.storyProgress?.lensCollectedAt || s.createdAt,
      lens,
      originQuestion: s.originQuestion || null,
    });
  }

  // Deterministic NextBestAction for returning users
  let nextAction: NextBestAction | null = null;
  if (sessions.length > 0) {
    const unfinished = [...sessions]
      .sort((a, b) => b.createdAt - a.createdAt)
      .find((s) => s.stage !== "complete");
    const dueRecallSession = [...sessions]
      .flatMap((s) =>
        s.recalls
          .filter((r) => !r.completedAt && r.dueAt <= now)
          .map((r) => ({ session: s, recall: r })),
      )
      .sort((a, b) => a.recall.dueAt - b.recall.dueAt)[0];
    const consolidateNode = nodes.find((n) => n.needsConsolidation);
    const nextCoreNode = nodes.find(
      (n) => n.core && n.status !== "independent" && n.status !== "retained",
    );

    if (unfinished) {
      nextAction = {
        kind: "resume",
        headline: `继续探索：${unfinished.plan?.title || unfinished.topic}`,
        reason:
          unfinished.stage === "independent"
            ? "你已经拿到了思维透镜，就差最后一步独立拆解真问题。"
            : unfinished.stage === "practice"
              ? "原理卡片已经备好，花 2 分钟点完就能解锁思维透镜。"
              : "上次的探索还在进行中，进度已完整保留。",
        ctaLabel: "接着上次继续 →",
        sessionId: unfinished.id,
      };
    } else if (dueRecallSession) {
      nextAction = {
        kind: "recall",
        headline: `24 小时内化回访：${dueRecallSession.session.plan?.title || dueRecallSession.session.topic}`,
        reason:
          "已经间隔满 24 小时，用一道全新的现实场景检验它是否真正沉淀为你的长期直觉。",
        ctaLabel: "开始 2 分钟隔天快检 →",
        sessionId: dueRecallSession.session.id,
        recallId: dueRecallSession.recall.id,
      };
    } else if (consolidateNode) {
      nextAction = {
        kind: "consolidate",
        headline: `巩固关键支点：${consolidateNode.hookHeadline || consolidateNode.name}`,
        reason: `上次在「${consolidateNode.name}」的回访中出现了波动，换一个视角重新巩固一下。`,
        ctaLabel: "重新巩固这个节点 →",
        nodeId: consolidateNode.id,
        zhihuHook: consolidateNode.zhihuHook,
      };
    } else if (nextCoreNode) {
      const unlockedNames = nodes
        .filter((n) => n.status === "independent" || n.status === "retained")
        .map((n) => n.name);
      nextAction = {
        kind: "next_node",
        headline: nextCoreNode.hookHeadline || nextCoreNode.name,
        reason: unlockedNames.length
          ? `你已掌握「${unlockedNames.at(-1)}」，顺着往下 5 分钟就能打通「${nextCoreNode.name}」。`
          : `推荐从这个最常见的现实困惑切入，5 分钟带走「${nextCoreNode.lensPreview || nextCoreNode.name}」。`,
        ctaLabel: "开始下一站探索 →",
        nodeId: nextCoreNode.id,
        zhihuHook: nextCoreNode.zhihuHook,
      };
    } else {
      nextAction = {
        kind: "explore_more",
        headline: "核心商业判断链已全部点亮！",
        reason:
          "你已完成利润现金流 → 每股收益 → 市盈率避坑主线，试试输入任何新困惑，或贴一条知乎问题来实战拆解。",
        ctaLabel: "去成长库回顾透镜 →",
      };
    }
  }

  const allEvidence = sessions.flatMap((s) => s.evidence);
  const dueRecalls = sessions.flatMap((s) =>
    s.recalls.filter((r) => !r.completedAt && r.dueAt <= now),
  ).length;
  const drafts = sessions
    .flatMap((s) => s.attempts)
    .filter((a) => a.contribution.text.trim().length > 0).length;

  return {
    nodes,
    lensDeck,
    nextAction,
    stats: {
      sessions: sessions.length,
      lenses: lensDeck.length,
      independent: allEvidence.filter((e) => e.kind === "Independent").length,
      retained: allEvidence.filter((e) => e.kind === "Retained").length,
      dueRecalls,
      drafts,
    },
  };
}

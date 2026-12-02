import type { PackZhihuQuestion } from "./curriculum";
import type { MentalLens, Session, ZhihuLink } from "./general";
import { scoreAssessment } from "./assessment-feedback";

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

export type CognitiveTrailEntry = {
  id: string;
  sessionId: string;
  nodeId: string | null;
  topic: string;
  updatedAt: number;
  sourceAnchor: { title: string; url?: string } | null;
  initialIntuition: string;
  calibratedPrinciple: { title: string; corePrinciple: string } | null;
  verification: {
    stance?: string;
    score: number;
    tierLabel: string;
    eligible: boolean;
    verdict: string;
  } | null;
};

export type LearnerProgressSummary = {
  nodes: NodeProgress[];
  lensDeck: CollectedLens[];
  cognitiveTrails: CognitiveTrailEntry[];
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

  // 3-layer Cognitive Revision Trails (fact/source -> initial intuition -> calibrated principle & verification)
  const cognitiveTrails: CognitiveTrailEntry[] = [...sessions]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter(
      (s) =>
        s.diagnosis.trim().length > 0 ||
        Boolean(s.guide?.story?.lens) ||
        s.attempts.length > 0,
    )
    .map((s) => {
      const latestAssessed = [...s.attempts]
        .reverse()
        .find((a) => a.assessment);
      const lens = s.guide?.story?.lens || null;
      const quantized = latestAssessed?.assessment
        ? scoreAssessment(latestAssessed.assessment)
        : null;
      const sourceAnchor = s.originQuestion
        ? { title: s.originQuestion.title, url: s.originQuestion.url }
        : s.grounding?.node
          ? { title: s.grounding.node.name }
          : { title: s.topic };
      const updatedAt = Math.max(
        s.createdAt,
        s.storyProgress?.lensCollectedAt || 0,
        latestAssessed?.createdAt || 0,
      );
      return {
        id: `trail:${s.id}`,
        sessionId: s.id,
        nodeId: s.grounding?.node.id || null,
        topic: s.plan?.title || s.topic,
        updatedAt,
        sourceAnchor,
        initialIntuition: s.diagnosis.trim() || "未记录初始直觉",
        calibratedPrinciple: lens
          ? { title: lens.title, corePrinciple: lens.corePrinciple }
          : null,
        verification:
          latestAssessed?.assessment && quantized
            ? {
                stance: latestAssessed.stance || undefined,
                score: quantized.score,
                tierLabel: quantized.tierLabel,
                eligible: latestAssessed.assessment.eligible,
                verdict: latestAssessed.assessment.verdict,
              }
            : null,
      };
    });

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
            ? "原理与辨析已完成，接下来做一道独立场景检验。"
            : unfinished.stage === "practice"
              ? "原理卡片已备好，顺着看完即可进入独立检验。"
              : "上次的探索仍在进行，进度已保留。",
        ctaLabel: "继续上次进度 →",
        sessionId: unfinished.id,
      };
    } else if (dueRecallSession) {
      nextAction = {
        kind: "recall",
        headline: `24 小时隔天回访：${dueRecallSession.session.plan?.title || dueRecallSession.session.topic}`,
        reason:
          "距上次通过已满 24 小时，用一道新情境检验这条判断是否已稳定掌握。",
        ctaLabel: "开始隔天检验 →",
        sessionId: dueRecallSession.session.id,
        recallId: dueRecallSession.recall.id,
      };
    } else if (consolidateNode) {
      nextAction = {
        kind: "consolidate",
        headline: `复盘波动节点：${consolidateNode.hookHeadline || consolidateNode.name}`,
        reason: `上次「${consolidateNode.name}」的回访表现有波动，可换一个情境重新巩固。`,
        ctaLabel: "重新巩固 →",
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
          ? `已完成「${unlockedNames.at(-1)}」，下一步可推进「${nextCoreNode.name}」。`
          : `可从「${nextCoreNode.lensPreview || nextCoreNode.name}」开始，用现实案例拆清底层机制。`,
        ctaLabel: "继续下一节点 →",
        nodeId: nextCoreNode.id,
        zhihuHook: nextCoreNode.zhihuHook,
      };
    } else {
      nextAction = {
        kind: "explore_more",
        headline: "核心金融判断节点已全部通过独立检验",
        reason:
          "利润与现金流、每股收益、市盈率周期均已完成验证。可以回顾认知档案，或输入新问题继续拆解。",
        ctaLabel: "查看成长档案 →",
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
    cognitiveTrails,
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

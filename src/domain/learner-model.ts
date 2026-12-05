import type { PackZhihuQuestion, ReadingBrief } from "./curriculum";
import type { MentalLens, Session, ZhihuLink } from "./general";
import { scoreAssessment } from "./assessment-feedback";

export type NodeTier =
  | "unseen"
  | "guided"
  | "recognized"
  | "independent"
  | "retained";
export type LearnerLevel = 1 | 2 | 3 | 4;

export type LevelMilestone = {
  level: LearnerLevel;
  title: string;
  subtitle: string;
  terminologyRule: string;
  verifiedCount: number;
  totalNodes: number;
  guidedCount: number;
};

export type LearnerLevelProfile = {
  current: LearnerLevel;
  title: string;
  subtitle: string;
  terminologyRule: string;
  verifiedTotal: number;
  guidedTotal: number;
  retainedTotal: number;
  nextLevel: LearnerLevel | null;
  nextMilestoneText: string;
  progressPct: number;
  levels: LevelMilestone[];
};

const LEVEL_META: Record<
  LearnerLevel,
  { title: string; subtitle: string; terminologyRule: string; promptRule: string }
> = {
  1: {
    title: "Lv.1 · 现象与直觉",
    subtitle: "从具体数字反差切入，暂不堆砌教科书术语",
    terminologyRule: "零未解释术语：全部用生活与市场里的具体数字建立直觉，术语仅在看懂现象后点到为止。",
    promptRule:
      "LEARNER LEVEL 1 (Intuition & Everyday Contrasts): Avoid unexplained textbook or academic jargon. Lead every explanation and question with concrete everyday/market numbers (e.g., prices, cash paid, returns). Introduce at most one formal term per card and only AFTER explaining the concrete mechanism in plain Chinese.",
  },
  2: {
    title: "Lv.2 · 账本与回报",
    subtitle: "把日常直觉翻译成现金流、真实利率与汇率口径",
    terminologyRule: "过渡期口径：在具体账本对比后，逐步引入经营现金流、应收账款、有效年化 IRR、汇率敞口等基础术语。",
    promptRule:
      "LEARNER LEVEL 2 (Books & Real Returns): Bridge concrete commercial/personal-finance scenarios to foundational terms (accrual profit vs operating cash flow, receivables, APR/IRR, nominal vs real yield, FX carry spread). Anchor each term with a concise numerical illustration.",
  },
  3: {
    title: "Lv.3 · 结构与成本",
    subtitle: "拆解股本摊薄、派息可持续性与复利费率",
    terminologyRule: "结构分析口径：自然使用加权平均股本、每股收益 EPS、派息率、自由现金流、久期与费率复利等分析词汇。",
    promptRule:
      "LEARNER LEVEL 3 (Structure & Cost Mechanics): Engage with structural financial analysis vocabulary naturally (weighted-average share dilution, EPS vs dividend, payout ratio, free cash flow coverage, expense-ratio compounding, bond duration) while keeping prose crisp and concrete.",
  },
  4: {
    title: "Lv.4 · 估值与周期",
    subtitle: "以机构与跨周期视角权衡估值、相关性与边界",
    terminologyRule: "同级分析口径：直接运用周期高点低市盈率、资产相关性、系统性与非系统性风险、再平衡等机构框架。",
    promptRule:
      "LEARNER LEVEL 4 (Valuation, Cycles & Portfolio Tradeoffs): Write at a sharp peer-analyst level (The Economist / FT / Matt Levine register). Use institutional & academic concepts directly (cyclical peak earnings P/E trap, cross-asset correlation, systematic vs idiosyncratic risk, rebalancing, margin of safety) without over-simplifying.",
  },
};

export function terminologyDirectiveForLevel(level: LearnerLevel): string {
  return LEVEL_META[level].promptRule;
}

export type CatalogNodeRef = {
  id: string;
  name: string;
  core: boolean;
  level?: number;
  stageLabel?: string;
  domainTag?: string;
  prerequisites: string[];
  prerequisiteIds: string[];
  hookHeadline?: string;
  hookSubtitle?: string;
  lensPreview?: string;
  readingBrief?: ReadingBrief;
  zhihuHook?: PackZhihuQuestion;
};

export type NodeProgress = {
  id: string;
  name: string;
  core: boolean;
  level?: number;
  stageLabel?: string;
  domainTag?: string;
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
  readingBrief?: ReadingBrief;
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
    metCount: number;
    totalCount: number;
    tierLabel: string;
    eligible: boolean;
    verdict: string;
  } | null;
};

export type LearnerProgressSummary = {
  nodes: NodeProgress[];
  lensDeck: CollectedLens[];
  cognitiveTrails: CognitiveTrailEntry[];
  levelProfile: LearnerLevelProfile;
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
  recognized: 2,
  independent: 3,
  retained: 4,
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
      const hasPracticeSpaceEngagement =
        s.turns.length > 0 ||
        (s.judgmentHistory?.length || 0) > 1 ||
        (s.exploredModes?.length || 0) > 0 ||
        !!s.storyProgress?.completedAt;
      if (
        n.id === "FIN-PROFIT"
          ? hasPracticeSpaceEngagement
          : Boolean(s.guide || s.storyProgress?.completedAt || s.turns.length > 0)
      ) {
        status = elevate(status, "guided");
      }
      if (
        s.attempts.some(
          (a) =>
            !a.assisted &&
            a.assessment?.verdict === "pass" &&
            !a.assessment.eligible,
        )
      ) {
        status = elevate(status, "recognized");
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
        ? scoreAssessment(latestAssessed.assessment, {
            assisted: latestAssessed.assisted,
          })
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
                metCount: quantized.metCount,
                totalCount: quantized.totalCount,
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
            ? "新题检验已备好，继续完成本次作答。"
            : unfinished.stage === "practice"
              ? unfinished.storyProgress?.lensCollectedAt
                ? "本课结论卡已收下，随时可继续做一道新题检验。"
                : "机制推演已备好，顺着看完即可收下本课结论卡或进入新题检验。"
              : "上次的探索仍在进行，进度已保留。",
        ctaLabel: "继续上次进度 →",
        sessionId: unfinished.id,
      };
    } else if (dueRecallSession) {
      nextAction = {
        kind: "recall",
        headline: `24 小时隔天回访：${dueRecallSession.session.plan?.title || dueRecallSession.session.topic}`,
        reason:
          "距上次通过已满 24 小时，用一道新题检验这条判断是否已隔日稳固。",
        ctaLabel: "开始隔天检验 →",
        sessionId: dueRecallSession.session.id,
        recallId: dueRecallSession.recall.id,
      };
    } else if (consolidateNode) {
      nextAction = {
        kind: "consolidate",
        headline: `复盘需巩固主题：${consolidateNode.hookHeadline || consolidateNode.name}`,
        reason: `上次「${consolidateNode.name}」的回访表现有波动，可换一道新题重新巩固。`,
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
        ctaLabel: "继续下一主题 →",
        nodeId: nextCoreNode.id,
        zhihuHook: nextCoreNode.zhihuHook,
      };
    } else {
      nextAction = {
        kind: "explore_more",
        headline: "核心金融判断主题已全部通过新题检验",
        reason:
          "利润与现金流、每股收益、市盈率周期均已完成验证。可以回顾成长档案，或输入新问题继续拆解。",
        ctaLabel: "查看成长档案 →",
      };
    }
  }

  // Deterministic Lv.1 -> Lv.4 Soft Mastery Ladder derived strictly from verified node evidence
  const levels: LevelMilestone[] = ([1, 2, 3, 4] as LearnerLevel[]).map((lvl) => {
    const bucket = nodes.filter((n) => (n.level ?? 2) === lvl);
    const verifiedCount = bucket.filter(
      (n) =>
        (n.status === "independent" || n.status === "retained") &&
        !n.needsConsolidation,
    ).length;
    const guidedCount = bucket.filter((n) => n.status !== "unseen").length;
    return {
      level: lvl,
      title: LEVEL_META[lvl].title,
      subtitle: LEVEL_META[lvl].subtitle,
      terminologyRule: LEVEL_META[lvl].terminologyRule,
      verifiedCount,
      totalNodes: bucket.length,
      guidedCount,
    };
  });

  const verifiedTotal = levels.reduce((acc, l) => acc + l.verifiedCount, 0);
  const guidedTotal = levels.reduce((acc, l) => acc + l.guidedCount, 0);
  const retainedTotal = nodes.filter(
    (n) => n.status === "retained" && !n.needsConsolidation,
  ).length;
  const lv2PlusVerified = levels
    .filter((l) => l.level >= 2)
    .reduce((acc, l) => acc + l.verifiedCount, 0);
  const lv3PlusVerified = levels
    .filter((l) => l.level >= 3)
    .reduce((acc, l) => acc + l.verifiedCount, 0);

  let current: LearnerLevel = 1;
  if (
    (verifiedTotal >= 6 && lv3PlusVerified >= 1) ||
    (verifiedTotal >= 4 && lv3PlusVerified >= 1 && retainedTotal >= 2)
  ) {
    current = 4;
  } else if (verifiedTotal >= 4 && lv2PlusVerified >= 1) {
    current = 3;
  } else if (verifiedTotal >= 2) {
    current = 2;
  }

  let nextLevel: LearnerLevel | null = null;
  let nextMilestoneText = "";
  let progressPct = 100;
  if (current === 1) {
    nextLevel = 2;
    const rem = Math.max(0, 2 - verifiedTotal);
    nextMilestoneText = `再通过 ${rem} 个主题的新题检验（含自己的原话验证），即可升至 Lv.2（进入账本与真实回报口径）`;
    progressPct = Math.min(100, Math.round((verifiedTotal / 2) * 100));
  } else if (current === 2) {
    nextLevel = 3;
    const needTotal = Math.max(0, 4 - verifiedTotal);
    const needL2 = lv2PlusVerified < 1;
    nextMilestoneText = needL2
      ? `累计通过 4 个主题且含至少 1 个 Lv.2+ 主题（当前已完成 ${verifiedTotal}/4），升至 Lv.3`
      : `再通过 ${needTotal} 个主题的新题检验，即可升至 Lv.3（进入结构与成本分析）`;
    progressPct = Math.min(
      100,
      Math.round(((verifiedTotal - 2) / 2) * 100),
    );
  } else if (current === 3) {
    nextLevel = 4;
    const needTotal = Math.max(0, 6 - verifiedTotal);
    nextMilestoneText =
      lv3PlusVerified < 1
        ? `累计通过 6 个主题（且含至少 1 个 Lv.3+ 主题），或完成 4 个主题含 Lv.3+ 并通过 2 次 24h 复验，升至 Lv.4`
        : `再通过 ${needTotal} 个主题（或完成 2 次 24h 隔天复验），即可升至 Lv.4（估值与周期框架）`;
    progressPct = Math.min(
      100,
      Math.round(((verifiedTotal - 4) / 2) * 100),
    );
  } else {
    nextLevel = null;
    nextMilestoneText = "已达到 Lv.4 进阶阶段，后续课程将逐步采用更严谨的专业口径。";
    progressPct = 100;
  }

  const levelProfile: LearnerLevelProfile = {
    current,
    title: LEVEL_META[current].title,
    subtitle: LEVEL_META[current].subtitle,
    terminologyRule: LEVEL_META[current].terminologyRule,
    verifiedTotal,
    guidedTotal,
    retainedTotal,
    nextLevel,
    nextMilestoneText,
    progressPct,
    levels,
  };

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
    levelProfile,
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

export type CognitiveDiaryStatus =
  | "observed"
  | "verified"
  | "partial"
  | "gap"
  | "pending";

export type CognitiveDiaryStep = {
  key: "initial" | "discovered" | "capability" | "reused";
  label: string;
  text: string;
  status: CognitiveDiaryStatus;
};

export type CognitiveDiary = {
  topic: string;
  steps: [
    CognitiveDiaryStep,
    CognitiveDiaryStep,
    CognitiveDiaryStep,
    CognitiveDiaryStep,
  ];
};

function stripSandboxMetaPrefix(raw: string): string {
  return raw
    .replace(/^\[沙盘快照[^\]]*\]\s*/g, "")
    .replace(/^当前推演：[^\n]*\n+/g, "")
    .replace(/^我的初步判断：\s*/g, "")
    .trim();
}

export function buildCognitiveDiary(
  session: {
    id?: string;
    topic: string;
    plan?: { title?: string } | null;
    diagnosis: string;
    draft?: string;
    judgmentHistory?: Array<{ id?: string; stageLabel: string; text: string; at: number }>;
    turns: Array<{ text: string }>;
    attempts: Array<{
      text: string;
      stance?: string | null;
      learnerProse?: string | null;
      scaffoldOpened?: boolean;
      assisted: boolean;
      assessment: Session["attempts"][number]["assessment"];
    }>;
    evidence: Array<{ kind: string }>;
    recalls: Array<{ completedAt: number | null; dueAt: number }>;
    needsConsolidation?: boolean;
  },
  allSessions?: Array<{
    id: string;
    parentId?: string | null;
    evidence: Array<{ kind: string }>;
    needsConsolidation?: boolean;
  }>,
): CognitiveDiary {
  const topic = session.plan?.title || session.topic;
  const history = session.judgmentHistory || [];

  // 1. 最初的我 — strictly what the learner recorded on entry
  const rawDiag = session.diagnosis.trim();
  const initialStep: CognitiveDiaryStep = !rawDiag
    ? {
        key: "initial",
        label: "最初的我",
        text: "尚未记录初始直觉。",
        status: "pending",
      }
    : rawDiag === "先让我动手试一下"
      ? {
          key: "initial",
          label: "最初的我",
          text: "进门时暂未下结论，选择先直接动手推演。",
          status: "observed",
        }
      : {
          key: "initial",
          label: "最初的我",
          text: rawDiag,
          status: "observed",
        };

  // 2. 我发现了什么 — strictly derived from latest evolved judgment in judgmentHistory (survives transfer!),
  // falling back to working draft / practice turns / learnerProse (never textbook lens.corePrinciple)
  const evolvedJudgments = history.filter(
    (h) => h.stageLabel !== "第一次尝试" && h.text.trim().length > 0,
  );
  const latestEvolvedJudgment = evolvedJudgments.at(-1)?.text.trim() || "";
  const latestTurnText = [...session.turns]
    .reverse()
    .map((t) => stripSandboxMetaPrefix(t.text))
    .find((t) => t.length > 0);
  const workingDraft = stripSandboxMetaPrefix(session.draft || "");
  const latestAssessed = [...session.attempts]
    .reverse()
    .find((a) => a.assessment);
  const discoveredSource =
    latestEvolvedJudgment ||
    workingDraft ||
    latestTurnText ||
    latestAssessed?.learnerProse?.trim() ||
    "";
  const discoveredStep: CognitiveDiaryStep = discoveredSource
    ? {
        key: "discovered",
        label: "我发现了什么",
        text: discoveredSource,
        status: "observed",
      }
    : {
        key: "discovered",
        label: "我发现了什么",
        text: "尚未在实践工作台里记下自己的发现。",
        status: "pending",
      };

  // 3. 我现在能做到 — radically honest: never claims mastery unless independent verified pass occurred
  let capabilityStep: CognitiveDiaryStep;
  if (!latestAssessed?.assessment) {
    capabilityStep = {
      key: "capability",
      label: "我现在能做到",
      text: "尚未进入独立检验，目前仅保留你在工作台里的初步判断。",
      status: "pending",
    };
  } else {
    const assess = latestAssessed.assessment;
    if (assess.verdict === "pass" && assess.eligible) {
      const ownText =
        latestAssessed.learnerProse?.trim() ||
        latestAssessed.stance?.trim() ||
        latestAssessed.text.trim();
      capabilityStep = {
        key: "capability",
        label: "我现在能做到",
        text: `在撤去 AI 提示的新情境中，独立完成了判断：${ownText}`,
        status: "verified",
      };
    } else if (
      assess.verdict === "pass" &&
      !assess.eligible &&
      !latestAssessed.assisted &&
      latestAssessed.scaffoldOpened
    ) {
      capabilityStep = {
        key: "capability",
        label: "我现在能做到",
        text: "你参考争议观点后写出了站得住的推理（参考观点后完成）；若想获得纯独立能力证据，换一道未曝光的新情境直接作答即可。",
        status: "partial",
      };
    } else if (
      assess.verdict === "pass" &&
      !assess.eligible &&
      !latestAssessed.assisted
    ) {
      capabilityStep = {
        key: "capability",
        label: "我现在能做到",
        text: "已在新情境中准确辨识立场与依据（已辨识），但尚未用自己的话独立阐述完整理由。",
        status: "partial",
      };
    } else if (assess.verdict === "pass" && latestAssessed.assisted) {
      capabilityStep = {
        key: "capability",
        label: "我现在能做到",
        text: "本次在辅助下理清了思路，换一道新情境撤去提示独立完成后即可记为独立掌握。",
        status: "partial",
      };
    } else {
      const unmet = assess.criteria
        .filter((c) => c.status !== "met")
        .slice(0, 2)
        .map((c) => c.description);
      capabilityStep = {
        key: "capability",
        label: "我现在能做到",
        text:
          unmet.length > 0
            ? `本次独立检验尚未完全证成，仍需核清：${unmet.join("；")}。`
            : "本次独立检验尚未通过，还需回到关键分歧处继续核实。",
        status: "gap",
      };
    }
  }

  // 4. 后来再次用到 — cross-session honest check (inspects BOTH current session & child recall sessions!)
  const childRecalls =
    session.id && allSessions
      ? allSessions.filter((c) => c.parentId === session.id)
      : [];
  const hasRetained =
    session.evidence.some((e) => e.kind === "Retained") ||
    childRecalls.some((c) => c.evidence.some((e) => e.kind === "Retained"));
  const openRecall = session.recalls.find((r) => !r.completedAt);
  let reusedStep: CognitiveDiaryStep;
  if (hasRetained && !session.needsConsolidation) {
    reusedStep = {
      key: "reused",
      label: "后来再次用到",
      text: "已在间隔 24 小时后的全新情境中，再次独立识别并运用了这条判断。",
      status: "verified",
    };
  } else if (session.needsConsolidation) {
    reusedStep = {
      key: "reused",
      label: "后来再次用到",
      text: "跨天复验时判断出现波动，建议结合新的现实案例再独立演练一次。",
      status: "gap",
    };
  } else if (openRecall) {
    const dueStr = new Date(openRecall.dueAt).toLocaleString("zh-CN", {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
    reusedStep = {
      key: "reused",
      label: "后来再次用到",
      text: `待验证（${dueStr} 满 24 小时后，将在新情境中复验）。`,
      status: "pending",
    };
  } else {
    reusedStep = {
      key: "reused",
      label: "后来再次用到",
      text: "待验证（通过一次独立挑战后，24 小时后开启跨天检验）。",
      status: "pending",
    };
  }

  return {
    topic,
    steps: [initialStep, discoveredStep, capabilityStep, reusedStep],
  };
}

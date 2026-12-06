import { z } from "zod";
import type { Guide, Session } from "./general";

export const learningDeltaSchema = z
  .object({
    skipSummary: z.string().trim().min(1).max(260),
    newObjective: z.string().trim().min(1).max(260),
    deltaAngle: z.string().trim().min(1).max(280),
    pace: z.enum(["focused", "full"]),
    knowledgeBoundary: z.string().trim().min(1).max(260).nullable(),
  })
  .strict();

export type LearningDelta = z.infer<typeof learningDeltaSchema>;

export type PriorLessonSummary = {
  sessionId: string;
  question: string;
  unitId: string | null;
  caseTitle: string;
  takeaway: string;
  judgment: string;
  evidence: "guided" | "independent" | "assisted";
};

export type OwnerContinuationHistory = {
  priorLessons: PriorLessonSummary[];
  seenCaseTitles: string[];
  sameNodeDepth: number;
  alreadyStudiedTarget: boolean;
  sameLineageHasTarget: boolean;
};

function cleanTitle(value?: string | null): string | null {
  const s = value?.trim();
  return s && s.length >= 2 ? s : null;
}

export function extractSessionTitles(s: Session): string[] {
  const raw = [
    s.roundWork?.case?.title,
    s.guide?.story?.analogyTitle,
    s.guide?.story?.caseWalkthrough?.title,
    s.guide?.insight,
    s.guide?.practice.title,
    s.plan?.title,
  ];
  const out: string[] = [];
  for (const item of raw) {
    const t = cleanTitle(item);
    if (t && !out.includes(t)) out.push(t);
  }
  return out;
}

function summarizeSession(s: Session): PriorLessonSummary {
  const caseTitle =
    s.roundWork?.case?.title ||
    s.guide?.story?.caseWalkthrough?.title ||
    s.guide?.story?.analogyTitle ||
    s.guide?.insight ||
    s.plan?.title ||
    s.topic;
  const takeaway =
    s.closedRound?.takeaway ||
    s.guide?.story?.lens?.corePrinciple ||
    s.guide?.explanation?.slice(0, 120) ||
    s.plan?.goal ||
    "";
  const judgment =
    s.closedRound?.judgment ||
    s.judgmentHistory?.at(-1)?.text ||
    s.turns.at(-1)?.text ||
    s.diagnosis ||
    "";
  const evidence =
    s.closedRound?.evidence ||
    (s.evidence.length > 0 ? "independent" : "guided");
  return {
    sessionId: s.id,
    question: s.topic.slice(0, 180),
    unitId: s.grounding?.node.id || null,
    caseTitle: caseTitle.slice(0, 120),
    takeaway: takeaway.slice(0, 180),
    judgment: judgment.slice(0, 200),
    evidence,
  };
}

export function collectOwnerContinuationHistory(
  ownerSessions: Session[],
  parent: Session,
  targetNode: string | null,
): OwnerContinuationHistory {
  const byId = new Map(ownerSessions.map((x) => [x.id, x]));
  const relevant: Session[] = [];
  const seenIds = new Set<string>();

  // 1. Walk parent ancestor chain (up to 8 hops)
  let cursor: Session | undefined = parent;
  let sameLineageHasTarget = false;
  for (let hop = 0; hop < 8 && cursor; hop++) {
    if (!seenIds.has(cursor.id)) {
      seenIds.add(cursor.id);
      relevant.push(cursor);
      if (targetNode && cursor.grounding?.node.id === targetNode) {
        sameLineageHasTarget = true;
      }
    }
    const prevId: string | undefined = cursor.continuation?.fromId;
    cursor = prevId ? byId.get(prevId) : undefined;
  }

  // 2. Include all prior sessions by this owner on targetNode (most recent first)
  const sameNodeSessions = targetNode
    ? ownerSessions
        .filter((x) => x.grounding?.node.id === targetNode)
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];
  for (const s of sameNodeSessions) {
    if (!seenIds.has(s.id)) {
      seenIds.add(s.id);
      relevant.push(s);
    }
  }

  const seenCaseTitles: string[] = [];
  for (const s of relevant) {
    for (const t of extractSessionTitles(s)) {
      if (!seenCaseTitles.includes(t)) seenCaseTitles.push(t);
    }
  }

  return {
    priorLessons: relevant.slice(0, 6).map(summarizeSession),
    seenCaseTitles: seenCaseTitles.slice(0, 24),
    sameNodeDepth: sameNodeSessions.length,
    alreadyStudiedTarget: sameNodeSessions.length > 0,
    sameLineageHasTarget,
  };
}

function normalizeForCompare(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\p{P}\p{S}]+/gu, "")
    .trim();
}

function bigrams(s: string): Set<string> {
  const set = new Set<string>();
  if (s.length < 2) {
    if (s) set.add(s);
    return set;
  }
  for (let i = 0; i < s.length - 1; i++) {
    set.add(s.slice(i, i + 2));
  }
  return set;
}

export function bigramSimilarity(a: string, b: string): number {
  const na = normalizeForCompare(a);
  const nb = normalizeForCompare(b);
  if (!na || !nb) return 0;
  if (na === nb) return 1;
  const sa = bigrams(na);
  const sb = bigrams(nb);
  let inter = 0;
  for (const g of sa) {
    if (sb.has(g)) inter++;
  }
  const union = sa.size + sb.size - inter;
  return union === 0 ? 0 : inter / union;
}

/**
 * Deterministic anti-repetition gate for generated continuation guides.
 * Rejects guides that recycle a previously seen lesson/case title or copy a prior takeaway verbatim.
 */
export function assertContinuationDelta(
  guide: Guide,
  seenCaseTitles: string[],
  priorLessons: PriorLessonSummary[],
  errorFactory: (msg: string) => Error = (msg) => new Error(msg),
): void {
  if (!seenCaseTitles.length && !priorLessons.length) return;

  const candidateTitles = [
    guide.story?.analogyTitle,
    guide.story?.caseWalkthrough?.title,
    guide.insight,
    guide.practice.title,
  ].filter((t): t is string => Boolean(t?.trim()));

  for (const cand of candidateTitles) {
    const nc = normalizeForCompare(cand);
    if (nc.length < 4) continue;
    for (const seen of seenCaseTitles) {
      const ns = normalizeForCompare(seen);
      if (ns.length < 4) continue;
      if (nc === ns || bigramSimilarity(nc, ns) >= 0.72) {
        throw errorFactory(
          `本轮生成内容与已学过的「${seen}」过于接近，已拦截重复课堂。请点击重试，让系统围绕你的新问题生成新角度。`,
        );
      }
    }
  }

  // Also check if analogyBody / practice.context merely repeats a prior takeaway or case title verbatim
  const body = normalizeForCompare(
    guide.story?.analogyBody || guide.explanation || "",
  );
  if (body.length >= 24) {
    for (const prior of priorLessons) {
      const prevTakeaway = normalizeForCompare(prior.takeaway);
      if (prevTakeaway.length >= 24 && bigramSimilarity(body, prevTakeaway) >= 0.78) {
        throw errorFactory(
          "本轮讲解内容与上一轮结论过于接近，已拦截重复课堂。请点击重试重新切入你的新问题。",
        );
      }
    }
  }
}

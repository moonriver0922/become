import continuity from "../domains/finance/continuity-pack.json";
import foundation from "../domains/finance/foundation-pack.json";
import workingCapital from "../domains/finance/working-capital-pack.json";
import { questionsForConcept } from "../domains/finance/question-registry";
import raw from "../domains/finance/pack.json";
import {
  validatePack,
  type PackZhihuQuestion,
  type ReadingBrief,
} from "../domain/curriculum";
import { LocalKnowledgeRetriever } from "./retrieval/local";
import { LearningRuleError } from "../domain/general";
export type CatalogEntry = {
  id: string;
  name: string;
  core: boolean;
  level: number;
  stageLabel: string;
  domainTag?: string;
  prerequisites: string[];
  prerequisiteIds: string[];
  hookHeadline?: string;
  hookSubtitle?: string;
  lensPreview?: string;
  readingBrief?: ReadingBrief;
  zhihuHook?: PackZhihuQuestion;
  zhihuQuestions: PackZhihuQuestion[];
};
export function getFinancePack() {
  return validatePack({
    ...raw,
    nodes: raw.nodes.map((n) => ({
      ...n,
      zhihuQuestions: questionsForConcept(n.id),
    })),
  });
}
let cached:
  | {
      retriever: LocalKnowledgeRetriever;
      allNodes: CatalogEntry[];
      catalog: CatalogEntry[];
    }
  | undefined;
function service() {
  if (!cached) {
    const pack = getFinancePack();
    const allNodes: CatalogEntry[] = pack.nodes
      .map((n) => {
        const zhihuQuestions = n.zhihuQuestions || [];
        return {
          id: n.id,
          name: n.name,
          core: n.core,
          level: n.level ?? (n.core ? 2 : 1),
          stageLabel:
            n.stageLabel || (n.core ? "02 · 进阶机制" : "01 · 直觉反差"),
          ...(n.domainTag ? { domainTag: n.domainTag } : {}),
          prerequisites: n.prerequisites.map(
            (id) => pack.nodes.find((p) => p.id === id)!.name,
          ),
          prerequisiteIds: [...n.prerequisites],
          ...(n.starterHook
            ? {
                hookHeadline: n.starterHook.hookHeadline,
                hookSubtitle: n.starterHook.hookSubtitle,
                lensPreview: n.starterHook.lensPreview,
              }
            : {}),
          ...(n.readingBrief ? { readingBrief: n.readingBrief } : {}),
          zhihuHook:
            zhihuQuestions.find((q) => q.role === "hook") || zhihuQuestions[0],
          zhihuQuestions,
        };
      })
      .sort((a, b) => {
        if (a.level !== b.level) return a.level - b.level;
        if (a.id === "FIN-LEVERAGE") return -1;
        if (b.id === "FIN-LEVERAGE") return 1;
        return 0;
      });
    cached = {
      retriever: new LocalKnowledgeRetriever(pack),
      allNodes,
      catalog: allNodes.filter((n) => n.core),
    };
  }
  return cached;
}
export function getFinanceCatalog(): CatalogEntry[] {
  try {
    return service().catalog;
  } catch {
    return [];
  }
}
export function getAllFinanceNodes(): CatalogEntry[] {
  try {
    return service().allNodes;
  } catch {
    return [];
  }
}
const extraPacks = [workingCapital, foundation, continuity].flatMap(pack => {
  try { return [validatePack({...pack, nodes:pack.nodes.map(n=>({...n,zhihuQuestions:questionsForConcept(n.id)}))})]; }
  catch { return []; }
});
const extraRetrievers = new Map(extraPacks.flatMap(pack => {
  const retriever = new LocalKnowledgeRetriever(pack);
  return pack.nodes.map(n => [n.id, retriever] as const);
}));
export const reviewedUnits = (() => {
  const extra = extraPacks.flatMap(pack=>pack.nodes);
  try {return [...getFinancePack().nodes,...extra];} catch {return extra;}
})();
export function selectFinanceNode(nodeId: unknown) {
  const extra = typeof nodeId === "string" && extraRetrievers.get(nodeId);
  if (extra) {
    const result = extra.retrieve(String(nodeId));
    if (result.status !== "ready") throw new LearningRuleError("这个目标的资料暂不可用。");
    return result.snapshot;
  }
  let current: ReturnType<typeof service>;
  try {
    current = service();
  } catch {
    throw new LearningRuleError(
      "当前课程资料校验未通过，可以先自由探索；历史学习记录仍保留。",
    );
  }
  if (
    typeof nodeId !== "string" ||
    !current.allNodes.some((n) => n.id === nodeId)
  )
    throw new LearningRuleError(
      "这个学习节点尚未开放，请选择已有节点或自由探索。",
    );
  const result = current.retriever.retrieve(nodeId);
  if (result.status !== "ready")
    throw new LearningRuleError("当前核验资料不足，暂不能开始该节点。");
  return result.snapshot;
}

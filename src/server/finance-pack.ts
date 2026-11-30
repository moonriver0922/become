import raw from "../domains/finance/pack.json";
import { validatePack } from "../domain/curriculum";
import { LocalKnowledgeRetriever } from "./retrieval/local";
import { LearningRuleError } from "../domain/general";
export function getFinancePack() {
  return validatePack(raw);
}
let cached:
  | {
      retriever: LocalKnowledgeRetriever;
      catalog: { id: string; name: string; prerequisites: string[] }[];
    }
  | undefined;
function service() {
  if (!cached) {
    const pack = getFinancePack();
    cached = {
      retriever: new LocalKnowledgeRetriever(pack),
      catalog: pack.nodes
        .filter((n) => n.core)
        .map((n) => ({
          id: n.id,
          name: n.name,
          prerequisites: n.prerequisites.map(
            (id) => pack.nodes.find((n) => n.id === id)!.name,
          ),
        })),
    };
  }
  return cached;
}
export function getFinanceCatalog() {
  try {
    return service().catalog;
  } catch {
    return [];
  }
}
export function selectFinanceNode(nodeId: unknown) {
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
    !current.catalog.some((n) => n.id === nodeId)
  )
    throw new LearningRuleError(
      "这个学习节点尚未开放，请选择已有节点或自由探索。",
    );
  const result = current.retriever.retrieve(nodeId);
  if (result.status !== "ready")
    throw new LearningRuleError("当前核验资料不足，暂不能开始该节点。");
  return result.snapshot;
}

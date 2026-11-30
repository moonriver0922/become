import raw from "../domains/finance/pack.json";
import { validatePack } from "../domain/curriculum";
export const financePack = validatePack(raw);
export const financeCatalog = financePack.nodes
  .filter((n) => n.core)
  .map((n) => ({
    id: n.id,
    name: n.name,
    prerequisites: n.prerequisites.map(
      (id) => financePack.nodes.find((n) => n.id === id)!.name,
    ),
  }));

import { LocalKnowledgeRetriever } from "./retrieval/local";
import { LearningRuleError } from "../domain/general";
const retriever = new LocalKnowledgeRetriever(financePack);
export function selectFinanceNode(nodeId: unknown) {
  if (
    typeof nodeId !== "string" ||
    !financeCatalog.some((n) => n.id === nodeId)
  )
    throw new LearningRuleError(
      "这个学习节点尚未开放，请选择已有节点或自由探索。",
    );
  const result = retriever.retrieve(nodeId);
  if (result.status !== "ready")
    throw new LearningRuleError("当前核验资料不足，暂不能开始该节点。");
  return result.snapshot;
}

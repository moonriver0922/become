import test from "node:test";
import assert from "node:assert/strict";
import { getFinancePack } from "../src/server/finance-pack";
import {
  LocalKnowledgeRetriever,
  declaredGrounding,
} from "../src/server/retrieval/local";
const financePack = getFinancePack();
const retriever = new LocalKnowledgeRetriever(financePack);
test("Chinese and English retrieval preserves canonical sources and complete objective coverage", () => {
  for (const [nodeId, query, expected] of [
    ["FIN-PROFIT", "收入 净利润 现金流", "P-CASH"],
    ["FIN-EPS", "EPS 加权平均 普通股 企业盈利 股票", "P-EPS"],
    ["FIN-PE", "P/E 市盈率 低估 每股收益", "P-LIMIT"],
  ]) {
    const result = retriever.retrieve(nodeId, query);
    assert.equal(result.status, "ready");
    if (result.status !== "ready") continue;
    assert.ok(result.snapshot.resources.some((r) => r.id === expected));
    assert.ok(
      result.snapshot.resources.every(
        (r) => r.source.url.startsWith("https://") && r.sha256.length === 64,
      ),
    );
    assert.equal(result.snapshot.mode, "local_canonical");
  }
});
test("missing query, partial objective coverage and unknown nodes never pretend sufficient grounding", () => {
  assert.equal(
    retriever.retrieve("FIN-PE", "草莓种植灌溉").status,
    "insufficient",
  );
  assert.equal(
    retriever.retrieve("FIN-PE", "weighted average").status,
    "insufficient",
  );
  assert.throws(() => retriever.retrieve("UNKNOWN", "EPS"));
  const modified = structuredClone(financePack);
  modified.passages[0].text += " forged";
  assert.throws(() => new LocalKnowledgeRetriever(modified));
});
test("generation cannot cite an invented passage or omit objective support", () => {
  const result = retriever.retrieve("FIN-PE");
  assert.equal(result.status, "ready");
  if (result.status !== "ready") return;
  assert.throws(() => declaredGrounding(result.snapshot, ["FAKE"]));
  assert.throws(() => declaredGrounding(result.snapshot, ["P-PE"]));
  assert.throws(() => declaredGrounding(result.snapshot, []));
  const frozen = declaredGrounding(result.snapshot, [
    "P-PE",
    "P-EPS",
    "P-LIMIT",
  ]);
  assert.deepEqual(frozen.declaredSourceIds, ["P-PE", "P-EPS", "P-LIMIT"]);
  result.snapshot.resources[0].text = "mutated";
  assert.notEqual(frozen.resources[0].text, "mutated");
});

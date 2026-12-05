import test from "node:test";
import assert from "node:assert/strict";
import { getFinancePack } from "../src/server/finance-pack";
import { validatePack } from "../src/domain/curriculum";

const financePack = getFinancePack();
test("published Finance core has a continuous source-backed profit/EPS/PE chain", () => {
  assert.doesNotThrow(() => validatePack(financePack));
  assert.deepEqual(
    financePack.nodes.filter((n) => n.core).map((n) => n.id),
    ["FIN-PROFIT", "FIN-EPS", "FIN-PE"],
  );
  assert.ok(
    financePack.nodes
      .find((n) => n.id === "FIN-EPS")!
      .prerequisites.includes("FIN-PROFIT"),
  );
  assert.ok(
    financePack.nodes
      .find((n) => n.id === "FIN-PE")!
      .prerequisites.includes("FIN-EPS"),
  );
  assert.match(JSON.stringify(financePack), /weighted average/);
  assert.match(JSON.stringify(financePack), /现金流/);
});
test("pack rejects duplicate nodes, cycles, missing passage/objective bindings and altered text hashes", () => {
  const invalid = (change: (p: typeof financePack) => void) => {
    const p = structuredClone(financePack);
    change(p);
    assert.throws(() => validatePack(p));
  };
  invalid((p) => p.nodes.push(p.nodes[0]));
  invalid((p) => (p.nodes.find(n => n.id === "FIN-PROFIT")!.prerequisites = ["FIN-EPS"]));
  invalid((p) => (p.nodes[2].bindings[0].passageIds = ["MISSING"]));
  invalid((p) => p.nodes[2].bindings.pop());
  invalid((p) => (p.passages[0].text += " altered"));
  invalid((p) => (p.sources[0].url = "http://invalid.test"));
});

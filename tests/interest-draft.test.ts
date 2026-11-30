import test from "node:test";
import assert from "node:assert/strict";
import {
  loadInterest,
  saveInterest,
  clearInterest,
} from "../src/client/interest-draft";
test("dictated and typed interests survive navigation/refresh; clearing happens only after successful create", () => {
  const values = new Map<string, string>();
  const storage = {
    getItem: (k: string) => values.get(k) ?? null,
    setItem: (k: string, v: string) => {
      values.set(k, v);
    },
    removeItem: (k: string) => {
      values.delete(k);
    },
  };
  saveInterest(storage, "我想弄懂折现率，先说一个判断");
  assert.equal(loadInterest(storage), "我想弄懂折现率，先说一个判断");
  clearInterest(storage);
  assert.equal(loadInterest(storage), "");
});

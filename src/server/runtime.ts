import { Store } from "./store";
const globalStore = globalThis as typeof globalThis & { becomeStore?: Store };
export function getStore() {
  return (globalStore.becomeStore ??= new Store(
    process.env.BECOME_DB_PATH || ".data/become.sqlite",
  ));
}

import { LearningStore } from "./learning-store";
import { LeverStore } from "./lever-store";
const generalGlobal = globalThis as typeof globalThis & {
  learningStore?: LearningStore;
  leverStore?: LeverStore;
  usageStore?: Store;
};
export function getLearningStore() {
  return (generalGlobal.learningStore ??= new LearningStore(
    process.env.BECOME_DB_PATH || ".data/become.sqlite",
  ));
}
export function getLeverStore() {
  return (generalGlobal.leverStore ??= new LeverStore(
    process.env.BECOME_DB_PATH || ".data/become.sqlite",
  ));
}
export function getUsageStore() {
  return (generalGlobal.usageStore ??= new Store(
    process.env.BECOME_USAGE_DB_PATH ||
      process.env.BECOME_DB_PATH ||
      ".data/become.sqlite",
  ));
}

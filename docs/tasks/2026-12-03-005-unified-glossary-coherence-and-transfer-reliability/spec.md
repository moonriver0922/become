# Unified Glossary, Option A Evidence Discipline & Universal Transfer Reliability Spec

- Task ID: `2026-12-03-005-unified-glossary-coherence-and-transfer-reliability`
- Spec version: `v1`
- Date: `2026-12-03` (Asia/Hong_Kong, UTC+8)
- Status: tracked in [Task Index](../README.md)
- Decision basis: `D-032` (owner confirmed `"A 是"` + demanded unified terminology/logic coherence and fixing universal free-topic transfer generation reliability).

## 1. Purpose

1. Eliminate the structural root cause causing BOTH free topics (`c5336770`) and curated Finance nodes (`760613d3`) to fail `transfer` with `"这道题的迁移不足"` and trap the learner on Step 5 with no exit.
2. Unify all learner-facing Chinese product terminology and stage transitions across Explore, Studio, Growth, Judge Tour, and error messages per [product-glossary-and-flow.md](../../specs/product-glossary-and-flow.md).
3. Implement **Option A** honest evidence separation: 0-typing structured option recognition earns **`已辨识` (`recognized`, `eligible: false`)**, while 1–2 sentences of learner-authored text/voice (`learnerProse`) verified via exact quotes earns **`已通过检验` (`independent`, `eligible: true`)**, advancing `Lv.1–Lv.4` and scheduling 24h recall.
4. Provide graceful Step-5 exits (`收下结论卡，先结束本轮`) for ALL topics plus an explicit 0ms built-in cross-scenario backup bank (`src/domains/finance/backup-transfers.ts`) when live generation fails on any of the 12 curated Finance nodes.

## 2. Scope

### In Scope
1. **Option A Honest Evidence Split (`UG-01`)**:
   - Update `evaluateStructuredChoices` in `src/domain/general.ts` so 0-typing structured pass returns `verdict: "pass"`, **`eligible: false`** (`recognized`, zero `Independent` evidence / zero 24h recall).
   - Extend `NodeTier` in `src/domain/learner-model.ts` with `"recognized"` (`已辨识`), derived deterministically from unassisted structured passes without `Independent` evidence; keep `Lv.1–Lv.4` `verifiedTotal` strictly counting `independent` + `retained`.
   - Update `Studio.tsx` (`ScaffoldedIndependent`, Before→After recap, Finish card) so learners clearly see *before* submitting: 0-typing = `已辨识`, adding 1–2 own sentences = `已通过检验`, and after a `已辨识` pass can either finish cleanly OR click `补写原话，升级为「已通过检验」`.
2. **Universal Transfer Reliability & Zero Dead-Ends (`UG-02`)**:
   - Fix `instructions.guide`, `instructions.transfer`, and `instructions.review_transfer` in `src/server/learning-app.ts`: keep hidden legacy `guide.practice` on StoryCard guides lightweight (`outputForm: "explain"`), pass actual `storyContext` (`caseWalkthrough.title`, `checks` scenarios) to `transfer` & `review_transfer`, align `review_transfer` to veto true cosmetic reskins without falsely rejecting legitimate new real-world product/context transfers, and pass previous rejection hint on explicit user retry (preserving `0` automatic retries!).
   - Improve `validateTransfer` error wording in `src/domain/general.ts` to remain plain Chinese while keeping legacy test compatibility (`/迁移/`).
   - Always render **`收下结论卡，先结束本轮`** on Step 5 and on transfer error states in `Studio.tsx` so no user is ever trapped on any topic.
3. **12-Node Cross-Scenario Curated Backup Transfers (`UG-03`)**:
   - Create `src/domains/finance/backup-transfers.ts` supplying one Option-A-clean, genuinely cross-scenario backup `Task` (distinct real-world product/industry from each node's `caseWalkthrough`, `outputForm: "critique"`, contrasting `stanceOptions`, 4–5 mixed truth/trap `diagnosticOptions`, full canonical criteria) for all 12 curated Finance nodes.
   - Add explicit server action `fallback_transfer` in `src/server/learning-app.ts` / `src/server/learning-store.ts` that validates canonical grounding & commits the backup task at `0ms` / `0` API calls ONLY when explicitly triggered by the user after a live `transfer` error on a curated node.
4. **Full-App Terminology Unification (`UG-04`)**:
   - Unify all Story-mode UI copy across `Explore.tsx`, `Studio.tsx`, `Growth.tsx`, and `JudgeTour.tsx` to [product-glossary-and-flow.md](../../specs/product-glossary-and-flow.md): `直觉起步` → `机制推演` → `新题检验` → `收官复盘`, `小测辨析`, `本课结论卡`, `延伸短文`, `未开始` / `已学机制` / `已辨识` / `已通过检验` / `隔日已稳固` / `需巩固`. Preserve the legacy non-story `Studio` branch wording so all 106 original baseline tests pass untouched.
5. **Verification, Retrospective & Auto-Sync (`UG-05`)**:
   - Update affected V2/V3 assertions in `tests/self-complete-v2.test.ts` and add `UG-01..UG-04` comprehensive tests; run `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), outgoing privacy scan, update docs/retrospective (`F-11`), commit, and auto-push non-force to `origin/v2/self-complete-ux` per `D-031`.

### Out of Scope
- Changing the `0` automatic retry policy, `500/day` quota, SQLite schema, or baseline 106 tests.
- Public deployment or altering `main` / `v2/finance-alpha`.

## 3. Acceptance Criteria

- **UG-01**: 0-typing structured pass returns `verdict: "pass"`, `eligible: false`, creates `0` `Independent` evidence & `0` recalls, sets node status to `"recognized"` (`已辨识`), and keeps `Lv.1` unchanged; free-prose exact-quote pass still creates `Independent` evidence (`已通过检验`) and schedules 24h recall.
- **UG-02**: `transfer` envelope receives actual `storyContext` (case & checks); `instructions.guide` keeps hidden StoryCard `practice` minimal (`explain`); `Studio` Step 5 & transfer error state ALWAYS render `收下结论卡，先结束本轮`.
- **UG-03**: All 12 curated Finance nodes have Option-A-clean cross-scenario backup tasks in `src/domains/finance/backup-transfers.ts` with mixed truth/trap `diagnosticOptions`; explicit `fallback_transfer` transitions session to `independent` in `0ms` / `0` LLM calls with `publicTask()` stripping all private trap keys.
- **UG-04**: Unified terms (`直觉起步`, `机制推演`, `新题检验`, `收官复盘`, `本课结论卡`, `延伸短文`, `已学机制`, `已辨识`, `已通过检验`, `隔日已稳固`) appear consistently across `Explore`, `Studio`, `Growth`, and `JudgeTour` while all 106 original baseline tests pass untouched.
- **UG-05**: Full test suite, `typecheck`, `build` (`check-build.mjs`), and outgoing privacy scan pass; synced to `origin/v2/self-complete-ux` per `D-031`.

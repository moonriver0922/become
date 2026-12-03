# Unified Glossary, Option A Evidence Discipline & Transfer Reliability Plan

- Task ID: `2026-12-03-005-unified-glossary-coherence-and-transfer-reliability`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: `D-032` & `docs/specs/product-glossary-and-flow.md` recorded; branch `v2/self-complete-ux` at `67fa156` (`121/121` tests).

## Steps

- [x] 1. **Option A Evidence Split (`UG-01`)**: Update `evaluateStructuredChoices` (`src/domain/general.ts`) to return `eligible: false` (`已辨识`) and refine `validateTransfer` human-readable error message; extend `NodeTier` & `deriveLearnerProgress` (`src/domain/learner-model.ts`) with `"recognized"` (`已辨识`) excluded from `Lv.1–Lv.4` promotion; align `scoreAssessment` (`src/domain/assessment-feedback.ts`) to cap unassisted structured recognition at `85%` (`tierLabel: "已辨识"`).
- [x] 2. **12-Node Cross-Scenario Backup Transfer Bank & Universal Transfer Alignment (`UG-02`, `UG-03`)**: Author `src/domains/finance/backup-transfers.ts` covering all 12 curated Finance nodes; add explicit `fallback_transfer` command (`learning-store.ts` + `learning-app.ts`); align `instructions.guide`, `instructions.transfer`, and `instructions.review_transfer` with `storyContext` and `previousRejection` so arbitrary brand-new topics succeed reliably on first shot without hidden `practice` collisions (preserving `0` hidden automatic retries).
- [x] 3. **Full-App Terminology Unification & Zero Dead-End Exits (`UG-04`)**: Unify stage/status/card terms across `Studio.tsx`, `Explore.tsx`, `Growth.tsx`, `JudgeTour.tsx`, `AssessmentResult.tsx`, and `globals.css`; add `收下结论卡，先结束本轮` on Step 5 and graceful exits on error/independent states; add `换用内置新题检验（0 秒）` button on curated-node transfer errors; surface transparent `已辨识` vs `已通过检验` UX before and after submission.
- [x] 4. **Tests, Build, Retrospective, Docs & Auto-Sync (`UG-05`)**: Updated affected V2/V3 assertions for `D-032` and added `UG-01..UG-04` in `tests/self-complete-v2.test.ts`; verified `122/122` tests, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and outgoing privacy scan; updated docs & retrospective (`F-11`); committed and auto-pushed non-force to `origin/v2/self-complete-ux` per `D-031`.

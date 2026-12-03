# Radical Minimalist Subtraction & Real-World Phenomenon Authenticity Plan

- Task ID: `2026-12-03-006-minimalist-subtraction-and-real-world-authenticity`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: `D-033` recorded; branch `v2/self-complete-ux` at `b68a3ec` (`122/122` tests).

## Steps

- [x] 1. **Factual & Structural Integrity (`MS-01`)**: Cleaned 4 mismatched Zhihu hooks (`FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-EPS`, `FIN-FX-CARRY`) & removed spoiler headlines in `src/domains/finance/pack.json`; unified `simulateInstallmentIrr` (`10.9%` PBOC APR / `11.5%` monthly-compound EAR) across `app/components/ConceptExplorer.tsx` and `src/domains/finance/instant-guides.ts`; added `interleaveStanceOptions` in `src/domain/general.ts` + wired in `src/server/learning-store.ts`; diversified all 12 backup stances & scrubbed textbook phrasing in `src/domains/finance/backup-transfers.ts`; rewrote `buildZhihuDraft` in `src/domain/general.ts` to naturally answer `questionTitle` and weave in `personalSummary`.
- [x] 2. **Lived-In Phenomenon Texture & Personal-Number Continuity (`MS-02`)**: Upgraded `src/domains/finance/pack.json` `starterHook` scenes and `src/domains/finance/instant-guides.ts` phenomena/cases/checks (removing textbook stems `某上市公司`, `在这组数据下哪条成立`, and `FIN-PE` spoiler-before-check); wired `onPersonalSummary` across 6 personal calculators in `ConceptExplorer.tsx` into `Studio.tsx` Stage 2/3 and Stage 4 draft.
- [x] 3. **Radical Minimalist Subtraction & Trust Fixes (`MS-03`)**: Stripped chrome/badge-soup/rule-preaching across `app/workspace.tsx`, `app/components/Explore.tsx`, `app/components/Studio.tsx`, `app/components/AssessmentResult.tsx`, and `app/globals.css`; replaced fake-precision percentage dial with honest `metCount / totalCount`; fixed `起点的直觉选择` vs `起点的初始直觉` label; moved Copy inside `SavedText` so live edits copy accurately; collapsed Stage 4 into 1 calm screen.
- [x] 4. **Tests, Build, Retrospective (`F-12`), Docs & Auto-Sync (`MS-04`)**: Updated V2/V3 assertions for `D-033` and added `MS-01..MS-03` in `tests/self-complete-v2.test.ts`; verified `123/123` tests, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and `pre-push-scan.mjs`; appended `F-12` retrospective & updated docs; committed and auto-pushed non-force to `origin/v2/self-complete-ux` per `D-031`.

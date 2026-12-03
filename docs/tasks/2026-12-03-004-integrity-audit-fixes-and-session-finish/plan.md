# Integrity Audit Fixes & Session Finish Execution Plan

- Task ID: `2026-12-03-004-integrity-audit-fixes-and-session-finish`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: branch `v2/self-complete-ux` at `bf0b97a` (`120/120` tests); `D-031` standing auto-sync authorized for `v2/self-complete-ux`.

## Steps

- [x] 1. **Harden Judge Sandbox Scorers & Act 5 Draft (`IA-01`)**: Add clause-level polarity/contradiction rejection to `runJudgeLeverageCheck` & `runJudgeQuoteCheck` (`src/domain/judge-sandbox.ts`), add adversarial counterexample preset & honest disclaimer in `app/components/JudgeTour.tsx`, and remove silent strong-sample replacement in Act 5.
- [x] 2. **Fix Honest Before→After Contrast & Add Session Finish + Roadmap Ending (`IA-02`, `IA-03`)**: Pass `progress`, `onFinishToExplore`, and `onOpenGrowth` from `app/workspace.tsx` to `app/components/Studio.tsx`; rewrite the recap card to contrast user Card-0 intuition against user's actual final attempt/verdict (with real elapsed time); add the calm **「本轮收官 · 当前路线图位置」** finish block; style cleanly in `app/globals.css`.
- [x] 3. **Fix Lv.4 Leapfrog, Structured-Choice Quote Honesty, Provenance Labels, `FIN-APR-IRR` Hook & `0%` Calculator (`IA-04..IA-07`)**: Update `src/domain/learner-model.ts`, `src/domain/general.ts`, `src/domains/finance/pack.json`, `app/components/Explore.tsx`, `app/components/Studio.tsx`, `app/components/ConceptExplorer.tsx`, and `app/components/JudgeTour.tsx`.
- [x] 4. **Tests, Build, Retrospective, Docs & Auto-Sync (`IA-08`)**: Add `IA-01..IA-07` automated tests in `tests/self-complete-v2.test.ts`, update `docs/reviews/v2-self-complete-retrospective.md` (`F-10`) and discipline docs, run `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), run outgoing privacy scan, commit, and auto-push non-force to `origin/v2/self-complete-ux` per `D-031`.

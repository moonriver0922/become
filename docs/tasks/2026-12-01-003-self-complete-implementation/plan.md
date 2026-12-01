# Self-Complete Low-Friction Experience & Judge Tour Implementation Plan

- Task ID: 2026-12-01-003-self-complete-implementation
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: branch `v2/self-complete-ux` created from `2fc184c` (`v2/finance-alpha` preserved untouched for Codex); online SQLite backup `.data/backups/2026-12-01-pre-self-complete/become.sqlite` verified; baseline 106/106 tests passing.
- Affected files/modules:
  - `src/domain/curriculum.ts`, `src/domains/finance/pack.json`, `src/server/finance-pack.ts`
  - `src/domain/general.ts`, `src/domain/learner-model.ts` (new), `src/domain/judge-sandbox.ts` (new)
  - `src/server/zhihu/questions.ts` (new), `src/server/learning-app.ts`, `src/server/learning-store.ts`, `src/server/learning-policy.ts`
  - `app/workspace.tsx`, `app/globals.css`, `app/components/{Explore,Studio,Growth,Answer,JudgeTour,types}.tsx`
  - `tests/self-complete-*.test.ts` (new regressions)
  - `docs/{product,design,architecture,testing,operations,project-status}.md`, `README.md`

## Steps

- [ ] 1. Checkpoint accepted design & implementation kickoff commit on `v2/self-complete-ux`, and run bounded official `zhihu-cli` question discovery to capture verified real Zhihu URLs for Finance nodes (`FIN-PROFIT`, `FIN-EPS`, `FIN-OWNERSHIP`, alongside existing `FIN-PE`).
- [ ] 2. **Slice 1**: Extend `curriculum.ts`, `pack.json`, `finance-pack.ts`, `general.ts`, `learning-store.ts`, `learning-app.ts`, `Explore.tsx`, and `Studio.tsx` with real Zhihu curiosity hooks, `0ms` instant Card 0 binary intuition hooks, 4-card peeling-the-onion interactive micro-lesson (`storyCards`), instant binary discrimination feedback, and collectible `mentalLens`. Write Slice 1 tests and verify green + 106 baseline preserved.
- [ ] 3. **Slice 2**: Implement `src/server/zhihu/questions.ts` (official `zhihu-cli` cached adapter + verified seed fallback + exposure tracking), add lightweight scaffolded independent transfer (`stance` + lens checkpoints + 2–3 sentences) with strict learner-prose-only exact-quote verification, and elevate **Echo & Respond on Zhihu** draft builder in `Studio.tsx`. Write Slice 2 tests and verify green.
- [ ] 4. **Slice 3**: Implement deterministic `src/domain/learner-model.ts` (4-tier node progression, prerequisite gating/suggestions, Mental Lens Deck, `NextBestAction` returning-user scheduler, cascade-safe deletion recomputation) and upgrade `Explore.tsx` (returning-user top card) and `Growth.tsx` (Capability Map + Mental Lens Deck + Recall/Evidence/Draft archive). Write Slice 3 tests and verify green.
- [ ] 5. **Slice 4**: Build isolated 5-act **Judge Tour (`评委导览通道`)** with Architecture X-Ray drawer and multi-profile/24h time-state switcher (`src/domain/judge-sandbox.ts`, `app/components/JudgeTour.tsx`, `app/workspace.tsx`, `app/globals.css`), ensuring zero `.data` pollution and zero private markers in client bundles. Write Slice 4 tests and verify green.
- [ ] 6. Run complete verification suite (`npm test`, `npm run typecheck`, `npm run build` + `check:artifacts`), isolated QA live/browser walkthrough on port 3002, align discipline docs & `log.md`, and set task index to `awaiting_acceptance` for owner review.

## Verification plan

| Criterion / risk | Command or concrete operation | Expected result |
| --- | --- | --- |
| SC-01..SC-06 | `npm test` (106 baseline + new slice test suites) | 100% pass, 0 regressions |
| Type & bundle privacy | `npm run typecheck && npm run build` | Clean TS compile, Next.js build passes, `scripts/check-build.mjs` confirms 0 private markers / `.env` / `.data` traces |
| Real Zhihu discovery | Bounded `zhihu-cli` discovery for Finance queries (documented quota delta) | Real canonical `https://www.zhihu.com/question/...` URLs recorded with provenance |
| Operated UI & Judge Tour | Isolated QA server (`BECOME_DB_PATH=.data/qa-self-complete-003/become.sqlite`) + browser inspection | Full new-user, returning-user, story-card, scaffolded transfer, Growth capability map, and 5-act Judge Tour verified cleanly; `.data/become.sqlite` untouched |

## Plan adjustments

None yet.

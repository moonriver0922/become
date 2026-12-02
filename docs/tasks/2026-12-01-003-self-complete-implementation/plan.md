# Self-Complete Low-Friction Experience & Judge Tour Implementation Plan

- Task ID: 2026-12-01-003-self-complete-implementation
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: branch `v2/self-complete-ux` created from `2fc184c` (`v2/finance-alpha` preserved untouched for Codex); online SQLite backup `.data/backups/2026-12-01-pre-self-complete/become.sqlite` verified; baseline 106/106 tests passing.
- Affected files/modules:
  - `src/domain/curriculum.ts`, `src/domains/finance/pack.json`, `src/server/finance-pack.ts`
  - `src/domain/general.ts`, `src/domain/learner-model.ts`, `src/domain/judge-sandbox.ts`
  - `src/server/zhihu/questions.ts`, `src/server/learning-app.ts`, `src/server/learning-store.ts`
  - `app/workspace.tsx`, `app/globals.css`, `app/components/{Explore,Studio,Growth,JudgeTour}.tsx`
  - `tests/self-complete-v2.test.ts`
  - `docs/{product,design,architecture,testing,operations,project-status}.md`, `docs/tasks/README.md`

## Steps

- [x] 1. Checkpoint accepted design & implementation kickoff commit (`9f44cc7`) on `v2/self-complete-ux`, and run bounded official `zhihu-cli` question discovery to capture verified real Zhihu URLs for Finance nodes (`FIN-PROFIT`, `FIN-EPS`, alongside existing `FIN-OWNERSHIP` and `FIN-PE`).
- [x] 2. **Slice 1**: Extend `curriculum.ts`, `pack.json`, `finance-pack.ts`, `general.ts`, `learning-store.ts`, `learning-app.ts`, `Explore.tsx`, and `Studio.tsx` with real Zhihu curiosity hooks, `0ms` instant Card 0 binary intuition hooks, 4-card peeling-the-onion interactive micro-lesson (`story`), instant binary discrimination feedback, and collectible `mentalLens`.
- [x] 3. **Slice 2**: Implement `src/server/zhihu/questions.ts` (official `zhihu-cli` cached adapter + relevance noise filter + verified seed fallback + exposure tracking), add lightweight scaffolded independent transfer (`stance` + lens checkpoints + 2–3 sentences) with strict learner-prose-only exact-quote verification, and elevate **Echo & Respond on Zhihu** draft builder in `Studio.tsx`.
- [x] 4. **Slice 3**: Implement deterministic `src/domain/learner-model.ts` (4-tier node progression, prerequisite gating/suggestions, Mental Lens Deck, `NextBestAction` returning-user scheduler, cascade-safe deletion recomputation) and upgrade `Explore.tsx` (returning-user top card) and `Growth.tsx` (Capability Map + Mental Lens Deck + Recall/Evidence/Draft archive).
- [x] 5. **Slice 4**: Build isolated 5-act **Judge Tour (`评委导览通道`)** with Architecture X-Ray drawer and multi-profile/24h time-state switcher (`src/domain/judge-sandbox.ts`, `app/components/JudgeTour.tsx`, `app/workspace.tsx`, `app/globals.css`), ensuring zero `.data` pollution and zero private markers in client bundles.
- [x] 6. Write `tests/self-complete-v2.test.ts`, run `npm test` (`111/111`), `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), verify `.data/become.sqlite` full-table equality against backup, align discipline docs & `log.md`, and set task index to `awaiting_acceptance` (disclosing that automated browser navigation timed out on origin permission approval).

## Verification plan

| Criterion / risk | Command or concrete operation | Expected result |
| --- | --- | --- |
| SC-01..SC-06 | `npm test` (106 baseline + 5 multi-slice tests = 111 total) | 111/111 pass, 0 regressions |
| Type & bundle privacy | `npm run typecheck && npm run build` | Clean TS compile, Next.js build passes, `scripts/check-build.mjs` confirms 0 private markers / `.env` / `.data` traces |
| Real Zhihu discovery | Bounded `zhihu-cli` discovery for `净利润 现金流` and `每股收益 EPS` | Real canonical `https://www.zhihu.com/question/...` URLs recorded with provenance |
| Primary DB isolation | Full-table SHA-256 fingerprint compare `.data/become.sqlite` vs pre-change backup | Exact match across all 11 tables |
| Operated UI & Judge Tour | Live browser on `http://127.0.0.1:3002` | Timed out waiting for user origin permission approval — recorded honestly as not run; owner can open locally or re-approve for automated browser walkthrough |

## Plan adjustments

- Automated browser verification against `http://127.0.0.1:3002` hit `BLOCKED / ORIGIN_PERMISSION_REQUIRED` (60s approval timeout). Isolated QA server (`task-246`) started cleanly in 668ms and was stopped afterwards; SSR tests cover `Explore`, `Studio`, `Growth`, and `JudgeTour` markup, while live browser interaction remains with the owner (or a subsequent approved run).
- **R002 owner live-trial refinement steps (`spec v2`, SC-08..SC-11)**:
  - [x] 7. Add deterministic `scoreAssessment()` (0–100% score, 4 visual tiers, tier-specific natural copy, split `strengths`/`gaps` diff) in `src/domain/assessment-feedback.ts`, and extend `storyGuideSchema` additively in `src/domain/general.ts` with `analogyHighlights`, `mechanismPoints`, `caseWalkthrough` (`title`, `steps[]` 3-stage causal flow), and 2 progressive binary checks.
  - [x] 8. Build safe `HighlightedText` component (`app/components/HighlightedText.tsx`) rendering `【关键词】` as tinted pill badges, sharpen anti-AI-cliché prompts in `src/server/learning-app.ts`, and enrich `JUDGE_STORY` / `JudgeTour.tsx` to match.
  - [x] 9. Upgrade `Studio.tsx`, `Explore.tsx`, `Growth.tsx`, `JudgeTour.tsx`, `AssessmentResult.tsx`, and `globals.css`: add 5-step richer card pacing (including 3-step Case Walkthrough card), visual quantized score gauge + green/amber right-vs-wrong diff cards, and strip redundant `.caption` / parenthetical small-text clutter across all screens.
  - [x] 10. Expand `tests/self-complete-v2.test.ts` for `SC-08..SC-11`, verify `npm test` (`112/112`), `npm run typecheck`, `npm run build` (`check-build.mjs`), align docs/log, and commit cleanly on `v2/self-complete-ux`.
- **R003 latency & timeout optimization steps (`spec v3`, SC-12..SC-14)**:
  - [x] 11. Add `stageEffort()` routing (`low` for `plan`/`guide`/`coach`/`transfer`/`review_transfer`, full configured effort for `evaluate`/`compatibility`) and Node `ipv4first` + Happy Eyeballs 500ms tuning in `src/server/learning-model.ts`; widen `zhihu-cli` timeout to `28s`/`30s` in `src/server/zhihu/questions.ts`.
  - [x] 12. Author canonically grounded, A/B-tailored 0ms instant 5-step guides for all 4 Finance nodes in `src/domains/finance/instant-guides.ts`, wire `instantGuide: true` + `refresh_guide` in `learning-store.ts`, `learning-app.ts` & `Studio.tsx`, and slim redundant legacy fields in dynamic `guide` prompt.
  - [x] 13. Add `SC-12..SC-14` regression tests in `tests/self-complete-v2.test.ts`, run `npm test` (`113/113`), `npm run typecheck`, `npm run build` (`check-build.mjs`), update docs/log, and commit cleanly on `v2/self-complete-ux`.
- **R004 engaging jargon-free hooks & L1->L4 tiered progression (`spec v4`, SC-15..SC-18)**:
  - [x] 14. Extend `curriculum.ts`, `pack.json`, `finance-pack.ts`, `learner-model.ts`, and `questions.ts` with `level`/`stageLabel`, canonical `SEC-LEV-ETF` source & `FIN-LEVERAGE` node (real SEC URL + verified Zhihu URLs), and jargon-free everyday/real-market `starterHook` headlines across all 5 nodes while preserving the 3-core-node chain (`finance-flow.test.ts` / `finance-pack.test.ts`).
  - [x] 15. Add 0ms instant 5-step guide for `FIN-LEVERAGE` (`100 -> 80 -> 96` volatility drag) in `instant-guides.ts`, upgrade `learning-app.ts` prompts to ban boring fictional textbook names and anchor transfer on real Zhihu controversies, and upgrade `Explore.tsx` + `Growth.tsx` + `workspace.tsx` with L1->L4 stage filter pills & live Zhihu question intake strip.
  - [x] 16. Refresh `judge-sandbox.ts` & `JudgeTour.tsx` to lead with the `FIN-LEVERAGE` 2x leveraged ETF hook, SEC Leveraged ETF X-Ray, and L1->L4 growth switcher; add `SC-15..SC-18` tests, verify `npm test` (`114/114`), `npm run typecheck`, `npm run build` (`check-build.mjs`), align docs/log, and commit on `v2/self-complete-ux`.
- **R005 independent-transfer hang & timeout root-cause fix (`spec v5`, SC-19..SC-20)**:
  - [x] 17. Create `src/server/network-tuning.ts` normalizing `tls.DEFAULT_ECDH_CURVE` from `"auto"`/ML-KEM to classical TLS 1.3 (`X25519:P-256:P-384`) alongside IPv4-first DNS + 500ms Happy Eyeballs, and invoke it at module load in `src/server/learning-model.ts`, `src/server/gateway.ts`, `src/server/transcription.ts`, `app/api/action/route.ts`, and `app/api/transcribe/route.ts`.
  - [x] 18. Slim the LLM `exposureHistory` summary in `src/server/learning-app.ts` (`transfer` / `review_transfer`) while keeping server-side `assertFreshTask` full-history checking unchanged; surface sanitized `s.error` on `Studio.tsx` lens-card retry state.
  - [x] 19. Add `SC-19..SC-20` regression tests in `tests/self-complete-v2.test.ts`, run `npm test` (`115/115`), `npm run typecheck`, `npm run build` (`check-build.mjs`), execute ONE bounded live `:memory:` `FIN-LEVERAGE` `transfer` + `review_transfer` smoke check (`26.6s`, first-try pass, zero `.data/become.sqlite` session mutation), align docs/log, and commit cleanly on `v2/self-complete-ux`.
- **R006 independent-transfer readability, thinking discrimination, optional typing & anti-AI-ese redesign (`spec v6`, SC-21..SC-23)**:
  - [x] 20. Extend `src/domain/general.ts` with private `recommendedStance` and `diagnosticOptions` (`id`, `text`, `isTrap`, `why`), deterministic server-side interleaving, strict `publicTask()` stripping (`diagnosticChoices: { id, text }[]` only), `Attempt.selectedOptionIds`, and deterministic `evaluateStructuredChoices()` (penalizing selected traps so blind select-all fails honestly).
  - [x] 21. Update `src/server/learning-store.ts` & `src/server/learning-app.ts`: de-AI-ify `plan`/`guide`/`transfer`/`evaluate` prompts (forbid `模拟评论`/`教学情境`/lecturing boilerplate; require crisp 1-sentence neutral context/question, sharply contrasting stances, and mixed truth+trap `diagnosticOptions` covering all canonical criteria); clarify `review_transfer` `noAnswerLeak` for balanced multiple-choice discrimination; persist `selectedOptionIds`; run instant deterministic `evaluateStructuredChoices()` when `learnerProse` is omitted on a task with `diagnosticOptions`, while preserving strict exact-quote LLM evaluation whenever `learnerProse` is provided.
  - [x] 22. Redesign `app/components/TaskMaterial.tsx`, `app/components/Studio.tsx`, and `app/globals.css`: render `material` before `tables`, unify calm typography inside `TaskCard`, collapse `pinned-lens` by default, move `材料说明` to bottom utility bar, render Step 2 mixed truth/trap cards (`内含混淆项 · 勿全选`), make typing/voice cleanly optional before & after so 0-typing submission works immediately.
  - [x] 23. Add `SC-21..SC-23` tests in `tests/self-complete-v2.test.ts` (public DTO privacy, blind select-all trap veto, exact-correct 0-typing pass, optional prose SSR, material-before-table order), run `npm test` (`116/116`), `npm run typecheck`, `npm run build` (`check-build.mjs`), verify live `:memory:` `FIN-LEVERAGE` transfer approval & 9ms 0-typing evaluation, align docs/log, and commit on `v2/self-complete-ux`.

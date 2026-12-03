# Unified Glossary, Option A Evidence Discipline & Transfer Reliability Execution Log

- Task ID: `2026-12-03-005-unified-glossary-coherence-and-transfer-reliability`
- [Spec](spec.md) · [Plan](plan.md)

## R001 — Unified 4-stage glossary, Option A recognition-vs-production split, universal transfer alignment & zero-dead-end exits (`spec v1`)

- Started: 2026-12-03 21:14 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Initial state: branch `v2/self-complete-ux` at `67fa156` (`121/121` tests passing); read-only `.data/become.sqlite` inspection verified exact root cause of transfer dead-end on both curated (`760613d3`, `FIN-APR-IRR`) and free-topic (`c5336770`, `为什么周期股不看市盈率？`) sessions: `0` provider timeouts; `provider_failures` logged `{"kind":"unknown","retryable":false}` from `validateTransfer()` throwing `LearningRuleError` because (a) hidden legacy `guide.practice` in StoryCard mode generated complex multi-part prompts that collided with `transfer`, (b) `transfer`/`review_transfer` did not receive actual `storyContext` (`caseWalkthrough` / `checks`), (c) `review_transfer` over-vetoed legitimate cross-product applications of the same concept, and (d) Step 5 had no exit button when `transfer` failed.
- Material changes:
  - Governance & spec: recorded `D-032` in `docs/decisions.md` and canonical terminology/state-machine spec in `docs/specs/product-glossary-and-flow.md`.
  - Option A recognition-vs-production evidence split (`UG-01`): updated `evaluateStructuredChoices` in `src/domain/general.ts` (`eligible: false`, plain-Chinese guidance), extended `NodeTier` & `deriveLearnerProgress` in `src/domain/learner-model.ts` with `"recognized"` (`已辨识`, excluded from `verifiedTotal`, `Lv.1–Lv.4` promotion, and 24h recall), and updated `scoreAssessment` in `src/domain/assessment-feedback.ts` (`{ assisted?: boolean }` -> caps unassisted structured pass at `85%`, `tierLabel: "已辨识"`).
  - Universal transfer reliability (`UG-02`) & 12-node 0ms curated backup bank (`UG-03`): created `src/domains/finance/backup-transfers.ts` covering all 12 Finance nodes in Option A editorial tone; wired explicit `fallback_transfer` command in `src/server/learning-store.ts` & `src/server/learning-app.ts` passing full `declaredGrounding`, `validateTransfer`, `interleaveDiagnosticOptions`, `assertFreshTask`, and `integrityHash` in `0ms` / `0` LLM calls; updated `instructions.guide` (forcing hidden legacy `practice` to brief `outputForm: "explain"`), `instructions.transfer` & `instructions.review_transfer` (passing `storyContext` and `previousRejection` on explicit retry while keeping `0` hidden automatic retries).
  - Full-app glossary unification & zero dead-end UX (`UG-04`): unified `Studio.tsx`, `Explore.tsx`, `Growth.tsx`, `JudgeTour.tsx`, `AssessmentResult.tsx`, and `globals.css` onto `直觉起步 -> 机制推演 -> 新题检验 -> 收官复盘`, `小测辨析`, `本课结论卡`, `延伸短文`, `Lv.1–Lv.4`, and the 5 honest statuses (`未开始` / `已学机制` / `已辨识` / `已通过检验` / `隔日已稳固` + `需巩固`); added `收下结论卡，先结束本轮` on Step 5, `换用内置新题检验（0 秒）` on curated transfer failures, and transparent pre-submission `已辨识` vs `已通过检验` explanation; preserved the legacy non-story Studio branch (`下一步：独立应用 →`) intact.
  - Tests & docs (`UG-05`): updated 7 V2/V3 assertions in `tests/self-complete-v2.test.ts` to reflect `D-032` and added `UG-01..UG-04`; updated discipline docs, `docs/project-status.md`, `docs/tasks/README.md`, and Cycle `F-11` in `docs/reviews/v2-self-complete-retrospective.md`.
- Deviations / fixes during run:
  - Initial `UG-03` editorial lint caught 1 full-width exclamation mark (`！`) in `FIN-PE`'s backup seed (`backup-transfers.ts:525`); replaced with comma (`，`).
  - Initial `tsc --noEmit` caught `Criterion` import name in `backup-transfers.ts` and optional `declaredSourceIds` fallback in `learning-store.ts`; fixed to `Task["criteria"]` and `grounding.declaredSourceIds || sourceIds`.
- Verification evidence:
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm test` -> **122/122 passed** (`0` failures, `2.5s`, preserving all 106 original baseline tests untouched).
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run typecheck` -> `0` errors (`tsc --noEmit`).
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run build` -> Next.js 16.4.6 production build + `node scripts/check-build.mjs` privacy check passed cleanly.
  - Zero live paid OpenAI API calls were spent during this run; `.data/become.sqlite` and `.env.local` remained untouched.
- Limits & handoff:
  - Live LLM acceptance of the updated `instructions.guide` / `instructions.transfer` / `instructions.review_transfer` prompts on brand-new free topics will be observed on the owner's next real free-topic session (no live paid calls spent in this run).
  - Standing strategic items remain pending owner decision: (1) public Web Demo deployment URL / default-branch strategy for hackathon submission; (2) real Day-1→Day-2 human before/after evidence; (3) owner acceptance after live restart trial.
- Completed: 2026-12-03 21:42 HKT (set to `awaiting_acceptance`; commit & auto-push per `D-031` follow below).

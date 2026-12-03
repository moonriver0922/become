# V3 Slice 1 Execution Plan

- Task ID: `2026-12-03-003-v3-slice1-focused-debate-and-active-inquiry`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: `D-030` recorded; branch `v2/self-complete-ux` at `18501e6`; `119/119` baseline tests passing.
- Affected files/modules:
  - `src/domain/debate-hooks.ts` (new 12-node Zhihu high-upvote claim, hidden premise & counter-question registry)
  - `src/domain/general.ts` (`sideAnswerSchema`, refined `buildZhihuDraft` with optional debate-premise structure and zero banned buzzwords)
  - `src/server/learning-app.ts` (new isolated `side_question` action with `LEARNER LEVEL` + Option A prompt and strict `independent`-stage anti-cheat guard)
  - `app/workspace.tsx` (wire `askSideQuestion` callback into `Studio`)
  - `app/components/Explore.tsx` (focused subtraction layout: top unified command bar, compact level bar, 1+3 spotlight + expandable 12-node shelf, elevated Zhihu discussion panel)
  - `app/components/ConceptExplorer.tsx` (extend 6 pure simulator functions + collapsible `换成我的真实数字算一下` custom input panels)
  - `app/components/Studio.tsx` (Zhihu popular-claim / hidden-premise tension cards, mid-lesson Socratic counter-question bar + quick chips, enriched Echo draft)
  - `app/components/JudgeTour.tsx` (highlight Zhihu hidden-premise dissection & custom calculator)
  - `app/globals.css` (focused Explore, custom calculator drawer, debate-premise card, and Socratic inquiry styles)
  - `tests/self-complete-v2.test.ts` (add `V3S1-01..V3S1-05` tests)
  - `docs/{product,design,architecture,testing,project-status}.md`, `docs/tasks/README.md`

## Steps

- [x] 1. **Debate Premise Registry & Draft Upgrade (`V3S1-01`)**: Create `src/domain/debate-hooks.ts` covering all 12 Finance nodes in clean Option A tone, add `sideAnswerSchema` and refine `buildZhihuDraft` in `src/domain/general.ts`.
- [x] 2. **Isolated Mid-Lesson `side_question` Endpoint (`V3S1-04` backend)**: Add `side_question` action to `src/server/learning-app.ts` enforcing low-effort fast response, `LEARNER LEVEL` tone, 500/day usage ledger, strict refusal during `stage === "independent"`, zero private rubric/reference exposure, and zero evidence mutation; wire callback through `app/workspace.tsx`.
- [x] 3. **Custom User-Number Calculators (`V3S1-03`)**: Extend 6 pure simulator functions and add collapsible `换成我的真实数字算一下` real-time custom inputs across `AprVsIrrExplorer`, `RealPurchasingPowerExplorer`, `FxCarryExplorer`, `FeeDragExplorer`, `BondPriceRateExplorer`, and `LeveragePathExplorer` in `app/components/ConceptExplorer.tsx`.
- [x] 4. **Focused Explore Subtraction, Studio Debate/Inquiry UX & Judge Tour Refresh (`V3S1-02`, `V3S1-04` UI, `V3S1-05`)**: Refactor `app/components/Explore.tsx` for crisp first-fold focus; integrate hidden-premise callouts, Socratic counter-question chips/input, and debate-aware Echo drafts in `app/components/Studio.tsx`; refresh `app/components/JudgeTour.tsx`; style cleanly in `app/globals.css`.
- [x] 5. **Tests, Build, Docs & Local Commit**: Add `V3S1-01..V3S1-05` automated tests in `tests/self-complete-v2.test.ts`, run `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), align discipline docs and task index (`awaiting_acceptance`), and commit locally on `v2/self-complete-ux`.

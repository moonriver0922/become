# Execution Log: Learning Delta Continuation, Duplicate-Render Fix & Knowledge Constellation (`D-041`)

- Task ID: `2026-12-06-001-learning-delta-and-knowledge-constellation`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Learning Delta Architecture, P0 Duplicate-Render Fix, Knowledge Constellation & Zhihu Surfacing

### Start and context

- Time: `2026-12-06 11:26 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner explicit `"开工"` after reviewing Dec 5–6 audit of `6174570` and reporting repeated lessons during firsthand continuous questioning.
- Spec baseline: `v1`
- Initial state: `v2/self-complete-ux` clean at `6174570` (`153/153` tests passing on prior run); protected `main` (`4da614e`) and `v2/finance-alpha` (`2fc184c`) untouched.

### Execution and changes

| Step / checkpoint | Actual operation, result, and evidence | Files / decisions / issues |
| --- | --- | --- |
| 1. Learning Delta domain & anti-repetition engine | Created `src/domain/learning-delta.ts` with `learningDeltaSchema`, `collectOwnerContinuationHistory()` (ancestor chain up to 8 hops + all owner sessions on target node -> `priorLessons`, `seenCaseTitles`, `sameNodeDepth`, `alreadyStudiedTarget`, `sameLineageHasTarget`), and deterministic `assertContinuationDelta()` (normalized exact match & bigram Jaccard `>= 0.72` against seen titles, `>= 0.78` against prior takeaways). Extended `planSchema`/`generatedPlanSchema` with optional/nullable `learningDelta` and enriched `handoff()` in `src/domain/lesson-round.ts`. | `src/domain/learning-delta.ts`, `src/domain/general.ts`, `src/domain/lesson-round.ts`, `D-041` |
| 2. Cut all 4 continuation canned-lesson hijacks | (a) Removed hardcoded `FIN-PROFIT` `instantGuideForNode` branch on `continue` in `src/server/learning-store.ts`; (b) guarded `diagnose` so `instantGuideForNode` never runs when `s.generatedContinuation` or `s.continuation` is present; (c) passed `seenCaseTitles` and `sameLineageHasTarget` into `selectChainCase()` in `src/domains/finance/chain-lesson.ts` (and added dedicated unseen `wcAlternate` extend/probe cases grounded in IAS 7.20(a) so `FIN-TRADE-CREDIT -> FIN-BALANCE-WC` never recycles the parent's `"同一批存货，谁先垫钱？"` case); (d) guarded `closeReady`, `transferOrigin`, `coach`, `transfer`, `Studio.tsx` (`isProfitPracticeSpace` & `StoryCardDeck` `<ConceptExplorer>`) with `!s.generatedContinuation`. Wired `assertContinuationDelta()` into `commit("guide")` and passed `priorLessons`/`seenCaseTitles`/`learningDelta`/`previousGuideError` into `plan` and `guide` prompts. | `src/server/learning-store.ts`, `src/server/learning-app.ts`, `src/domains/finance/chain-lesson.ts`, `src/domain/lesson-round.ts`, `app/components/Studio.tsx` |
| 3. P0 duplicate-panel fix & visible Zhihu surfacing | Replaced colliding sibling `key={s.id}` on `<WorkingCapitalPractice>` and `<LessonClose>` in `app/components/Studio.tsx` with distinct prefixed keys (`wc-`, `close-`, `close-complete-`, `chain-`, `foundation-`, `profit-`, `story-`), moved `LessonClose` below assessment/recap on `complete`, added calm `.learning-delta-card` strip, replaced hidden `<details className="thread-context">` with visible inline `.related-preview-bar` + expandable composer in `app/components/RelatedQuestions.tsx`, and expanded precision-safe `focus` patterns in `src/server/zhihu/related.ts`. | `app/components/Studio.tsx`, `app/components/RelatedQuestions.tsx`, `src/server/zhihu/related.ts` |
| 4. Single-canvas Organic Knowledge Constellation (`我的知识世界`) | Replaced the two-pane flowchart in `app/components/ConceptGraph.tsx` with a single unified 7-domain SVG constellation (`viewBox="0 0 960 650"` + domain zoom pills), distinct low-saturation editorial palettes per domain, circular concept stars wired directly to `finance-progress.ts` objective-level mastery (`tier 0..4`, radial partial-proof arc, retained double ring, warm-amber dashed `needsReview` halo), zero self-loops (replaced by `×N` badge & deepening count), merged cross-concept curved bezier edges, and compact floating popover card (desktop) / bottom sheet (mobile `<=720px`) opening exact historical `FrozenLesson` sessions with `#map=` hash preservation. | `app/components/ConceptGraph.tsx`, `app/components/FinanceAtlas.tsx`, `app/globals.css` |
| 5. Testing & visual walkthrough | Added `tests/learning-delta-and-constellation.test.ts` (5 new suites covering AC-1..AC-5 including 5-round same-node deepening content comparison & anti-repetition rejection). Ran full tests, typecheck, production build, and live Headless Chromium verification (`0` console errors, `0` horizontal overflow on desktop & `390px` mobile); inspected all 5 screenshots and closed two copy/framing polishes (removed duplicate continuation heading in `Studio.tsx`, prioritized non-origin threads in `.related-preview-bar`, tightened constellation vertical framing to `960×650`). | `tests/learning-delta-and-constellation.test.ts`, `evidence/01-wc-single-close.png` .. `05-constellation-mobile-390.png`, `evidence/browser-d041.json` |

### Bugs caught and fixed during run

1. **Duplicate case bug in `chain-lesson.ts`**: Enforcing `seenCaseTitles` immediately revealed that `FIN-TRADE-CREDIT -> FIN-BALANCE-WC` previously recycled `cases["FIN-TRADE-CREDIT"].extend` (`"同一批存货，谁先垫钱？"`) — the exact case the parent just completed. Added dedicated unseen IAS 7.20(a) `wcAlternate` extend/probe cases so cross-node continuity never repeats the parent's case.
2. **`FIN-PROFIT` continuation closure trap in `lesson-round.ts`**: The 5-round same-node continuation test caught that `closeReady()` checked `node.id === "FIN-PROFIT"` without `!s.generatedContinuation`, which would have blocked closing a `FIN-PROFIT` continuation story deck. Audited every `"FIN-PROFIT"` special case across `src/` and `app/` and added `!s.generatedContinuation` guards in `lesson-round.ts`, `learning-store.ts` (`transferOrigin`), `learning-app.ts` (`coach` & `transfer`), and `Studio.tsx`.
3. **Visual polish from screenshot inspection**: Removed duplicate bare `<p>{s.topic}</p>` above `.learning-delta-card` when `s.topic === s.continuation.followUp`, prioritized distinct related threads in `.related-preview-bar`, and tightened constellation viewBox height from `720` to `650` so all 7 domains fit cleanly above the fold on desktop.

### Verification evidence

| Criterion / check | Actual command or operation | Actual result, evidence, and limitations |
| --- | --- | --- |
| AC-1..AC-5 unit & integration suite | `npm test` | **158/158 passed** (`0` failures, `0` skipped; all 153 baseline tests + 5 new `D-041` tests including 5-round content comparison & anti-repetition rejection). |
| Typecheck & production build | `npm run typecheck && npm run build` | Passed (`0` TypeScript errors, clean Turbopack production build, `scripts/check-build.mjs` passed with zero leaked private paths/markers). |
| Live Headless Chromium walkthrough | `node --import tsx .../scratch/d041-walkthrough.ts` against production `next start` on isolated `/tmp/become-d041-qa.sqlite` | Passed with `0` console errors, `capitalLabCount: 1`, `hasDeltaCard: true`, `hasOldPayroll: false`, `auraCount: 7`, `nodeCount: 25`, `mergedEdgeCount: 2`, `selfLoopText: false`, `mobile 390px overflow: false`; verified visually across [01-wc-single-close.png](evidence/01-wc-single-close.png), [02-learning-delta-continuation.png](evidence/02-learning-delta-continuation.png), [03-constellation-desktop.png](evidence/03-constellation-desktop.png), [04-constellation-popover.png](evidence/04-constellation-popover.png), [05-constellation-mobile-390.png](evidence/05-constellation-mobile-390.png) and [browser-d041.json](evidence/browser-d041.json). |
| Live LLM multi-round trial & human wayfinding | Pending owner trial | Live OpenAI model responses on owner's spontaneous 5-round questions, 3-learner wayfinding, and real 24h delayed retention remain human observation gates. |

### Handoff and run end

- End time: `2026-12-06 12:12 HKT`
- Completed: All 4 `D-041` convergence items implemented, regression-tested (`158/158`), visually verified in Headless Chromium, `.next` freshly built, ready to commit and non-force push to `origin/v2/self-complete-ux` per `D-031`.
- Index status at run end: `awaiting_acceptance`.
- User acceptance: pending.

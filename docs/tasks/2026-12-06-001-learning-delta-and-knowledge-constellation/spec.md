# Specification: Learning Delta Continuation, Duplicate-Render Fix & Knowledge Constellation (`D-041`)

- Task ID: `2026-12-06-001-learning-delta-and-knowledge-constellation`
- Spec version: `v1`
- Date: `2026-12-06` (UTC+8)
- Owner authorization: Explicit `"开工"` on `2026-12-06 11:26 HKT` approving the 4-item convergence plan after the Dec 5–6 reviewer audit (`6174570`) and owner's live usage feedback on repeated continuation lessons.
- Related decisions: `D-035`, `D-036`, `D-038`, `D-039`, `D-040`, **`D-041`**

## 1. Purpose and problem statement

Following `6174570` (`D-040`), the owner tested continuous follow-up questioning firsthand and encountered the exact same canned lesson/cards repeating across rounds; the reviewer simultaneously identified a P0 duplicate-panel rendering defect in `lesson-close.png` and noted that `ConceptGraph` still looks like a rigid two-pane flowchart whose node colors encode mere visitation (`visited`) rather than mastery depth or domain color families.

Direct source verification confirmed four concrete root causes:
1. **Four-layer continuation hijack**:
   - `Studio.tsx` unconditionally sends `instantGuide: true` on binary diagnostic options and `learning-store.ts` `diagnose` applies `instantGuideForNode()` without checking `s.generatedContinuation` or `s.continuation`, silently overwriting generated follow-up lessons across all 11 curated StoryCard nodes with the original 5-step canned deck.
   - `learning-store.ts` (`continue`) hardcodes `instantGuideForNode("FIN-PROFIT")` and `Studio.tsx` checks `s.nodeId === "FIN-PROFIT"` without `!s.generatedContinuation`, trapping every `FIN-PROFIT` follow-up inside the identical Friday-payroll workbench.
   - `selectChainCase()` never receives `seenCaseTitles` from the owner's prior history, allowing repeated questions inside working-capital or banking nodes to recycle the same pre-authored case.
   - Continuation lacks an explicit `LearningDelta` plan (what to skip, what new objective to teach, compact focused pace, honest knowledge boundary) and lacks an anti-repetition gate on generated `guide` content.
2. **P0 duplicate panel rendering**: In `Studio.tsx`, `<WorkingCapitalPractice key={s.id} />` and `<LessonClose key={s.id} />` are direct siblings under `<section>` with identical `key={s.id}`, triggering React 19 fiber collision and rendering duplicate workbenches in `lesson-close.png`.
3. **Knowledge graph visual & data disconnect**: `ConceptGraph.tsx` splits 7 domains into a left wheel and right two-column rectangular grid, draws messy self-loops for same-concept follow-ups, and uses boolean `visited` styling instead of `finance-progress.ts` objective-level evidence and `needsReview` status.
4. **Over-hidden Zhihu surfacing**: `Studio.tsx` buries `RelatedQuestions` inside a collapsed `<details>` element, hiding relevant peer discussions by default.

## 2. Scope (strictly no new curriculum nodes)

In scope:
- **P0-1 (Learning Delta Continuation Architecture)**:
  - Eliminate all four canned-lesson hijacks on continuation sessions (`diagnose`, `FIN-PROFIT`, `selectChainCase`, `StoryCardDeck` old-simulator bleed).
  - Enrich `handoff` with owner-scoped `priorLessons` (ancestor chain + prior sessions on target node), `seenCaseTitles`, and `sameNodeDepth`.
  - Add typed `learningDelta` (`skipSummary`, `newObjective`, `deltaAngle`, `pace: "focused" | "full"`, `knowledgeBoundary`) to `Plan` / `generatedPlanSchema` and inject full history + `learningDelta` into `plan` and `guide` prompts.
  - Add deterministic `assertContinuationDelta()` anti-repetition guard in `learning-store.ts` `commit("guide")` (rejecting guides that recycle seen case/analogy/insight titles or duplicate prior material, passing `previousGuideError` on explicit retry while maintaining zero automatic retries).
  - Surface a clean `承接上一轮 → 本轮新增` Learning Delta header strip in `Studio.tsx` and allow compact focused deep-dive pacing (`pace: "focused"`) without forcing full 5-card replays.
- **P0-2 (P0 Duplicate-Render Fix & Closing Consistency)**:
  - Prefix all sibling keys in `Studio.tsx` (`wc-`, `close-`, `chain-`, `foundation-`, `profit-`, `story-`) so zero React key collisions exist.
  - Order `LessonClose` cleanly after assessment/recap on `complete` stage while preserving all existing close/finish test contracts.
- **P0-3 (Organic Single-Canvas Knowledge Constellation `我的知识世界`)**:
  - Replace the two-pane flowchart in `ConceptGraph.tsx` with one unified organic constellation canvas featuring 7 soft low-saturation domain aura clusters and circular concept nodes.
  - Wire node radius, color saturation (5 tiers: unexplored -> visited -> practised/deep-dived -> partially proved with SVG radial arc -> fully mastered/retained), and warm-amber dashed `needsReview` outer ring directly to `state.financeMap` objective-level evidence from `finance-progress.ts`.
  - Remove all self-loop curves: express same-concept deepening via node warmth, count badge (`×N`), and popover history; merge cross-concept edges per node pair into single curved bezier paths (dashed catalog / solid walked / bold independently proved).
  - Provide compact contextual popover card (anchored on desktop, bottom sheet on mobile `<=720px`) opening exact historical `FrozenLesson` sessions, preserving `#map=` URL hash, keyboard navigation, and `390px` zero-overflow responsiveness.
- **P1 (Natural Zhihu Thread Surfacing)**:
  - Surface top 1–2 matched real Zhihu threads in a calm, visible inline strip below the session origin (hidden during `independent`/`submitted`), with expandable reply composer and honest adjacent/live labels.
  - Refine `src/server/zhihu/related.ts` focus queries/patterns so legitimate finance discussions surface without admitting off-topic noise.

Out of scope:
- Adding new curriculum nodes/units beyond the existing 7 domains / 19 units / 49 objectives.
- Altering default loopback security, `.data/become.sqlite`, `.env.local`, `main`, or `v2/finance-alpha`.
- Modifying `FrozenLesson` into a full interactive replay engine (kept honest as archived lesson record).

## 3. Observable acceptance criteria

- **AC-1 (No Canned Repeat on Follow-Up)**: Continuing from `FIN-PROFIT`, any of the 11 curated StoryCard nodes, or an already-studied working-capital/banking node NEVER loads `instantGuideForNode`, NEVER forces `ProfitPracticeWorkbench`, and NEVER recycles a `ChainCase` whose title is already in `seenCaseTitles`. Even clicking Choice A/B on the continuation diagnostic proceeds to `preparing` -> generated `guide`.
- **AC-2 (Explicit Learning Delta & 5-Round Same-Node Deepening)**: Continuing 5 consecutive rounds inside the same node accumulates `priorLessons`, `seenCaseTitles`, and `sameNodeDepth = 1..5`; each generated `plan` carries structured `learningDelta`, each generated `guide` produces distinct teaching content verified directly by comparing actual round titles/mechanisms/cases, and an attempt to commit a repeated title/case is rejected deterministically by `assertContinuationDelta()`.
- **AC-3 (Zero Duplicate Panel Render & Clean Closure)**: Rendering `WorkingCapitalPractice` alongside `LessonClose` produces distinct sibling keys and exactly one workbench panel in both SSR and live Headless Chromium verification (`lesson-close` screenshot re-verified).
- **AC-4 (Knowledge Constellation Visual & Evidence Fidelity)**: `ConceptGraph` renders a single unified 7-domain constellation with distinct domain palettes, circular nodes whose visual depth tier reflects real `finance-progress.ts` objective evidence & `needsReview`, zero self-loops, merged cross-node edges, compact popover opening exact saved session IDs, preserved `#map=` back/refresh with 0 extra POSTs, and 0 horizontal overflow on `390px` mobile.
- **AC-5 (Natural Zhihu Surfacing)**: Non-independent Studio views display matched Zhihu thread link(s) visibly without requiring opening a closed `<details>` first, while keeping reply drafting and independent-stage isolation intact.
- **AC-6 (Full Regression & Build Integrity)**: All 153 existing tests + new D-041 tests pass, `npm run typecheck` passes with 0 errors, `npm run build` (including `scripts/check-build.mjs`) passes, and live Headless Chromium verification captures desktop + mobile constellation, non-duplicate close, and multi-round continuation proof.

## 4. Five-discipline assessment

- **Product**: Directly solves the #1 product blocker observed by both owner and reviewer — turning session-level continuation into true content-level progressive learning (`Learning Delta`) and transforming Growth into an evocative personal knowledge world.
- **Design**: Adopts the explicit reviewer visual specification (single organic canvas, 7 muted domain color families, evidence-driven node depth, no self-loops, calm popover) and lifts Zhihu discussions out of hidden `<details>` without adding clutter.
- **Engineering**: Reuses existing `LearningStore`, `finance-progress.ts`, `chain-lesson.ts`, `StoryCardDeck`, and `FrozenLesson` with minimal additive optional fields (100% backward compatible with saved SQLite sessions).
- **Testing**: Adds content-comparison continuation tests (including 5-round same-node deepening & anti-repetition rejection), React key/duplicate-panel DOM tests, constellation mastery-tier/no-self-loop/edge-merge tests, plus live Headless Chromium visual verification with real screenshots.
- **Maintenance**: Zero new dependencies, zero external services, zero schema migrations; rebuilds `.next` and pushes verified commits non-force to `origin/v2/self-complete-ux` per `D-031`.

## 5. Risks and open decisions

- Existing tests (`tests/lesson-continuity.test.ts`, `tests/continuous-exploration.test.ts`, `tests/self-complete-v2.test.ts`) assert specific cross-node `ChainCase` branching (`FIN-TRADE-CREDIT -> FIN-BALANCE-WC`, `FIN-BANK-LOAN -> FIN-BANK-SETTLE`) and legacy `complete` text; we must preserve those exact unseen-node transitions while enforcing `LearningDelta` on all repeat/same-node/non-chain continuations.
- Real human wayfinding (3 learners) and 24h delayed retention remain external human gates outside engineering checks.

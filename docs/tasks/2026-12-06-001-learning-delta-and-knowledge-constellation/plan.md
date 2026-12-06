# Plan: Learning Delta Continuation, Duplicate-Render Fix & Knowledge Constellation (`D-041`)

- Task ID: `2026-12-06-001-learning-delta-and-knowledge-constellation`
- Spec baseline: `v1`

## Execution steps

1. **Domain & Schema Extensions (`LearningDelta` + Anti-Repetition Guard)**
   - Create `src/domain/learning-delta.ts`: pure functions `buildOwnerContinuationHistory()`, `assertContinuationDelta()` (deterministic title/content novelty & anti-repetition verification with clear Chinese retryable error), and `learningDeltaSchema`.
   - Extend `src/domain/general.ts` (`planSchema`, `generatedPlanSchema`) with optional `learningDelta` (strictly optional for 100% backward compatibility with existing sessions and tests).
   - Extend `src/domain/lesson-round.ts` (`handoff`) to carry `priorLessons`, `seenCaseTitles`, and `sameNodeDepth`.
   - Update `src/domains/finance/chain-lesson.ts` (`selectChainCase`) to accept `seenCaseTitles` and `sameNodeRepeat` so already-seen cases are never recycled.

2. **Server Orchestration (`learning-store.ts` & `learning-app.ts`)**
   - In `src/server/learning-store.ts`:
     - Remove hardcoded `FIN-PROFIT` instantGuide hijack on `continue`.
     - Pass owner continuation history (`seenCaseTitles`, `priorLessons`, `sameNodeDepth`) into `handoff` and `selectChainCase`.
     - Guard `diagnose` so `instantGuideForNode` NEVER runs when `s.generatedContinuation` or `s.continuation` is truthy.
     - Invoke `assertContinuationDelta()` inside `commit("guide")` for continuation sessions.
   - In `src/server/learning-app.ts`:
     - Update `plan` and `guide` prompts/envelopes to pass full `priorLessons`, `seenCaseTitles`, `sameNodeDepth`, `learningDelta`, and `previousGuideError` (on explicit retry), supporting compact `focused` pace and honest `knowledgeBoundary` disclosure when a deeper question goes beyond base node passages.
   - In `src/server/zhihu/related.ts`:
     - Expand precision-safe `focus` coverage for core Finance nodes and label uncurated live hits honestly as adjacent references.

3. **Studio P0 Fixes, Learning Delta UI & Natural Zhihu Surfacing**
   - In `app/components/Studio.tsx`:
     - Fix React sibling key collisions (`key={"wc-"+s.id}`, `key={"close-"+s.id}`, `key={"chain-"+s.id}`, `key={"story-"+s.id}`, `key={"profit-"+s.id}`).
     - Guard `isProfitPracticeSpace` with `!s.generatedContinuation`; prevent `StoryCardDeck` from rendering old node `<ConceptExplorer>` on `generatedContinuation`; pass `instantGuide: !s.generatedContinuation && !s.continuation` in diagnostic choices.
     - Render concise `LearningDelta` banner (`承接上一轮` / `本轮新增目标` / optional `知识边界`) on continuation sessions.
     - Place `LessonClose` cleanly after assessment/recap on `complete` stage.
     - Replace collapsed-only `<details className="thread-context">` with a calm visible Zhihu preview strip (`RelatedQuestions` compact mode + expandable reply composer).
   - In `app/components/RelatedQuestions.tsx`: add compact visible preview header showing top 1–2 matched real Zhihu threads immediately with one-click expand for reply drafting.

4. **Single-Canvas Organic Knowledge Constellation (`ConceptGraph.tsx`, `FinanceAtlas.tsx`, `globals.css`)**
   - Refactor `app/components/ConceptGraph.tsx` into the unified `我的知识世界` single-canvas SVG + accessible circular node constellation across all 7 domain aura clouds with distinct low-saturation palettes.
   - Compute 5-tier mastery depth + radial proof arc + `needsReview` amber dashed halo directly from `state.financeMap` objective evidence.
   - Eliminate all self-loops (express same-concept deepening via node depth + `×N` badge); merge cross-node edges per concept pair into clickable curved bezier links.
   - Render compact floating popover card (desktop) / bottom sheet (mobile `<=720px`) with keyboard (`Tab`/`Enter`/`Escape`), `#map=` hash persistence, and responsive mobile domain focus switcher ensuring 0 overflow at `390px`.
   - Update `app/components/FinanceAtlas.tsx` heading (`我的知识世界`) and add clean constellation styles in `app/globals.css`.

5. **Comprehensive Automated & Live Browser Verification**
   - Add `tests/learning-delta-and-constellation.test.ts` covering AC-1 through AC-5 (including 5-round same-node deepening content comparison, anti-repetition rejection, `FIN-PROFIT` & StoryCard anti-hijack, duplicate-panel DOM check, constellation mastery tiers, zero self-loops, merged edges, and visible Zhihu strip).
   - Run full `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`).
   - Run live Headless Chromium verification against production build (isolated temp SQLite DB, zero mutations to `.data/become.sqlite`), capturing inspectable screenshots of: (1) single non-duplicate `WorkingCapitalPractice` + `LessonClose`, (2) multi-round continuation with `LearningDelta` banner & distinct content, (3) desktop `我的知识世界` constellation + popover, and (4) `390px` mobile constellation.
   - Inspect every screenshot with `read_file`, close any defects, update docs/logs, commit, and sync non-force to `origin/v2/self-complete-ux` per `D-031`.

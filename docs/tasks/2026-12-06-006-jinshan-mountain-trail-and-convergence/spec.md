# Task Spec: 「进山 · Become」Mountain Trail Interactive Animation & Reviewer 83→90+ Convergence (`D-045`)

- Task ID: `2026-12-06-006-jinshan-mountain-trail-and-convergence`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner explicitly approved `"好，先制定行动方案，然后开工，现在还不考虑公网部署"` on `2026-12-06 19:03 HKT` after reviewing the judge's 83/100 audit and converging on the dual-track Liu Kanshan interactive mountain trail + reviewer P0/P1 fixes.

## 1. Purpose and background

In the judge's review of `b1741ca` (`D-043`, 83/100, +8 points), the Zhihu-native active reading direction ("正常看知乎 + 唯一演进的想法 + 内嵌试一下 + 出山") was validated, while four concrete gaps separated the build from a 90+ hackathon entry:
1. **P0 — Cognitive Diff → Micro-Practice Disconnect**: `prepare_inline_try` did not receive the exact cognitive discrepancy already discovered by `compareThought`, causing inline micro-practices to drift back to generic surface comparisons (e.g., comparing 3.5% vs 2% rates instead of testing the user's liquidity/cash-buffer boundary).
2. **P0 — Button Fatigue Across Every Answer**: Placing an identical `进山试一下` button on every answer diluted focus and increased mobile vertical scroll friction; only the 1–2 highest-leverage discrepancies should spotlight a practice opportunity.
3. **P1 — Chushan Restraint & Core-Mechanism Precision**: A single thin unverified sentence could immediately force insight distillation and match broad multi-part product/rate shopping questions.
4. **P1 — Four Technical Consistency Risks**: `loadMore` answers did not receive comparisons; failed thought-edit comparison refreshes left stale comparisons from the prior thought; expanding Chushan recommendation hints was not recorded to distinguish independent vs hint-assisted attempts; concurrent async saves could overwrite newer fields using stale snapshots.

Simultaneously, the owner contributed two high-impact product upgrades from hands-on trial:
- **Richer official Zhihu answer depth**: Combine `zhihu-cli question answers` (exact pagination) with `zhihu-cli search zhihu` (strictly filtered to the exact same `questionUrl`, yielding 600–1200 char substantive excerpts, real `AuthorName`, `VoteUpCount`, and selected `CommentInfoList`) while keeping honest excerpt framing and original Zhihu links; elevate live `知乎热榜` to the default homepage tab.
- **Interactive Animated 「刘看山进山步道 (Mountain Trail Stage)」 + Visual Micro-Practice**: Replace flat text-only reading/quiz cards with a dual-track experience: the real Zhihu answer stream remains freely scrollable underneath (preserving zero-coercion browsing), while once the user records their thought, an interactive blue-white SVG mountain trail opens above with official 4-state Liu Kanshan GIFs (`idle`, `walk`/`晃悠`, `laptop`, `wave`) walking through up to 6 curated real viewpoints, gliding smoothly past ordinary answers, pausing ONLY at the 1–2 spotlight blind-spot forks to invite a visual condition-shift micro-practice, and brightening into a sunrise clearing (**「出山 · 一片光明」**) with a concise thought-evolution summary and Chushan invitation.

Public cloud deployment is explicitly deferred by the owner in this task (`"现在还不考虑公网部署"`).

## 2. Scope

### In scope
1. **Official Asset Addition**: Extract `晃悠_320x320_3秒_20fps_透明.gif` from official hackathon `kanshan_material.zip` as `public/kanshan/walk.gif` (hackathon-scoped IP).
2. **Dual-Source Zhihu Answer Enrichment (`src/server/lever-zhihu.ts`, `src/domain/lever.ts`)**:
   - Parallel `fetchZhihuAnswerPage` + `fetchRichAnswersFromSearch` for exact `questionUrl` threads, merging richer excerpts (up to 1200 chars), `authorName`, `voteUpCount`, and up to 2 `commentSnippets` strictly for the same question URL (P0-2 preserved).
   - Default homepage tab set to live `知乎热榜` with graceful fallback to `经典好题` (`LEVER_STARTERS`, all real Zhihu URLs).
3. **Causal Diff→Try Coupling & Spotlight Synthesis (`src/domain/lever.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Extend `AnswerComparison` with `angleTag`, `spotlight` (deterministically capped at `<= 2`), `tensionQuestion`, and `trailCue`, plus `thoughtSynthesis` (`coveredAngles`, `missingAngles`, `synthesisLine`) returned in the single `compareThought` call.
   - Pass the matched `AnswerComparison` directly into `designInlineTry` so `predict_verify` / `quick_rewrite` MUST test that exact discovered discrepancy and output structured visual-card fields (`userPremise`, `shiftCondition`, option `stance` & `suggestedAddition`, or `focusGap`).
   - Preserve P0-1 strictly (`privateReveals` stripped by `publicExploration()` until user commits prediction).
4. **Chushan Honesty & Core-Mechanism Filtering (`src/domain/lever.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Add `evidenceSufficient` and `insufficientReason` to `chushanInsightSchema`; allow honest `insufficient` status when the user has not yet expressed a transferable mechanism.
   - Tighten `MATCH_ANSWERABLE_INSTRUCTION` to require same core decision mechanism and ability to answer the main part independently.
   - Record `assistedByHint: boolean` when a user opens Chushan's collapsed recommendation hint before submitting; label `独立试答` vs `查看提示后试答` honestly.
5. **Consistency & Concurrency Hardening (`src/server/lever-store.ts`, `src/server/lever-app.ts`)**:
   - Atomic `LeverStore.update(id, owner, updater)` (`BEGIN IMMEDIATE` transaction) + field-scoped `patchExploration` re-reading latest state after every `await`.
   - `loadMore` auto-compares newly loaded answers when a thought exists.
   - Thought text edits immediately clear stale comparisons/synthesis and surface an honest `comparisonsError` with retry if AI refresh fails.
   - Add deterministic concurrent `Promise.all` regression tests.
6. **Interactive Animated Mountain Trail & Visual Craft UI (`app/components/MountainTrailStage.tsx`, `InlineTryBox.tsx`, `QuestionStreamPage.tsx`, `ChushanChallenge.tsx`, `FootprintView.tsx`, `JinshanWorkspace.tsx`, `app/jinshan.css`)**:
   - Non-coercive dual-track SVG mountain trail (`<= 6` waypoints + summit clearing) with 4-state Liu Kanshan animation, direct waypoint clicking, interruptible spring glide, dynamic mist→sunrise sky transition, vision-coverage synthesis strip, and summit summary card.
   - Visualized `InlineTryBox` (`你的原前提 × 新条件` visual bar, tactile stance cards, 1-click `把这个前提融入我的想法`).
   - Stream de-noising (prominent `进山试一下` ONLY on spotlight answers; quiet muted badge on ordinary answers; graceful fold/expand for long enriched excerpts).

### Out of scope
- Public internet hosting / cloud deployment / domestic LLM provider migration (deferred by owner).
- Modifying protected branches (`main`, `v2/finance-alpha`, `v2/self-complete-ux`) or legacy V1/V2 tables.
- Scraping full Zhihu web pages outside official Zhihu Open Platform APIs.

## 3. Observable acceptance criteria

1. **AC-1 (Richer Zhihu Content & Hot-Default Home)**: Opening a real Zhihu question merges `question answers` with same-question `search zhihu` entries so matching answers display longer excerpts (> 460 chars where available), author names, and vote counts while keeping P0-2 exact-URL provenance and `查看原回答 ↗`; Home defaults to live `知乎热榜`.
2. **AC-2 (P0 Causal Diff→Try Coupling)**: `prepare_inline_try` passes the matched `AnswerComparison` (`relation`, `line`, `angleTag`, `tensionQuestion`) to `designInlineTry`; both unit tests and live OpenAI verification prove the generated `predict_verify` directly tests the discovered cognitive tension (e.g., cash-buffer/liquidity constraint rather than bare rate arithmetic) while keeping `privateReveals` stripped until user commits.
3. **AC-3 (P0 Spotlight Restraint & Stream De-Noising)**: `sanitizeAnswerComparisons` deterministically caps `spotlight: true` at `<= 2`; in the rendered answer stream, prominent `进山试一下` buttons appear ONLY on spotlighted answers (not every answer), reducing vertical clutter on desktop and `390px` mobile.
4. **AC-4 (Interactive Animated Mountain Trail + Dual-Track Freedom)**: After recording a thought, `MountainTrailStage` renders an interactive SVG mountain path (`<= 6` real answer stops + summit clearing) with 4-state Liu Kanshan motion (`idle`/`walk`/`laptop`/`wave`), interruptible step/direct-click navigation, non-blocking glide past ordinary stops, guided pause at spotlight forks with visual `InlineTryBox`, sunrise `出山 · 一片光明` summary card, and unblocked real Zhihu answers directly underneath.
5. **AC-5 (P1 Chushan Evidence Honesty & Hint Disclosure)**: `distillChushanInsight` can honestly return `evidenceSufficient: false` (mapped to non-fabricating UI note); `matchAnswerable` filters out overly broad multi-part questions; opening `<details>` recommendation reasoning sets `assistedByHint: true` on `IndependentAttempt` and renders `查看提示后试答` vs `独立试答`.
6. **AC-6 (P1 Four Consistency Fixes & Concurrency Proof)**: Automated tests prove (a) `fetch_answers(loadMore: true)` auto-compares newly loaded answers, (b) failed `save_thought` refresh clears stale comparisons and records `comparisonsError`, (c) concurrent `Promise.all([fetch_answers, save_thought])` and parallel `prepare_inline_try` calls preserve all fields without stale-snapshot overwrite.
7. **AC-7 (Verification & Auto-Push per `D-044`)**: Offline tests (`npm test`), `npm run typecheck`, `npm run build` (privacy check), real live OpenAI + `zhihu-cli` walkthrough, and Headless Chrome desktop (`1280×900`) + mobile (`390×844`) screenshot verification (zero console errors, zero horizontal overflow) all pass; verified commit is pushed non-force to `origin/v3/zhihu-lever`.

## 4. Five-discipline assessment

- **Product**: Directly closes every reviewer P0/P1 from the 83-point audit while realizing the owner's signature animated `看山 → 进山 → 出山` vision without reverting to forced multi-step tutoring.
- **Design**: Introduces a coherent spatial metaphor (SVG mountain trail + 4-state Liu Kanshan + mist-to-sunrise lighting + visual premise×condition try cards) obeying interruptible spring motion, direct manipulation, salience restraint (1–2 spotlights), Fitts touch targets, tabular numerals, and `prefers-reduced-motion`.
- **Engineering**: Additive backward-compatible schema updates in `lever.ts`, atomic SQLite transaction updates in `lever-store.ts`, field-scoped `patchExploration` in `lever-app.ts`, dual-source official CLI enrichment in `lever-zhihu.ts`, zero new external dependencies.
- **Testing**: Unit & concurrency regression suites in `tests/jinshan-active-reading.test.ts` preserving all 165 existing tests, plus isolated live OpenAI + `zhihu-cli` end-to-end check and Headless Chrome visual inspection across desktop and `390px` mobile.
- **Maintenance**: Keeps `.data/become.sqlite` backward compatible with existing `D-042`/`D-043` rows; defers public deployment cleanly per owner instruction; auto-pushes non-force per `D-044` after secret/path hygiene scan.

## 5. Risks and mitigations

- **Risk**: `search zhihu` adds a parallel CLI call on question open and could slightly delay initial answer load if slow.
  - **Mitigation**: Run `fetchZhihuAnswerPage` and `fetchRichAnswersFromSearch` via `Promise.allSettled` with bounded timeout so a search failure/timeout never blocks `question answers`.
- **Risk**: Richer `compareThought` / `designInlineTry` Zod schemas must satisfy OpenAI Structured Outputs strict-mode rules (every property required, nullable instead of optional, root `z.object`).
  - **Mitigation**: Keep all OpenAI structured output schemas strictly root `z.object(...).strict()` with `.nullable()` (no `.optional()`) and verify live against real OpenAI API.
- **Risk**: Trail animation cluttering mobile `390px` viewport.
  - **Mitigation**: Responsive compact SVG viewBox (`720×210`), clean wrapping controls, collapsible spotlight try box, verified via real `390×844` Headless Chrome screenshot + zero-overflow assertion.

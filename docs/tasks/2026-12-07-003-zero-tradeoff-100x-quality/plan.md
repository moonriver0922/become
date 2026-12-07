# Plan: 「进山 · Become」Zero-Trade-Off 100x Quality Elevation (`D-053`)

- **Task ID**: `2026-12-07-003-zero-tradeoff-100x-quality`
- **Spec Baseline**: `v4` (R001–R003 + R004 Judge-Grade Consistency & Zero-Glitch Polish)
- **Branch**: `v5/jinshan-zero-tradeoff-100x`

## Execution Steps

1. **[Completed] Module 1 — Domain & Diff/Export Contracts (`src/domain/lever.ts`, `src/domain/thought-diff.ts`)**:
   - Added optional `activeAnswerableQueries?: string[]` to `LeverExploration`.
   - Exported pure `selectTrailAnswers(answers, comparisons, maxAnswers = 6)` shared by `MountainTrailStage` and `QuestionStreamPage`.
   - Upgraded `highlightVerbatimSpans` with normalized quote-index fallback matching `verifyVerbatimQuotes`.
   - Upgraded `formatExplorationMarkdown` to include `thoughtSynthesis`, full revision timeline, and `discrepancyFollowups`, plus exported `formatAllExplorationsMarkdown`.
2. **[Completed] Module 2 — M4 Gateway Hardening & Prompt Precision (`src/server/lever-model.ts`)**:
   - Kept `DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m4"` untouched.
   - Hardened `extractJsonPayload` (unclosed `<think>`, control characters inside strings) and added stage-aware `normalizeOpenRouterPayload` prior to `schema.parse` on OpenRouter `json_object` responses.
   - Applied `sanitizeAiProse` across 100% of gateway stages while preserving verbatim `quotedUserText` / `groundedExcerpt`.
   - Refined `COMPARE_INSTRUCTION`, `INLINE_TRY_INSTRUCTION`, `REVIEW_ATTEMPT_INSTRUCTION`, and `FOLLOWUP_INSTRUCTION`.
3. **[Completed] Module 3 — Zero-Trade-Off Context, Coalescing, Chushan Refresh & Zhihu Resilience (`src/server/lever-app.ts`, `src/server/lever-zhihu.ts`, `app/api/lever/action/route.ts`)**:
   - Exported `smartHeadTailExcerpt` and upgraded `distillQuestionDetailFast` to retain both opening context and closing question/constraint (`0ms`).
   - Upgraded `compactAnswersForCompare` to cover all up to `7` initial answers (`6` on `loadMore`) with `1,100`-char head+tail excerpts and `2` comments, and raised `designInlineTry` (`1,800`), `answerDiscrepancyFollowup` (`2,000` + all `3` turns + `questionDetail`), and `matchAnswerable` (`10` candidates, `220`-char excerpts, `600`-char `userAfter`).
   - Fixed `save_thought` missing `questionDetailSummary`, stale `answerableCandidates`/`answerableNote`/`activeAnswerableQueries` clearing, and actionable `friendlyProviderFailure(err)`.
   - Added `refresh?: boolean` to `load_answerable` reusing `activeAnswerableQueries` and excluding current candidates first; added WeakMap `coalesceByStore` for `prepare_inline_try` and `load_answerable`; added `ActionInputError` vs model `ZodError` distinction in `action/route.ts`.
   - Added `inFlightHot` / `inFlightDiscover` coalescing + stale-cache fallback and quota-smart `searchZhihuForLever` in `src/server/lever-zhihu.ts`.
4. **[Completed] Module 4 — Frontend Zero-Defect Polish, Craft & CSS (`app/components/*.tsx`, `app/jinshan.css`)**:
   - Closed all 8 audited frontend defects and added staggered anti-collision trail labels (`.is-label-above:not(.is-active)`), spotlight `← 上一步`, live elapsed-seconds `ThinkingSteps`, expandable revealed community answers + comments, multi-revision timeline, 1-click all-footprint `.md` export, 2-step safe delete, bottom/summit Chushan lens chip + `"换一批"`, and mobile search parity.
5. **[Completed] Module 5 — Automated Verification & Live Headless Chrome QA**:
   - Added `tests/jinshan-v5-zero-tradeoff.test.ts`, passed `npm run typecheck`, `npm test` (`189/189`), `npm run build` (`check-build.mjs`), `bash -n`, and live Headless Chrome desktop (`1440×900`) & mobile (`390×844`) visual QA with 6 verified screenshots under `evidence/`.

## R002 Execution Steps (`v2` — Five Generational 100x Leaps)

6. **[Completed] Module 6 (Leap 1) — Real-Time SSE Streaming & Cancel (`src/server/lever-model.ts`, `src/server/lever-app.ts`, `app/api/lever/stream/route.ts`, `app/components/JinshanWorkspace.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/ThinkingSteps.tsx`)**:
   - Implemented `extractStreamedArrayObjects`, `normalizeOpenRouterPayload("compare_thought_item", ...)`, and `compareThoughtStream` on `LeverModelGateway` (OpenRouter `stream: true` on `minimax/minimax-m4` + OpenAI `responses.stream`).
   - Implemented `leverCompareThoughtStream` in `src/server/lever-app.ts` and `POST /api/lever/stream` SSE route in `app/api/lever/stream/route.ts` with `authorizeRequest`, `X-Accel-Buffering: no`, and `request.signal` abort propagation.
   - Wired SSE stream consumption + `AbortController` cancel (`"停止等待"`) + live progressive comparison badges/trail updates in `JinshanWorkspace.tsx` and `QuestionStreamPage.tsx`.
7. **[Completed] Module 7 (Leap 2) — Zero-Cost Post-Commit Counterfactual Explorer (`src/domain/lever.ts`, `app/components/InlineTryBox.tsx`)**:
   - Added `postCommitReveals` to `InlineTryRecord` and enforced strict P0-1 gating in `publicExploration` (strip `privateReveals` always; expose `postCommitReveals` ONLY when `Boolean(item.completedAt)`).
   - Added `1`/`2`/`3` + `Enter` shortcuts and post-commit counterfactual `<details>` drawer in `InlineTryBox.tsx`.
8. **[Completed] Module 8 (Leap 3) — Active Editorial Reading (`src/domain/thought-diff.ts`, `app/components/DiscrepancyFollowupBox.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/ChushanChallenge.tsx`)**:
   - Exported `formatReadableZhihuParagraphs` with 100% character preservation and rendered Zhihu answer bodies through it.
   - Enabled `DiscrepancyFollowupBox` on every answer card in `QuestionStreamPage` with `prefillRequest` support.
   - Added inline text-selection inquiry pill (`"追问这句"` · `"设为思考参考"`) inside answer cards strictly respecting `D-046` (zero draft injection).
9. **[Completed] Module 9 (Leap 4) — Living Trail Craft, 2× Retina PNG Thinking Card Studio & Lineage Arcs (`src/client/share-card.ts`, `app/components/MountainTrailStage.tsx`, `app/components/FootprintView.tsx`)**:
   - Created `src/client/share-card.ts` (`wrapCjkTextLines`, `renderThinkingCardPng`, `downloadThinkingCardPng`, dynamically measured brand pill).
   - Upgraded `MountainTrailStage.tsx` with directional Liu Kanshan `.is-facing-left`, waypoint hover/focus tooltip, interactive `观点分布` filter chips, golden dawn dust motes on bright Summit, and `"保存思考长图"` button.
   - Upgraded `FootprintView.tsx` with parent→child SVG lineage arcs, per-card `"保存长图"` button, and compact cognitive chain stats.
10. **[Completed] Module 10 (Leap 5) — `⌘K` Command Palette, 1-Click Pasted-URL Entry & Home Resume Strip (`app/components/CommandPalette.tsx`, `app/components/JinshanWorkspace.tsx`, `app/jinshan.css`)**:
    - Created `app/components/CommandPalette.tsx` and wired global `⌘K` / `Ctrl+K` + top-nav trigger button + auto-close on `hashchange` (+ fixed pre-existing React Rules-of-Hooks `useMemo` ordering before `requiresUnlock`).
    - Upgraded `handleSearch` to jump directly into pasted valid Zhihu URLs in 1 click.
    - Added calm single-line `"接着爬刚才那座山"` resume strip at the top of Home when an unfinished exploration exists.
    - Added cohesive Zhihu blue-white CSS in `app/jinshan.css` respecting `prefers-reduced-motion` and zero overflow on desktop & `390px` mobile.
11. **[Completed] Module 11 — R002 Tests, Build Gate, Live Headless Chrome QA & Record Closure**:
    - Expanded `tests/jinshan-v5-zero-tradeoff.test.ts` (`193/193` passing), verified `npm run typecheck`, `npm run build` (`check-build.mjs`), `bash -n`.
    - Ran extended live production-build Headless Chrome QA across Desktop (`1440×900`) & Mobile (`390×844`) verifying all 5 leaps, 309KB `image/png` Thinking Card generation, `0` console/page errors, `0` overflow, and visually inspected all captured PNGs under `evidence/`.

## R003 Execution Steps (`v3` — Leap 6: Desktop Split-Screen Sync & Mobile Sticky Ridge Bar)

12. **[Completed] Module 12 — Pure Scroll-Spy Focal Engine & SSE First-Byte Polish (`src/client/trail-sync.ts`, `app/api/lever/stream/route.ts`, `src/server/lever-app.ts`)**:
    - Created `src/client/trail-sync.ts` exporting pure deterministic `resolveReadingFocalAnswerUrl` and `computeStickyScrollTop`.
    - Flushed `: connected\n\n` immediately in `app/api/lever/stream/route.ts` (`<5ms` SSE TTFB).
    - Added sanitized `console.warn` `describeProviderFailure` diagnostics and replaced stale `"回答已保存"` with `"想法已保存"` on `save_thought` provider errors in `src/server/lever-app.ts`.
13. **[Completed] Module 13 — Bidirectional Sync Wiring in `MountainTrailStage.tsx`, `QuestionStreamPage.tsx`, `JinshanWorkspace.tsx` & `app/jinshan.css`**:
    - Added `ActiveTrailStopInfo`, `onActiveStopChange`, and `source: "click" | "scroll"` handling on `MountainTrailStage.tsx` (automatically pausing scroll-spy whenever `stageTryOpenUrl !== null` or `activeStopId === "summit"`).
    - Upgraded `QuestionStreamPage.tsx` with adaptive `.js-split-stage` (Desktop `>= 1120px` sticky left 「我的想法」 + 「刘看山进山步道」, right answer stream with `.is-trail-synced` + `"当前对照"` pill), `rAF`-throttled passive scroll-spy with `900ms` programmatic-scroll lock (zero scroll-fighting!), and Mobile/Narrow-Screen Sticky Mini Ridge Bar (`.js-sticky-ridge-bar`).
    - Added `is-split-mode` widening (`1280px`) on `.js-main` / `.js-nav-inner` in `JinshanWorkspace.tsx` ONLY when Question view has an active trail.
    - Styled all split-screen & sticky ridge rules cleanly in `app/jinshan.css` with active-label elevation and zero desktop/mobile overflow.
14. **[Completed] Module 14 — R003 Automated Tests, Production Build, Live Split/Mobile Chrome QA, Server Restart & Commit**:
    - Added Leap 6 tests to `tests/jinshan-v5-zero-tradeoff.test.ts` (`194/194` passing), verified `npm run typecheck`, `npm run build` (`check-build.mjs`), `bash -n`.
    - Verified Desktop Split-Screen side-by-side geometry (`1440×900`), Trail→Answer sync, Answer→Trail scroll-spy, pause-while-try-open protection, and Mobile (`390×844`) Sticky Mini Ridge Bar live in Headless Chrome (`0` console/page errors, `0` overflow) and visually inspected updated PNGs (`desktop-split-workbench.png`, `desktop-counterfactual.png`, `mobile-sticky-ridge.png`).

## R004 Execution Steps (`v4` — Judge-Grade Consistency & Zero-Glitch Polish)

15. **[Completed] Module 15 — Zero-Truncation Text Cleaners (`src/domain/thought-diff.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`)**:
    - Exported `stripZhihuMediaPlaceholders`, `cleanQuestionDetailDisplay(raw)`, and `foldAtSentenceBoundary(raw, maxChars)` stripping `[图片]`/`[视频]`/`[音频]`/`[语音]` placeholders and trimming mid-word Zhihu API cutoffs cleanly to the last complete Chinese sentence (with closing quote retention & single-long-sentence clause fallback).
    - Upgraded `cleanSummaryText` (`src/server/lever-zhihu.ts`) to strip media placeholders and slice long Zhihu summaries at complete sentence boundaries instead of mid-word `.slice(0, maxLen)`.
    - Upgraded `distillQuestionDetailFast` (`src/server/lever-app.ts`) to strip `[图片]` and return clean complete-sentence briefs without mid-text `"…… "` splices.
16. **[Completed] Module 16 — Lockstep Zero-Bounce Split Layout, In-Place Summit Thought Editor, Seamless Chushan Continuation & Full Logic-Chain Hardening (`src/server/lever-app.ts`, `app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`, `app/components/InlineTryBox.tsx`, `app/components/DiscrepancyFollowupBox.tsx`, `app/components/ChushanChallenge.tsx`, `app/jinshan.css`)**:
    - Locked `isSplitQuestion` (`JinshanWorkspace.tsx`) and `hasSplitLayout` (`QuestionStreamPage.tsx`) to the exact same condition `(Boolean(displayedThought) || isStreamingComparisons) && zhihuAnswers.length > 0` so editing a thought and re-comparing NEVER collapses Split-Screen back to single-column!
    - Added in-place Summit thought editor (`.js-summit-inline-editor`) directly inside `MountainTrailStage.tsx` (both Bright & Misty Summit, with toggle behavior, optional `VoiceThoughtButton`, `Cmd/Ctrl+Enter`, and Misty Summit `"已试答"` parity) without jumping back to the top card.
    - Added `initialThought` (`max(4000)`, aligned across `start_question`, `save_thought`, and `/api/lever/stream`), server fallback to `parent.independentAttempts`, reuse of `parent.chushanRevealedAnswers` (`zhihuAnswersMode: "live_api"`), per-lineage `(questionUrl, parentId)` deduplication, and `skipAutoCompare` on `fetch_answers` in `src/server/lever-app.ts`, wired through `ChushanChallenge.tsx` and `JinshanWorkspace.tsx` so `"顺着这题继续进山"` preserves the user's written Chushan answer and immediately streams the Mountain Trail via SSE!
    - Closed every audited logic-chain edge case: eliminated post-cancel (`"停止等待"`) dead-end with a calm blue `"铺开进山步道"` card (`.js-retry-banner.is-calm`), aborted stale `fetch_answers` & cleared `loadingAnswersId` in `runCompareStream`/`navigateHome`/`leaveHomeTo`, guarded duplicate `InlineTryBox` `1`/`2`/`3` keyboard listeners via `enableTryShortcuts={!openTryUrl}`, removed `-webkit-line-clamp` CSS mid-word chopping on `.js-feed-excerpt` & `.js-q-detail`, formatted Home Hot List & Search excerpts with `foldAtSentenceBoundary`, and removed leftover single-column `↑`/`↓` directional arrows.
17. **[Completed] Module 17 — R004 Tests, Build Gate, Live Chrome Visual QA, Commit & Local Server Restart**:
    - Added R004 unit & integration tests to `tests/jinshan-v5-zero-tradeoff.test.ts` (`196/196` passing).
    - Verified `npm run typecheck`, `npm test`, `npm run build` (`check-build.mjs`), `bash -n`, and extended Headless Chrome QA (`desktop-question-trail.png`, `desktop-summit-inline-edit.png`, `desktop-chushan-continue.png`, `mobile-question.png`, `0` console/page errors, `0` overflow), committed cleanly on `v5/jinshan-zero-tradeoff-100x`, and restarted `http://127.0.0.1:3000`.

## R005 Execution Steps (`v5` — Exhaustive Live Click-Strategy Audit & Remaining Edge-Case Closure)

18. **[Completed] Module 18 — Error-Recovery, 0ms Streaming Transition & Selection/Follow-Up Hardening (`InlineTryBox.tsx`, `QuestionStreamPage.tsx`, `MountainTrailStage.tsx`, `DiscrepancyFollowupBox.tsx`, `JinshanWorkspace.tsx`, `lever-app.ts`)**:
    - Rendered recoverable inline error + `"重新生成推演卡片"` retry in `InlineTryBox` when `!item && error`; forwarded `followupPrefill` to nested `DiscrepancyFollowupBox` and scoped `followupError` per answer URL.
    - Transitioned straight into `ThinkingSteps` on Frame 0 whenever `savingThought || retryingComparisons || autoStartingTrail` (tracking `autoStartingTrailId` in `JinshanWorkspace.tsx`).
    - Added `catch` handling to `onLoadMoreAnswers`, cleared search overlay on free-question launch, preserved Zhihu App share title on pasted URL launch, unified Bright/Misty Summit `"已试答"` badges, and updated 3-turn follow-up copy away from `"回到顶部"`.
19. **[Completed] Module 19 — Footprint Causal Skyline Order, `已进山` Stage Accuracy & Mobile Sticky Bar Opacity (`FootprintView.tsx`, `JinshanWorkspace.tsx`, `app/jinshan.css`)**:
    - Sorted Footprint skyline peaks by `createdAt ASC`, marked thought + unfolded trail explorations as `jinshan` (`已进山`), used double-rAF scroll after filter reset, and raised `.js-sticky-ridge-bar` frosted opacity to `0.985`.
20. **[Completed] Module 20 — Full Automated Suite + Re-Run 15-Stage Live Real-API Chrome Audit + Visual Inspection + Commit & Server Restart**:
    - Stopped local daemon, verified `npm run typecheck`, `npm test` (`196/196`), `npm run build` (`check-build.mjs`), `bash -n`, offline `qa-v5-browser.mjs`, AND the complete 15-stage live real-API Headless Chrome audit (`qa-v5-all-flows-live.mjs`: **`36/36` live checks passed, `0` bugs, `0` console errors, `0` page errors, `0` HTTP `>=400` failures, `0` overflow**), visually inspected live screenshots, committed strictly on `v5/jinshan-zero-tradeoff-100x`, and restarted `http://127.0.0.1:3000`.

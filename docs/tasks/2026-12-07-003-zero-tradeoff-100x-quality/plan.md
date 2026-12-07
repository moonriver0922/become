# Plan: 「进山 · Become」Zero-Trade-Off 100x Quality Elevation (`D-053`)

- **Task ID**: `2026-12-07-003-zero-tradeoff-100x-quality`
- **Spec Baseline**: `v1`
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

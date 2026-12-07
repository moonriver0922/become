# Spec: 「进山 · Become」Zero-Trade-Off 100x Quality Elevation (`D-053`)

- **Task ID**: `2026-12-07-003-zero-tradeoff-100x-quality`
- **Spec Version**: `v1`
- **Branch**: `v5/jinshan-zero-tradeoff-100x` (strictly isolated from `main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, `v2/self-complete-ux` at baseline `c7ba8a1`)
- **Created**: `2026-12-07 20:27 HKT`
- **Authorization**: Explicit owner instruction on `2026-12-07 20:23 HKT`: `"交给你一个任务：同样在一个新的分支上，在不影响正常功能的情况下，我不希望有任何 trade-off，只希望你把它的质量提升 100 倍。对，只有提升没有下降，交给你的就是这个任务"` (combined with owner's strict constraint from `2026-12-07 14:11 HKT`: `"不行，必须 m4"`).

## 1. Zero-Trade-Off Design Principle

Every single change in `D-053` must be a **strict Pareto improvement**:
- **Model quality**: Keep **`minimax/minimax-m4`** strictly intact (`DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m4"`), with zero model downgrade and zero relaxation of factual grounding, quote verification, or spoiler gates.
- **Information completeness**: Eliminate the head-only truncation trade-off introduced in `D-052` (which risked cutting off concluding twists at the end of long Zhihu answers or dropping the 7th fetched answer from `compareThought`).
- **Speed & quota efficiency**: Improve real and perceived speed strictly via zero-loss engineering (in-flight coalescing, reusing cached Chushan queries on `"换一批"`, quota-smart search ordering, stale-cache fallback on transient Zhihu errors, and transparent live-elapsed thinking feedback) — NEVER by degrading content quality.
- **Reliability & UI craft**: Close every audited data-loss bug, filter/scroll dead-end, JSON parsing fragility on `minimax/minimax-m4`, animation glitch, and visual rough edge across desktop and `390px` mobile.

## 2. Scope & Deliverables

### Pillar A — Zero-Trade-Off Context & M4 Structured-Output Reliability
1. **Head + Tail Smart Excerpting (`smartHeadTailExcerpt`) & Full-Set Coverage**:
   - Replace head-only `compactTextForModel` for long Zhihu answers/details with `smartHeadTailExcerpt(text, maxLen)` that preserves full text verbatim when `<= maxLen` and retains BOTH opening argument (~65% at sentence boundary) AND closing conclusion/reversal (~35% at sentence boundary) separated by `\n……（中段略）……\n`.
   - Raise M4 context budgets so zero substantive nuance is lost: `compareThought` covers **all fetched initial answers (up to 7)** with `1,100` chars/answer and up to `2` comments (`questionDetail` `700` chars); `designInlineTry` uses `1,800` chars (`questionDetail` `600` chars); `answerDiscrepancyFollowup` uses `2,000` chars + `questionDetail` + all `3` prior turns; `matchAnswerable` uses up to `10` candidates (`excerpt` `220` chars, `userAfter` `600` chars).
   - Upgrade `distillQuestionDetailFast` so long `>260`-char question details preserve BOTH opening context AND any closing question/constraint (`？` or concluding sentence) in `0ms`, and also apply it in `save_thought` when answers load via `save_thought`.
2. **M4 `json_object` Structural Resilience & Honest Error Classification**:
   - Harden `extractJsonPayload` (handle unclosed `<think>` prefix, raw control characters inside JSON strings cleanly, and trailing commas).
   - Add stage-aware `normalizeOpenRouterPayload` prior to `schema.parse` on OpenRouter `json_object` responses: fill omitted nullable fields (`undefined -> null`), strip stray meta-keys (`thinking`, `reasoning`, `analysis`), and cleanly sentence-trim slightly-over-limit display prose ONLY past schema bounds — while strictly failing closed on missing required semantic fields, wrong types, or invalid URLs/quotes.
   - Apply `sanitizeAiProse` across **100%** of AI gateway methods (`designInlineTry`, `reviewQuickRewrite`, `distillChushanInsight`, `matchAnswerable`, `reviewAttempt`, `compareThought`, `answerDiscrepancyFollowup`, `summarizeQuestionDetail`).
   - Distinguish `ActionInputError` (client input validation) from model `ZodError` in `app/api/lever/action/route.ts` so model format failures NEVER tell the user `"输入尚未完整，请检查后重试。"`, and use `friendlyProviderFailure(err)` on `save_thought` comparison failure instead of swallowing error reasons.
3. **Calibrated Prompt Precision (Zero Tautologies, Deeper Grounding)**:
   - Refine `COMPARE_INSTRUCTION`, `INLINE_TRY_INSTRUCTION`, and `REVIEW_ATTEMPT_INSTRUCTION` so M4 reads both opening and closing sections of head+tail excerpts, names concrete condition variables in `tensionQuestion`, avoids obvious throwaway options in `predict_verify`, and engages concretely with user prose in Chushan review.

### Pillar B — Zero-Loss Latency, Coalescing & Quota Protection
1. **Chushan `"换一批"` Speedup & True Freshness**:
   - Persist `activeAnswerableQueries?: string[]` on `LeverExploration` (cleared along with `answerableCandidates` and `answerableNote` when `thoughtRevisions` changes in `save_thought`).
   - Support `refresh?: boolean` on `load_answerable`: reuses `activeInsight` + `activeAnswerableQueries` (skipping a redundant 10–15s M4 `distillChushanInsight` round-trip!) and prioritizes excluding previously shown `answerableCandidates` so `"换一批"` returns genuinely fresh Zhihu questions.
2. **Server-Side In-Flight Request Coalescing & Zhihu Resilience**:
   - Coalesce concurrent `prepare_inline_try` and `load_answerable` calls per `(owner, id, key)` on the server so prefetch + click races NEVER spend 2× M4 quota or duplicate latency.
   - Add in-flight coalescing (`inFlightHot`, `inFlightDiscover`) + stale-cache fallback on transient errors / `Code: 30001` in `src/server/lever-zhihu.ts`.
   - Optimize `searchZhihuForLever` to query high-quota `zhihu_search` (5,000/day) first and only call scarce `question_discovery` (100/day) when fewer than `4` live items are found.

### Pillar C — Zero-Defect Frontend Interaction, Data Safety & Visual Craft
1. **Close All Audited Frontend Bugs**:
   - Fix `ChushanChallenge` essay draft loss when `onSubmit` fails (re-throw on failure so `localStorage` draft is deleted ONLY after confirmed server save).
   - Fix `DiscrepancyFollowupBox` input wipe when `onAsk` fails (preserve user text on error + show calm inline thinking indicator while `busy`).
   - Fix `QuestionStreamPage.scrollToAnswer` silently doing nothing when target answer is hidden by an active `answerFilter`, and auto-reset `answerFilter` to `"all"` if comparisons update and leave the active filter empty.
   - Export pure `selectTrailAnswers` in `src/domain/lever.ts` shared by `MountainTrailStage` and `QuestionStreamPage` so `步道定位` ONLY appears for answers actually on the trail.
   - Fix `JinshanWorkspace.handleSearch` missing `syncHashForView({ name: "home" })` when searching from another view.
   - Fix `.js-toast` horizontal jump caused by `@keyframes jsFadeSlide` overriding `translateX(-50%)`.
   - Fix `ChushanChallenge` revealed community answers hard-truncated at 360 chars with no expand button (add per-answer `"展开完整片段 ▾"` + `commentSnippets`).
2. **Visual, Cognitive & Personal-Archive Craft**:
   - Anti-collision alternating label stagger on dense `MountainTrailStage` trails (`>= 6` stops) + consistent `← 上一步` button on spotlight stops + unified crisp vector `<IconExternal>`/`<IconArrowRight>` across all buttons/links + Summit & bottom Chushan lens summary + `"换一批"` parity.
   - Live factual elapsed seconds (`已等待 Ns`) + calm calibrated pacing in `ThinkingSteps` (zero fake percentage bars).
   - Upgrade `highlightVerbatimSpans` to support punctuation/whitespace normalization parity with `verifyVerbatimQuotes` so verified quotes ALWAYS highlight cleanly in `ChushanChallenge`.
   - Upgrade `ThoughtDiffView` / `QuestionStreamPage` to support inspecting full multi-revision timelines (`>= 3` revisions), upgrade `formatExplorationMarkdown` to include `thoughtSynthesis`, `discrepancyFollowups`, and all revisions, and add 1-click **"导出全部笔记 (.md)"** + safe inline 2-step delete confirmation (`删除` -> `确认删除` / `取消`) in `FootprintView`.
   - Bring mobile search bar to full parity with desktop (pasted Zhihu URL badge, clear button, `"进山"` label).

## 3. Discipline Impact

- **Product**: Zero feature bloat; deepens the core `看山 -> 进山 -> 出山 -> 足迹` loop with zero quality compromises and zero data-loss edges.
- **Design**: Cleaner typography, consistent vector iconography, smooth toast animation, anti-collision trail labels, live factual wait feedback, and zero desktop/mobile overflow.
- **Engineering**: Backward-compatible additive fields (`activeAnswerableQueries`), shared domain selectors, server/client request coalescing, hardened M4 structured parsing, and clean input-vs-model error separation.
- **Testing**: Retain all `184` baseline tests intact + add comprehensive unit/integration tests (`tests/jinshan-v5-zero-tradeoff.test.ts`) + production build/privacy gate + live Headless Chrome desktop (`1440×900`) and mobile (`390×844`) visual & console audit.
- **Maintenance**: Strictly isolated on `v5/jinshan-zero-tradeoff-100x`; zero modifications to `main`, `v3/zhihu-lever`, `v4/jinshan-100x`, or production deployment until owner reviews and accepts.

## 4. Acceptance Criteria

- **AC-1**: `npm run typecheck`, full `npm test` suite (all `184` existing tests + all new `D-053` tests passing with `0` failures), `npm run build` (`next build && node scripts/check-build.mjs`), and `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` all pass cleanly.
- **AC-2**: `DEFAULT_OPENROUTER_MODEL` remains strictly `"minimax/minimax-m4"`; zero trade-off head+tail context preservation, all-7 initial answer coverage, M4 payload normalizer, 100% `sanitizeAiProse`, Chushan `refresh` query reuse + fresh exclusion, server-side coalescing, quota-smart search, normalized quote highlighting, and richer Markdown export are verified by automated tests.
- **AC-3**: Live local production-build Headless Chrome QA across Desktop (`1440×900`) and Mobile (`390×844`) confirms `0` console errors, `0` uncaught page errors, `0` horizontal overflow, and verified screenshots saved under task `evidence/`.
- **AC-4**: All changes committed cleanly ONLY on new isolated branch `v5/jinshan-zero-tradeoff-100x`; `main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, and `v2/self-complete-ux` remain untouched; no remote push or production deploy executed without owner approval.

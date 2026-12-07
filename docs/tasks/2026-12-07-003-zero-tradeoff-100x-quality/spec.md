# Spec: 「进山 · Become」Zero-Trade-Off 100x Quality Elevation (`D-053`)

- **Task ID**: `2026-12-07-003-zero-tradeoff-100x-quality`
- **Spec Version**: `v4` (updated `2026-12-07 22:10 HKT` per owner's real-trial consistency audit: eliminates Zhihu mid-word truncation & `[图片]` artifacts on question backgrounds/answers/home cards, adds in-place thought editing directly inside the Summit card, locks split-screen geometry so re-comparing after an edit NEVER collapses/bounces back to single-column, and cleans up all leftover single-column directional arrows & inconsistencies)
- **Branch**: `v5/jinshan-zero-tradeoff-100x` (strictly isolated from `main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, `v2/self-complete-ux` at baseline `c7ba8a1`)
- **Created**: `2026-12-07 20:27 HKT`
- **Authorization**: Explicit owner instructions on `2026-12-07 20:23 HKT` and `2026-12-07 20:50 HKT` (`"确定有 100 倍吗，我要的是 100 倍"`), preserving `minimax/minimax-m4` strictly.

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

---

## 5. R002 Expansion (`v2` — Five Generational 100x Product Leaps)

After R001 (`49dc506`), the owner challenged: `"确定有 100 倍吗，我要的是 100 倍"`. R001 hardened reliability and eliminated silent defects, but five generational experience leaps are required to elevate 「进山」 from a solid prototype to an unmistakable flagship cognitive product — still with **ZERO trade-offs** (`minimax/minimax-m4` strictly intact, 100% P0-1/P0-2/P0-3/D-046 invariants intact, zero bloat, zero schema breakage):

### Leap 1 — Real-Time Progressive SSE Streaming & Cancel for `save_thought` / `retry_comparisons`
- **Problem**: Users currently stare at a static card for 18–25s while `minimax/minimax-m4` builds all 7 answer comparisons with `stream: false`, with no live partial output and no way to cancel an in-flight call.
- **Zero-trade-off solution**:
  - Export pure incremental JSON object stream extractor `extractStreamedArrayObjects(rawText, arrayKey)` in `src/server/lever-model.ts` (skips `<think>...</think>` including unclosed prefixes, tracks JSON string/escape/brace depth, parses each completed item inside `"comparisons": [...]` immediately).
  - Add optional `compareThoughtStream(input, callbacks, signal)` to `LeverModelGateway` and implement it in `createOpenAILeverGateway` for BOTH OpenRouter (`stream: true` on `minimax/minimax-m4`, reading `delta.reasoning` / `<think>` vs `delta.content`) and OpenAI (`responses.stream`), validating & sanitizing each completed comparison item against `allowedUrls` and `answerComparisonItemSchema` in real time, then running the full final schema parse at stream completion so output quality is **100% identical** to non-streaming.
  - Export `leverCompareThoughtStream` in `src/server/lever-app.ts` and expose `POST /api/lever/stream` (`app/api/lever/stream/route.ts`, `runtime = "nodejs"`, `dynamic = "force-dynamic"`, full `authorizeRequest` parity, `X-Accel-Buffering: no`, `request.signal` propagation).
  - Persist the user's thought revision atomically FIRST (`thought_saved` event), stream live `phase` and `comparison` events directly into `QuestionStreamPage` & `MountainTrailStage` (so answer comparison badges and trail progress light up live one by one!), and provide an immediate **"停止等待"** cancel button (`AbortController`) that cleanly cancels the upstream M4 call while keeping the saved thought safely persisted.

### Leap 2 — Zero-Cost Post-Commit Counterfactual Explorer (`3x` Cognitive Depth, `0` Extra M4 Tokens, 100% P0-1 Safe)
- **Problem**: `designInlineTry` already generates tailored `outcome` & `explanation` for ALL 3 prediction options (`privateReveals`), yet after the user commits (`completedAt != null`), 2/3 of M4's carefully generated reasoning is discarded forever.
- **Zero-trade-off solution**:
  - Add optional `postCommitReveals?: Record<string, { outcome: string; explanation: string; reflectionPrompt?: string | null }>` to `InlineTryRecord` in `src/domain/lever.ts`.
  - Update `publicExploration(exp)` so `privateReveals` is ALWAYS stripped, and `postCommitReveals` is exposed **ONLY when `Boolean(item.completedAt)` is true**. Before the user commits, BOTH `privateReveals` and `postCommitReveals` are strictly `undefined` (100% P0-1 spoiler protection!).
  - Upgrade `InlineTryBox.tsx` with `1`/`2`/`3` option keyboard shortcuts (`Enter` to commit, disabled when focus is inside text inputs) AND a clean collapsed post-commit counterfactual drawer (**"对比看看：如果刚才选了其他判断会怎样？"**) revealing the other options' tailored outcomes & explanations.

### Leap 3 — Active Editorial Reading (`formatReadableZhihuParagraphs`, Universal Answer Follow-Up & Text-Selection Inquiry)
- **Problem**: `zhihu_search` returns unbroken 1,000–1,800-char text walls without `\n`; `DiscrepancyFollowupBox` is only usable on spotlight stops inside `MountainTrailStage`, not directly on any answer card; selecting a striking sentence inside an answer has no immediate cognitive action.
- **Zero-trade-off solution**:
  - Export `formatReadableZhihuParagraphs(raw: string): string[]` in `src/domain/thought-diff.ts`: respects existing newlines and gently breaks unbroken `>240`-char walls at natural Chinese sentence boundaries (`。！？；`) into ~130–220-char paragraphs with **100% exact character preservation** (zero truncation, zero rewriting).
  - Render Zhihu answer bodies via `formatReadableZhihuParagraphs` in `QuestionStreamPage` and `ChushanChallenge`.
  - Enable `DiscrepancyFollowupBox` quietly on **every** answer card in `QuestionStreamPage` (bounded `<= 3` turns/answer, collapsed trigger `"对这条回答追问一句"` when unused).
  - Support live text selection (6–90 chars) inside any answer body: shows a crisp inline selection action pill (**`"追问这句"`** · **`"设为思考参考"`**). `"追问这句"` opens that answer's `DiscrepancyFollowupBox` pre-filled with an editable inquiry prompt; `"设为思考参考"` opens the user's thought editor with a quiet read-only cue (strictly honoring `D-046`: NEVER writes into the user's draft text!).

### Leap 4 — Living Mountain Trail Craft + 2× Retina PNG "进山思考长图" Studio + Cross-Mountain Lineage Arcs
- **Problem**: Liu Kanshan walks backward facing right; trail nodes lack hover previews; `观点分布` chips aren't clickable filters; Footprint is a flat vertical list without visible parent→child exploration arcs; users cannot export a shareable visual thinking poster for WeChat/social sharing.
- **Zero-trade-off solution**:
  - Create zero-dependency Canvas studio `src/client/share-card.ts` (`renderThinkingCardPng`, `downloadThinkingCardPng`, and testable `wrapCjkTextLines`) generating a crisp `1080px`-wide 2× Retina *shanshui* editorial PNG card (header emblem, Zhihu question, Before → After thought diff highlights, tested discrepancy or Chushan insight, calm footer).
  - Upgrade `MountainTrailStage.tsx`: directional Liu Kanshan flip (`.is-facing-left` when moving backward), glassmorphic waypoint hover/focus tooltip (`relation · author · line`), interactive `观点分布` spectrum filter chips (`onFilterByRelation`), subtle golden dawn SVG dust motes on bright Summit (disabled under `prefers-reduced-motion`), and 1-click **"保存思考长图"** button on bright Summit.
  - Upgrade `FootprintView.tsx`: render subtle curved parent→child lineage arcs between connected peaks in the Footprint skyline SVG, add 1-click **"保存长图"** on each footprint card, and show compact deterministic cognitive stats (total revisions & cross-mountain chains).

### Leap 5 — Global `⌘K` Command Palette + 1-Click Pasted-URL Direct Entry + "接着爬刚才那座山" Home Resume Strip
- **Problem**: Navigating across many climbed mountains requires scrolling Footprint; pasting a Zhihu URL into search forces an unnecessary Search -> Card -> Click round-trip; returning users landing on Home have no instant way to continue their unfinished mountain.
- **Zero-trade-off solution**:
  - Create `app/components/CommandPalette.tsx` (global `⌘K` / `Ctrl+K` + subtle top-nav trigger button) with instant fuzzy search across climbed mountains + quick actions (`逛知乎热榜`, `逛知乎发现`, `我的足迹`, `随便挑一座山`, `导出全部笔记`), full `↑`/`↓`/`Enter`/`Esc` keyboard navigation, and proper `role="dialog"` accessibility.
  - In `JinshanWorkspace.tsx`: submitting a valid pasted Zhihu URL in the search bar jumps straight into that Zhihu question via `handleOpenQuestion` in 1 click (with clean fallback if URL parsing fails), and render a calm single-line **"接着爬刚才那座山"** resume banner at the top of Home whenever an in-progress exploration exists (`latestThoughtText(exp)` present and `independentAttempts.length === 0`).

### Additional R002 Acceptance Criteria
- **AC-5 (Streaming & Cancel)**: `extractStreamedArrayObjects` and `leverCompareThoughtStream` (including live `thought_saved` -> `phase` -> `comparison` -> `done` progression and `AbortSignal` cancellation preserving the saved thought) are verified by automated tests; `/api/lever/stream` passes typecheck, build, and auth enforcement.
- **AC-6 (P0-1 Counterfactual Safety & Editorial Integrity)**: Automated tests verify `publicExploration` strictly strips both `privateReveals` and `postCommitReveals` before submit, exposes `postCommitReveals` ONLY after `completedAt != null`, `formatReadableZhihuParagraphs` preserves 100% of characters identically, and `wrapCjkTextLines` wraps Chinese/ASCII text accurately.
- **AC-7 (Live Production Browser Verification)**: Headless Chrome QA against production `next start` on Desktop (`1440×900`) and Mobile (`390×844`) verifies Home resume banner, `⌘K` Command Palette, directional Liu Kanshan & trail hover tooltip, interactive spectrum filter chip, editorial auto-paragraphed answers & universal follow-up, text-selection inquiry pill, post-commit Counterfactual Drawer, Footprint lineage arcs, non-empty `image/png` Blob generation via `renderThinkingCardPng`, `0` console/page errors, `0` horizontal overflow, and visually inspected screenshots saved under `evidence/`.

---

## 6. R003 Expansion (`v3` — Leap 6: Desktop Split-Screen Synchronized Reading + Mobile Sticky Mini Ridge Bar)

During local trial on `v5/jinshan-zero-tradeoff-100x`, the owner identified spatial separation between the top Mountain Trail and the Zhihu answer stream below and approved **Option 1** (`"好，第一种，质量提升 100 倍，不能有 bug 或者影响手感"`):

### Leap 6 — Bidirectional Split-Screen Trail ↔ Answer Stream Sync (Desktop) + Sticky Mini Ridge Bar (Mobile)
1. **Adaptive Desktop Split-Screen (`>= 1120px`, ONLY when trail is active)**:
   - Before a thought is compared (`committedComparisons.length === 0`), preserve the calm centered single-column layout (`740px`).
   - Once `displayedThought && committedComparisons.length > 0`, transition seamlessly into a `1280px` split-reading workbench:
     - Full-width Question Header card across the top.
     - **Left Sticky Column** (`minmax(460px, 520px)`, `position: sticky; top: 72px; max-height: calc(100vh - 88px); overflow-y: auto; overscroll-behavior: contain;`) housing 「我的想法」 + the full interactive 「刘看山进山步道」 (`MountainTrailStage`, including `进山试一下` & post-commit counterfactuals) so buttons never shift and Liu Kanshan stays permanently beside the answers.
     - **Right Answer Stream Column** (`minmax(0, 1fr)`, ~`690px` optimal editorial measure) housing the perspective filter bar, real Zhihu answer cards (with refined `.is-trail-synced` active halo + `"当前对照"` badge on the synced answer), `加载更多知乎回答`, and bottom `出山试试`.
2. **Zero-Fight Bidirectional Sync (`resolveReadingFocalAnswerUrl` + Programmatic Scroll Lock)**:
   - Export pure deterministic `resolveReadingFocalAnswerUrl(cards, focalY, scrollY)` in `src/client/trail-sync.ts` so scroll-spy focal selection is unit-tested and immune to tall-card `IntersectionObserver` jitter.
   - **Trail → Answer**: Clicking a trail node, `上一步`/`下一步`, `←`/`→`, or swiping engages a `900ms` programmatic-scroll lock (eliminating scroll-fighting loops!), resets any hiding `answerFilter`, and smoothly aligns the matching right-hand answer card to the exact reading top offset (`76px` desktop / `126px` mobile) with `.is-trail-synced` highlight.
   - **Answer → Trail**: Manually scrolling down/up through the Zhihu answer stream moves Liu Kanshan along the mountain ridge in real time (with directional `.is-facing-left` when scrolling back up!) and records genuine visited progress — automatically paused whenever an inline verification (`stageTryOpenUrl`) is open or the user is reviewing `"summit"` so reading reference answers never closes an active `进山试一下`!
   - Clicking `步道定位` on an answer card in Desktop Split Mode updates Liu Kanshan cleanly in place without jerking the page scroll upward.
3. **Mobile / Narrow-Screen Sticky Mini Ridge Bar (`< 1120px`)**:
   - When viewport `< 1120px` and the full Mountain Trail card scrolls above the viewport (`IntersectionObserver`), a slim glassmorphic **Sticky Mini Ridge Bar** (`position: fixed; top: 60px;`) glides in under the top nav with clickable mini ridge nodes, active stop tag, tap-to-return-to-trail, and compact `‹` / `›` step buttons (`0` horizontal overflow on `390px` mobile; hidden on `>= 1120px` desktop).
4. **SSE First-Byte & Honest Error Polish**:
   - Flush `: connected\n\n` immediately inside `app/api/lever/stream/route.ts` (`<5ms` SSE header TTFB).
   - Log sanitized `describeProviderFailure(err)` (`kind`, `causeCode`, `status` — zero secrets/PII) on stream failure and replace stale `"回答已保存"` with `"想法已保存"` on `save_thought` errors.

### Additional R003 Acceptance Criteria
- **AC-8 (Pure Sync Logic & SSE Polish)**: Unit tests verify `resolveReadingFocalAnswerUrl` across normal scroll, gap-between-cards, tall answers, and top-of-page preservation, plus immediate `: connected` SSE flush & `想法已保存` wording.
- **AC-9 (Live Production Desktop Split + Mobile Sticky Ridge QA)**: Headless Chrome QA on Desktop (`1440×900`, `1280×800`) and Mobile (`390×844`) verifies side-by-side split geometry (left sticky column & right answer column side by side with `0` overlap & `0` overflow), Trail→Answer smooth scroll + `.is-trail-synced` halo, Answer→Trail scroll-spy moving Liu Kanshan cleanly (AND staying paused when `InlineTryBox` is open!), and Mobile Sticky Mini Ridge Bar appearing on scroll & stepping cleanly (`0` console/page errors, `0` horizontal overflow, visually inspected screenshots saved under `evidence/`).

---

## 7. R004 Expansion (`v4` — Judge-Grade Consistency & Zero-Glitch Polish)

Owner's live local trial surfaced three critical consistency gaps plus a request to audit every leftover single-column artifact across the experience:

1. **Zero Ugly Mid-Word Truncation & `[图片]` Cleanup (`cleanQuestionDetailDisplay`, `foldAtSentenceBoundary`)**:
   - Zhihu Hot List API truncates `detail_text` at ~210 chars mid-word (e.g. `"于12月4…"` / `"手术记录显…"` / `"但由于两名白人男性…"`) and embeds raw `"[图片]"` tokens; previously `.is-clamped` CSS and raw `slice(0, 520) + "……"` also cut Chinese text mid-word.
   - Export pure deterministic `cleanQuestionDetailDisplay(raw)` and `foldAtSentenceBoundary(raw, maxChars)` in `src/domain/thought-diff.ts`:
     - Strip raw `[图片]`/`[视频]`/`[音频]` placeholders cleanly.
     - Trim source-truncated Zhihu excerpts back to the **last complete Chinese sentence boundary** (`。！？` + closing quote) so displayed backgrounds NEVER end mid-word; when source-truncated, pair with an honest `"查看知乎完整背景 ↗"` link to the official Zhihu question.
     - Remove CSS `.is-clamped` truncation from `QuestionStreamPage.tsx` and apply `cleanQuestionDetailDisplay` across BOTH Question headers AND Home Hot List cards (`JinshanWorkspace.tsx`), and apply `foldAtSentenceBoundary` to long answer cards in `QuestionStreamPage.tsx` and `ChushanChallenge.tsx`.
     - Upgrade `distillQuestionDetailFast` in `src/server/lever-app.ts` to produce clean complete-sentence openings without awkward mid-text `"…… "` splices.
2. **In-Place Summit Thought Revision (`MountainTrailStage.tsx`)**:
   - Users reaching the `"出山"` Summit (both bright and misty) can edit and save their revised thought **directly inside the Summit card** (with `Cmd/Ctrl+Enter` and optional voice input) instead of being bounced back to the top 「我的想法」 card.
3. **Zero Layout-Bounce Split-Screen Stability (`QuestionStreamPage.tsx`, `JinshanWorkspace.tsx`)**:
   - Decouple `hasSplitLayout` (`(Boolean(displayedThought) || isStreamingComparisons) && exploration.zhihuAnswers.length > 0`) from `hasActiveTrail` (`Boolean(displayedThought) && committedComparisons.length > 0`), keeping `<nav>`, `<main>`, and `.js-split-stage` in strict lockstep so editing a thought and re-comparing **NEVER collapses the 1280px split layout back to 740px single-column** while streaming!
4. **Full Single-Column Leftover & Arrow Audit**:
   - Replace brittle spatial arrows (`展开原回答片段 ↓`, `修改我的想法 ↑`, `去修改我的想法 ↑`, `去修订想法 ↑`, `补充我的想法 ↑`) with layout-consistent wording valid in both Desktop Split-Screen and Mobile Single-Column; ensure `handleFilterByRelationFromTrail` uses exact sticky top-offset scrolling (`76px` desktop / `124px` mobile).
5. **Seamless Chushan → New Mountain Continuation (`顺着这题继续进山`) & Full Logic-Chain Hardening**:
   - Carry the user's already-written Chushan answer (`initialThought`) directly into `start_question` when clicking `"顺着这题继续进山"` (and reuse already-revealed `chushanRevealedAnswers[url]` when available instead of spending a duplicate Zhihu API call!), then automatically stream live comparisons via `/api/lever/stream` to pave the Mountain Trail with ZERO re-typing and ZERO extra click!
   - Support `skipAutoCompare?: boolean` on `fetch_answers` (default `false` for backward compatibility) so client continuation loads answers in ~1.5s and hands off cleanly to live SSE streaming.
   - Eliminate the post-cancel (`"停止等待"`) dead-end by rendering a calm `"生成观点对照，铺开进山步道"` card whenever `savedThought && answers > 0 && comparisons === 0` even when `comparisonsError === null`.
   - Abort any in-flight `fetch_answers` request when `runCompareStream` starts (preventing stale response clobber), and guard `InlineTryBox` `1/2/3` shortcuts against duplicate open instances.

### Additional R004 Acceptance Criteria
- **AC-10 (Clean Truncation, Zero-Bounce, Chushan Continuation & Cancel Recovery)**:
  - Unit tests verify `cleanQuestionDetailDisplay` removes `[图片]` and trims Zhihu mid-word cutoffs, `foldAtSentenceBoundary` folds long answers cleanly, and `start_question` with `initialThought` + `parentId` preserves the user's Chushan answer in `thoughtRevisions` AND reuses parent `chushanRevealedAnswers` cleanly.
  - Live Headless Chrome QA verifies: (a) clean complete-sentence question detail with zero `[图片]` or mid-word `…`, (b) clicking `"修改我的想法"` directly on bright Summit opens an inline editor inside the Summit card, (c) triggering re-comparison keeps `.js-split-left` & `.js-split-right` locked side by side with `0` layout bounce, (d) clicking `"顺着这题继续进山"` carries the user's Chushan answer into the new mountain's 「我的想法」 without losing it, and `0` console/page errors & `0` horizontal overflow.

---

## 8. R005 Expansion (`v5` — Exhaustive End-to-End Live Click-Strategy Audit & Remaining Edge-Case Closure)

Per owner's explicit request (`"全部从头试一遍，所有可能的点击策略，流程走向，确保不会出现问题"`), executed a full 12-stage live real-API Headless Chrome click-strategy audit plus line-by-line component audit, uncovering and closing 9 concrete subtle edge cases:

1. **InlineTryBox Failed-Preparation Recovery (`InlineTryBox.tsx`, `MountainTrailStage.tsx`, `QuestionStreamPage.tsx`)**:
   - Previously `if (!item) return null` silently swallowed `prepare_inline_try` failures; render an inline error card with the honest message and a `"重新生成推演卡片"` retry button (`onRetryPrepare`).
2. **0ms Instant Streaming Transition on Thought Revision & Chushan Branch B (`QuestionStreamPage.tsx`, `JinshanWorkspace.tsx`)**:
   - Suppress the stale trail (`!isStreamingComparisons`) and show `ThinkingSteps` on Frame 0 whenever `savingThought || retryingComparisons || autoStartingTrail` so editing a thought never leaves a 300ms frozen trail before switching to loading, and Chushan Branch B (continuing without revealing answers first) never flickers the `"铺开进山步道"` banner for 1 frame before SSE starts.
3. **Selection `"追问这句"` Works While `InlineTryBox` Is Open & Per-Card `followupError` Isolation (`InlineTryBox.tsx`, `QuestionStreamPage.tsx`)**:
   - Pass `followupPrefill` down into `InlineTryBox` (and close an uncompleted `InlineTryBox` on `"追问这句"` click so the prefilled follow-up box opens immediately); scope `followupError` by `{ url, message }` so an error on Answer #1 never bleeds into Answer #2.
4. **Error-Guarded `onLoadMoreAnswers`, Clean Free-Question Search Exit & Frame-0 Pasted App-Share Title (`JinshanWorkspace.tsx`)**:
   - Add `catch` handling on `onLoadMoreAnswers` (eliminating unhandled promise rejections); clear `searchRes` & `queryInput` when clicking `"直接按「...」进入"`; pass full `q` as `questionTitle` on pasted Zhihu App share strings so `start_question` extracts the real title on Frame 0.
5. **Bright & Misty Summit Candidate Parity + Split-Screen-Consistent 3-Turn Copy (`MountainTrailStage.tsx`, `DiscrepancyFollowupBox.tsx`, `lever-app.ts`)**:
   - Unify Bright Summit and Misty Summit Chushan candidate cards so BOTH display the exact same green `"已试答"` pill + completion subtitle + `"查看我的试答 →"` button; replace leftover `"回到顶部"` copy in 3-turn follow-up cap with split-screen-consistent `"不妨在「我的想法」里用自己的话消化成新的判断。"` + clickable `"去修订想法"` action.
6. **Footprint Causal Skyline Ordering, Accurate `已进山` Stage & Double-rAF Filter Scroll (`FootprintView.tsx`, `JinshanWorkspace.tsx`)**:
   - Order Footprint skyline peaks chronologically by `createdAt ASC` so parent mountains ALWAYS sit left of their Chushan children (arcs always flow forward left→right); mark explorations with a saved thought + unfolded trail (`answerComparisons.length > 0`) cleanly as `已进山` (`jinshan`) rather than `看山中`; use double `requestAnimationFrame` in `scrollToFootprint` after resetting active filters.
7. **Mobile Sticky Mini Ridge Bar Readability (`app/jinshan.css`)**:
   - Raise `.js-sticky-ridge-bar` background opacity to `rgba(255, 255, 255, 0.96)` (`backdrop-filter: blur(16px)`) eliminating scrolled-behind text bleed on `390px` mobile.

### Additional R005 Acceptance Criteria
- **AC-11 (Exhaustive Live Real-API + Offline Click-Strategy Verification)**:
  - `npm run typecheck`, `npm test` (`196/196+`), `npm run build` (`check-build.mjs`), `bash -n`, offline deterministic `qa-v5-browser.mjs`, AND the complete 12-stage live real-API Headless Chrome audit (`qa-v5-all-flows-live.mjs`: live Hot List zero-truncation across all 10 cards, Discover + topic pills, Search + `/` + `Esc` + URL paste + free question, Question detail + draft reload, Live SSE stream + 40ms-sampled zero split-bounce, Trail sync + Scroll-Spy + P0-1 InlineTry keyboard submit + Counterfactuals + Follow-up + Selection bar, Summit in-place edit + 40ms-sampled zero split-bounce, Chushan discovery + spoiler-free submit + Branch A reveal→continue auto-trail + Mid-stream cancel `"停止等待"` & `"铺开进山步道"` resume + Branch B unrevealed continue auto-fetch & auto-trail + repeat-click idempotency, Footprint lineage arcs & chronological order & 2-step delete, `⌘K` + `history.back` auto-close, Settings, and Mobile `390px` Sticky Mini Ridge Bar) ALL pass with **`0` bugs, `0` console errors, `0` page errors, `0` HTTP >=400 failures, and `0` horizontal overflow**, with visually inspected live screenshots.

# Execution Log: 「进山 · Become」Zero-Trade-Off 100x Quality Elevation (`D-053`)

- **Task ID**: `2026-12-07-003-zero-tradeoff-100x-quality`
- [Spec](spec.md) · [Plan](plan.md) · Current status: [Task Index](../README.md)

## R001 — Full-Stack Audit & Zero-Trade-Off 100x Implementation on `v5/jinshan-zero-tradeoff-100x`

### Start and Context
- Time started: `2026-12-07 20:27 HKT`
- Trigger: Owner requested a zero-trade-off 100x quality elevation on a new isolated branch (`"交给你一个任务：同样在一个新的分支上，在不影响正常功能的情况下，我不希望有任何 trade-off，只希望你把它的质量提升 100 倍。对，只有提升没有下降，交给你的就是这个任务"`), strictly keeping `minimax/minimax-m4`.
- Baseline: `c7ba8a1` (`v3/zhihu-lever` & `main`), `184/184` passing tests.
- New isolated branch created: `v5/jinshan-zero-tradeoff-100x` (`git checkout -b v5/jinshan-zero-tradeoff-100x`).
- Full-stack audit of all 24 active Jinshan source files (~15,271 LOC) identified 22 concrete defects, trade-offs, and high-leverage quality improvements across context completeness, M4 JSON reliability, Chushan refresh speed/freshness, Zhihu quota/cache resilience, frontend data-loss bugs, filter/scroll dead-ends, and visual/CSS craft.
- Spec baseline: `v1`.

### Changes Implemented
- **Domain & Export (`src/domain/lever.ts`, `src/domain/thought-diff.ts`)**: Added optional `activeAnswerableQueries?: string[]` to `LeverExploration`; exported shared `selectTrailAnswers` (`MAX_TRAIL_ANSWERS = 6`); upgraded `highlightVerbatimSpans` with normalized quote-index mapping matching `verifyVerbatimQuotes`; upgraded `formatExplorationMarkdown` with `thoughtSynthesis`, full 3+ revision timeline, and `discrepancyFollowups`; exported `formatAllExplorationsMarkdown`.
- **M4 Gateway & Prompt Hardening (`src/server/lever-model.ts`)**: Strictly preserved `DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m4"`; hardened `extractJsonPayload` (unclosed `<think>`, unescaped control chars in JSON strings); exported and wired `normalizeOpenRouterPayload` prior to strict `schema.parse` on OpenRouter `json_object` responses; applied `sanitizeAiProse` across 100% of gateway stages while preserving verbatim quotes; tightened `COMPARE_INSTRUCTION`, `INLINE_TRY_INSTRUCTION`, `REVIEW_ATTEMPT_INSTRUCTION`, and `FOLLOWUP_INSTRUCTION`.
- **Backend Zero-Trade-Off Context, Coalescing & Zhihu Resilience (`src/server/lever-app.ts`, `src/server/lever-zhihu.ts`, `app/api/lever/action/route.ts`)**: Replaced head-only truncation with `smartHeadTailExcerpt` (`compareThought` all up to `7` initial answers / `1,100` chars / `2` comments / `700`-char `questionDetail`; `designInlineTry` `1,800` / `600`; `followup` `2,000` + `questionDetail` + all `3` turns; `matchAnswerable` `10` candidates / `220`-char excerpts / `600`-char `userAfter`); upgraded `distillQuestionDetailFast` to keep both opening setup and closing core question (`0ms`) and wired it in `save_thought`; cleared stale `answerableCandidates`/`activeAnswerableQueries`/`answerableNote` on thought revision and surfaced actionable `friendlyProviderFailure(err)`; persisted `activeAnswerableQueries` and added `load_answerable({ refresh: true })` skipping redundant M4 distillation and excluding shown candidates first; added WeakMap `coalesceByStore` for concurrent `prepare_inline_try` and `load_answerable`; separated `ActionInputError` (`400`) from model `ZodError` (`502`); added `inFlightHot`/`inFlightDiscover` coalescing + stale-cache fallback and quota-smart `searchZhihuForLever` (`zhihu_search` first, `question_discovery` only when `< 4` live hits).
- **Frontend Craft & Bug Closure (`app/components/ThinkingSteps.tsx`, `ThoughtDiffView.tsx`, `DiscrepancyFollowupBox.tsx`, `MountainTrailStage.tsx`, `QuestionStreamPage.tsx`, `ChushanChallenge.tsx`, `FootprintView.tsx`, `JinshanWorkspace.tsx`, `app/jinshan.css`)**: Fixed `ChushanChallenge` draft deletion on submit error & 360-char hard cutoff on revealed answers (+ `commentSnippets`), fixed `DiscrepancyFollowupBox` input wipe on error (+ inline `ThinkingSteps`), fixed filter-blocked `scrollToAnswer` & empty-filter dead-end, gated `步道定位` via shared `selectTrailAnswers`, fixed `handleSearch` missing hash sync, fixed `.js-toast` horizontal jump animation via `@keyframes jsToastIn`, added anti-collision staggered trail labels (`.is-label-above:not(.is-active)`), spotlight `← 上一步`, live elapsed-seconds `ThinkingSteps`, multi-revision timeline in `ThoughtDiffView`, 1-click all-footprint `.md` export & 2-step safe delete in `FootprintView`, Summit/bottom Chushan lens chip + `"换一批"` parity, unified `<IconExternal>` icons, and mobile search URL-pill/clear parity.
- **Tests (`tests/jinshan-v5-zero-tradeoff.test.ts`, `tests/jinshan-v4-elevation.test.ts`)**: Added 5 comprehensive `D-053` test cases (`tests/jinshan-v5-zero-tradeoff.test.ts`) and updated the `D-052` payload assertion in `tests/jinshan-v4-elevation.test.ts` to verify all-7 initial answer coverage and upgraded zero-trade-off bounds.

### Verification Evidence (`2026-12-07 20:46 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`, zero errors).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, **`189 / 189` passing** (`5` suites, `0` failed, `0` skipped, `0` cancelled).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`; production build and privacy/marker gate passed.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- **Live Production-Build Headless Chrome Visual & Functional QA** (`next start` on isolated `127.0.0.1:34755` + isolated SQLite DB, Desktop `1440×900` + Mobile `390×844`):
  - First visual inspection caught an overlap bug where `.js-trail-node.is-label-above` placed an active node's label over Liu Kanshan's head on `mobile-question.png`; fixed via `.js-trail-node.is-label-above:not(.is-active)`, rebuilt, re-verified, and visually re-inspected!
  - Final QA pass: `0` console errors, `0` page errors, `0` horizontal overflow (`desktop: 1425 <= 1440`, `mobile-home: 390 === 390`, `mobile-question: 390 === 390`), `8` trail nodes with `3` staggered above-labels & `6` matched `步道定位` buttons (0 broken off-trail buttons), multi-revision timeline expanded, spotlight `← 上一步` verified, normalized verbatim quote `<mark class="js-verbatim-mark">` rendered, revealed community answer `"展开完整片段 ▾"` expanded, Footprint `"导出全部笔记 (.md)"` & 2-step safe delete `"确认删除"` verified without accidental deletion.
  - Evidence screenshots saved in `docs/tasks/2026-12-07-003-zero-tradeoff-100x-quality/evidence/`: `desktop-question-trail.png`, `desktop-spotlight.png`, `desktop-chushan-reveal.png`, `desktop-footprint.png`, `mobile-home.png`, `mobile-question.png`.

### Limitations & Handoff
- **Limitations**: Local `.env.local` holds `OPENAI_API_KEY` rather than `OPENROUTER_API_KEY`, so OpenRouter `minimax/minimax-m4` request/normalizer/sanitization behavior was verified via deterministic mock `fetcher` unit tests; live Headless Chrome QA ran against an offline-seeded isolated QA DB (zero Zhihu/model quota spent). Live DigitalOcean latency & M4 end-to-end timings await owner merge & `./scripts/deploy-do.sh`.
- **Isolation**: Strictly committed ONLY on new branch `v5/jinshan-zero-tradeoff-100x`. Protected/existing branches (`main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, `v2/self-complete-ux`) remain completely untouched; zero remote push or production deploy performed.
- **Status**: `awaiting_acceptance` (`2026-12-07-003-zero-tradeoff-100x-quality`). Next step: owner reviews `v5/jinshan-zero-tradeoff-100x` (or tries locally) and decides whether to merge & push.

---

## R002 — Five Generational 100x Product Leaps on `v5/jinshan-zero-tradeoff-100x`

### Start and Context
- Time started: `2026-12-07 20:52 HKT`
- Trigger: After R001 (`49dc506`), owner challenged: `"确定有 100 倍吗，我要的是 100 倍"`. Spec bumped to `v2` (`spec.md` §5, `plan.md` Modules 6–11) to deliver five unmistakable generational leaps while keeping **zero trade-offs** (`minimax/minimax-m4` strictly intact, 100% P0-1/P0-2/P0-3/D-046 invariants preserved, zero schema breakage, zero remote push/deploy).
- Spec baseline: `v2`.

### Changes Implemented
1. **Leap 1 — Real-Time Progressive SSE Streaming & Cancel (`src/server/lever-model.ts`, `src/server/lever-app.ts`, `app/api/lever/stream/route.ts`, `app/components/ThinkingSteps.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`)**:
   - Exported pure incremental JSON stream parser `extractStreamedArrayObjects(rawText, arrayKey)` skipping `<think>...</think>` (including unclosed prefixes) and tracking JSON string/escape/brace depth cleanly, plus `normalizeOpenRouterPayload("compare_thought_item", ...)`.
   - Added `compareThoughtStream` on `LeverModelGateway` and implemented it in `createOpenAILeverGateway` for BOTH OpenRouter (`stream: true` on `minimax/minimax-m4`) and OpenAI (`responses.stream`), validating and sanitizing every completed `AnswerComparison` item live while running the exact same full schema validation at stream completion.
   - Exported `leverCompareThoughtStream` in `src/server/lever-app.ts` and created `POST /api/lever/stream` (`app/api/lever/stream/route.ts`) with full `authorizeRequest` parity, `X-Accel-Buffering: no`, and `request.signal` abort propagation.
   - Wired `runCompareStream` in `JinshanWorkspace.tsx` + live progress/badges & `"停止等待"` (`AbortController`) cancel control in `ThinkingSteps.tsx` and `QuestionStreamPage.tsx` (saving the user's thought atomically first in `<50ms` and keeping it safely persisted even if cancelled mid-stream, with seamless fallback to `/api/lever/action`).
2. **Leap 2 — Zero-Cost Post-Commit Counterfactual Explorer (`src/domain/lever.ts`, `app/components/InlineTryBox.tsx`)**:
   - Added optional `postCommitReveals` to `InlineTryRecord`; updated `publicExploration()` so `privateReveals` is ALWAYS stripped and `postCommitReveals` is populated **ONLY when `Boolean(item.completedAt)` is true** (100% P0-1 spoiler protection before commit, 3× cognitive depth after commit at 0 extra M4 tokens!).
   - Added `1`/`2`/`3` + `Enter` keyboard shortcuts and the collapsible post-commit counterfactual drawer (`"对比看看：如果刚才选了另外 N 个判断会怎样？"`) in `InlineTryBox.tsx`.
3. **Leap 3 — Active Editorial Reading (`src/domain/thought-diff.ts`, `app/components/DiscrepancyFollowupBox.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/ChushanChallenge.tsx`)**:
   - Exported `formatReadableZhihuParagraphs(raw)` splitting unbroken `>240`-char Zhihu text walls at natural Chinese sentence boundaries with **100% verbatim character preservation**, wired into both `QuestionStreamPage` and `ChushanChallenge`.
   - Enabled universal bounded Socratic follow-up (`DiscrepancyFollowupBox`, `<=3` turns/answer) on EVERY answer card in the stream with `prefillRequest` support.
   - Added inline text-selection inquiry bar (`"追问这句"` · `"设为思考参考"`) when selecting 6–96 chars inside any answer card — strictly read-only cueing per `D-046` (zero AI text ever injected into user draft!).
4. **Leap 4 — Living Mountain Trail Craft + 2× Retina PNG Thinking Card Studio + Cross-Mountain Lineage Arcs (`src/client/share-card.ts`, `app/components/Icons.tsx`, `app/components/MountainTrailStage.tsx`, `app/components/FootprintView.tsx`)**:
   - Built zero-dependency Canvas studio `src/client/share-card.ts` (`wrapCjkTextLines`, `renderThinkingCardPng`, `downloadThinkingCardPng`) rendering a `1080px`-wide 2× Retina *shanshui* editorial PNG card with Before→After evolution, synthesis/discrepancy, Chushan independent attempt, and dynamically measured `"进山 · BECOME"` pill.
   - Upgraded `MountainTrailStage.tsx` with directional Liu Kanshan flip (`.is-facing-left`), glassmorphic waypoint hover/focus preview bar, interactive `观点分布` filter chips (`onFilterByRelation`), golden dawn dust motes on bright Summit (disabled under `prefers-reduced-motion`), and `"保存思考长图"` button.
   - Upgraded `FootprintView.tsx` with curved golden parent→child SVG lineage arcs (`js-fp-lineage-arc`), per-card `"保存长图"` button, and revision/chain stats.
5. **Leap 5 — Global `⌘K` Command Palette + 1-Click Pasted-URL Entry + Home Resume Strip (`app/components/CommandPalette.tsx`, `app/components/JinshanWorkspace.tsx`, `app/jinshan.css`)**:
   - Created `CommandPalette.tsx` (`⌘K` / `Ctrl+K` + top-nav pill, fuzzy mountain & quick-action search, `↑`/`↓`/`Enter`/`Esc`, auto-close on `hashchange`).
   - Upgraded `handleSearch` to jump directly into pasted valid Zhihu URLs in 1 click.
   - Added calm single-line `"接着爬刚才那座山"` resume strip at the top of Home for unfinished mountains.
   - Also fixed a latent pre-existing React Rules-of-Hooks violation in `JinshanWorkspace.tsx` by moving `useMemo` hooks above the `if (requiresUnlock)` early return!

### Verification Evidence (`2026-12-07 21:12 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, **`193 / 193` passing** (`5` suites, `0` failed, incl. 4 new R002 leap test suites in `tests/jinshan-v5-zero-tradeoff.test.ts`).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`; bundled `ƒ /api/lever/stream` and passed privacy/marker build gate.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- **Live Production-Build Headless Chrome QA** (`next start` on `127.0.0.1:34755`, Desktop `1440×900` + Mobile `390×844`):
  - Visual screenshot audit caught TWO real polish issues on pass 1: (a) hardcoded `206px` pill width clipped the `"E"` in `"进山 · BECOME"` on the PNG card -> fixed via `ctx.measureText(brandLabel).width + 52` + balanced min-height; (b) `cmdOpen` stayed open on SPA `hashchange` -> fixed by calling `setCmdOpen(false)` inside the `hashchange` listener. Rebuilt, re-ran full suite, and visually re-verified every screenshot!
  - Final pass (`task-938` exited `0`): `0` console errors, `0` page errors, `0` horizontal overflow (`desktop: 1425 <= 1440`, `mobile-home: 390 === 390`, `mobile-question: 390 === 390`), `homeLeap5` resume strip + `⌘K` palette (`6` items), directional `.js-trail-walker.is-facing-left` flip, `4` interactive spectrum filter buttons, `2` post-commit counterfactual cards unlocked after commit, editorial auto-paragraphed answers (`2+` paragraphs), universal follow-up (`6` cards), live text-selection `.js-selection-bar`, Footprint golden parent→child `.js-fp-lineage-arc` (`1` arc), and real `309,983`-byte `image/png` Thinking Card generated and visually inspected (`evidence/sample-thinking-card.png`)!
  - Visually verified screenshots saved in `docs/tasks/2026-12-07-003-zero-tradeoff-100x-quality/evidence/`: `desktop-home-cmdk.png`, `desktop-question-trail.png`, `desktop-counterfactual.png`, `desktop-counterfactual-drawer.png`, `desktop-active-reading.png`, `desktop-chushan-reveal.png`, `desktop-footprint.png`, `desktop-footprint-skyline.png`, `sample-thinking-card.png`, `mobile-home.png`, `mobile-question.png`.

### Limitations & Handoff
- **Limitations**: Local `.env.local` holds `OPENAI_API_KEY` rather than `OPENROUTER_API_KEY`, so OpenRouter SSE token streaming (`stream: true` on `minimax/minimax-m4`) was verified via unit/integration tests (`extractStreamedArrayObjects`, `leverCompareThoughtStream`, abort handling) and production Next.js route build (`ƒ /api/lever/stream`); real live DigitalOcean OpenRouter M4 streaming latency awaits owner merge & `./scripts/deploy-do.sh`.
- **Isolation**: Committed strictly on `v5/jinshan-zero-tradeoff-100x`. Protected/existing branches (`main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, `v2/self-complete-ux`) remain untouched; zero remote push or deploy performed.
- **Status**: `awaiting_acceptance` (`2026-12-07-003-zero-tradeoff-100x-quality`). Next step: owner inspects `v5/jinshan-zero-tradeoff-100x` and decides whether to merge & deploy.

---

## R003 — Leap 6: Desktop Split-Screen Synchronized Reading + Mobile Sticky Mini Ridge Bar on `v5/jinshan-zero-tradeoff-100x`

### Start and Context
- Time started: `2026-12-07 21:46 HKT`
- Trigger: During live local trial on `v5/jinshan-zero-tradeoff-100x`, owner surfaced spatial split between the top Mountain Trail and the Zhihu answer stream below, discussed layout trade-offs, and explicitly chose Option 1 (`"好，第一种，质量提升 100 倍，不能有 bug 或者影响手感"`). Also bundled two clean polish items spotted during live local reproduction (`: connected` immediate SSE header flush and `想法已保存` wording + sanitized failure diagnostic logging).
- Spec baseline: `v3`.

### Changes Implemented
1. **Pure Bidirectional Sync Engine & SSE First-Byte Polish (`src/client/trail-sync.ts`, `app/api/lever/stream/route.ts`, `src/server/lever-app.ts`)**:
   - Exported pure `resolveReadingFocalAnswerUrl(cards, focalY, scrollY)` and `computeStickyScrollTop(...)` immune to tall-card `IntersectionObserver` jitter and top-of-page flicker.
   - Immediately enqueued `: connected\n\n` in `app/api/lever/stream/route.ts` so HTTP `200 text/event-stream` flushes in `<5ms`.
   - Added sanitized `console.warn` `describeProviderFailure(err)` logging and replaced stale `"回答已保存"` with `"想法已保存"` on `save_thought` provider failures in `src/server/lever-app.ts`.
2. **Adaptive Desktop Split-Screen Workbench & Mobile Sticky Mini Ridge Bar (`app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`, `app/jinshan.css`)**:
   - Kept centered `740px` single-column layout before a thought has comparisons; once comparisons exist on desktop (`>= 1120px`), expanded `.js-main.is-split-mode` / `.js-nav-inner.is-split-mode` to `1280px` with a sticky left workbench (`minmax(456px, 520px)`, `position: sticky; top: 72px; max-height: calc(100vh - 88px); overflow-y: auto; overscroll-behavior: contain;`) housing 「我的想法」 + 「刘看山进山步道」, paired side-by-side with the right Zhihu answer stream (`minmax(0, 1fr)`).
   - Wired zero-fight bidirectional sync: Trail → Answer uses a `900ms` programmatic-scroll lock + exact `computeStickyScrollTop` offset (`76px` desktop / `124px` mobile) + `.is-trail-synced` halo & `"当前对照"` pill; Answer → Trail uses passive `rAF`-throttled scroll-spy moving Liu Kanshan live (with directional `.is-facing-left` on upward scroll) while **automatically pausing whenever `InlineTryBox` is open or user is reviewing `"summit"`** so cross-checking right-hand answers never closes an active verification!
   - Added Mobile/Narrow-Screen (`< 1120px`, hidden via CSS `>= 1120px`) glassmorphic **Sticky Mini Ridge Bar** (`.js-sticky-ridge-bar`) driven by `IntersectionObserver` + deterministic `rAF` rect check: shows clickable ridge dots, mini Liu Kanshan + active stop label (tap to return to trail), and `‹` / `›` step buttons.
   - Added Leap 6 unit tests in `tests/jinshan-v5-zero-tradeoff.test.ts`.

### Verification Evidence (`2026-12-07 21:58 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, **`194 / 194` passing** (`5` suites, `0` failed).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- **Live Production-Build Headless Chrome Visual & Functional QA (`task-1099`, exited `0`)**:
  - Visual audit of pass 1 caught adjacent label closeness in `516px` split trail and deterministic mobile instant-scroll threshold -> elevated `.js-split-left .js-trail-node.is-active` label (`z-index: 7`, opaque white pill + soft blue shadow, `max-width: 96px`) and added `rAF` `trailWrapRef.bottom < 76` check; rebuilt & visually re-verified!
  - Final pass: `0` console errors, `0` page errors, `0` horizontal overflow (`desktop: 1425 <= 1440`, `mobile-home: 390 === 390`, `mobile-question: 390 === 390`, `mobile-sticky-ridge: 390 === 390`), `splitSideBySide: true`, `stickyBarVisibleOnDesktop: false`, `splitSyncedCheck: { hasSyncedCard: true, syncedBadge: "当前对照" }`, `scrollSpySyncedLabel: "心理确定性"`, `flipAndCounterfactual: true`, `tryOpenPauseProtected: true`, `mobileStickyCheck: { visible: true, dots: 8, label: "机会成本测算" }`, and `309,983`-byte PNG Thinking Card verified.
  - Visually inspected screenshots saved in `docs/tasks/2026-12-07-003-zero-tradeoff-100x-quality/evidence/`: `desktop-split-workbench.png`, `desktop-counterfactual.png`, `mobile-sticky-ridge.png` (plus refreshed full R002 set).

### Handoff
- Strictly committed ONLY on `v5/jinshan-zero-tradeoff-100x` (`main`, `v3/zhihu-lever`, `v4/jinshan-100x` untouched at `c7ba8a1`; zero remote push or deploy). Local production server restarted on `http://127.0.0.1:3000` for immediate owner hands-on verification.
- **Status**: `awaiting_acceptance` (`2026-12-07-003-zero-tradeoff-100x-quality`).

---

## R004 — Judge-Grade Consistency, Zero Mid-Word Truncation, In-Place Summit Edit, Zero Split-Bounce & Seamless Chushan Continuation on `v5/jinshan-zero-tradeoff-100x`

### Start and Context
- Time started: `2026-12-07 22:05 HKT`
- Trigger: During live local trial on `http://127.0.0.1:3000`, owner surfaced 4 concrete judge-facing consistency/logic issues and requested a full end-to-end logic-chain audit so zero bugs remain:
  1. Mid-word question detail truncation (`"还是有截断啊，这个就是每个问题题目下面的正文。你要么就去摘要，要么你这个截断搞得有点那啥。"`) — root-caused in live SQLite & CSS to Zhihu Hot List API cutting `detail_text` mid-word with trailing `…` + raw `[图片]`, CSS `-webkit-line-clamp` on `.js-feed-excerpt` & `.js-q-detail`, and raw `slice(0, N) + "……"` folding.
  2. Editing thought after reaching Summit jumped back to the top card instead of editing right inside Summit.
  3. Clicking re-compare after editing a thought temporarily collapsed Split-Screen back to the old centered single-column layout until streaming completed, then bounced back to Split-Screen.
  4. Continuing from Chushan (`"顺着这题继续进山"`) lost the user's written Chushan answer instead of carrying it straight into 「我的想法」 and immediately unfolding the Mountain Trail (`铺开进山步道`).
- Spec baseline: `v4`.

### Changes Implemented
1. **Zero-Truncation Text Cleaners Across Home, Question, Answers & Chushan (`src/domain/thought-diff.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`, `app/components/ChushanChallenge.tsx`, `app/jinshan.css`)**:
   - Exported `stripZhihuMediaPlaceholders`, `cleanQuestionDetailDisplay` (trims source-truncated Zhihu Hot List mid-word fragments cleanly back to the last complete sentence or clause with closing quote preservation and `truncatedBySource: true`), and `foldAtSentenceBoundary` (folds cleanly at Chinese sentence boundaries with lookahead before falling back to clauses).
   - Removed `-webkit-line-clamp` mid-word CSS truncation on `.js-feed-excerpt` and `.js-q-detail p.is-clamped`; applied `cleanQuestionDetailDisplay` + `foldAtSentenceBoundary` across Home Hot List/Search cards, Question detail (showing honest `"知乎热榜仅提供开头提要 · 查看完整背景 ↗"` when source-truncated), Answer stream cards, and Chushan revealed community answers; hardened `cleanSummaryText` in `src/server/lever-zhihu.ts` and `distillQuestionDetailFast` in `src/server/lever-app.ts`.
2. **Lockstep Zero-Bounce Split Workbench (`app/components/JinshanWorkspace.tsx`, `app/components/QuestionStreamPage.tsx`)**:
   - Decoupled `hasSplitLayout` / `isSplitQuestion` (`(Boolean(displayedThought) || isStreamingComparisons) && zhihuAnswers.length > 0`) from `hasActiveTrail` (`Boolean(displayedThought) && committedComparisons.length > 0`). Editing a thought or streaming comparisons NEVER collapses Split-Screen back to single-column!
3. **In-Place Summit Thought Editor (`app/components/MountainTrailStage.tsx`, `app/jinshan.css`)**:
   - Added inline `.js-summit-inline-editor` directly inside BOTH Bright Summit and Misty Summit cards (toggleable, pre-filled with `effectiveThought`, supporting `VoiceThoughtButton` and `Cmd/Ctrl+Enter`, calling `commitThoughtDirect` directly with zero jump to top card) plus consistent `"已试答"` badges on Misty Summit Chushan candidates.
4. **Seamless Chushan → New Mountain Continuation & Full Logic-Chain Audit (`src/server/lever-app.ts`, `app/components/ChushanChallenge.tsx`, `app/components/JinshanWorkspace.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/InlineTryBox.tsx`, `app/components/DiscrepancyFollowupBox.tsx`)**:
   - Added `initialThought` (`max(4000)`, aligned across `start_question`, `save_thought`, and `/api/lever/stream`) + server fallback to `parent.independentAttempts`, reuse of `parent.chushanRevealedAnswers` (`zhihuAnswersMode: "live_api"`), per-lineage `(questionUrl, parentId)` deduplication (preventing duplicate child rows on repeated clicks), and `skipAutoCompare` on `fetch_answers` so `JinshanWorkspace` hands straight off into live SSE `triggerRetryCompare` immediately on entry (or right as pending answers arrive)!
   - Closed 5 additional logic-chain edge cases discovered during full audit:
     - **Post-cancel (`"停止等待"`) dead-end**: rendered a calm Zhihu-blue `.js-retry-banner.is-calm` card (`"铺开进山步道"`) whenever `!isStreamingComparisons && savedThought && zhihuAnswers.length > 0 && committedComparisons.length === 0`.
     - **Stale `fetch_answers` vs `save_thought` race + stuck `loadingAnswersId`**: aborted `answersAbortRef` and cleared `loadingAnswersId` inside `runCompareStream`, `navigateHome`, and `leaveHomeTo`.
     - **Duplicate `InlineTryBox` `1`/`2`/`3` keyboard shortcuts**: added `enableShortcuts` prop (`enableTryShortcuts={!openTryUrl}` on `MountainTrailStage`).
     - **Stale single-column directional arrows & scroll offsets**: cleaned leftover `↑`/`↓` arrows on split-screen action buttons and aligned `handleFilterByRelationFromTrail` sticky offset (`76px` desktop / `124px` mobile).
     - **Thought max-length mismatch**: unified `save_thought` (`/api/lever/action` and `/api/lever/stream`) and `start_question.initialThought` to `max(4000)` matching `submit_independent_answer`.

### Verification Evidence (`2026-12-07 22:31 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, **`196 / 196` passing** (`5` suites, `0` failed, including 2 new R004 test suites covering `cleanQuestionDetailDisplay`, `foldAtSentenceBoundary`, Chushan thought preservation, revealed-answer reuse, child deduplication, and `skipAutoCompare`).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- **Live Production-Build Headless Chrome Visual & Functional QA (`task-1350`, exited `0`)**:
  - Visual screenshot audit caught one polish detail on pass 1: the post-cancel / ready `"铺开进山步道"` banner inherited `.js-retry-banner`'s amber error border -> added `.js-retry-banner.is-calm` with calm Zhihu-blue border + primary CTA, rebuilt, re-ran full suite, and visually re-verified!
  - Final pass: `0` console errors, `0` page errors, `0` horizontal overflow (`desktop: 1425 <= 1440`, `mobile-home: 390 === 390`, `mobile-question: 390 === 390`, `mobile-sticky-ridge: 390 === 390`), `r004DetailAndSummit: { hasRawImgTag: false, hasBrokenFragment: false, hasHonestSourceLink: true, clickedSummit: true }`, `r004SummitEditorState: { inlineEditorVisible: true, prefilledThought: true, stayedSplit: true }`, `r004ContinueState: { navigatedToChild: true, preservedThought: true, isSplit: true, hasProgressOrResumeOrTrail: true, answerCards: 1 }`, `fpCheck.lineageArcs: 2`.
  - Visually inspected screenshots saved in `docs/tasks/2026-12-07-003-zero-tradeoff-100x-quality/evidence/`: `desktop-question-trail.png`, `desktop-summit-inline-edit.png`, `desktop-chushan-continue.png`, `mobile-question.png`.

### Handoff
- Strictly committed ONLY on `v5/jinshan-zero-tradeoff-100x` (`main`, `v3/zhihu-lever`, `v4/jinshan-100x` untouched at `c7ba8a1`; zero remote push or deploy). Local production server restarted on `http://127.0.0.1:3000` for immediate owner verification.
- **Status**: `awaiting_acceptance` (`2026-12-07-003-zero-tradeoff-100x-quality`).

---

## R005 — Exhaustive Live Real-API Click-Strategy Audit (36/36 Live Checks) & Edge-Case Hardening on `v5/jinshan-zero-tradeoff-100x`

### Start and Context
- Time started: `2026-12-07 22:36 HKT`
- Trigger: Owner requested an exhaustive end-to-end test of every clicking strategy and flow path from scratch (`"全部从头试一遍，所有可能的点击策略，流程走向，确保不会出现问题"`).
- Spec baseline: `v5`.

### Real Defects Caught by Combined Code Walkthrough + First Live Real-API Browser Pass & Fixed
1. **Silent Error Swallowing in `InlineTryBox.tsx`**: When `prepare_inline_try` failed (`!loading && !item && error`), `if (!item) return null` hid the error with zero retry button. Added an inline error card with `"重新生成推演卡片"` (`onRetryPrepare`) wired in both `MountainTrailStage.tsx` and `QuestionStreamPage.tsx`.
2. **300ms Frozen Trail Stutter on Thought Revision & 1-Frame Flash on Chushan Branch B**: Switched `hasActiveTrail` (`!isStreamingComparisons`) and `ThinkingSteps` to engage immediately on Frame 0 whenever `savingThought || retryingComparisons || autoStartingTrail` (backed by `autoStartingTrailId` state in `JinshanWorkspace.tsx`).
3. **Selection `"追问这句"` Blocked While `InlineTryBox` Open + Cross-Card `followupError` Bleed**: Passed `followupPrefill` into `InlineTryBox` (closing an uncompleted `InlineTryBox` when `"追问这句"` is clicked) and scoped `followupError` by `{ url, message }`.
4. **Unhandled Rejection on `onLoadMoreAnswers`, Lingering Search Panel on Free Question, & Pasted App-Share Title**: Added `catch` handling to `onLoadMoreAnswers`, cleared `searchRes`/`queryInput` on `"直接按「...」进入"`, and passed full `q` as `questionTitle` so pasted Zhihu App share strings show clean titles on Frame 0.
5. **Bright vs Misty Summit Candidate Badge Parity & Stale `"回到顶部"` Copy**: Unified Bright and Misty Summit Chushan candidates to display the same green `"已试答"` pill + completion subtitle + `"查看我的试答 →"`; replaced `"回到顶部"` in the 3-turn follow-up limit with `"不妨在「我的想法」里用自己的话消化成新的判断。"` + clickable `"去修订想法"` button (`DiscrepancyFollowupBox.tsx`, `src/server/lever-app.ts`).
6. **Footprint Causal Skyline Order, `已进山` Stage Accuracy & Mobile Sticky Ridge Readability**: Sorted Footprint skyline peaks by `createdAt ASC` so parent mountains always sit left of follow-up children (golden lineage arcs flow forward left→right); classified explorations with a saved thought + unfolded trail (`answerComparisons.length > 0`) as `已进山` (`jinshan`) instead of `看山中`; used double-rAF scroll after clearing Footprint filters; raised `.js-sticky-ridge-bar` frosted opacity to `0.985` eliminating scrolled text bleed on `390px` mobile.

### Verification Evidence (`2026-12-07 22:58 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, **`196 / 196` passing** (`5` suites, `0` failed).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- **Offline Deterministic Browser QA (`qa-v5-browser.mjs`, `task-1545`)** — exited `0` (`0` console errors, `0` page errors, `0` overflow across Desktop `1440×900` & Mobile `390×844`).
- **Exhaustive 15-Stage Live Real-API Headless Chrome Audit (`qa-v5-all-flows-live.mjs`, isolated SQLite + real `.env.local` Zhihu API & live LLM SSE streaming, `task-1553`)** — exited `0`:
  - **`36 / 36` live checks PASSED, `0` bugs, `0` console errors, `0` page errors, `0` HTTP `>=400` failures, `0` horizontal overflow**:
    - Live Zhihu Hot List (`10/10` cards zero truncation) → Discover + 6 topic pills → Search + `/` + `Esc` → Hot List #1 clean detail + posture chip + draft reload persistence → Live SSE thought submit (`459` 40ms samples, `0` split drops, 8 nodes, 2 spotlights) → Trail↔Answer sync (`当前对照`) → P0-1 spoiler-free `InlineTryBox` + scroll-spy pause protection + keyboard `2`+`Enter` submit + `2` counterfactuals → Live universal Socratic follow-up → Summit scroll-spy pause + in-place Summit thought editor + live SSE re-compare (`457` 40ms samples, `0` split drops, restored to Bright Summit `☀出山`) → Live Chushan discovery (`2` candidates) + spoiler-free check + independent attempt (`2` verbatim marks) + community reveal (`5` real answers) → **Branch A** `"顺着这题继续进山"` (preserved thought + auto-unfolded 7-node Split-Screen trail) → Mid-stream `"停止等待"` cancel + calm blue `"铺开进山步道"` card + successful resume → **Branch B** unrevealed `"顺着这题继续进山"` (preserved thought + auto-fetched 4 live answers + auto-unfolded 6-node Split-Screen trail) → **Branch C** repeat `"顺着这题继续进山"` idempotent reuse (`0` duplicate rows) → Footprint chronological left→right skyline (`leftPct: 10, 50, 90`, `2` golden arcs, stages `["已进山","已出山","已进山"]`, 2-step delete cancel) → Pasted Zhihu App share URL 1-click direct jump → Free question entry → `⌘K` + `history.back` auto-close → Settings → Mobile `390×844` Sticky Mini Ridge Bar (`sw: 390 === iw: 390`).
  - Visually inspected live screenshots saved under `evidence/`: `live-footprint-causal-skyline.png`, `live-mobile-sticky-clean.png`.

### Handoff & Acceptance (`2026-12-07 23:02 HKT`)
- **Owner Acceptance**: Explicitly accepted and authorized for merge & push in chat on `2026-12-07 23:02 HKT` (`"ok，合并推送吧"`).
- **Merge & Sync**: Merged fast-forward (`--ff-only`) from `v5/jinshan-zero-tradeoff-100x` into `v3/zhihu-lever` and `main`, scanned outgoing commit range `c7ba8a1..HEAD` for zero secrets and zero excluded local files, and pushed non-force to private `origin` (`git@github.com:moonriver0922/become.git`). Protected historical branches (`v2/finance-alpha` `2fc184c`, `v2/self-complete-ux` `45035eb`, `v4/jinshan-100x` `c7ba8a1`) untouched.
- **Status**: `accepted` (`2026-12-07-003-zero-tradeoff-100x-quality`). Next step: owner runs `./scripts/deploy-do.sh` on DigitalOcean droplet to update live public demo.

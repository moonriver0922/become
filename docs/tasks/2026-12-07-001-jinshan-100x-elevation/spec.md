# Spec: 「进山 · Become」v4 100x Quality Elevation (`v4/jinshan-100x`)

- **Task ID**: `2026-12-07-001-jinshan-100x-elevation`
- **Spec Version**: `v1`
- **Created**: `2026-12-07 00:13 HKT`
- **Branch**: `v4/jinshan-100x` (isolated from `main` / `v3/zhihu-lever` at `71de6ca`)
- **Authorization**: Explicit owner instruction on `2026-12-07 00:09 HKT` — elevate project quality substantially on a new isolated branch overnight without affecting currently submitted/committed branches or production deployment.

## 1. Purpose & Problem Statement

The frozen `v3/zhihu-lever` baseline (`71de6ca`) successfully connects the core `看山 → 进山 → 出山 → 我的足迹` loop, yet several product, UX, performance, and engineering gaps hold it back from an extraordinary, category-defining experience:

1. **Navigation & State Fragility**: Pure in-memory `useState` routing loses the active question/challenge/footprint on browser reload and breaks Back/Forward navigation.
2. **Perceived Latency & Quota Inefficiency**: Opening spotlight micro-practices stalls behind cold LLM generation; `discoverAnswerablePool` burns 3× `question_discovery` calls (100/day cap) per Chushan click instead of preferring `zhihu_search` (5,000/day); `fetch_answers` `loadMore` checks `modelConfig(env).configured` instead of `hasLeverModelConfigured(env)`, disabling OpenRouter auto-comparison on paginated loads; `fetch_answers` omits `questionDetail` when comparing.
3. **Depth of Cognitive Interaction**:
   - Users cannot ask a quick Socratic follow-up question when a spotlight discrepancy sparks curiosity.
   - Thought revisions (`最初的想法 → 修订后的想法`) display raw paragraphs side-by-side without showing exact word/clause-level cognitive deltas.
   - After submitting a spoiler-free Chushan independent answer, users cannot reveal how real Zhihu authors answered that new question or seamlessly chain into that question as their next mountain.
   - Rich official Zhihu author metadata (`AuthorBadgeText`, `CommentCount`, `EditTime`) and zero-cost `GET /api/v1/quota` telemetry are discarded or unused.
4. **Visual & Interaction Craft**:
   - `app/layout.tsx` title omits `"次"` from `"看山无数次，不如亲自进山一次"`.
   - `InlineTryBox` lacks `thoughtVersion`-scoped keying and `MountainTrailStage` inconsistently filters `inlineTries` by `thoughtVersion`.
   - `知乎发现` requires blind `"换一批"` clicking without direct topic pills; Home feed does not mark already-explored mountains; Answer stream has no perspective filter chips; Footprint lacks stage filtering, hover peak previews, anti-collision labels, and Markdown export.

## 2. Scope & Non-Negotiable Guardrails

### In Scope (on `v4/jinshan-100x` ONLY)
1. **Workstream 1 — Reliability, Bug Closure & Quota Intelligence**:
   - Fix OpenRouter `loadMore` auto-compare, `questionDetail` forwarding in `fetch_answers`, `知乎问题 #` title resolution in `save_thought`, and `thoughtVersion`-keyed `InlineTryBox` / `MountainTrailStage` sync.
   - Optimize `discoverAnswerablePool` to prefer high-quota `zhihu_search` (5,000/day) before `question_discovery` (100/day).
   - Preserve official Zhihu `AuthorBadgeText`, `CommentCount`, `EditTime`, and `AuthorityLevel` on `ZhihuAnswerSnippet`.
   - Support official zero-cost `GET /api/v1/quota` in `http-runner.ts` and Settings dashboard, plus explicit Zhihu `Code: 30001` quota/rate-limit diagnostics.
   - Harden `extractJsonPayload` and deterministic AI-ese punctuation hygiene (zero `!`/`！` in AI copy, never altering user prose, zero automatic LLM retries).
2. **Workstream 2 — Cognitive Depth & Payoff**:
   - Bounded Socratic follow-up (`ask_discrepancy_followup`, <= 3 turns per answer, read-only, zero ghostwriting, zero evidence inflation).
   - Pure deterministic Chinese word/clause diff (`src/domain/thought-diff.ts`) for `最初的想法 → 修订后的想法` and exact verbatim quote span highlighting inside user answers.
   - Post-submission Chushan community reveal (`reveal_chushan_answers`, strictly blocked server-side before an independent attempt exists!) + editable user-owned polish-and-copy drawer (leaving frozen original attempt untouched) + 1-click chained continuation (`parentId`).
3. **Workstream 3 — Interactive & Visual Craft**:
   - Hash-based routing (`#/` | `#/q/<id>` | `#/c/<id>/<url>` | `#/footprint` | `#/settings`) with full Back/Forward and reload survival, plus keyboard shortcuts (`/`, `Esc`, `←`/`→`, `Cmd/Ctrl+Enter`) and subtle toast feedback.
   - Crisp inline SVG icon set (`app/components/Icons.tsx`), exact tagline alignment (`layout.tsx`), Home `知乎发现` topic pills, explored-stage badges on feed cards, smart URL paste detection, random-mountain entry, and optional voice transcription button (shown only when `OPENAI_API_KEY` enables `/api/transcribe`).
   - Synchronized dual-track Mountain Trail ↔ Answer Stream, silent spotlight pre-warming on waypoint visit, cognitive landscape spectrum bar, answer stream perspective filters, and enhanced *shanshui* SVG atmosphere (drifting mist, beacon pulses, animated path, `prefers-reduced-motion` compliance).
4. **Workstream 4 — Personal Mountain Archive**:
   - Anti-collision staggered mountain range (up to 12 peaks) with interactive hover/tap preview cards, stage/keyword filters, thought-diff cards, linked chain badges, and 1-click Markdown reflection export.
5. **Workstream 5 — End-to-End Verification**:
   - Preserve all `175` baseline tests + add comprehensive `v4` automated test suite, `typecheck`, `build` + `check-build.mjs`, live real-API walkthrough, and Desktop (`1440×900`) + Mobile (`390×844`) Headless Chrome visual inspection with iterative polish.

### Out of Scope / Hard Boundaries
- NEVER touch, merge into, or push `main`, `v3/zhihu-lever`, `v2/self-complete-ux`, or `v2/finance-alpha`.
- NEVER push to GitHub or alter DigitalOcean production deployment without separate authorization.
- NEVER stage or commit existing untracked `* 2.*` sync conflict files or alter the S3 product plan files.
- NEVER introduce AI ghostwriting, auto-posting to Zhihu, forced multi-form homework, or fabricated telemetry/evidence.

## 3. Acceptance Criteria

- **AC-1 (Zero Regression & Branch Isolation)**: `main` and `v3/zhihu-lever` stay at `71de6ca`; all `175` existing tests + new `v4` tests pass; `npm run typecheck` and `npm run build` (including privacy gate `scripts/check-build.mjs`) pass with `0` errors.
- **AC-2 (Bug & Quota Closure)**: Unit tests prove OpenRouter `loadMore` auto-compare, `questionDetail` forwarding, `zhihu_search`-first Chushan recall, `GET /api/v1/quota`, `Code: 30001` rate-limit clarity, and `thoughtVersion` consistency.
- **AC-3 (Honest Cognitive Features)**:
  - `ask_discrepancy_followup` caps at 3 turns per answer, never modifies `thoughtRevisions` or `activeInsight`, and stays grounded in supplied excerpts.
  - `reveal_chushan_answers` FAILS CLOSED with a clear error before an independent attempt is submitted for that target question, and returns real community answers ONLY after submission.
  - `thought-diff.ts` highlights exact added/retained Chinese tokens deterministically without altering original user strings.
- **AC-4 (Routing, Dual-Track Craft & Visual QA)**: Live Headless Chrome verification on both `1440×900` desktop and `390×844` mobile confirms `0` console errors, `0` horizontal overflow, working hash-route reload survival, interactive Mountain Trail + spotlight pre-warm + follow-up + Chushan reveal + Footprint range/export, and visually audited crisp *shanshui* blue-white aesthetics.

## 4. Five-Discipline Impact

- **Product**: Deepens cognitive value (discrepancy follow-up, visual thought evolution, post-submission community comparison, infinite mountain chains) while strictly preserving the lightweight, anti-ghostwriting active-reading identity.
- **Design**: Elevates visual craft (crisp SVG icons, atmospheric *shanshui* motion, zero-overlap mountain range, perspective filters, hash routing, keyboard UX, non-blocking stepped loading states) without increasing clutter.
- **Engineering**: Closes 6 real concurrency/quota/provider bugs, adds additive backward-compatible SQLite JSON fields, adds official `/api/v1/quota` & rich author fields, and preserves zero-retry & privacy invariants.
- **Testing**: Retains 175 baseline tests, adds dedicated v4 domain/server/UI-logic tests, and runs live server + Headless Chrome visual & functional QA across desktop and mobile.
- **Maintenance**: Zero schema migration required; backward compatible with all existing `.data/become.sqlite` records; preserves Docker/Caddy/OpenRouter/pure-HTTPS deployment compatibility.

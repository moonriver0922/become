# Task Spec: 「进山 · Become」Pre-Freeze Product Convergence — Unified Live Zhihu Feed, Mountain Footprint, Micro-Copy Subtraction & Honesty Fixes (`D-048`)

- Task ID: `2026-12-06-009-jinshan-freeze-polish-and-unified-feed`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner's direct hands-on feedback and explicit product instructions on `2026-12-06 20:53 HKT` (fix summit thought-edit refresh bug, update tagline to `"看山无数次，不如亲自进山一次。"`, strip unnecessary micro-text, reshape `我的足迹` into a unified mountain trajectory matching Home/Trail/Settings, eliminate hardcoded `经典问题` in favor of dynamic live non-hot-list Zhihu discovery with unified processing) + reviewer's 89/100 final pre-freeze honesty audit (`ecd8194`). Public deployment remains deferred until owner accepts this frozen release candidate; standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.

## 1. Purpose and background

This is the final feature-freeze convergence sprint before public deployment and S3 hackathon submission:
1. **Fix Summit Thought-Edit Stale Refresh Bug**:
   - Previously, editing `我的想法` from the Summit caused the Summit card below the SVG to keep displaying the old pre-edit text while `save_thought` ran, and index-based `stepIdx` could drift when `stops.length` changed.
   - Track the active waypoint by semantic `activeStopId` (`"start"` | answer URL | `"summit"`), pass `displayedThought` (0ms optimistic) and `savingThought` into `MountainTrailStage`, show immediate optimistic text in the Summit box, and display a crisp non-blocking refresh cue while comparisons regenerate.
2. **Eliminate Hardcoded `经典问题` → Unified Live `知乎发现` Feed (`zhihu-cli question recommend`)**:
   - Replace the hardcoded `经典问题` tab with a 100% live, dynamically refreshable **`知乎发现`** tab backed by official `zhihu-cli question recommend` (personalized account discovery on first load + rotating thematic live Zhihu discovery via a **`换一批`** button, plus **`刷新`** on `知乎热榜`).
   - Remove `starterHints` (`beforeHints`) special-casing from `QuestionStreamPage` so EVERY single question across the entire app runs through one strictly unified `看山 → 进山 → 出山` pipeline.
3. **Exact Brand Copy & Micro-Text Subtraction**:
   - Update homepage Liu Kanshan tagline to exact owner wording: **`看山无数次，不如亲自进山一次。`** (keeping strict single-line desktop rendering).
   - Aggressively remove unnecessary explanatory/tutorial micro-captions across Home, Question/Trail, Chushan Challenge, Footprint, and Settings.
4. **Cohesive Mountain-Trajectory `我的足迹` & Cross-Page Shanshui Consistency**:
   - Upgrade `FootprintView` with an interactive, Zhihu blue-white **Mountain-Trajectory SVG (`我的登山轨迹`)** plotting real explorations as peaks/waypoints along layered *shanshui* ridges (hollow blue = thought recorded, filled blue = spotlight verified, golden sunrise peak = Chushan independent attempt completed; clicking any waypoint jumps smoothly to its footprint card).
   - Echo a subtle matching *shanshui* blue-white header accent across Home sidebar, Footprint, and Settings for unmistakable brand cohesion.
5. **Close All Three Reviewer 89→90+ Honesty Items**:
   - **Settings Zhihu status**: distinguish `"live_verified"` (`知乎接口：已实时连接`, set only after a real live Zhihu API call succeeds) vs `"configured"` (`知乎接口：已配置`) vs `"unconfigured"` (`知乎接口：未配置`).
   - **Unknown pasted Zhihu URLs**: when neither `question answers` nor `search zhihu` returns content for an arbitrary pasted URL, label it honestly (`source: "unverified_link"`, `"已识别链接，尚未核验"`) instead of claiming verified `live_api`.
   - **Persistent `assistedByHint` exposure**: persist `openedHintUrls: string[]` on `LeverExploration` via a server action (`mark_hint_opened`) whenever the user expands `"展开推荐缘由"` on Chushan, and compute `assistedByHint = Boolean(act.assistedByHint || exp.openedHintUrls?.includes(canonicalTarget))` so exiting and re-entering can never reset hint exposure.
   - Keep Chushan invitation copy naturally invitational (no over-claiming certified mastery).

## 2. Scope

### In scope
- `src/domain/lever.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`
- `app/components/JinshanWorkspace.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/MountainTrailStage.tsx`, `app/components/ChushanChallenge.tsx`, `app/components/FootprintView.tsx`, `app/jinshan.css`
- `tests/jinshan-active-reading.test.ts`
- Live real OpenAI + `zhihu-cli` + Headless Chrome full-site verification & auto-push per `D-044`.

### Out of scope
- Public deployment (next step once owner accepts this frozen candidate).
- Adding new feature modules or altering protected branches (`main`, `v2/finance-alpha`, `v2/self-complete-ux`).

## 3. Observable acceptance criteria

1. **AC-1 (Summit Edit Immediate Sync)**: Editing `我的想法` while positioned on `出山` immediately updates the Summit card text at `0ms` with no stale pre-edit text, preserves the user's position on `"summit"` even if `stops.length` changes, and shows clear live refresh state until updated comparisons settle.
2. **AC-2 (Unified Live `知乎发现` & Zero Hardcoded `经典问题`)**: Home tabs are `知乎热榜` and `知乎发现` (live `zhihu-cli question recommend`); clicking `换一批` dynamically loads fresh real non-hot-list Zhihu questions; `starterHints` special-casing is removed; all questions follow one unified flow.
3. **AC-3 (Exact Tagline & Clean Micro-Text)**: Homepage Liu Kanshan tagline reads **`看山无数次，不如亲自进山一次。`** on one clean desktop line (`taglineHeight <= 26`); unnecessary explanatory micro-captions are trimmed across all views.
4. **AC-4 (Mountain-Trajectory `我的足迹` & Cohesive Visual Motif)**: `FootprintView` renders an interactive Zhihu blue-white mountain-silhouette trajectory SVG plotting actual user explorations (with clickable waypoints), visually unified with Home, Mountain Trail, and Settings.
5. **AC-5 (Reviewer Honesty Closure)**: Settings reports `已配置` before live verification and `已实时连接` only after a real Zhihu call succeeds; unverified pasted URLs show `已识别链接，尚未核验`; expanding Chushan recommendation hint persists `openedHintUrls` server-side across page exits/re-entries.
6. **AC-6 (Full Verification & Auto-Push)**: `npm run typecheck`, `npm test` (including new `D-048` tests), `npm run build` + privacy check, and live Headless Chrome verification across Home (`知乎热榜` + `知乎发现` + `换一批`), Summit thought-edit sync, Mountain Footprint, Settings, and `390px` mobile all pass with `0` console errors and `0` overflow; commit auto-pushed non-force to `origin/v3/zhihu-lever`.

## 4. Five-discipline assessment

- **Product**: Freezes scope while resolving the last real UX friction (summit edit lag, hardcoded starters, noisy micro-text) and reviewer honesty gaps to produce a true 90+ hackathon release candidate.
- **Design**: Unifies the entire product visually around the Zhihu blue-white *shanshui* mountain identity across Home, Trail, Mountain Footprint, Chushan, and Settings while stripping micro-text clutter.
- **Engineering**: Adds live `fetch_discover` (`question recommend`), semantic `activeStopId`, live Zhihu probe state tracking, honest unverified-link provenance, and SQLite-persisted `openedHintUrls` without breaking any legacy test or schema.
- **Testing**: Adds unit tests for live discover feed, unverified pasted links, live Zhihu connection state, and persistent `mark_hint_opened` + live Headless Chrome verification of the exact summit thought-edit bug fix.
- **Maintenance**: Zero secrets/excluded paths; backward-compatible SQLite storage; auto-pushed non-force per `D-044`.

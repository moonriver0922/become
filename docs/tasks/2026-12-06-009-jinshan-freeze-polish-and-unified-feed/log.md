# Execution Log: 「进山 · Become」Pre-Freeze Convergence (`D-048`)

- Task ID: `2026-12-06-009-jinshan-freeze-polish-and-unified-feed`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Unified Live `知乎发现`, Summit Edit Instant Sync, Mountain Footprint, Micro-Text Subtraction, Plain-Spoken Digests & Honesty Closure

### Start and context
- Time: `2026-12-06 20:57 HKT` – `2026-12-06 21:14 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner's direct hands-on product instructions (`2026-12-06 20:53 HKT` + `20:59 HKT` + `21:09 HKT`) + reviewer 89/100 final pre-freeze audit (`ecd8194`); standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`. Public deployment remains deferred until owner accepts this frozen release candidate.
- Spec baseline: `v1`
- Initial state: Branch `v3/zhihu-lever` clean at `ecd8194` (synced with `origin/v3/zhihu-lever`).

### Material changes
1. **Summit Thought-Edit Instant Sync & Semantic Waypoint Pinning**:
   - [app/components/MountainTrailStage.tsx](../../../app/components/MountainTrailStage.tsx) & [app/components/QuestionStreamPage.tsx](../../../app/components/QuestionStreamPage.tsx): replaced fragile numeric `stepIdx` state with semantic `activeStopId` (`"start"` | answer URL | `"summit"`) so revising thoughts on the Summit never drifts if `stops.length` changes; passed `displayedThought` (`0ms` optimistic) and `savingThought` into `MountainTrailStage` so the Summit box updates immediately with a crisp inline `"正在按新想法更新山路对照……"` pill until backend comparisons finish.
2. **Eliminated Hardcoded `经典问题` → Unified Live `知乎发现` (`zhihu-cli question recommend`)**:
   - [src/domain/lever.ts](../../../src/domain/lever.ts), [src/server/lever-zhihu.ts](../../../src/server/lever-zhihu.ts), [src/server/lever-app.ts](../../../src/server/lever-app.ts), [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx): implemented `fetchZhihuDiscoverList` + `fetch_discover` using official `zhihu-cli question recommend` (personalized account feed on initial load, rotating thematic live queries on **`↻ 换一批`** refresh, plus **`↻ 刷新`** on `知乎热榜`); removed hardcoded `经典问题` tab and `starterHints` (`beforeHints`) special-casing so 100% of questions flow through one identical unified pipeline.
3. **Exact Tagline, Plain-Spoken Digests, Richer Official Excerpts & Aggressive Micro-Text Subtraction**:
   - Updated homepage tagline to exact **`看山无数次，不如亲自进山一次。`** (widened container to `1080px` / sidebar to `352px` keeping strict single-line `20px` height on desktop).
   - Trimmed redundant explanatory/tutorial micro-captions across Home, Trail, Question stream, Chushan, Footprint, and Settings.
   - Maximized official Zhihu content retention (`cleanSummaryText` cap raised to `4000` chars, `search zhihu` `count` raised to API max `10`, UI `EXCERPT_FOLD_LEN` raised to `520` chars); replaced robotic `"知乎回答 1/2/3"` fallback with calm `"知乎答主"`.
   - Upgraded `LEVER_SYSTEM_POLICY` & `COMPARE_INSTRUCTION` in [src/server/lever-model.ts](../../../src/server/lever-model.ts) to enforce plain, conversational everyday Chinese (`讲人话`) on `answerDigest`, `line`, and `trailCue`.
   - Added direct clickable **`原问题 ↗`** / **`知乎原问题 ↗`** links on every Chushan recommended question row and on the Chushan writing page ([MountainTrailStage.tsx](../../../app/components/MountainTrailStage.tsx), [QuestionStreamPage.tsx](../../../app/components/QuestionStreamPage.tsx), [ChushanChallenge.tsx](../../../app/components/ChushanChallenge.tsx)).
4. **Cohesive Mountain-Trajectory `我的足迹` & Cross-Page Shanshui Identity**:
   - [app/components/FootprintView.tsx](../../../app/components/FootprintView.tsx) & [app/jinshan.css](../../../app/jinshan.css): built an interactive layered *shanshui* SVG Mountain Trajectory (`js-fp-mountain`) plotting chronological explorations along blue-white mountain ridges (`看山` hollow blue / `进山` solid blue / `出山` golden sunrise peak) with clickable waypoints scrolling smoothly to each card; echoed matching *shanshui* ridge silhouettes across Home sidebar and Settings header.
5. **Reviewer 89→90+ Honesty Closure**:
   - `getZhihuConnectionStatus(env)` tracks actual live API success (`live_verified` → `已实时连接` vs `configured` → `已配置` vs `unconfigured` → `未配置`).
   - Unknown pasted Zhihu URLs with empty API verification return `source: "unverified_link"` and `"已识别链接，尚未核验"`.
   - Added `openedHintUrls?: string[]` + `mark_hint_opened` action persisted in SQLite so opening Chushan recommendation hints can never be reset by exiting and re-entering.
   - Updated Chushan invitation copy to natural invitational tone.
6. **Tests**:
   - [tests/jinshan-active-reading.test.ts](../../../tests/jinshan-active-reading.test.ts): added `D-048` test verifying `fetch_discover` batch rotation, `zhihuStatus` (`configured` → `live_verified`), `unverified_link` vs `live_api` pasted URLs, and server-persisted `mark_hint_opened` enforcement (`170/170` total tests).

### Verification & Evidence

| Check | Command / Scope | Result |
| --- | --- | --- |
| TypeScript | `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` | **Pass** (`0` errors) |
| Unit & integration suite | `PATH="/opt/homebrew/bin:$PATH" npm test` | **Pass** (`170/170` passed, `0` failed, `0` skipped) |
| Production build & privacy gate | `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build` + `scripts/check-build.mjs`) | **Pass** (`1.21s`; zero private traces) |
| Live full-site Headless Chrome QA | Production `next start` + real OpenAI (`gpt-6.2-sol` / `medium`) + real `zhihu-cli` (`hot` + `question recommend` + `search` + `answers`) + isolated `/tmp/become-d048-freeze.sqlite` ([browser-report.json](evidence/browser-report.json)) | **Pass** (`0` console errors, `0` desktop & `390px` mobile overflow, all assertions & images pass) |

#### Live Screenshot Audit (`evidence/*`)
1. [01-home-unified-feeds-desktop.png](evidence/01-home-unified-feeds-desktop.png): `["知乎热榜", "知乎发现"]` + `↻ 刷新`, exact single-line `"看山无数次，不如亲自进山一次。"` (`20px`), *shanshui* sidebar ridge, zero noisy captions.
2. [02-discover-refresh-desktop.png](evidence/02-discover-refresh-desktop.png): live `知乎发现` refreshed via `↻ 换一批` from `知乎推荐` (10 items) → `生活与常识` (10 items).
3. [03-summit-edit-instant-sync-desktop.png](evidence/03-summit-edit-instant-sync-desktop.png): live `知乎发现` question (`理科学习到底该先大量刷题，还是先把原理想透？`) — verified `0ms` immediate Summit thought sync + pinned on Summit after settle (`已完成 1 处分歧推演，并修订了想法`), plain-spoken human digests, and generous unclipped answer body (`rq cen`, `129 赞同`).
4. [04-footprint-mountain-desktop.png](evidence/04-footprint-mountain-desktop.png): interactive *shanshui* Mountain Trajectory (`我的足迹`) plotting Liu Kanshan on the explored peak + 3 stat tiles + before→after diff card.
5. [05-settings-shanshui-desktop.png](evidence/05-settings-shanshui-desktop.png): cohesive *shanshui* header, live-verified `知乎接口：已实时连接`, quota bar `3 / 500`, clean layout.
6. [06-home-mobile-390.png](evidence/06-home-mobile-390.png): crisp `390×844` mobile layout, `0` overflow.

### Handoff & Next Steps
- Product scope is now converged and ready for feature freeze (`status: awaiting_acceptance` in [docs/tasks/README.md](../README.md)).
- Next steps once owner completes hands-on acceptance: (1) authorized public Demo deployment URL, (2) final S3 product plan (and optional demo video) before `2026-12-07 10:00 CST`.

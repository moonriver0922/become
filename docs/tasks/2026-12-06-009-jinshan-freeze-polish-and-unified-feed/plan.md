# Execution Plan: 「进山 · Become」Pre-Freeze Convergence (`D-048`)

- Task ID: `2026-12-06-009-jinshan-freeze-polish-and-unified-feed`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **Backend domain, live `zhihu-cli question recommend` discovery & honesty guards (`src/domain/lever.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`)**:
   - Add `zhihu_discover` to `LeverQuestionSource`, `openedHintUrls?: string[]` to `LeverExploration`, and `ZhihuDiscoverItem` / `ZhihuDiscoverResponse` types.
   - Implement `fetchZhihuDiscoverList` in `lever-zhihu.ts` calling official `zhihu-cli question recommend` (personalized account feed on batch 0; rotating real thematic queries on `refresh` batches `1..N`, deduplicated by canonical URL).
   - Track module-level live verification timestamp (`markZhihuLiveSuccess` / `getZhihuConnectionStatus(env)` -> `"live_verified" | "configured" | "unconfigured"`) whenever `hot`, `discover`, `search`, or `question answers` succeeds against live Zhihu API.
   - Update pasted-URL handling in `searchZhihuForLever`: only mark `source: "live_api"` when `fetchZhihuAnswerPage` or `fetchRichAnswersFromSearch` actually returned data for that question; otherwise mark `source: "unverified_link"` with `"已识别链接，尚未核验"`.
   - Add `fetch_discover` (with `batch?: number`, `refresh?: boolean`), `fetch_hot` (`refresh?: boolean`), and `mark_hint_opened` (`id`, `questionUrl`) actions to `lever-app.ts`; enforce persistent `openedHintUrls` inside `submit_independent_answer`; expose `zhihuStatus` in `LeverStatePayload`.
2. **Summit edit instant-sync fix (`app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`)**:
   - Pass `displayedThought` and `savingThought` into `MountainTrailStage`.
   - Switch `MountainTrailStage` waypoint selection from fragile index `stepIdx` to semantic `activeStopId` (`"start"` | answerUrl | `"summit"`) so revising thoughts on `"summit"` never jumps or drifts when `stops.length` changes.
   - Render `displayedThought` immediately inside the Summit card (`0ms` optimistic update) and display a clean inline updating pill when `savingThought` is active.
   - Remove `starterHints` special-casing from `QuestionStreamPage` and trim unnecessary micro-captions.
3. **Unified Home (`知乎热榜` + `知乎发现` + `换一批`), exact tagline & micro-text subtraction (`app/components/JinshanWorkspace.tsx`, `app/components/ChushanChallenge.tsx`)**:
   - Replace `经典问题` tab with `知乎发现` backed by live `fetch_discover` + crisp **`换一批`** button (and **`刷新`** on `知乎热榜`).
   - Update Liu Kanshan tagline to **`看山无数次，不如亲自进山一次。`** (strict single-line on desktop) and trim verbose helper micro-text across Home, Question, Trail, Chushan, Footprint, and Settings.
   - Wire `mark_hint_opened` from `ChushanChallenge` when the user expands recommendation hints; display honest `知乎接口：已实时连接` vs `知乎接口：已配置` vs `知乎接口：未配置` in Settings.
4. **Mountain-Trajectory `我的足迹` & cohesive visual motif (`app/components/FootprintView.tsx`, `app/jinshan.css`)**:
   - Add an interactive layered *shanshui* SVG Mountain Trajectory (`我的登山轨迹`) inside `FootprintView` mapping the user's real explorations along a blue-white mountain ridge (clickable waypoints scrolling to & highlighting each card) and echo subtle *shanshui* header polish in Settings and Home sidebar.
5. **Tests, live Headless Chrome QA & non-force push (`D-044`)**:
   - Add unit tests in `tests/jinshan-active-reading.test.ts` covering `fetch_discover`, `zhihuStatus` transition (`configured` → `live_verified`), `unverified_link` honesty, and persistent `mark_hint_opened` across reload.
   - Run `npm run typecheck && npm test && npm run build`.
   - Run live Headless Chrome verification (`scratch/d048-freeze-qa.mjs`) confirming: exact single-line `"看山无数次，不如亲自进山一次。"`, live `知乎热榜` + `知乎发现` + `换一批`, Summit thought-edit instant sync (`0ms` update + stays on Summit), Mountain-Trajectory `我的足迹`, Settings `已实时连接` + cohesive motif, and `390px` mobile — visually inspect all screenshots.
   - Update `log.md`, `docs/tasks/README.md`, scan outgoing diff, commit on `v3/zhihu-lever`, and push non-force per `D-044`.

# Execution Log: 「进山 · Become」Full Logic-Chain Bug Closure, Copy Calibration & Full-Site High-Craft UI (`D-047`)

- Task ID: `2026-12-06-008-jinshan-e2e-audit-and-full-site-craft`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Full Logic-Chain Audit Fixes, Copy Unification, Full-Site Blue-White Craft & End-to-End Chushan Verification

### Start and context
- Time: `2026-12-06 20:04 HKT` – `2026-12-06 20:36 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner approved `D-047` (`"好，开工"`) on `2026-12-06 20:03 HKT`; standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`. Public deployment remains explicitly deferred by owner.
- Spec baseline: `v1`
- Initial state: Branch `v3/zhihu-lever` clean at `2f07d15` (synced with `origin/v3/zhihu-lever`).

### Material changes
1. **Arbitrary / Mobile / App-Share Zhihu URL Pasting & Search Closure**:
   - [src/domain/general.ts](../../../src/domain/general.ts): upgraded `extractZhihuQuestionUrl` to normalize `https?://(www\.|m\.)?zhihu\.com/question/(\d+)` (including bare `zhihu.com/...`, `/answer/...`, and `?utm_...` tracking params) to canonical `https://www.zhihu.com/question/<id>`.
   - [src/server/lever-zhihu.ts](../../../src/server/lever-zhihu.ts): added `extractShareTitleFromQuery` and direct unknown-URL resolution in `searchZhihuForLever` (parallel `fetchZhihuAnswerPage` + QID `fetchRichAnswersFromSearch` instead of raw-URL keyword lookup), returning an immediately clickable `live_api` Zhihu card even for unseen pasted URLs.
   - [src/server/lever-app.ts](../../../src/server/lever-app.ts): raised `actionSchema` limits (`search_zhihu.query` and `start_question.questionUrl` to `800` chars; `questionTitle` to `500` chars) so long Zhihu App copy-share strings never hit Zod validation errors; stripped raw URLs from share titles in `start_question` and allowed `知乎问题 #<id>` placeholders to auto-upgrade from fetched live titles in `fetch_answers`.
   - [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx): suppressed redundant `"直接按..."` fallback button when a pasted Zhihu URL is already recognized; cleared top `queryInput` when closing or selecting a search result so pasted URLs never linger across subsequent views.
2. **In-Place Summit Chushan, Evidence Honesty & Logic-Chain Reliability**:
   - [src/server/lever-model.ts](../../../src/server/lever-model.ts): removed the silent clamp of `reasoning.effort` to `"low"` so saved `medium`/`high` Settings take real effect; added an explicit **evidence-gap honesty** rule to `INLINE_TRY_INSTRUCTION` (guiding learners to identify missing statistical benchmarks when excerpts cannot settle a debate); calibrated `CHUSHAN_INSIGHT_INSTRUCTION` to reject empty/non-committal filler (`"不知道/随便看看"`) while honoring concise engaged stances + verifications.
   - [app/components/MountainTrailStage.tsx](../../../app/components/MountainTrailStage.tsx) & [app/components/QuestionStreamPage.tsx](../../../app/components/QuestionStreamPage.tsx): rendered Chushan loading, matched real Zhihu candidates (`onOpenChallenge` direct launch), and honest `empty`/`insufficient`/`error` feedback **directly inside the Mountain Summit card** so clicking Chushan never hides results below 6 long answers.
   - [app/components/FootprintView.tsx](../../../app/components/FootprintView.tsx): added per-item `deletingId` lock and safe error surfacing on deletion failure.
   - [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx): cleared stale model-fetch error messages cleanly when retrying model list loading.
3. **Copy Calibration (Zero Exam Tone & Strictly Factual Summit Titles)**:
   - Replaced all `"经典好题"` strings across UI with `"经典问题"` (grep-verified zero remaining in `app/` and `src/`).
   - Renamed trail stream-handoff button to `"展开原回答片段 ↓"` to match official excerpt boundaries honestly.
   - Replaced interpretative summit headline with strictly factual action phrasing (`已完成 X 处分歧推演，并修订了想法` / `已完成 X 处分歧推演` / `已留下修订后的新判断`).
4. **Full-Site Cohesive Blue-White Visual Craft & Single-Line Sidebar Layout**:
   - [app/jinshan.css](../../../app/jinshan.css) & [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx): widened desktop container (`1068px`) and sidebar (`340px`), elevated the Liu Kanshan brand card (`js-kanshan-banner`) so `"看山无数，不如亲自进山一次。"` renders on **one clean line (`20px` height)** and all three `01/02/03` stage rows sit on single crisp lines without orphan wraps; added glassmorphic nav, subtle fine-pointer feed left-accent hover, and lighter mobile spacing.
   - [app/components/ChushanChallenge.tsx](../../../app/components/ChushanChallenge.tsx): added focused editorial writing sheet (`js-challenge-sheet`), live character counter, and `⌘/Ctrl + Enter` shortcut hint.
   - [app/components/FootprintView.tsx](../../../app/components/FootprintView.tsx): redesigned into a personal thinking timeline with 3 tabular stat tiles, vertical blue timeline rail, before→after thought comparison, and completed Chushan transfer badges.
   - [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx): upgraded Settings into a cohesive status dashboard with live `知乎接口：已实时连接` pill, daily quota meter (`X / 500`), and clear effort level descriptions.
5. **Regression Tests**:
   - [tests/jinshan-active-reading.test.ts](../../../tests/jinshan-active-reading.test.ts): added `D-047` test covering mobile `m.zhihu.com`, bare `zhihu.com`, `/answer/...`, and `>250`-char App copy-share URL extraction, `search_zhihu` direct recognition, and `start_question` clean title handling.

### Verification & Evidence

| Check | Command / Scope | Result |
| --- | --- | --- |
| TypeScript | `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` | **Pass** (`0` errors) |
| Unit & integration suite | `PATH="/opt/homebrew/bin:$PATH" npm test` | **Pass** (`169/169` passed, `0` failed, `0` skipped) |
| Production build & privacy gate | `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build` + `scripts/check-build.mjs`) | **Pass** (`1.24s`; zero private config/data traces) |
| Exam-copy grep check | `grep -rn "经典好题" app/ src/` | **Pass** (`0` matches) |
| Secret scan on outgoing diff | `git diff \| grep -iE "(sk-[a-zA-Z0-9]{16,}\|access_secret\|OPENAI_API_KEY=\|ZHIHU_.*SECRET)"` | **Pass** (`0` matches) |
| Live full-site Headless Chrome QA | Production `next start` + real OpenAI (`gpt-6.2-sol` / `medium`) + real `zhihu-cli` + isolated `/tmp/become-d047-fullsite.sqlite` ([browser-report.json](evidence/browser-report.json)) | **Pass** (`0` console errors, `0` desktop & `390px` mobile overflow, all images loaded) |

#### Live End-to-End Walkthrough Evidence (`browser-report.json` + Visual Screenshot Audit)
1. **Home & Single-Line Sidebar ([01-home-single-line-desktop.png](evidence/01-home-single-line-desktop.png))**:
   - Tabs verified as `["知乎热榜", "经典问题"]` (`hasOldCopyHaoti: false`).
   - Right sidebar Liu Kanshan tagline `"看山无数，不如亲自进山一次。"` verified single-line (`taglineHeight: 20`, `taglineSingleLine: true`); `01/02/03` rows each verified on one clean line after fixing two 1–2 char orphan wraps spotted in visual inspection.
   - Mobile Zhihu URL paste (`https://m.zhihu.com/question/1978057953316733169/answer/1978915504270878582?utm_medium=social`) directly resolved to `"手里有笔闲钱，选择提前还房贷还是用于投资更划算？"` (`已识别知乎问题链接`), and closing cleared the search bar cleanly.
2. **Real Hot List → Mountain Trail → In-Place Summit Chushan ([02-hotlist-summit-chushan-desktop.png](evidence/02-hotlist-summit-chushan-desktop.png))**:
   - Dynamically opened real-time Hot List #1: `美航逼华人女子从头等舱降舱给白人让座，事后仅额外补偿300美元旅行抵用金，这合理吗？当事人该如何维权？`
   - Verified `"展开原回答片段 ↓"` (`hasOldFullAnswerLabel: false`), completed 1 spotlight fork (`差价核算`), reached sunlit Summit (`summitHeading: "已完成 1 处分歧推演"`), and received an **in-place cross-domain real Zhihu candidate** right inside the summit card: `在美团上订了个酒店,到了发现被老板骗了,把房间规格从4人的海景房降成了标准的双人间,我们应该怎么维权?`
3. **Full Independent Chushan Attempt & Verbatim Feedback ([03-chushan-submitted-desktop.png](evidence/03-chushan-submitted-desktop.png))**:
   - Submitted an on-topic independent transfer answer without opening hints; received verdict badges `["已将刚才的理解独立运用到新问题", "独立试答"]` (`applied`, `assistedByHint: false`), headline `"你独立把降舱案例里的思路用到了酒店降房上。"`, `2` exact verbatim quotes, and balanced `站得住的地方` / `还可以再补一层` critique.
4. **Footprint Timeline ([04-footprint-timeline-desktop.png](evidence/04-footprint-timeline-desktop.png))**:
   - `3` tabular stat tiles (`1 份个人想法` · `1 次分歧推演` · `1 次出山试答`) + vertical blue timeline connecting the live `美航` exploration and its completed `美团酒店降房维权` independent transfer.
5. **Settings Dashboard ([05-settings-dashboard-desktop.png](evidence/05-settings-dashboard-desktop.png))**:
   - Live status pill `知乎接口：已实时连接`, daily quota bar `5 / 500`, `gpt-6.2-sol`, `medium · 深度与速度均衡`.
6. **Mobile `390×844` ([06-home-mobile-390.png](evidence/06-home-mobile-390.png))**:
   - `0` horizontal overflow, crisp responsive search & feed spacing, all images loaded.

### Deviations & Self-Corrections Caught During Run
- First live QA run surfaced a stale pasted URL lingering in the top search bar after closing search results -> fixed immediately in `JinshanWorkspace.tsx` (`setQueryInput("")` on close/open).
- Second live QA run surfaced an on-topic QA script bug (submitting thermal text onto the live `美航 → 美团酒店` question, which the AI reviewer honestly flagged!) and 1–2 char orphan wraps on sidebar `02/03` lines -> fixed both, rebuilt, re-verified `169/169` tests + build, and confirmed all 6 fresh screenshots cleanly.

### Handoff & Next Steps
- Status updated to `awaiting_acceptance` in [docs/tasks/README.md](../README.md).
- Pending owner acceptance: live trial of the `D-047` build (`npm start` at `http://127.0.0.1:3000`), followed by final pre-deadline S3 submission steps (public deployment URL once authorized + final S3 product plan).

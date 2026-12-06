# Execution Plan: 「进山 · Become」Full Logic-Chain Bug Closure, Copy Calibration & Full-Site High-Craft UI (`D-047`)

- Task ID: `2026-12-06-008-jinshan-e2e-audit-and-full-site-craft`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **URL & share-text parsing + unknown-URL resolution (`src/domain/general.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`)**:
   - Upgrade `extractZhihuQuestionUrl` to match `https?://(www\.|m\.)?zhihu\.com/question/(\d+)` and return canonical `https://www.zhihu.com/question/$2`.
   - Raise `actionSchema` `search_zhihu.query` max to `800` and `start_question.questionUrl` max to `800` so long Zhihu App copied share strings never fail validation.
   - In `searchZhihuForLever`, when `pastedUrl` is present (even for arbitrary unseen Zhihu questions!), extract any embedded title from the share text (e.g. `【...】` or text before `http`) AND probe `fetchZhihuAnswerPage` (`limit: 1`) + `fetchRichAnswersFromSearch` by QID in parallel to return a crisp, immediately clickable `live_api` Zhihu Question card.
2. **Model & Chushan calibration (`src/server/lever-model.ts`)**:
   - Respect configured `c.effort` cleanly in `runLeverStructured` (no silent clamp of `medium`/`high`).
   - Add the reviewer's evidence-gap rule to `INLINE_TRY_INSTRUCTION`: when Zhihu excerpts lack objective statistical facts to settle a debate, focus the micro-practice on identifying what missing evidence would settle the judgment instead of faking a settled verdict.
   - Calibrate `CHUSHAN_INSIGHT_INSTRUCTION`: reject empty/non-committal filler (`"不知道/随便看看"`) strictly, while permitting concise reasoned thoughts paired with user revisions or completed verifications (grounding `demonstratedInsight` strictly in the user's own perspective).
3. **In-place Summit Chushan + factual copy + Footprint & Settings self-consistency (`app/components/*`)**:
   - `MountainTrailStage.tsx`: render Chushan loading, matched candidates (with direct `不看答案，自己试答 →` buttons via `onOpenChallenge`), and honest `empty`/`insufficient`/`error` feedback directly inside the Summit card; update summit heading to strictly factual copy (`已完成 X 处分歧推演` / `已留下新的判断`); rename `"查看下方完整回答 ↓"` to `"展开原回答片段 ↓"`.
   - `QuestionStreamPage.tsx`: pass `onOpenChallenge` into `MountainTrailStage`; keep bottom Chushan section synchronized cleanly.
   - `JinshanWorkspace.tsx`: rename `"经典好题"` → `"经典问题"` everywhere; parse pasted URLs smoothly on direct entry too; upgrade Settings UI (live daily quota progress bar, Zhihu API status dot, clear effort descriptions, clear stale error on model load); widen right sidebar Liu Kanshan brand card with single-line tagline `"看山无数，不如亲自进山一次。"`.
   - `ChushanChallenge.tsx`: add focused editorial writing sheet feel, live character count + `⌘/Ctrl + Enter` hint, and crisp feedback polish.
   - `FootprintView.tsx`: upgrade to visual personal thought-evolution timeline (3 refined stat cards, timeline rail, before→after thought comparison toggle, per-item `deletingId` lock + error display).
4. **Full-site high-craft Zhihu blue-white CSS (`app/jinshan.css`)**:
   - Widen `.js-nav-inner` / `.js-main` to `1060px` and `.js-two-col` sidebar to `336px` so the Liu Kanshan tagline stays cleanly on ONE line (`white-space: nowrap` on desktop).
   - Polish Home (glass nav, refined Hot List Top-3 badges & left hover accent bar, atmospheric Liu Kanshan brand banner), Question/Trail (lighter mobile spacing, refined in-place summit Chushan cards), Chushan Challenge, Footprint Timeline, and Settings Quota/Status dashboard.
5. **Tests, live full-site Headless Chrome verification & auto-push (`D-044`)**:
   - Add unit tests in `tests/jinshan-active-reading.test.ts` for mobile/App-share Zhihu URL extraction, unknown pasted-URL resolution, and `effort` config honoring.
   - Run `npm run typecheck && npm test && npm run build`.
   - Run live Headless Chrome full-site QA (`scratch/d047-full-site-qa.mjs`) testing: Home (single-line Liu Kanshan tagline + live Hot List + `经典问题` tab), pasted arbitrary Zhihu URL search recognition, keyword search, a real Hot List question carried all the way through **in-place Summit Chushan → independent attempt submission**, Footprint timeline, Settings view, and `390px` mobile — visually inspect ALL screenshots!
   - Update `log.md`, `docs/tasks/README.md`, scan outgoing diff for secrets/excluded files, commit on `v3/zhihu-lever`, and push non-force per `D-044`.

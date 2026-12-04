# Radical Minimalist Subtraction & Real-World Phenomenon Authenticity Log

- Task ID: `2026-12-03-006-minimalist-subtraction-and-real-world-authenticity`
- [Spec](spec.md) · [Plan](plan.md)

## R001 — Radical UI subtraction, lived-in phenomena & closure of all 11 `b68a3ec` audit findings (`spec v1`)

- Started: 2026-12-03 23:22 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Initial state: branch `v2/self-complete-ux` at `b68a3ec` (`122/122` tests passing); audited all 12 `pack.json` nodes, `ConceptExplorer.tsx`, `instant-guides.ts`, `backup-transfers.ts`, `general.ts`, `workspace.tsx`, `Explore.tsx`, `Studio.tsx`, and `AssessmentResult.tsx` against owner direction and all 11 reviewer findings on `b68a3ec`.
- Material changes:
  - **Factual & structural integrity (`MS-01`)**:
    - `src/domains/finance/pack.json`: removed 4 mismatched Zhihu `hook` entries (`FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-EPS`, `FIN-FX-CARRY`) while preserving the 8 exact-match verified Zhihu threads and keeping all canonical sources/passages/hashes/node order byte-identical; rewrote all 12 `starterHook` headlines and scenarios into lived-in, spoiler-free scenes (specifically removing the `"96"` spoiler on `FIN-LEVERAGE`).
    - `app/components/ConceptExplorer.tsx` & `src/domains/finance/instant-guides.ts`: aligned `simulateInstallmentIrr` to PBOC/CFPB legal APR (`monthlyR * 12 = 10.9%` on `0.5%/mo × 12期`) plus transparent secondary `compoundEarPct` (`11.5%`), matching guide text to the exact decimal.
    - `src/domain/general.ts`, `src/server/learning-store.ts`, `src/domains/finance/backup-transfers.ts`: added deterministic `interleaveStanceOptions` on both live `transfer` and `fallback_transfer`, eliminated the 12× identical `"站不住："` index-0 stance pattern, and rewrote all 12 backup transfers into lived-in everyday/workplace/bank-counter conversations.
  - **Lived-in phenomena, personal-number carry-through & human draft (`MS-02`)**:
    - Scrubbed textbook stems (`某上市公司`, `在这组数据下，哪条结论成立`, `一位准备十年后退休的职场人`) and rewrote `FIN-PE` check 1 into a forward-looking uncertainty judgment instead of post-spoiler parroting.
    - Wired `onPersonalSummary` across all 6 personal calculators in `ConceptExplorer.tsx` into `Studio.tsx` Step 5, Stage 3, and `buildZhihuDraft`.
    - Rewrote `buildZhihuDraft` in `src/domain/general.ts` to actually address `questionTitle`, include `personalSummary` when present, and remove robotic report headings (`先补一个原帖讨论里容易省略的前提`, `核心判断`, `核验这个问题的关键维度`).
  - **Radical minimalist UI subtraction & trust bug fixes (`MS-03`)**:
    - `app/workspace.tsx` & `app/components/Explore.tsx`: stripped homepage `level-strip-compact`, `stage-filter-bar`, taxonomy eyebrow, duplicate `3 分钟评委导览` CTA, and card badge soup; moved `评委导览` to a quiet footer link; simplified Explore to headline + clean input + 4 clean lived-in cards (+ expandable remaining 8) + minimal Zhihu search.
    - `app/components/Studio.tsx` & `app/components/AssessmentResult.tsx` & `app/globals.css`: collapsed 7–9 stacked headers above the question into 1 clean heading + 4-step strip + 1 quiet `参考与原帖` drawer; stripped defensive small-text clutter (`提示：点击下方带虚线下划线…`, `编辑归纳`, `不计入新题检验`, `教材对照`, `换一套 AI…`, and the 3× repeated Stage-3 rule lecture -> crisp `提交` button); replaced artificial `85%` vs `92%` dial with honest `metCount / totalCount`; fixed `起点的直觉选择` vs `起点的初始直觉` label; collapsed Stage 4 extras into quiet drawers; moved `复制草稿` inside `SavedText` so editing and copying always copies live text.
- Deviations / fixes during run:
  - Caught 2 full-width exclamation marks in newly written `backup-transfers.ts` seeds and replaced with periods (`。`) before running tests.
  - Initial `tsc --noEmit` flagged `res.gap` instead of `res.dragGap` in `FeeDragExplorer`; fixed immediately.
- Verification evidence:
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm test` -> **123/123 passed** (`0` failures, `2.6s`, preserving all 106 original baseline tests untouched).
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run typecheck` -> `0` errors (`tsc --noEmit`).
  - `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run build` -> Next.js 16.4.6 production build + `node scripts/check-build.mjs` privacy check passed cleanly.
  - Zero paid OpenAI API calls spent; `.data/become.sqlite` and `.env.local` untouched.
- Completed: 2026-12-04 00:20 HKT (set to `awaiting_acceptance`; commit, privacy scan & auto-push per `D-031` follow below).

## R002 — Headless Chromium end-to-end visual walkthrough & defect/polish pass (`spec v2`, `MS-05`)

- Started: 2026-12-04 15:22 HKT · Executor: Antigravity (AI) · Spec baseline: `v2`
- Initial state: branch `v2/self-complete-ux` at `b1052b1` (`123/123` passing tests); built-in `browser` subagent failed with Electron `ISOLATED_WORLD_UNAVAILABLE`, so owner explicitly approved a local CLI Headless Chromium end-to-end walkthrough against an isolated temporary SQLite DB (`.data/qa-browser-d033/become.sqlite`, leaving `.data/become.sqlite` untouched). Visual inspection of 12 real rendered screenshots surfaced 4 functional/copy defects (`W-1`–`W-4`) and 6 visual/copy polish items (`P-1`–`P-6`); owner authorized direct fixes (`"好，先修补细节"`).
- Material changes (`MS-05`):
  - **W-1 (Duplicate stance in draft + non-passing draft caution)**: `src/domain/general.ts` (`buildZhihuDraft` strips redundant leading `stance` / `判断：<stance>` from `reasoning` before composing paragraphs); `app/components/Studio.tsx` passes non-duplicated `reasoning` into `buildZhihuDraft` and displays an inline caution in the draft drawer whenever `a.assessment.verdict !== "pass"`.
  - **W-2 (Remove legacy percentage score & mismatched draft label in Growth)**: `src/domain/learner-model.ts` adds `metCount` & `totalCount` to `CognitiveTrailEntry["verification"]`; `app/components/Growth.tsx` renders honest `metCount/totalCount 要点` instead of `score 分` and labels saved drafts `知乎草稿` only when linked to a Zhihu question (`回复草稿` otherwise).
  - **W-3 (Spatial wording accuracy)**: `src/domain/general.ts` updates `"对照下方红色差异项理清误区，再换一道新题重新检验。"` to `"对照上方红色差异项理清误区，再换一道新题重新检验。"` matching `.result-next-tip`'s actual layout below `.diff-grid`.
  - **W-4 (Rapid multi-check state durability)**: `app/components/Studio.tsx` switches `InstantStoryDeck.pickCheck` from stale-closure `{ ...answers, ... }` to functional `setAnswers((prev) => ({ ...prev, [checkId]: choice }))` (backed by atomic server merge in `learning-store.ts`).
  - **P-1..P-6 (Visual & copy polish)**:
    - `app/components/Explore.tsx` & `src/domains/finance/pack.json`: replaced asymmetrical `关联：` fallback subtitle on minimal cards with clean, spoiler-free `hookSubtitle` (preserving baseline `tests/finance-ui.test.ts` prerequisite preview fallback when `hookSubtitle` is omitted).
    - `app/components/ConceptExplorer.tsx`: aligned `AprVsIrrExplorer` header to `宣传费率 vs 真实年化 APR（IRR 口径）`.
    - `src/domains/finance/instant-guides.ts`: stripped 9 duplicated leading `判断准确。` prefixes inside Step-4 `feedbackA`/`feedbackB` fields and refined `FIN-APR-IRR` lens checkpoint 2 to `真实年化利率（APR/EAR）`.
    - `app/globals.css`: vertically stacked `.score-ratio-dial` (`flex-direction: column; padding-top: 0; gap: 4px`) so `met/total` sits cleanly above `要点`.
    - `src/domain/judge-sandbox.ts`: aligned Act-3 `JUDGE_LEV_GRADING_PRESETS` button labels to honest `要点` ratios (`0/3 要点`, `1/3 要点`, `3/3 要点`) and removed the stale `"净值只剩 96"` headline reference from `JUDGE_LEV_XRAY_SOURCES`.
  - **Tests**: added `MS-05` regression suite in `tests/self-complete-v2.test.ts`.
- Verification evidence:
  - `npm test` -> **124/124 passed** (`0` failures, `4.1s`, all 106 baseline tests intact).
  - `npm run typecheck` -> `0` errors (`tsc --noEmit`).
  - `npm run build` (`next build && node scripts/check-build.mjs`) -> production build & privacy scan passed cleanly.
  - **Post-fix Headless Chromium end-to-end walkthrough** (`1280×960 @2x`, isolated QA DB subsequently deleted): 10/10 steps passed with `consoleErrors: []`, `horizontalOverflow: false`, simultaneous single-tick Step-4 double-check click verified (`W-4`), live OpenAI `transfer` + `review_transfer` succeeded on first try (`22.8s`), `hasDuplicateOpeningLine: false` (`W-1`), `savedLiveEditMatches: true`, Growth verified (`1/5 要点` & `回复草稿`, `W-2`), JudgeTour Act-3 verified (`0/3 要点 · 前提有偏`), and all updated screenshots visually inspected via `read_file`. `.data/become.sqlite` and `.env.local` untouched.
- Completed: 2026-12-04 15:55 HKT (status stays `awaiting_acceptance`; privacy scan & non-force auto-sync to `origin/v2/self-complete-ux` per `D-031` follow immediately).

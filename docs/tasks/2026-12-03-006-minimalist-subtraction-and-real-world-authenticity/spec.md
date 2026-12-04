# Radical Minimalist Subtraction & Real-World Phenomenon Authenticity Spec (v2)

- Task ID: `2026-12-03-006-minimalist-subtraction-and-real-world-authenticity`
- Spec version: `v2` (updated 2026-12-04 15:25 UTC+8 after headless Chromium end-to-end visual walkthrough of `b1052b1`; owner authorized direct detail fixes: `"好，先修补细节"`).
- Authority: `D-033` (2026-12-03 23:18 UTC+8) + 2026-12-04 owner detail-fix authorization.
- Branch: `v2/self-complete-ux` (auto-synced non-force to private `origin` per `D-031`; never touching `main` or `v2/finance-alpha`).

## Purpose & Problem Statement

Even after unifying terminology (`b68a3ec`), real owner usage and line-by-line review exposed two interconnected structural flaws:
1. **Over-annotated "Report" UI ("AI 味太浓")**: Explore mixed learner entry, Lv.1–Lv.4 curriculum directory, and hackathon judge showcase; Studio stacked 7–9 banners/eyebrows/drawers above the question; Stage 3 preached grading rules three times in a row; Stage 4 stacked 5 report blocks with fake-precision `85%` vs `92%` dials and labeled preset A/B clicks as `"你的原话"`; editing a draft and clicking Copy copied stale text.
2. **Hollow / Misaligned Real-World Phenomena ("缺乏临场感和生活气息")**: 4 curated nodes (`FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-EPS`, `FIN-FX-CARRY`) attached mismatched Zhihu threads that asked a different question than the lesson taught; `FIN-LEVERAGE`'s headline spoiled `"净值只剩 96"` before asking the user; all 12 `backup-transfers.ts` stances put `"站不住：..."` at index `0`; `FIN-APR-IRR` showed `10.9%` in guide text vs `11.5%` in the simulator; `FIN-PE` spoiled the low-PE trap right before asking the check; custom personal calculator numbers vanished on the next step; and `buildZhihuDraft` ignored `questionTitle` and generated robotic report headings.

## Requirements & Observable Acceptance Criteria

- **MS-01 (Factual & Structural Integrity)**:
  - Remove mismatched Zhihu hooks from `FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-EPS`, and `FIN-FX-CARRY` in `pack.json` (preserving the 8 exact-match verified Zhihu hooks and ALL original canonical passage hashes & `nodes[0] = FIN-OWNERSHIP` / `core = [FIN-PROFIT, FIN-EPS, FIN-PE]`).
  - Remove headline spoilers across all 12 `pack.json` `starterHook` entries (specifically `FIN-LEVERAGE` no longer reveals `"96"` in the title).
  - Unify `FIN-APR-IRR` installment calculation across `ConceptExplorer.tsx` and `instant-guides.ts`: `simulateInstallmentIrr(0.5, 12, 12000)` returns `effectiveAprPct: 10.9` (PBOC/CFPB legal `monthlyIRR * 12`) and `compoundEarPct: 11.5` (`(1 + monthlyIRR)^12 - 1`), matching guide text to the decimal place.
  - Add deterministic `interleaveStanceOptions` (`src/domain/general.ts`) invoked on both live `transfer` and `fallback_transfer`, and rewrite `backup-transfers.ts` stances so the correct answer varies phrasing and never sits mechanically at index `0` or always starts with `"站不住："`.
- **MS-02 (Lived-In Phenomenon Authenticity & Personal-Number Continuity)**:
  - Rewrite `starterHook` scenes (`pack.json`), Step 1/3/4 lived-in scenes/checks (`instant-guides.ts`), and `backup-transfers.ts` to scrub textbook exam stems (`某上市公司`, `在这组数据下哪条成立`, `一位职场人`) and add concrete daily-life/trading/billing immediacy; rewrite `FIN-PE` check 1 so the learner judges under uncertainty before seeing hindsight.
  - Propagate user-entered personal calculator values from `ConceptExplorer` (`onPersonalSummary`) into `Studio` Stage 3 and `buildZhihuDraft`.
  - Rewrite `buildZhihuDraft` to directly address `questionTitle`, weave in `personalSummary` when present, and remove robotic headers (`先补一个原帖讨论里容易省略的前提`, `核心判断`, `核验这个问题的关键维度`).
- **MS-03 (Radical Minimalist UI Subtraction & Trust Bug Fixes)**:
  - **`workspace.tsx` & `Explore.tsx`**: Strip `level-strip-compact`, `stage-filter-bar`, `今日焦点与分阶探索` taxonomy header, duplicate `3 分钟评委导览` CTA, and card badge soup; move `评委导览` out of the main learning canvas to a quiet footer link. Keep clean input bar + optional returning-user banner + 4 clean lived-in cards (+ quiet all-12 toggle) + minimal Zhihu search bar.
  - **`Studio.tsx` & `AssessmentResult.tsx`**: Collapse the 7–9 stacked headers above the prompt into 1 clean top header + 1 quiet `参考资料` drawer (housing sources, verified Zhihu link & real community answers directly, and `延伸短文`). Remove ALL defensive/tutorial small-text clutter (`提示：点击下方带虚线下划线…`, `编辑归纳`, `不计入新题检验`, `教材对照，不代表自动掌握`, `换一套 AI…`, and the 3× rule lecture in `ScaffoldedIndependent` -> crisp `提交` button).
  - **`AssessmentResult.tsx`**: Replace misleading `85%` vs `92%` giant percentage dial with honest `metCount / totalCount` criteria count + clear qualitative status badge (`已通过检验` / `已辨识` / `部分抓准` / `前提有偏`).
  - **Before→After & Draft Copy**: Label preset A/B diagnosis clicks honestly as `起点选择` (never `你的原话`); collapse draft/original/roadmap details cleanly on Stage 4; move Copy inside `SavedText` so clicking `复制` ALWAYS copies the live edited textarea text.
- **MS-04 (Verification, Retrospective & Auto-Sync)**:
  - Preserve ALL 106 original baseline tests untouched; update affected V2/V3 test assertions for `D-033` and add `MS-01..MS-03` tests in `tests/self-complete-v2.test.ts`.
  - Pass `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and outgoing privacy scan (`pre-push-scan.mjs`); append `F-12` to `docs/reviews/v2-self-complete-retrospective.md`; commit and auto-push non-force to `origin/v2/self-complete-ux` per `D-031`.
- **MS-05 (v2 — Headless Browser Walkthrough Defect & Polish Fixes, `R002`)**:
  - **W-1 (Duplicate stance in draft + non-passing warning)**: Deduplicate leading `stance` in `buildZhihuDraft` (`src/domain/general.ts`) and pass non-duplicated reasoning in `Studio.tsx`; show a calm inline caution in the draft drawer when the latest attempt has not passed (`verdict !== "pass"`).
  - **W-2 (Remove legacy percentage score & mismatched label in `Growth.tsx`)**: Include `metCount` & `totalCount` on `CognitiveTrailEntry["verification"]` (`src/domain/learner-model.ts`), render honest `metCount/totalCount 要点` instead of `XX 分` in `Growth.tsx`, and label saved drafts `知乎草稿` only when tied to a Zhihu question (`回复草稿` otherwise).
  - **W-3 (Spatial wording fix)**: Fix `"对照下方红色差异项理清误区，再换一道新题重新检验。"` (`src/domain/general.ts`) to `"对照上方红色差异项理清误区，再换一道新题重新检验。"` matching `.result-next-tip`'s actual placement below `.diff-grid`.
  - **W-4 (Rapid multi-check state durability)**: Use functional state update in `InstantStoryDeck.pickCheck` (`app/components/Studio.tsx`) and avoid clobbering locally recorded check answers during concurrent server persistence.
  - **P-1..P-6 (Visual & copy polish)**: Remove asymmetrical `关联：` prerequisite fallback subtitle on minimal Explore cards (`Explore.tsx`); align `AprVsIrrExplorer` heading (`真实年化 APR（IRR 口径）`, `ConceptExplorer.tsx`); strip duplicated leading `判断准确。` across Step 4 feedback strings and refine `FIN-APR-IRR` lens checkpoint wording (`有效年化复利（IRR/APR）` → `真实年化利率（APR/EAR）`) in `instant-guides.ts`; vertically stack `.score-ratio-dial` (`globals.css`); align `JudgeTour` Act 3 preset labels to `met/total 要点` and remove the stale `"净值只剩 96"` reference in `JUDGE_LEV_XRAY_SOURCES` (`judge-sandbox.ts`).

## Five-Discipline Impact

- **Product**: Strips system-reporting chrome so Become feels like a calm, focused adult thinking tool grounded in real daily decisions rather than an annotated demo.
- **Design**: Radical subtraction across `workspace.tsx`, `Explore.tsx`, `Studio.tsx`, `AssessmentResult.tsx`, and `globals.css`; calm visual hierarchy with 1 focal point per screen.
- **Engineering**: Exact-match Zhihu hook cleanup, PBOC APR/EAR alignment, deterministic `interleaveStanceOptions`, personal calculator state propagation, natural `buildZhihuDraft`, live-text `SavedText` copy fix.
- **Testing**: Preserves all 106 baseline tests, adds `MS-01..MS-03` regression assertions, verifies typecheck + production build + privacy scan.
- **Maintenance**: Zero schema/SQLite migration, zero extra paid OpenAI calls, `.data/become.sqlite` & `.env.local` untouched.

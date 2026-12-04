# Studio Practice Space Vertical Slice Modification Plan

- Task ID: `2026-12-04-001-studio-practice-space-slice`
- [Spec](spec.md) · [Log](log.md) · [Discussion Archive](../../reviews/studio-paradigm-reset-discussion-2026-12-04.md)
- Status: **Proposed plan awaiting owner approval before any runtime code changes.**

## Verified Codebase Findings (Read-Only Pre-Check)

Before proposing changes, the existing runtime was inspected directly (`src/server/learning-store.ts`, `src/server/learning-app.ts`, `src/domain/general.ts`, `app/components/ConceptExplorer.tsx`, `src/domains/finance/pack.json`):
- **State machine natively supports multi-turn adaptive practice**: `s.stage` already transitions `diagnostic -> practice (s.turns[0..7], s.draft persisted) -> independent -> submitted -> complete`, and `canStartTransfer(s)` (`src/domain/general.ts:497`) already returns `s.turns.length > 0 || !!s.storyProgress?.completedAt`. **Zero SQLite schema changes required.**
- **Existing `coach` operation already receives full context**: `src/server/learning-app.ts:379-392` passes `availableResources` (frozen SEC passages), `goal`, `currentAttempt`, `priorAttempts`, and `diagnostic`, and returns `{ verdict: "ready" | "developing" | "rethink", headline, highlight, feedback, hint }` — mapping cleanly onto invisible Mentor / Sparring / Challenger switching.
- **Verified Zhihu hook already wired for `FIN-PROFIT`**: `pack.json:652-660` binds exact-match `https://www.zhihu.com/question/1920461239680739034` (`净利润较高，为何现金流却表现不佳？`), and `action: "zhihu_answers"` (`learning-app.ts:181-187`) already fetches bounded live answer summaries on demand.
- **Existing `FIN-PROFIT` explorer**: `CashTimingExplorer` in `ConceptExplorer.tsx` currently only switches 3 discrete buttons (`90 天账期` / `现款结清` / `逾期仅回款 20%`). Upgrading the Practice Space with a continuous `0 → 1,000 万` collection slider + bad-debt / prepayment counter-examples delivers immediate tactile discovery.

## Concrete Modification Steps

- [ ] 1. **Pure Domain Helpers (`src/domain/profit-sandbox.ts` & `src/domain/learner-model.ts`)**:
  - Add pure, deterministic `simulateProfitSandbox(collectedWan, mode)` (`mode: "credit_90d" | "default_200" | "prepay_500"`) computing exact `revenueWan`, `paidCostWan`, `collectedWan`, `accrualProfitWan`, `netCashFlowWan`, `receivablesWan`, `prepaymentLiabilityWan`, and a 1-line neutral observation cue (zero hype, zero answer leak).
  - Add pure, deterministic `buildCognitiveDiary(session)` in `src/domain/learner-model.ts` returning the strictly honest 4-line structure (`initialSelf`, `discovered`, `canDoNow`, `reusedLater`, each with `status: "observed" | "verified" | "pending" | "gap"`) with **zero AI-written flattery** and zero textbook `lens.corePrinciple` impersonation.
- [ ] 2. **Adaptive, Restrained Coach Prompt (`src/server/learning-app.ts` & `src/server/learning-store.ts`)**:
  - Refine `instructions.coach` (`learning-app.ts:105-107`) to enforce **"有意识地不替代人"** and invisible adaptive role switching:
    - `rethink` (Mentor): point to 1 concrete experiment to test on the live numbers (`0 → 1,000 万` slider or counter-example), never give away the textbook explanation.
    - `developing` (Sparring Partner): confirm what actually held up, pinpoint the single missing boundary/gap, and ask the user to tighten their working judgment.
    - `ready` (Challenger): skip further lecturing and invite the user to withdraw hints and test on a new boundary scenario.
  - Ensure `practice` action (`learning-store.ts`) works smoothly even when `FIN-PROFIT` opens directly via `diagnose` (`instantGuide: true`) so `s.turns` and `s.draft` persist seamlessly, and allow `transfer` directly once the learner has recorded either a practice turn or working judgment.
- [ ] 3. **Flagship Practice Space Workbench (`app/components/ProfitPracticeWorkbench.tsx` + minimal routing in `app/components/Studio.tsx`)**:
  - In `Studio.tsx`, route `session.nodeId === "FIN-PROFIT"` through `<ProfitPracticeWorkbench />` for `diagnostic`, `practice`, `independent`, and `complete` views (preserving all other 11 nodes and free topics unchanged).
  - **Beat 1 (`diagnostic`)**: Clean problem headline + 3 KPI fact cards (`1,000 万` / `600 万` / `90 天`) + immediate raw-intuition capture (`text` / `voice` / light gut-reaction options / `"先让我动手试一下"`), strictly **no Zhihu answers shown yet**.
  - **Beat 2 (`practice`)**:
    - Central interactive `ProfitSandbox` (continuous `0 ↔ 1,000 万` slider + `反例：客户违约` / `反例：预收定金` toggles + live large KPI readouts with `简化示例，仅考虑上述收入、收款和已付成本。`).
    - Persistent working artifact `我的判断` (auto-saved via `draft`, editable with text/voice).
    - Quiet **Become** catalyst strip (latest 1–2 line grounded nudge, never a sprawling chat thread) + 4 concise action pills: `给我一点提示` (submits current draft + slider snapshot to `coach`), `我想试个反例` (switches sandbox to counter-example and asks a 1-line check), `看看知乎怎么吵` (lazy `zhihu_answers` disclosure unlocked only after Beat 1), and primary CTA `去独立检验我的判断` (advances cleanly to Challenge).
  - **Beat 3 (`independent`)**: Explicitly withdraws Beat 2 sandbox, AI nudges, and Zhihu viewpoints (`已收起探索提示与 AI 引导，以下由你独立完成`) while **keeping neutral tools openly accessible** (expanded/1-click neutral arithmetic scratchpad `计算草稿` + clickable neutral glossary popovers). Reuses hardened `ScaffoldedIndependent` + exact-quote / anti-polarity / backup safety net.
  - **Beat 4 (`complete`)**: Renders the honest 4-line **Personal Cognitive Diary** (`最初的我` / `我发现了什么` / `我现在能做到` / `后来再次用到`), optional collapsible Zhihu reply draft (`净利润较高，为何现金流却表现不佳？`), and 2 quiet organic next-curiosity links (`FIN-DIVIDEND-TRAP`, `FIN-PE`) to verify Experiential Criterion #5.
- [ ] 4. **Calm Editorial Styling (`app/globals.css`)**:
  - Add clean, focused styles for `.practice-workbench`, `.profit-kpi-row`, `.profit-slider-card`, `.become-catalyst-bar`, `.cognitive-diary-card`, and `.curiosity-bridge`, preserving Option A warm-ivory + forest-green aesthetics and `0` horizontal overflow on desktop & mobile.
- [ ] 5. **Verification, Headless Chromium Visual Walkthrough & Auto-Sync**:
  - Add unit tests in `tests/self-complete-v2.test.ts` covering `simulateProfitSandbox` (slider invariance of `+400 万` profit vs cash swing + bad-debt & prepayment counter-examples), `buildCognitiveDiary` honesty across all 5 states (passed, recognized, failed, early-exit, retained), and `FIN-PROFIT` vertical-slice rendering (no course progress bar, no premature Zhihu spoilers in Beat 1, neutral tools present in Challenge).
  - Run `npm test` (confirm all 106 original baseline tests + V2/V3/new tests green), `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and outgoing secret scan.
  - Run an interactive Headless Chromium walkthrough against an isolated temporary SQLite DB capturing Beat 1 → live slider drag → counter-example → post-intuition Zhihu drawer → live AI coach turn → desk-cleared Challenge with neutral calculator → honest 4-line Cognitive Diary (`0` console errors), inspect every screenshot via `read_file`, update task log & index, and non-force sync `v2/self-complete-ux` per `D-031`.

## Files Touched Summary

| File | Change Type | Risk Level |
| --- | --- | --- |
| `src/domain/profit-sandbox.ts` | New pure math/state module | Low |
| `src/domain/learner-model.ts` | Add pure `buildCognitiveDiary` helper | Low |
| `src/server/learning-app.ts` | Refine `instructions.coach` restraint & invisible role switching | Low–Medium (verified against coach/baseline tests) |
| `app/components/ProfitPracticeWorkbench.tsx` | New vertical-slice Practice Space UI component | Low (isolated to `FIN-PROFIT`) |
| `app/components/Studio.tsx` | Cleanly dispatch `FIN-PROFIT` to `ProfitPracticeWorkbench` + neutral tools note in Challenge | Low |
| `app/globals.css` | Editorial workbench, slider & 4-line diary styles | Low |
| `tests/self-complete-v2.test.ts` | Add vertical-slice unit & SSR tests | Low |

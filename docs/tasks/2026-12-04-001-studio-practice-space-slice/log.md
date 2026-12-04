# Studio Practice Space Vertical Slice Log

- Task ID: `2026-12-04-001-studio-practice-space-slice`
- [Spec](spec.md) · [Plan](plan.md) · [Discussion Archive](../../reviews/studio-paradigm-reset-discussion-2026-12-04.md)

## R001 — Strategic Discussion Archival, Read-Only Technical Audit & Concrete Modification Plan (`spec v1`)

- Started: 2026-12-04 17:13 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Owner instruction: `"先整理我们的讨论，存档，然后出一版修改方案"` (no runtime code changes authorized yet).
- Completed work:
  1. Archived the complete 3-round strategic critique and dialectical convergence in [docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md](../../reviews/studio-paradigm-reset-discussion-2026-12-04.md) (Courseware Local Optimum / User A vs User B -> Zhihu Workbench & 4 guardrails -> Studio as Practice Space + 3 tightenings + 5 Experiential Product Acceptance Criteria).
  2. Performed read-only codebase verification across `src/server/learning-store.ts`, `src/server/learning-app.ts`, `src/domain/general.ts`, `app/components/ConceptExplorer.tsx`, and `src/domains/finance/pack.json`:
     - Confirmed `s.stage` (`diagnostic -> practice -> independent -> submitted -> complete`), `s.turns[0..7]`, `s.draft`, `canStartTransfer(s)` (`s.turns.length > 0 || !!s.storyProgress?.completedAt`), `coach` context envelope, and lazy `zhihu_answers` (`https://www.zhihu.com/question/1920461239680739034`) already exist and require **zero SQLite schema changes**.
     - Confirmed `FIN-PROFIT` can be cleanly isolated in a dedicated `ProfitPracticeWorkbench.tsx` vertical slice without touching the other 11 nodes, free exploration, or any of the 106 original baseline tests.
  3. Created task `2026-12-04-001-studio-practice-space-slice` (`spec.md`, `plan.md`, `log.md`), recorded decision `D-034` in `docs/decisions.md`, and registered the task as `draft` in `docs/tasks/README.md`.
- Verification: Documentation and planning records only; no runtime code or test files were modified (`npm test` not re-run since runtime is unchanged from verified `6535b66`).
- Handoff / Next step: Present the concise modification plan in Chinese to the owner and await explicit approval before starting implementation (`R002`).
- Completed: 2026-12-04 17:20 HKT (task status: `draft`, awaiting owner sign-off on modification plan).

## R002 — Implementation, Live Headless Chromium Verification & Post-Inspection Polish (`spec v1`)

- Started: 2026-12-04 22:03 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Authorization: Owner explicitly replied `"开工"`, approving direct `FIN-PROFIT` Practice Space entry on Explore and direct Challenge transition without mandatory AI coaching turns.
- Material changes:
  - `src/domain/profit-sandbox.ts`: added pure `simulateProfitSandbox(collectedWan, mode)` (`credit_90d` continuous `0..1,000 万` collection slider holding `+400 万` profit invariant while cash swings `-600 万..+400 万`, plus `default_200` bad-debt write-off `-400 万/-400 万` and `prepay_500` mirror prepayment `0 万/+300 万` counter-examples), `profitSandboxSummary`, and `profitSandboxNudge`.
  - `src/domain/learner-model.ts`: added pure, strictly anti-flattery `buildCognitiveDiary(session)` projecting 4 observed/verified/partial/gap/pending lines (`最初的我` / `我发现了什么` / `我现在能做到` / `后来再次用到`) with zero textbook `lens.corePrinciple` impersonation and clean prefix stripping (`stripSandboxMetaPrefix`).
  - `src/server/learning-app.ts`: tightened `instructions.coach` to enforce `"有意识地不替代人"` and invisible posture switching (`rethink` -> Mentor concrete sandbox experiment; `developing` -> Sparring Partner single gap; `ready` -> Challenger direct invitation to unassisted test).
  - `app/workspace.tsx`: added `skipCoach` support on `action: "practice"` (so learners can record their working judgment and jump directly into Challenge without forced AI chat) and passed `onStartNode` into `<Studio>` for Beat 4's organic curiosity bridge.
  - `app/components/ProfitPracticeWorkbench.tsx` & `app/components/Studio.tsx` & `app/globals.css`: built and routed the 4-beat `FIN-PROFIT` Studio Practice Space (Beat 1 raw intuition before Zhihu with zero progress bar or mode buttons; Beat 2 central slider sandbox + counter-examples + persistent working artifact + quiet Become catalyst strip + lazy post-intuition live Zhihu answers drawer; Beat 3 desk-cleared Independent Challenge omitting `查看本课结论卡` and sandbox summary while keeping neutral `中性计算草稿` & glossary popovers accessible; Beat 4 honest 4-line Cognitive Diary + collapsible Zhihu reply draft + organic curiosity bridge to `FIN-DIVIDEND-TRAP` / `FIN-PE`). All other 11 Finance nodes, free exploration, and Judge Tour remain untouched.
  - `tests/self-complete-v2.test.ts`: added `PS-01..PS-03` covering sandbox invariants, all 5 Cognitive Diary honesty states, and all 4 Practice Space beats; updated `SC-02` StoryCardDeck SSR assertion to use non-slice node `FIN-EPS` while preserving full `FIN-PROFIT` backend coverage.
- Visual inspection fixes applied during run:
  - Caught Beat 2's sandbox summary leaking into Beat 3 Challenge (`personalSummary`) and `"我的初步判断："` prefix in Cognitive Diary line 2 on live screenshots `ps-05` & `ps-06`; stripped both cleanly and unified the Diary card title.
- Verification evidence:
  - `npm test` -> **125/125 passed** (`0` failures, `2.76s`; all 106 original baseline tests untouched and passing).
  - `npm run typecheck` -> `0` errors (`tsc --noEmit`).
  - `npm run build` (`next build && node scripts/check-build.mjs`) -> production build & privacy check passed.
  - **Live Headless Chromium end-to-end walkthrough** (`1280×960 @2x`, isolated temporary QA SQLite DB deleted on exit, `.data/become.sqlite` untouched): `consoleErrors: []`, `0` horizontal overflow across all 4 beats; Beat 1 zero progress/mode/Zhihu spoilers; Beat 2 live slider drag (`0 -> 350 -> 800 万`: profit invariant `+400 万`, cash `-600 -> -250 -> +200 万`), counter-example `-400 万/-400 万`, live `zhihu-cli` returned 3 real answers on `净利润较高，为何现金流却表现不佳？`, live restrained AI coach (`6.6s`: `"时间差说清了，核验还没落笔"`); Beat 3 live Challenge (`22.2s`, desk-cleared, neutral calculator computed `1000 - 600 = 400`); Beat 4 live evaluation (`8.4s`) & honest 4-line diary (`尚未证成` + `待验证`) + 2-card curiosity bridge.
- Completed: 2026-12-04 22:31 HKT (set to `awaiting_acceptance`; commit, privacy scan & non-force auto-sync to `origin/v2/self-complete-ux` per `D-031` follow immediately; owner hands-on trial against the 5 experiential criteria remains the acceptance gate).

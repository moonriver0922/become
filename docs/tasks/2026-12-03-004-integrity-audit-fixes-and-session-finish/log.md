# Integrity Audit Fixes & Session Finish Execution Log

- Task ID: `2026-12-03-004-integrity-audit-fixes-and-session-finish`
- [Spec](spec.md) · [Plan](plan.md)

## R001 — External judge integrity fixes, honest Before→After recap, session finish roadmap & `0%` calculator fix (`spec v1`)

- Started: 2026-12-03 16:36 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Initial state: branch `v2/self-complete-ux` at `bf0b97a` (`120/120` tests passing, synced with `origin/v2/self-complete-ux`).
- Trigger: Owner's live session-ending critique + external code-level judge audit against commit `bf0b97a`.

### Material changes
1. **Adversarial-Proof Judge Sandbox & Honest Act 5 Draft (`src/domain/judge-sandbox.ts`, `src/domain/assessment-feedback.ts`, `app/components/JudgeTour.tsx`)**:
   - Upgraded `runJudgeLeverageCheck` and `runJudgeQuoteCheck` with clause-level contradiction/polarity detection (with negative lookbehinds so legitimate negated explanations like `"收入不等于利润"` or `"每日复位不能保证长期 2 倍"` are never falsely flagged), returning `needs_work` on contradicted criteria and `0%` score when all criteria are contradicted.
   - Added 1-click `"反例测试（完全答反 → 0 分）"` preset & honest sandbox rule disclaimer in Act 3; removed silent strong-sample replacement in Act 5 when `!graded.eligible`, displaying the user's actual unverified prose alongside an explicit return-to-Act-3 gate and collapsed format preview.
2. **Honest User-Based Before→After Contrast & Session Finish Roadmap (`app/components/Studio.tsx`, `app/workspace.tsx`, `app/globals.css`)**:
   - Replaced hardcoded `"5 分钟前"` with real elapsed duration (`a.createdAt - s.createdAt`) and replaced textbook `mentalLens` claims in the right column with the learner's **actual submitted judgment, actual prose/selected reasons, and actual pass/unmet gaps** (keeping textbook `mentalLens` strictly in a separate muted `本课参考框架（教材对照，不代表自动掌握）` block).
   - Added a calm **「本轮收官 · 学习路线图位置」** finish card showing session outcome, scheduled 24h recall unlock timestamp, 4-stage `Lv.1–Lv.4` roadmap position, primary `完成本次学习，返回首页`, secondary `查看我的成长档案 →`, and tertiary `再换一个新场景巩固`.
3. **Monotonic Lv.1–Lv.4 Progression, Recognition Honesty, Provenance & `0%` Calculator (`src/domain/learner-model.ts`, `src/domain/general.ts`, `src/domains/finance/pack.json`, `app/components/Explore.tsx`, `app/components/ConceptExplorer.tsx`)**:
   - Fixed `deriveLearnerProgress` so 1 single Lv.1 recall (`retainedTotal >= 1`) never leaps straight to global `Lv.4`; Lv.4 now requires `verifiedTotal >= 6 && lv3PlusVerified >= 1` or `verifiedTotal >= 4 && lv3PlusVerified >= 1 && retainedTotal >= 2`.
   - Fixed `evaluateStructuredChoices` to stop fabricating `"已主动排除该误区"` met criteria for unselected traps and to explicitly label 0-typing passes as `结构化选项辨识`.
   - Relabeled the 12 editorially synthesized claims as `常见流行说法 · 编辑归纳`, realigned `FIN-APR-IRR` `zhihuQuestions` so the credit-card Zhihu thread (`ZQ-APR-2`) is the primary `hook` (all passage SHA-256 hashes unchanged), and forwarded `q.excerpt` when launching live Zhihu search results from `Explore.tsx`.
   - Fixed `simulateInstallmentIrr` & `AprVsIrrExplorer` (`min={0}`, exact `0%` short-circuit -> `0` fee & `0%` IRR + hidden-markup check note) and audited `0` lower bounds across the remaining custom calculators.

### Issues caught & fixed during R001
- Initial polarity regex matched `"不等于"` inside `"收入不等于利润"` (`SC-06` and `IA-01` caught it immediately in `0.6ms`); tightened contradiction patterns with negative lookbehinds (`(?<![不非未没])`) and added explicit negated-phrasing regression tests.
- Initial `IA-04` recall test fixture reused `transfer.task` text and default `outputForm`, rightly rejected by `assertFreshTask()` and `validateTransfer()`; updated fixture to distinct domain contexts and `transferForm(...)`.

### Verification evidence (2026-12-03 16:46 HKT)
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm test`: **121/121 passed, 0 failed** (`3.37s`), preserving all 120 prior tests and adding `IA-01..IA-07` (exact judge 3-sentence adversarial counterexample -> `0%`, profit/cash inversion -> `0%`, failed Studio attempt never showing `"现在掌握"`, session finish roadmap SSR, 1-node 24h recall staying at `Lv.1`, zero `"已主动排除该误区"`, `FIN-APR-IRR` credit-card hook, exact `0%` installment IRR).
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run typecheck`: **0 errors**.
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`): compiled cleanly and passed private/server-marker scan.
- Outgoing privacy scan & `D-031` authorized non-force sync to `origin/v2/self-complete-ux` executed next.

### Handoff
- Completed: All 7 code/UX fixes verified (`121/121`), retrospective (`F-10`) & docs updated, task set to `awaiting_acceptance`, synced to `origin/v2/self-complete-ux` per `D-031`.
- Remaining owner decisions: (1) Public Web Demo deployment / default-branch strategy for hackathon submission; (2) Capturing 1 real human Day-1→Day-2 before/after trial; (3) Whether 0-typing structured pass should stay `Independent` (with explicit recognition label) or require 1–2 spoken/written sentences for `Independent` certification.

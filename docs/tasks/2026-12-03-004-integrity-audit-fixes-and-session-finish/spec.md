# External Judge Integrity Audit Fixes & Session Finish Roadmap Spec

- Task ID: `2026-12-03-004-integrity-audit-fixes-and-session-finish`
- Spec version: `v1`
- Date: `2026-12-03` (Asia/Hong_Kong, UTC+8)
- Status: tracked in [Task Index](../README.md)
- Trigger:
  1. Owner live-use feedback (2026-12-03 16:32 HKT): sessions currently lack a proper **Ending / Finish** after independent assessment (only looping via `"再换一个新场景"`), needing a calm completion summary showing what was covered and current roadmap position.
  2. External code-level judge audit against commit `bf0b97a` surfacing 7 concrete integrity defects (2 vote-killers in Judge Tour scoring & Studio Before→After card, 4 follow-up integrity bugs, plus 2 external-scope items: public web Demo access & real Day-1→Day-2 human evidence).

## 1. Purpose

Eliminate every code-level credibility defect flagged by the external judge and give every completed learning session an honest, satisfying ending with visible roadmap progression—without faking mastery, without silently substituting user text, and without altering user-entered numbers.

## 2. Scope

### In Scope
1. **Adversarial-Proof Judge Sandbox Scoring & Honest Act 5 Draft (`IA-01`)**:
   - Upgrade `runJudgeLeverageCheck` and `runJudgeQuoteCheck` in `src/domain/judge-sandbox.ts` with clause-level negation/contradiction rejection so inverted claims (specifically `"每日复位就能保证长期收益一定是2倍。震荡不会产生任何亏损。说明书完全不用看。"`) score `0%` (`needs_work`, `eligible: false`) instead of `100%`. Add a 1-click adversarial preset in Judge Tour Act 3 + honest sandbox disclaimer.
   - Fix `app/components/JudgeTour.tsx` Act 5: never silently substitute `JUDGE_LEV_GRADING_PRESETS.strong.prose` when `!graded.eligible`; keep the user's actual unverified prose, surface an explicit gate notice inviting return to Act 3, and place any format example strictly inside a labeled collapsed disclosure.
2. **Honest User-Based Before→After Card & True Session Finish / Roadmap Ending (`IA-02`, `IA-03`)**:
   - Overhaul the completion recap in `app/components/Studio.tsx`: remove hardcoded `"5 分钟前"` (show real elapsed minutes or `"起点 vs 本次检验"`); right column must reflect the **learner's actual final attempt and assessment verdict** (showing met proof when passed, or explicit `"尚未完全过关 · 以下判断尚未证成"` gaps when failed/undetermined—never displaying textbook `mentalLens.corePrinciple` as `"现在掌握"`).
   - Add a dedicated **「本轮收官 · 当前路线图位置」** ending card at the bottom of completed sessions displaying real session outcome, 4-stage roadmap position (`Lv.1..Lv.4` progress from `state.progress`), primary **「结束本轮学习，返回首页」**, secondary **「查看我的成长档案 →」**, and tertiary **「再换一道新场景巩固」**.
3. **Monotonic Lv.1–Lv.4 Progression (`IA-04`)**:
   - Fix `src/domain/learner-model.ts` so a single Lv.1 node 24h recall (`retainedTotal >= 1`) never catapults a learner with 1 verified node straight to global `Lv.4`. Require genuine breadth (`verifiedTotal >= 6 && lv3PlusVerified >= 1`, or `verifiedTotal >= 4 && lv3PlusVerified >= 1 && retainedTotal >= 2`) for `Lv.4`, and calibrate Lv.4 wording modestly.
4. **Honest Recognition vs. Production Signaling in Structured Choice Grading (`IA-05`)**:
   - Fix `evaluateStructuredChoices` in `src/domain/general.ts`: stop emitting fabricated `"已主动排除该误区"` met criteria for unselected trap checkboxes (only evaluate stance, required sound reasons, and actively chosen traps); explicitly label 0-typing structured passes as `"结构化辨识通过（选项识别）"` distinct from free-prose quote verification (`learnerProse`).
5. **Honest Provenance for Editorial Debate Claims, `FIN-APR-IRR` Question Alignment & Live Excerpt Forwarding (`IA-06`)**:
   - Relabel the 12 editorially synthesized claims in `src/domain/debate-hooks.ts`, `Explore.tsx`, `Studio.tsx`, and `JudgeTour.tsx` clearly as **「常见流行说法 · 编辑归纳」** (never claiming unnamed `"知乎高赞观点"`), reserving Zhihu attribution strictly for real URL-backed `zhihu-cli` items.
   - Realign `FIN-APR-IRR` in `src/domains/finance/pack.json` so its primary `hook` question is a credit-card Zhihu question (`ZQ-APR-2`) rather than `"储蓄保险怎么样？"` (preserving all passage hashes byte-identical).
   - Forward `q.excerpt` into `topic` when clicking `进入拆解 →` from live Zhihu search results in `app/components/Explore.tsx`.
6. **Zero-Boundary Respect in Custom Calculators (`IA-07`)**:
   - Fix `simulateInstallmentIrr` and `AprVsIrrExplorer` (`app/components/ConceptExplorer.tsx`) so entering `0%` monthly fee calculates exact `0` fee and `0%` IRR (never clamping `0` up to `0.05%`) and displays a crisp "true 0% interest — check hidden markup" note; audit `0` lower bounds across the other 5 custom calculators.
7. **Retrospective Record & Auto-Sync (`D-031`)**:
   - Append Cycle `F-10` to `docs/reviews/v2-self-complete-retrospective.md` recording the owner's ending feedback and the external judge's full audit honestly.
   - Verify `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), outgoing privacy scan, commit on `v2/self-complete-ux`, and auto-push non-force per `D-031`.

### Out of Scope (Requires Separate Owner Authorization)
- Deploying a public internet Demo URL, changing repository visibility, or altering `main` / `v2/finance-alpha`.
- Generating or fabricating real human Day-1→Day-2 learning evidence (must come from actual human use).

## 3. Acceptance Criteria

- **IA-01**: `runJudgeLeverageCheck("每日复位就能保证长期收益一定是2倍。震荡不会产生任何亏损。说明书完全不用看。")` returns `verdict: "needs_work"`, `eligible: false`, `quantized.score === 0` (all 3 criteria `needs_work`); `runJudgeQuoteCheck` rejects inverted profit/cash claims; `JudgeTour` Act 5 never replaces failing user prose with `JUDGE_LEV_GRADING_PRESETS.strong.prose`.
- **IA-02 & IA-03**: Studio completion card never shows hardcoded `"5 分钟前"` or `"现在掌握的核心框架"` on failed attempts; quotes actual user attempt & unmet gaps on failure; renders the **「本轮收官 · 当前路线图位置」** finish card with working finish-to-Explore and Growth exits.
- **IA-04**: Passing 1 Lv.1 node + 1 24h recall on that node keeps `levelProfile.current === 1` (never leaps to `Lv.4`).
- **IA-05**: `evaluateStructuredChoices` emits zero `"已主动排除该误区"` pseudo-quotes and explicitly marks 0-typing structured passes as recognition-based (`结构化辨识`).
- **IA-06**: Editorial claims in `Explore`, `Studio`, and `JudgeTour` are honestly labeled `编辑归纳`; `FIN-APR-IRR` `hook` question is credit-card-aligned; live search launch forwards `q.excerpt`.
- **IA-07**: `simulateInstallmentIrr(0, 12, 12000)` returns `{ nominalAnnualPct: 0, effectiveAprPct: 0, totalFee: 0, totalFeeOn12k: 0, monthlyPayment: 1000 }`, and `AprVsIrrExplorer` accepts `min={0}` without clamping `0` to `0.05`.
- **IA-08**: All existing + new tests pass, `typecheck` & `build`/`check-build.mjs` pass, privacy scan reports 0 hits, and `origin/v2/self-complete-ux` syncs cleanly per `D-031`.

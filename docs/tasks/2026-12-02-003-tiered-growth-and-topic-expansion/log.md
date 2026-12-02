# Tiered Growth Ladder, 12-Node Knowledge Library & Official Zhihu Synergy Execution Log

- Task ID: `2026-12-02-003-tiered-growth-and-topic-expansion`
- [Spec](spec.md) · [Plan](plan.md)

## R001 — Lv.1–Lv.4 Soft Mastery Ladder, 12-Node Pan-Finance Library, Expanded SVG Explorers & Read-Only Zhihu Synergy (`spec v1`)

- Started: 2026-12-02 22:36 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Initial state: branch `v2/self-complete-ux` at `3283cc7` (with acceptance of `2026-12-02-002` recorded and `D-026`/`D-027` logged); `117/117` tests passing.

### Material changes
1. **Live Official Zhihu Verification & Canonical 12-Node Library**:
   - Executed bounded read-only probes against local installed `zhihu-cli` (`question recommend`, `search zhihu`, `question answers`) confirming live `Code 0` payloads and discovering real verified `https://www.zhihu.com/question/...` URLs for all 7 new financial topics (`2041616947498963589`, `2108888358076114043`, `429046614`, `13568758900`, `13367716973`, `2107163928622887904`, `2099954876646175687`, `2100893726981579290`, `2089280469854581151`, `2085172189242844834`, `1909843112479659814`, `4514344926`, `2091545901735076277`, `1966604646811406346`).
   - Extended `src/domain/curriculum.ts`, `src/server/finance-pack.ts`, `src/domain/general.ts`, and `src/domains/finance/pack.json` from 5 -> **12 verified nodes** (`13` official SEC/Investor.gov, CFPB, BIS, FINRA, IFRS sources; `22` SHA-256 verified passages), adding optional `domainTag` and readable Chinese editorial `readingBrief` while keeping `nodes[0] = FIN-OWNERSHIP`, `core = [FIN-PROFIT, FIN-EPS, FIN-PE]`, and all existing passage hashes byte-identical.
   - Authored Option-A editorial A/B 0ms 5-step instant guides for all 7 new nodes in `src/domains/finance/instant-guides.ts` (`FIN-INFLATION`, `FIN-BOND-RATE`, `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-DIVIDEND-TRAP`, `FIN-INDEX-FEE`, `FIN-DIVERSIFY`).
2. **Deterministic Lv.1–Lv.4 Soft Mastery Ladder & Adaptive Terminology Policy**:
   - Extended `src/domain/learner-model.ts` with `LearnerLevel` (`1..4`), `LearnerLevelProfile`, and `terminologyDirectiveForLevel()`, derived strictly from verified node mastery (`Independent` / `Retained` without consolidation flags) with clean rollback on session deletion.
   - Wired `terminologyDirectiveForLevel(effectiveLevel)` into `plan`, `guide`, `coach`, and `transfer` instructions in `src/server/learning-app.ts` so terminology friction adapts smoothly from Lv.1 (zero unexplained jargon) to Lv.4 (institutional peer register).
3. **Full Read-Only Official Zhihu Platform Synergy**:
   - Extended `src/server/zhihu/questions.ts` with `searchZhihuContent()` (`zhihu-cli search zhihu` with promo-spam filter `isLowQualityPromo`, `utm_*` cleanup, vote sorting, 15-min cache, honest seed fallback) and `fetchZhihuAnswerSummaries()` (`zhihu-cli question answers` returning up to 3 concise real community summaries, strictly separated from canonical grading sources).
   - Wired read-only `zhihu_search` and `zhihu_answers` actions into `src/server/learning-app.ts` and `app/workspace.tsx`.
4. **Expanded Interactive SVG Micro-Simulators & UI Integration**:
   - Expanded `app/components/ConceptExplorer.tsx` from 2 -> **10 zero-dependency interactive SVG micro-simulators** (`FIN-LEVERAGE`, `FIN-PROFIT`, `FIN-INFLATION`, `FIN-BOND-RATE`, `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-INDEX-FEE`, `FIN-OWNERSHIP`, `FIN-EPS`, `FIN-PE`), each backed by pure tested math functions.
   - Upgraded `app/components/Explore.tsx` (calm Lv.X ladder strip, Lv.1–Lv.4 filters, 12-node grid with `domainTag` chips & soft current-level prioritization, level-matched Zhihu topics + live `搜知乎` Q&A/column search), `app/components/Studio.tsx` (all 10 SVG explorers in Step 1, collapsible `延伸阅读` canonical brief, lazy collapsible `知乎原帖正在讨论什么` community perspectives drawer), `app/components/Growth.tsx` (Lv.1–Lv.4 grouped capability ladder + brief drawers + Cognitive Revision Archive), `app/workspace.tsx` (header `成长 · Lv.X`), and `app/globals.css`.

### Failures, retries, and corrections during R001
- Initial 12-node pack expansion triggered `validatePack()` `"Incomplete knowledge coverage"` because the 7 new nodes bound 2 objectives to 3 criteria; added the 3rd objective-to-criterion binding on every new node and re-validated cleanly.
- Initial `TG-01` test helper reused identical transfer task fields across two sequential nodes and was rightly vetoed by `assertFreshTask()`; gave each node distinct domain transfer scenarios in the test fixture.

### Verification evidence (2026-12-02 23:12 HKT)
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm test`: **118/118 passed, 0 failed** (`2.60s`), covering all 106 original baseline tests, `SC-01..SC-23`, `AE-01..AE-05` (automated anti-slop & zero-exclamation lint across all 12 nodes and 24 A/B instant guides), and `TG-01..TG-06` (12-node validation/retrieval, Lv.1->Lv.2 upgrade & deletion rollback, `LEARNER LEVEL 2` prompt injection, math & SVG SSR for all 10 explorers, Zhihu spam filtering/search/answer-summary parsing & unconfigured fallbacks).
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run typecheck`: **0 errors**.
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`): compiled cleanly and passed private/server-marker bundle scan.
- **Not run / limits**: Zero paid OpenAI API calls were spent during this run (`LEARNER LEVEL` prompt directive takes effect on next live generation); live browser UX inspection after `npm start` restart remains with the owner for experience acceptance. `.data/become.sqlite` was not mutated.

### Handoff
- Completed: All 6 plan steps, 118/118 automated tests, typecheck, production build + privacy check, discipline docs aligned, task status set to `awaiting_acceptance`.
- Remaining / next: Owner restarts `npm start` to inspect the Lv.1–Lv.4 soft mastery strip, 12-node library, new interactive SVG explorers, `延伸阅读` briefs, live `搜知乎` search, and collapsible `知乎原帖正在讨论什么` drawer. Local commit only on `v2/self-complete-ux` (no `git push` without explicit authorization).

# Tiered Growth Ladder, 12-Node Knowledge Library & Official Zhihu Synergy Plan

- Task ID: `2026-12-02-003-tiered-growth-and-topic-expansion`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: `D-026` & `D-027` recorded; branch `v2/self-complete-ux` at `3283cc7`; live `zhihu-cli` topic probe for 7 new topics completed.
- Affected files/modules:
  - `src/domain/curriculum.ts`, `src/domains/finance/pack.json`, `src/server/finance-pack.ts`
  - `src/domains/finance/instant-guides.ts`
  - `src/domain/learner-model.ts`
  - `src/server/zhihu/questions.ts`
  - `src/server/learning-app.ts`, `app/api/action/route.ts`
  - `app/components/ConceptExplorer.tsx`, `app/components/Explore.tsx`, `app/components/Studio.tsx`, `app/components/Growth.tsx`, `app/components/Workspace.tsx`, `app/components/types.ts`, `app/globals.css`
  - `tests/self-complete-v2.test.ts`
  - `docs/{product,design,testing,project-status}.md`, `docs/tasks/README.md`

## Steps

- [x] 1. **Official Zhihu Probe & Verified Sources**: Complete bounded live `zhihu-cli` discovery for all 7 new financial topics + `search zhihu` & `question answers` contract check; verify public official primary source URLs (SEC Investor.gov, Federal Reserve, CFPB, BIS) and SHA-256 passage hashes.
- [x] 2. **Expand Canonical 12-Node Knowledge Pack & Instant Guides**: Add the 7 new nodes (`FIN-INFLATION`, `FIN-BOND-RATE`, `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-DIVIDEND-TRAP`, `FIN-INDEX-FEE`, `FIN-DIVERSIFY`) plus concise readable `readingBrief` metadata to `pack.json` / `curriculum.ts` / `finance-pack.ts` (keeping `nodes[0] = FIN-OWNERSHIP` and `core = [FIN-PROFIT, FIN-EPS, FIN-PE]`); author A/B Option-A editorial 5-step instant guides for all 7 new nodes in `instant-guides.ts`.
- [x] 3. **Deterministic Lv.1–Lv.4 Learner Level & Adaptive Prompt Policy**: Extend `src/domain/learner-model.ts` with `learnerLevel` (1–4), level titles, terminology policy, progress-to-next-level milestone, and level-prioritized recommendations; inject `learnerLevel` terminology guidance into `src/server/learning-app.ts` (`plan`, `guide`, `coach`, `transfer`).
- [x] 4. **Full Read-Only Official Zhihu Platform Engine**: Extend `src/server/zhihu/questions.ts` with `searchZhihuContent()` (`zhihu-cli search zhihu`) and `fetchZhihuAnswerSummaries()` (`zhihu-cli question answers`), wire read-only `zhihu_search` and `zhihu_answers` actions into `learning-app.ts` and `app/api/action/route.ts` with 15-min caching, ad/noise filtering, and honest fallback.
- [x] 5. **Expanded Interactive SVG Micro-Simulators & UI Integration**: Expand `app/components/ConceptExplorer.tsx` with pure deterministic SVG explorers (`MarketCapExplorer`, `RealPurchasingPowerExplorer`, `BondPriceRateExplorer`, `AprVsIrrExplorer`, `FxCarryExplorer`, `EpsDilutionExplorer`, `FeeDragExplorer`, `CyclicalPeExplorer`); upgrade `Explore.tsx` (calm Lv.X ladder header, Lv.1–Lv.4 filters, 12-node grid, Zhihu plaza with level-matched themes + live Zhihu search for Q&A/columns), `Studio.tsx` (readable brief + collapsible "知乎原帖正在讨论什么" community perspectives card), `Growth.tsx` (Lv.1→Lv.4 mastery ladder + archive), `workspace.tsx`, and `app/globals.css`.
- [x] 6. **Verification, Docs & Local Commit**: Add `TG-01..TG-06` automated tests in `tests/self-complete-v2.test.ts`, run `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), align discipline docs & task index (`awaiting_acceptance`), and commit locally on `v2/self-complete-ux`.

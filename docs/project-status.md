# Current Development Facts

Updated 2026-12-02 for task `2026-12-02-002-knowledge-aesthetics-elevation` on branch `v2/self-complete-ux` (isolated from Codex's synced `v2/finance-alpha` baseline `2fc184c`). The [task index](tasks/README.md) is the sole status authority; no release or owner acceptance is implied here.

## Implemented and checked

- Preserves the general learning flow, configurable official OpenAI settings (`gpt-6.2-sol/medium`, `500/day` cap), structured tables/calculator/voice transcription, immutable originals, SQLite persistence, and verified MiniSearch canonical Finance grounding from prior tasks.
- Adds the owner-approved self-complete V2 upgrade (`D-024`) and knowledge aesthetics elevation (`D-025`, Phases 1–3): Option A calm editorial copy across all 5 Finance nodes (`01 · 直觉反差` -> `04 · 估值与周期`), A/B instant 5-step guides, UI labels, assessment tiers, Judge Tour, and LLM prompts (zero exclamation marks, zero tabloid buzzwords, zero juvenile analogies); zero-dependency interactive SVG micro-simulators (`ConceptExplorer.tsx`) embedded in Step 1 of `FIN-LEVERAGE` and `FIN-PROFIT` (plus Judge Tour Act 2); calm material-before-table Independent Task Card with contrasting stances, mixed truth/trap `diagnosticOptions`, and 0-typing deterministic structured evaluation; deterministic 3-layer **Cognitive Revision Archive (`认知演变档案`)** in Growth alongside the 5-node Capability Map and Concept Card Deck; and an isolated 5-act **Judge Tour (`评委导览`)** sandbox.

## Verification boundary

- `117/117` automated tests (including `AE-01..AE-05` editorial anti-slop lint, exact simulator math & SVG SSR, and `cognitiveTrails` derivation/deletion cleanup), `npm run typecheck`, `npm run build`, and `scripts/check-build.mjs` privacy checks pass.
- Live isolated `:memory:` smoke check on 2026-12-02 verified R006 `FIN-LEVERAGE` `transfer` + `review_transfer` passed all 7 audit gates with natural non-AI copy, sharply contrasting stances, and 5 interleaved truth/trap options, and 0-typing `submit` + deterministic `evaluate` completed in `9ms` (`score: 100`, `eligible: true`). No extra paid API calls were spent for task `2026-12-02-002`; the updated `EDITORIAL_VOICE` prompt takes effect on the next live generation.
- Owner visual/interactive experience trial after restarting `npm start`, hardware microphone permission, real 24h human retention, branch merge/GitHub push, and deployment remain pending owner review/authorization.

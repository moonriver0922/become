# Current Development Facts

Updated 2026-12-01 for task `2026-12-01-003-self-complete-implementation` on branch `v2/self-complete-ux` (isolated from Codex's synced `v2/finance-alpha` baseline `2fc184c`). The [task index](tasks/README.md) is the sole status authority; no release or owner acceptance is implied here.

## Implemented and checked

- Preserves the general learning flow, configurable official OpenAI settings (`gpt-6.2-sol/medium`, `500/day` cap), structured tables/calculator/voice transcription, immutable originals, SQLite persistence, and verified MiniSearch canonical Finance grounding from prior tasks.
- Adds the owner-approved self-complete V2 upgrade (`D-024`, R001–R004): jargon-free L1->L4 tiered Finance hooks led by the L1 2x Leveraged ETF volatility drag node (`FIN-LEVERAGE`, grounded in official SEC Investor.gov guidance & verified Zhihu URLs), `0ms` instant Card 0 binary hooks & `0ms` A/B-tailored 5-step story guides with `【关键词】` highlights, stage-routed fast generation (`low` effort for generation/audit, strict `evaluate`/`compatibility`), one-click live Zhihu question intake strip on Explore, lightweight scaffolded independent transfer anchored on real Zhihu controversies with deterministic 4-tier quantized diff feedback & strict learner-prose-only exact-quote verification, prominent Zhihu Echo draft panel, deterministic 5-node L1->L4 Capability Map + returning-user `NextBestAction` scheduling, and an isolated 5-act **Judge Tour (`评委导览`)** sandbox leading with the 2x leveraged ETF case, SEC X-Ray drawer, and L1->L4 multi-profile/24h switcher.

## Verification boundary

- `115/115` automated tests, `npm run typecheck`, `npm run build`, and `scripts/check-build.mjs` privacy checks pass.
- Live isolated `:memory:` smoke check on 2026-12-02 verified `FIN-LEVERAGE` `transfer` + `review_transfer` succeeded on first try in `26.6s` after fixing the Node 25 / OpenSSL 3.6 `X25519MLKEM768` TUN TLS hang (`src/server/network-tuning.ts`).
- Live browser walkthrough on `http://127.0.0.1:3002` timed out on origin permission approval and is recorded as not run. Owner experience trial after restarting `npm start`, hardware microphone permission, real 24h human retention, branch merge/GitHub push, and deployment remain pending owner review/authorization.

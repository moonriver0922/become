# Current Development Facts

Updated 2026-12-01 for task `2026-12-01-003-self-complete-implementation` on branch `v2/self-complete-ux` (isolated from Codex's synced `v2/finance-alpha` baseline `2fc184c`). The [task index](tasks/README.md) is the sole status authority; no release or owner acceptance is implied here.

## Implemented and checked

- Preserves the general learning flow, configurable official OpenAI settings (`gpt-6.2-sol/medium`, `500/day` cap), structured tables/calculator/voice transcription, immutable originals, SQLite persistence, and verified MiniSearch canonical Finance grounding from prior tasks.
- Adds the owner-approved self-complete V2 upgrade (`D-024`): real CLI-verified Zhihu curiosity cards with `0ms` instant Card 0 binary hooks, 4-step peeling-the-onion interactive story cards + collectible Mental Lens deck, lightweight scaffolded independent transfer (`stance` + lens checkpoints + 2–3 sentences with strict learner-prose-only exact-quote verification), prominent Zhihu Echo draft panel, cached official `zhihu-cli` question discovery adapter with verified seed fallback, deterministic 4-node Capability Map + returning-user `NextBestAction` scheduling, and an isolated 5-act **Judge Tour (`评委导览`)** sandbox with Architecture X-Ray and multi-profile/24h state switcher.

## Verification boundary

- `111/111` automated tests, `npm run typecheck`, `npm run build`, and `scripts/check-build.mjs` privacy checks pass; primary `.data/become.sqlite` matches pre-change online backup identically.
- Live browser walkthrough on `http://127.0.0.1:3002` timed out on origin permission approval and is recorded as not run. Owner experience trial, live LLM story-card quality check, hardware microphone permission, real 24h human retention, branch merge/GitHub push, and deployment remain pending owner review/authorization.

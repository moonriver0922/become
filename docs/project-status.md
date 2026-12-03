# Current Development Facts

Updated 2026-12-03 for integrity-audit & session-finish task `2026-12-03-004-integrity-audit-fixes-and-session-finish` on branch `v2/self-complete-ux` (isolated from Codex's synced `v2/finance-alpha` baseline `2fc184c` and `main` `4da614e`). The [task index](tasks/README.md) is the sole status authority; see [V2 Self-Complete Retrospective](reviews/v2-self-complete-retrospective.md) (including Cycle `F-10` external judge audit) for the complete feedback ledger. No release or premature owner acceptance is implied for pending tasks (`2026-12-02-002` was accepted on 2026-12-02 22:30 HKT).

## Implemented and checked

- Preserves the general learning flow, configurable official OpenAI settings (`gpt-6.2-sol/medium`, `500/day` cap), structured tables/calculator/voice transcription, immutable originals, SQLite persistence, and verified MiniSearch canonical Finance grounding (`FIN-PROFIT`/`FIN-EPS`/`FIN-PE` core chain + `FIN-OWNERSHIP` foundation) from prior tasks.
- Delivers `D-024` through `D-031` plus the `2026-12-03-004` integrity audit fixes on top of accepted Option A editorial aesthetics (`docs/specs/knowledge-aesthetics-standard.md` v1.1): adversarial-proof Judge Tour sandbox polarity rejection (`0%` on inverted claims) & honest Act 5 unverified-draft gating; honest user-attempt Before→After contrast (real elapsed time, actual attempt/unmet gaps, textbook reference clearly separated) + **「本轮收官 · 学习路线图位置」** session finish card; monotonic **Lv.1–Lv.4 soft mastery ladder** (preventing single-recall leapfrog); honest recognition labeling in 0-typing structured checks (zero fabricated `"已主动排除该误区"` quotes); `编辑归纳` provenance labeling + `FIN-APR-IRR` credit-card hook alignment + live search `excerpt` forwarding; exact `0%` handling across custom personal calculators (`ConceptExplorer.tsx`); isolated mid-lesson Socratic counter-questions (`side_question`); inline formula rigor; interactive Wikipedia glossary popovers; read-only official Zhihu synergy; and 3-layer Cognitive Revision Archive.

## Verification boundary

- `121/121` automated tests (all 106 original baseline tests + `SC-01..SC-23` + `AE-01..AE-05` + `TG-01..TG-06` + `DR-01..DR-04` + `V3S1-01..V3S1-05` + `IA-01..IA-07`), `npm run typecheck`, `npm run build`, and `scripts/check-build.mjs` privacy checks pass.
- Per `D-031` (2026-12-03), verified commits on `v2/self-complete-ux` are automatically synced non-force to private `origin/v2/self-complete-ux` while keeping `main` (`4da614e`) and `v2/finance-alpha` (`2fc184c`) untouched.
- Zero extra paid OpenAI API calls were spent for `2026-12-03-004`.
- Open strategic items awaiting owner decision/execution: (1) public Web Demo deployment / default-branch strategy for hackathon judges; (2) real Day-1→Day-2 human before/after evidence; (3) owner restart trial & acceptance of pending tasks.

# Self-Complete Low-Friction Experience & Judge Tour Implementation Specification

- Task ID: 2026-12-01-003-self-complete-implementation
- Created: 2026-12-01 (Asia/Hong_Kong, UTC+8)
- Spec version: v3
- Request source: owner's explicit execution approval (`"可以开始执行了"`) on 2026-12-01 (`v1`), owner's live-trial UX feedback (`v2`), and owner's approval (`"认可"`) on 2026-12-01 22:09 UTC+8 (`v3`: stage-based reasoning effort, slimmed dynamic guide + 0ms instant Finance 5-step story guides, IPv4-first connect-timeout fix, and widened Zhihu CLI timeout).
- Authorization: implement Slices 1–4 sequentially on dedicated branch `v2/self-complete-ux` (keeping Codex's synced `v2/finance-alpha` at `2fc184c` untouched), preserving existing OpenAI credentials/model/500-day cap, `.data/become.sqlite` records, and zero remote pushes or public deployments.
- [Plan](plan.md) · [Execution log](log.md) · Task index: `docs/tasks/README.md`

## Background and goal

Deliver the full self-complete V2 product upgrade specified in [become-v2-self-complete-design.md](../../specs/become-v2-self-complete-design.md) across four sequential vertical slices:
1. Real Zhihu curiosity hooks + low-friction 4-card interactive micro-lesson + collectible Mental Lens;
2. Lightweight scaffolded independent transfer (`1A`: stance + lens checkpoints + 2–3 sentences) + server-side Zhihu CLI question discovery + exact-quote integrity strictly over learner prose + Zhihu contribution echo;
3. Deterministic cross-session node capability graph (`unseen` -> `guided` -> `independent` -> `retained` / `needsConsolidation`), returning-user `NextBestAction`, Mental Lens Deck, and cascade-safe deletion recomputation;
4. Isolated 3-Minute **Judge Tour (`评委导览通道`)** with 5 interactive acts, Architecture X-Ray, and profile/24h state switcher.

## Scope

- Deliverables:
  - Verified real Zhihu question hooks & instant Card 0 starters in `src/domains/finance/pack.json` and `src/domain/curriculum.ts` (keeping `pack.nodes.filter(n => n.core)` unchanged and all passage SHA-256 hashes valid).
  - Additive Zod contracts in `src/domain/general.ts` (`diagnosticChoice`, `storyCards`, `mentalLens`, `stanceOptions`, `originQuestion`, `targetQuestion`, `learnerProse` quote isolation).
  - Deterministic cross-session learner model in `src/domain/learner-model.ts` (node tiers, prerequisite status, Mental Lens deck, `NextBestAction` scheduler, cascade-safe deletion recomputation).
  - Thin cached official `zhihu-cli` question discovery/matching adapter in `src/server/zhihu/questions.ts` with verified seed fallback and exposure filtering.
  - Updated orchestration/prompts in `src/server/learning-app.ts` and `src/server/learning-store.ts`.
  - Upgraded Chinese UI in `app/workspace.tsx`, `app/components/{Explore,Studio,Growth,Answer,JudgeTour}.tsx`, and `app/globals.css`.
  - Comprehensive unit, integration, adversarial, and UI regression tests covering all slices plus zero regressions across the existing 106 tests.
- Outside this task:
  - Modifying `v2/finance-alpha` or `main`, pushing to GitHub, public deployment, auto-publishing to Zhihu, or mutating real user records in `.data/become.sqlite`.

## Acceptance criteria

| ID | Input / action / check | Observable expected result |
| --- | --- | --- |
| SC-01 | Click a Finance Zhihu curiosity card or submit any free topic | Finance card opens Card 0 binary intuition hook instantaneously (`0ms` model wait) with real verified `zhihu.com/question/...` provenance; free topic enters the same low-friction binary + story-card workflow without claiming Finance certification |
| SC-02 | Walk through `guide` story cards (`analogy`, `mechanism`, `binaryCheck`, `mentalLens`) | Progressive card-by-card rendering, instant binary feedback without forced essay retries, canonical source links preserved, and Mental Lens earned & stored; legacy sessions still render cleanly |
| SC-03 | Submit scaffolded independent transfer (`stance` + optional checkpoints + short reasoning prose) | Program enforces exact-substring quote checks strictly against learner-authored reasoning prose (`learnerProse`), never crediting UI stance labels; valid submission earns `Independent` evidence and surfaces **Echo & Respond on Zhihu** draft + canonical link |
| SC-04 | Complete multiple sessions, delayed recall, and session deletion | `learner-model.ts` deterministically derives `unseen`/`guided`/`independent`/`retained`/`needsConsolidation`, populates `Explore` `NextBestAction` for returning learners, renders 4-node Capability Map + Mental Lens Deck in `Growth`, and recomputes cleanly with zero ghost mastery upon session deletion |
| SC-05 | Query real Zhihu questions via `src/server/zhihu/questions.ts` | Official `zhihu-cli` adapter returns canonical `https://www.zhihu.com/question/...` items with TTL caching and exposure exclusion, and degrades honestly to verified seeds when unconfigured or rate-limited |
| SC-06 | Walk through all 5 acts of `评委导览` (`JudgeTour`) and toggle profile/24h switcher & X-Ray drawer | Judges experience the full 5-act loop, anti-reskin veto vs. valid transfer comparison, quote-backed grading pass/fail comparison, and multi-profile/24h scheduling shifts in <3 minutes with zero mutations to `.data/become.sqlite` and zero private server markers in client bundles |
| SC-07 | Full verification gate | All 106 existing tests + new slice regressions pass, `npm run typecheck`, `npm run build` (including `scripts/check-build.mjs`), isolated live/CLI checks where applicable, and operated browser verification pass |
| SC-08 | Visual emphasis & keyword highlighting | Key concepts marked with `【关键词】` (and contrast metrics) render as tinted pill highlights with strong visual hierarchy across teaching cards, feedback, and Judge Tour |
| SC-09 | Concise natural tone & minimal small text | Stage prompts forbid AI filler/clichés; UI eliminates redundant `.caption`/parenthetical disclaimers so screens provide clean guidance without visual clutter |
| SC-10 | Richer principle & case pacing | Interactive micro-lesson expands to 5 comfortable visual steps (analogy + key contrasts -> dual-column mechanism + structured principle points -> 3-step real-case anatomy walkthrough -> 2 progressive binary checks -> Mental Lens) for deeper input without prose walls |
| SC-11 | Quantized tiered result & right/wrong diff | Program deterministically derives an honest 0–100% completion score and 4-tier visual verdict (`<40%`, `40–69%`, `70–89%`, `90–100%`) with tier-specific natural copy, followed by a visual side-by-side / split breakdown of what was right vs. what needs work (preserving strict `eligible` evidence rules) |
| SC-12 | Stage-based reasoning effort | Fast stages (`plan`, `guide`, `coach`, `transfer`, `review_transfer`) step `medium`/`high` down to `low` effort while preserving full configured effort for `evaluate` & `compatibility` (and preserving `auto`/`none`/`low` verbatim); `stamp.effort` records actual effort used |
| SC-13 | 0ms instant 5-step guides for Finance nodes + slim dynamic guide | Clicking A/B on Card 0 for curated Finance nodes opens a tailored, canonically source-verified 5-step micro-lesson in `<5ms` without blocking on OpenAI; dynamic `guide` prompt trims duplicate legacy prose to cut token latency |
| SC-14 | Transport & Zhihu CLI timeout resilience | `learning-model.ts` enables Node built-in IPv4-first DNS + 500ms Happy Eyeballs timeout to avoid 10s Undici IPv6 connect hangs; `zhihu-cli` discovery timeout widens from `10s/12s` to `28s/30s` while staying non-blocking |

## Discipline impact

| Discipline | Required output |
| --- | --- |
| Product | Cohesive 6-pillar adult learning experience + 3-minute hackathon Judge Tour |
| Design | Low-friction binary/card interactions, visual Capability Map, Mental Lens Deck, Zhihu Echo panel, calm green/ivory styling |
| Engineering | Additive contracts, deterministic learner projection, cached `zhihu-cli` adapter, isolated Judge Tour sandbox, clean branch `v2/self-complete-ux` |
| Testing | Automated tests for every slice + regression preservation of all 106 baseline tests + artifact privacy check + browser walkthrough |
| Maintenance | Preserved `.data/become.sqlite` (online backup verified), zero model/budget changes, clear Antigravity-vs-Codex Git history |

## Spec change history

| Version / date | Change | Authorization |
| --- | --- | --- |
| v1 / 2026-12-01 | Initial implementation specification on `v2/self-complete-ux` | Owner explicit approval on 2026-12-01 |
| v2 / 2026-12-01 | Added SC-08..SC-11 incorporating owner's 6 live-trial UX refinements (keyword visual highlights, anti-AI-cliché & low small-text clutter, richer 5-step principle/case input pacing, deterministic tiered percentage + right/wrong diff feedback) | Owner live-trial feedback on 2026-12-01 21:43 UTC+8 |
| v3 / 2026-12-01 | Added SC-12..SC-14 addressing latency and timeouts (stage-based effort routing, 0ms instant Finance 5-step guides + slim dynamic guide, IPv4-first connect tuning, 28s/30s Zhihu CLI timeout) | Owner explicit approval (`"认可"`) on 2026-12-01 22:09 UTC+8 |

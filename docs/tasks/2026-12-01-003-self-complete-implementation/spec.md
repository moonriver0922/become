# Self-Complete Low-Friction Experience & Judge Tour Implementation Specification

- Task ID: 2026-12-01-003-self-complete-implementation
- Created: 2026-12-01 (Asia/Hong_Kong, UTC+8)
- Spec version: v6
- Request source: owner's approval (`v1`), live-trial UX feedback (`v2`), latency fix approval (`v3`), product-appeal feedback (`v4`), transfer hang report (`v5`), and owner's screenshot UX critique on 2026-12-02 16:15 UTC+8 (`v6`: independent transfer card readability/hierarchy is poor with inverted table/text order and inconsistent font sizes; Step 1 stances and Step 2 checkboxes lack discrimination so users blindly select all without thinking; free-text box must be truly optional before & after so users can submit without typing; prompt/copy still has noticeable AI flavor).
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
| SC-15 | Zero-jargon L1 Leveraged ETF node & canonical SEC grounding | Pack includes `FIN-LEVERAGE` (`level: 1`, `stageLabel: "L1 · 新手破冰"`) backed by official U.S. SEC / Investor.gov Leveraged & Inverse ETFs guidance, SHA-256 passage hashes, verified real Zhihu URLs, and 0ms instant 5-step guide (`100 -> 80 -> 96` volatility drag); existing 3-core-node chain remains intact |
| SC-16 | Tiered jargon-free hooks (L1 -> L4) on Explore & Growth | All 5 nodes present compelling jargon-free everyday/real-market headlines grouped by growth stage (`L1 新手破冰` -> `L2 看穿假象` -> `L3 进阶拆解` -> `L4 老手排雷`), introducing formal terms after intuition rather than at the door |
| SC-17 | Live Zhihu real-question intake & real-controversy transfer | Explore includes a live Zhihu real-question discovery strip (`zhihu_discover`) that lets users click any fetched real Zhihu question to start exploring; transfer prompts forbid fictional textbook company names and anchor directly on real-world/Zhihu controversies |
| SC-18 | Flagship Judge Tour refresh | Judge Tour showcases the irresistible `FIN-LEVERAGE` 2x leveraged ETF hook (`跌 10% 再涨 10% 怎么还亏？`), SEC Leveraged ETF X-Ray hashes, 3-tier quantized grading, and L1 -> L4 tiered growth progression |
| SC-19 | Node/OpenSSL TLS ClientHello compatibility on TUN networks | Dedicated `src/server/network-tuning.ts` normalizes Node's `tls.DEFAULT_ECDH_CURVE` from `"auto"` / ML-KEM to classical TLS 1.3 curves (`X25519:P-256:P-384`) alongside IPv4-first DNS + 500ms Happy Eyeballs across all OpenAI server entrypoints (`learning-model.ts`, `gateway.ts`, `transcription.ts`, API routes), eliminating 10s `UND_ERR_CONNECT_TIMEOUT` hangs on macOS TUN networks |
| SC-20 | Slim transfer prompt envelopes & transparent transfer error UX | `transfer` and `review_transfer` LLM envelopes send compact recent-exposure summaries (last 10 exposures: title/form/operation/question/short context) while server-side `assertFreshTask` continues checking all 30 full exposures; `Studio.tsx` surfaces the sanitized `s.error` message directly on the Lens card instead of hiding it behind a generic placeholder; isolated live verification confirms `FIN-LEVERAGE` `transfer` + `review_transfer` completes cleanly on first attempt |
| SC-21 | Readable unified Independent Task Card & de-AI-ified natural copy | `TaskMaterial` renders `material` BEFORE `tables` (fixing inverted "如下表" order); `Studio` keeps the reference Mental Lens collapsed by default and moves `材料说明` out of the main flow; `TaskCard` uses calm uniform typography; `transfer` prompts ban AI meta-labels (`模拟评论`, `教学情境`, `审的是这条理由...`, `不必给买卖建议`) and cap `context`, `material`, and `question` to crisp human-readable sentences |
| SC-22 | Genuine thinking discrimination (mixed truth + traps, no blind select-all) | `taskSchema` supports private `recommendedStance` and `diagnosticOptions` (4–5 short statements mixing 2–3 sound reasons with 2 tempting traps, interleaved server-side; `publicTask()` strips `recommendedStance`, `isTrap`, and `why`); Step 1 requires sharply contrasting stances and Step 2 presents the mixed board so blindly selecting all traps fails honestly with clear right-vs-wrong diff feedback |
| SC-23 | Optional text/voice input before & after (0-typing submission supported) | Both Card 0 diagnostic (front) and Independent Transfer (back) allow completing and submitting with zero typing via structured judgment + discriminating picks, while keeping optional typed/voice reasoning cleanly available; structured-only submissions evaluate deterministically against frozen private `recommendedStance` & `diagnosticOptions` in 0ms while prose submissions retain strict exact-quote verification over `learnerProse` |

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
| v4 / 2026-12-01 | Added SC-15..SC-18 replacing jargon-first textbook cards with a zero-jargon L1->L4 growth ladder led by real-world 2x leveraged ETF volatility drag (SEC Investor.gov), live Zhihu real-question intake on Explore, real-controversy transfer prompts, and refreshed Judge Tour flagship case | Owner feedback on 2026-12-01 22:38–22:42 UTC+8 |
| v5 / 2026-12-02 | Added SC-19..SC-20 fixing Node v25 / OpenSSL 3.6.1 `X25519MLKEM768` TLS ClientHello hang on TUN networks (`UND_ERR_CONNECT_TIMEOUT`), slimming LLM `exposureHistory` envelopes during `transfer`/`review_transfer`, and surfacing sanitized transfer errors clearly in `Studio.tsx` | Owner bug report on 2026-12-02 15:47 UTC+8 |
| v6 / 2026-12-02 | Added SC-21..SC-23 redesigning Independent Transfer readability & typography (material-before-table order, collapsed lens, de-AI-ified prompts), replacing all-true checkpoints with genuine contrasting stances + mixed truth/trap `diagnosticOptions` (private answer key stripped from public DTO), and making typing/voice optional before & after with deterministic 0ms structured evaluation | Owner screenshot feedback on 2026-12-02 16:15 UTC+8 |

# Become V2 Self-Complete Sprint & Implementation Plan

- Version: v1 / 2026-12-01 (UTC+8)
- Design baseline: [Self-complete specification](../specs/become-v2-self-complete-design.md) · [Decision D-024](../decisions.md)
- Execution discipline: sequential implementation, additive schema evolution, existing stack (`Next 16`, `React 19`, `TypeScript 7`, `Zod 4`, `node:sqlite`, `MiniSearch 7.2.0`, official `zhihu-cli 0.6.3`), isolated QA persistence, zero automatic model retries, and preserved `gpt-6.2-sol/medium` + `500/day` settings.

## Reuse and candidate evaluation

| Capability needed | Inspected candidates | Decision & rationale |
| --- | --- | --- |
| Story-card lesson & scaffolded transfer contracts | (a) Separate V2 tables/routes; (b) Additive Zod schemas inside `src/domain/general.ts` + `LearningStore` snapshots | Choose **(b)**: preserves existing idempotency, leases, checksum verification, and 100% compatibility with saved Task 005/007 sessions |
| Real Zhihu question hooks & matching | (a) Custom HTTP/OAuth scraper; (b) Official installed `zhihu-cli 0.6.3` (`question_discovery` / `zhihu_search`) + CLI-verified seed questions in `pack.json` | Choose **(b)**: verified in Phase 01 (`Code 0`), zero unapproved personal-scope OAuth, instant offline/no-key fallback with real canonical URLs |
| Cross-session node states & NextBestAction | (a) Scalar LLM mastery score; (b) Separate mutable SQLite profile rows; (c) Deterministic derivation over committed sessions/attempts/recalls in `LearningStore` | Choose **(c)** (with optional cached view inside transaction): guarantees atomic consistency, zero ghost mastery after session deletion, and inspectable scheduling reasons |
| Judge Tour (`评委导览通道`) | (a) Mutating real `.data/become.sqlite` timestamps; (b) Isolated read-only/ephemeral sandbox dataset with optional live-API tryout | Choose **(b)**: prevents any corruption of real learner records or falsified 24h human retention evidence, and works immediately even without local credentials |

---

## Staged vertical implementation slices

### Slice 1 — Real Zhihu Curiosity Hooks & Low-Friction Story-Card Micro-Lesson

- **Goal**: eliminate blank-page test fatigue and textbook labels across both Finance nodes and arbitrary free-topic exploration.
- **Concrete changes**:
  1. Run bounded official `zhihu-cli` discovery for remaining Finance nodes (`FIN-OWNERSHIP`, `FIN-PROFIT`, `FIN-EPS`) to record real verified `zhihu.com/question/...` hooks alongside existing Phase 01 `FIN-PE` URLs in `src/domains/finance/pack.json`, plus instant Card 0 binary hooks (`0ms` entry).
  2. Extend `planSchema` and `guideSchema` additively in `src/domain/general.ts` with `diagnosticChoice` (`optionA`/`optionB`), progressive `storyCards` (`analogy`, `mechanism` dual-column contrast, `binaryCheck` with instant client-side feedback), and collectible `mentalLens` (`corePrinciple`, `trapVsTruth`, `checkpoints`).
  3. Update `src/server/learning-app.ts` stage prompts so both curriculum nodes and arbitrary topics generate vivid, concise (<150 chars/card) peeling-the-onion explanations rather than walls of prose, while preserving canonical source-passage coverage checks.
  4. Upgrade `Explore.tsx` and `Studio.tsx` to render engaging real-question curiosity cards, 1-click intuition hooks, step-by-step story cards, instant binary check reveals, and the earned Mental Lens card (while keeping backward rendering for legacy sessions).
- **Gate**: unit/integration tests for additive schemas, legacy session compatibility, source coverage, and browser walkthrough confirming <10s zero-typing progression through teaching cards.

### Slice 2 — Scaffolded Independent Transfer, Exact-Quote Integrity & Zhihu Echo

- **Goal**: keep independent transfer lightweight (`1A`), rigorous, and bookended with real Zhihu questions and contribution drafts.
- **Concrete changes**:
  1. Add thin server-side `src/server/zhihu/questions.ts` wrapping official `zhihu-cli` discovery/search with local TTL cache, exposure filtering (never reusing a taught question as unassisted certification), and graceful fallback to verified pack questions when `ZHIHU_ACCESS_SECRET` is absent.
  2. Extend `taskSchema` and `Answer.tsx` for independent transfer with `stanceOptions`, `MentalLens` sidebar scaffold, and 2–3 sentence typed/voice reasoning input.
  3. Enforce in `learning-store.ts` / `learning-app.ts` that `evaluate` checks exact substring `quote` strictly against the learner's own written/transcribed reasoning text, never crediting pre-supplied stance labels.
  4. Elevate **Echo & Respond on Zhihu** in `Studio.tsx` completion view: structured draft assembly strictly from the learner's verified reasoning, editable save, copy-to-clipboard, and canonical external Zhihu question link.
- **Gate**: adversarial tests proving stance-only or unsupported prose cannot earn `Independent` evidence; live/fixture Zhihu question matching and exposure tracking verified.

### Slice 3 — Deterministic Node Capability Graph, Mental Lens Deck & Returning-User Flow

- **Goal**: substantiate Become's long-term learning claim across sessions (`Explore` + `Growth`).
- **Concrete changes**:
  1. Implement `src/domain/learner-model.ts` computing per-node tiers (`unseen` -> `guided` -> `independent` -> `retained`, plus `needsConsolidation`), prerequisite checks, collected `MentalLens` cards, and deterministic `NextBestAction` (resume -> due 24h recall -> prerequisite/next reachable node -> fresh question).
  2. Update `Explore.tsx` to surface `NextBestAction` prominently for returning learners while keeping first-time onboarding uncluttered.
  3. Upgrade `Growth.tsx` into three clear sections: visual **4-Node Capability Map**, **Mental Lens Deck** (covering both Finance and general topics), and **24h Recall & Evidence/Draft Archive** with cascade-safe deletion recomputation.
- **Gate**: multi-session state transition tests (3 linked sessions + restart + recall pass/fail + session deletion recomputation with zero ghost certification).

### Slice 4 — Isolated 3-Minute Judge Tour (`评委导览通道`) & End-to-End Verification

- **Goal**: let competition judges experience and verify the entire architecture in 3 minutes without mistaking Become for a prompt wrapper.
- **Concrete changes**:
  1. Build `app/components/JudgeTour.tsx` (and read-only `src/domain/judge-sandbox.ts` fixtures built from real verified Zhihu provenance, canonical source hashes, and genuine model/evaluator traces) accessible from the top header.
  2. Wire the **5-Act Interactive Walkthrough**: (1) Real Zhihu Question -> Node Graph, (2) Story-Card Lesson + Mental Lens, (3) Anti-Reskin Gate Veto Comparison + Live/Instant Quote-Backed Grading Comparison, (4) Profile & 24h Time-State Switcher (`Novice` / `Intermediate` / `24h Due Recall`) showing live scheduling & question-match shifts, (5) Zhihu Draft Echo.
  3. Add the collapsible **Architecture X-Ray** drawer displaying actual SHA-256 source digests, frozen rubric criteria, transfer dimension diffs, and state-machine transitions, with an explicit sandbox isolation banner.
  4. Run full regression suite, `typecheck`, `build`, `check:artifacts`, isolated live model/CLI verification, and operated desktop/narrow browser walkthrough.
- **Gate**: 100% existing + new automated tests pass, zero `.data/become.sqlite` pollution from Judge Tour, zero secret/private-marker leaks in client bundle, and complete 3-minute browser tour verified.

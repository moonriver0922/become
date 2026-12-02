# Tiered Growth Ladder, 12-Node Knowledge Library & Official Zhihu Synergy Spec (`v1`)

- Task ID: `2026-12-02-003-tiered-growth-and-topic-expansion`
- Branch: `v2/self-complete-ux`
- Governance basis: `D-025` (Option A editorial standard), `D-026`, `D-027` (owner choices A1 + A2 + A3 on 2026-12-02 22:35 HKT).
- [Plan](plan.md) · [Log](log.md)

## Purpose

Solve two bottlenecks identified by the owner after accepting the knowledge aesthetics elevation (`2026-12-02-002`):
1. **Progressive growth & adaptive friction**: Give learners a clear, honest `Lv.1 → Lv.4` mastery ladder derived from real verified progress that adapts entry recommendations and terminology density (zero unexplained textbook jargon at Lv.1, progressively deeper institutional vocabulary at Lv.3–Lv.4) without childish gamification or hard locks.
2. **Topic breadth, readable knowledge library & official Zhihu synergy**: Expand verified topics from 5 to 12 diverse real-world financial/economic nodes spanning personal finance, fixed income, credit/insurance IRR, FX carry, equities, fees, and portfolio diversification — paired with interactive SVG micro-simulators, readable canonical source briefs, and full read-only integration of official `zhihu-cli` (`question recommend`, `search zhihu`, `question answers`).

## Requirements & Observable Acceptance Criteria

- **TG-01 (Deterministic Lv.1–Lv.4 Learner Level & Soft Ladder)**:
  - `deriveLearnerProgress()` (`src/domain/learner-model.ts`) deterministically derives `learnerLevel` (`1 | 2 | 3 | 4`), `levelTitle`, `terminologyPolicy`, `nextLevelRequirement`, `completedByLevel`, and `recommendedNodeIds` strictly from verified session evidence (`Independent` / `Retained` / `guided`), recomputing cleanly with zero ghost progress after session deletion.
  - Explore renders a calm **Lv.X 认知阶梯** header + level filter tabs (`全部` / `Lv.1` / `Lv.2` / `Lv.3` / `Lv.4`), prioritizing the learner's current-level unseen nodes while never hard-locking higher-level nodes.
  - Growth renders the **Lv.1 → Lv.4 成长阶梯** grouped cleanly by level alongside the Cognitive Revision Archive and Concept Card Deck.
- **TG-02 (Runtime Adaptive Terminology Density in AI Prompts)**:
  - `src/server/learning-app.ts` injects the learner's derived `learnerLevel` (`1..4`) and corresponding terminology policy into `plan`, `guide`, `coach`, and `transfer` prompts (`Lv.1` bans unexplained textbook jargon; `Lv.2` bridges everyday cash flows to foundational terms; `Lv.3–Lv.4` engages formal analytical vocabulary).
- **TG-03 (12-Node Pan-Finance Canonical Knowledge Pack)**:
  - `src/domains/finance/pack.json` expands from 5 to 12 validated nodes (`FIN-LEVERAGE`, `FIN-OWNERSHIP`, `FIN-INFLATION`, `FIN-BOND-RATE` at Lv.1; `FIN-PROFIT`, `FIN-APR-IRR`, `FIN-FX-CARRY` at Lv.2; `FIN-EPS`, `FIN-DIVIDEND-TRAP`, `FIN-INDEX-FEE` at Lv.3; `FIN-PE`, `FIN-DIVERSIFY` at Lv.4), each bound to real public official sources with exact SHA-256 passage hashes and verified Zhihu question URLs.
  - Preserves all baseline invariants: `core` nodes remain strictly `["FIN-PROFIT", "FIN-EPS", "FIN-PE"]`, `nodes[0]` remains `FIN-OWNERSHIP`, `getFinanceCatalog().length === 3`, all existing passage hashes unchanged.
- **TG-04 (0ms Instant Option-A Editorial Guides & Anti-Slop Compliance Across All 12 Nodes)**:
  - `src/domains/finance/instant-guides.ts` provides A/B-tailored 5-step Option A editorial guides for all 12 nodes with zero banned tabloid/juvenile words and zero exclamation marks (`！`).
- **TG-05 (Expanded Interactive SVG Micro-Simulators & Readable Knowledge Library Briefs)**:
  - `app/components/ConceptExplorer.tsx` expands deterministic zero-dependency interactive SVG visualizers to cover key mathematical mechanisms across levels (`FIN-LEVERAGE`, `FIN-OWNERSHIP`, `FIN-INFLATION`, `FIN-BOND-RATE`, `FIN-PROFIT`, `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-EPS`, `FIN-INDEX-FEE`, `FIN-PE` — with pure tested calculation helpers).
  - Canonical public node articles/briefs (`readingBrief` / `SourceDisclosure` expansion) are readable cleanly in Studio & Explore/Growth without leaking private rubrics, reference answers, or canonical raw passage grading text banned by `scripts/check-build.mjs`.
- **TG-06 (Full Read-Only Official Zhihu Platform Synergy)**:
  - Extend `src/server/zhihu/questions.ts` (or companion module) with cached, bounded, sanitized adapters for:
    1. `searchZhihuContent({ query, count })` (`zhihu-cli search zhihu`): returns high-signal Zhihu Q&A and columns (`VoteUpCount`, `AuthorName`, `AuthorBadgeText`, `ContentType`, `excerpt`, canonical URL), filtering ad noise and falling back cleanly when unconfigured/offline.
    2. `fetchZhihuAnswerSummaries({ questionUrl, limit })` (`zhihu-cli question answers`): returns up to 3 concise real community answer summaries for a Zhihu question URL, cached for 15 minutes, graceful empty fallback if unavailable.
  - Expose new read-only API actions (`zhihu_search`, `zhihu_answers`) in `src/server/learning-app.ts` / `app/api/action/route.ts` with local origin guard.
  - Explore upgrades the Zhihu plaza with **Lv.1–Lv.4 level-matched topic chips + custom Zhihu search box** showing real high-vote Q&A & articles with one-click `"切入拆解 →"` launch.
  - Studio surfaces a calm collapsible **「知乎原帖正在讨论什么」** community-perspectives card when a session has a Zhihu `originQuestion.url` (strictly labeled as community opinions, never authoritative grading sources, never counted toward `learnerProse` exact-quote verification, never auto-posting).
- **TG-07 (Regression, Privacy & Build Safety)**:
  - All 106 original baseline tests + existing `SC-01..SC-23` / `AE-01..AE-05` + new `TG-01..TG-06` tests pass; `npm run typecheck` and `npm run build` (`scripts/check-build.mjs`) pass with zero private leaks; `.data/become.sqlite` untouched.

## Discipline Impact
- **Product**: Multi-level adult curriculum progression (12 topics across 6 financial sub-domains) + real community debate motivation.
- **Design**: Calm editorial level indicator, 4-tier topic filtering, interactive SVG explorers across levels, live Zhihu search plaza, collapsible community-perspectives card, readable source brief drawer.
- **Engineering**: `pack.json`, `curriculum.ts`, `finance-pack.ts`, `learner-model.ts`, `instant-guides.ts`, `learning-app.ts`, `src/server/zhihu/questions.ts`, `ConceptExplorer.tsx`, `Explore.tsx`, `Studio.tsx`, `Growth.tsx`, `SourceDisclosure.tsx`, `globals.css`.
- **Testing**: Expanded unit/SSR/lint/mock-CLI tests covering all 12 nodes, level derivation, adaptive terminology prompt injection, SVG simulator math, Zhihu search/answer parsing & fallback, and build privacy scan.
- **Maintenance**: Bounded cached CLI invocations (15-min TTL, 28s timeout, honest fallback), zero new npm dependencies, zero OpenAI quota spend during tests.

## Risks & Mitigations
- **Pack hash / baseline regression risk**: Use a Node script to compute exact SHA-256 hashes for all new passages and preserve `nodes[0] = FIN-OWNERSHIP` and `core = [FIN-PROFIT, FIN-EPS, FIN-PE]`.
- **Zhihu CLI latency / offline failure**: Keep all Zhihu API calls lazy/on-demand (never blocking `create` or SSR), 15-min in-memory cache, graceful fallback to verified local seed pool.
- **Community summary vs grading integrity**: Never merge Zhihu answer summaries into `grounding.resources`, `frozenTask`, or `learnerProse`.

# Self-Complete Low-Friction Experience & Judge Tour Design Specification

- Task ID: 2026-12-01-002-self-complete-design
- Created: 2026-12-01 (Asia/Hong_Kong, UTC+8)
- Spec version: v1
- Request source: user request on 2026-12-01 asking for a PM/Designer audit followed by a comprehensive, self-complete product/design proposal and execution plan (`1A`, `2A`, `3A`, interactive story-card teaching, six-pillar long-term loop, and dedicated Judge Tour).
- Authorization: prepare and record the complete design specification, decision entry, and staged implementation plan without modifying application runtime code yet. Runtime implementation awaits owner confirmation of this design/plan.
- [Plan](plan.md) · [Execution log](log.md) · Task index: `docs/tasks/README.md`

## Background and goal

The owner's personal use and PM/Designer review identified four concrete product gaps despite passing technical checks in Task 005/007:
1. Early stages felt like consecutive essay exams ("all testing, nothing learned") with high blank-page friction and dense single-block explanations.
2. Curriculum entry titles (*EPS*, *P/E*) felt like dry textbooks after work rather than curiosity triggers.
3. Zhihu integration sat at the tail end as an optional draft box rather than bookending the journey from a real community question to a grounded personal answer.
4. Normal multi-day pacing hides Become's strongest engineering mechanisms from hackathon judges reviewing the app for only a few minutes.

This task delivers a unified, self-complete product/architecture design and four-slice implementation plan that lowers user friction while preserving every long-term claim (curiosity, teaching, feedback, capability growth, community contribution, immutable records) and adding an isolated 3-Minute Judge Tour.

## Scope

- Deliverables:
  - Durable decision record `D-024` in `docs/decisions.md`.
  - Complete product, UX, domain, learner-model, Zhihu bookend, and Judge Tour specification in `docs/specs/become-v2-self-complete-design.md`.
  - Staged four-slice implementation & reuse plan in `docs/plans/become-v2-self-complete-plan.md`.
  - Task records (`spec.md`, `plan.md`, `log.md`) and updated `docs/tasks/README.md`.
- Outside this task:
  - Editing `app/`, `src/`, `tests/`, `.data/`, or `.env.local` (deferred to authorized execution slices after owner review).
  - Public deployment, automatic Zhihu posting, or GitHub push.
- Dependencies and prerequisites:
  - Verified Phase 01 Zhihu API findings (`docs/research/v2-phase01-capabilities.md`) and Task 005 Finance grounding baseline (`v2/finance-alpha` at `2fc184c`). No blocker for completing this design and plan.

## Acceptance criteria

| ID | Input / action / check | Observable expected result |
| --- | --- | --- |
| AC-01 | Trace all owner-confirmed pain points and `1A/2A/3A` choices | Specification explicitly resolves essay-exam fatigue, dry textbook framing, disconnected Zhihu bookends, new-vs-returning user adaptation, long-term growth visibility, and Judge Tour visibility |
| AC-02 | Inspect pedagogical & assessment self-completeness | Early stages use binary intuition hooks (`A/B`, `Yes/No`) + progressive story cards + collectible Mental Lens; final stage uses stance + 2–3 sentence learner prose with exact-quote verification restricted to learner-authored prose |
| AC-03 | Inspect long-term & Zhihu bookend coherence | Specification defines verified/live Zhihu question entry & exit, deterministic node mastery (`unseen` -> `guided` -> `independent` -> `retained` + `needsConsolidation`), `NextBestAction` scheduling, Mental Lens deck, and cascade-safe deletion |
| AC-04 | Inspect Judge Tour isolation & honesty | Judge Tour exposes the 5-act loop, Architecture X-Ray, and profile/24h state switcher inside an explicitly labeled sandbox without mutating local learner data or claiming simulated human retention |
| AC-05 | Inspect reuse assessment, staged plan, and repository cleanliness | Reuse choices are documented before code; 4 vertical implementation slices have concrete gates; `app/` and `src/` remain untouched in this planning run; all relative markdown links resolve |

## Discipline impact

| Discipline | Impact and required output |
| --- | --- |
| Product | Aligns short-session cognitive reward (Mental Lens + real Zhihu question resolution) with long-term capability growth and competition storytelling |
| Design | Replaces consecutive blank textareas with 1-click intuition hooks, 80–150-char peeling-the-onion cards, scaffolded independent input, visual Capability Map, and a 5-act Judge Tour + X-Ray drawer |
| Engineering | Defines additive Zod contracts, deterministic node-state projection over `LearningStore`, thin `zhihu-cli` discovery adapter with verified seed fallback, and isolated Judge Tour sandbox |
| Testing | Defines slice gates covering legacy snapshot compatibility, stance-vs-prose quote integrity, 3-session deterministic scheduling, deletion recomputation, and Judge Tour zero-pollution checks |
| Maintenance | Preserves `gpt-6.2-sol/medium`, `500/day` ceiling, `0` auto retries, `.data` safety, and offline/no-key resilience for curated hooks and Judge Tour |

## Approach, risks, and open decisions

- **User-confirmed decisions (`D-024`)**: `1A` (binary/card learning + lightweight scaffolded final response), `2A` (relatable real Zhihu business/wealth pitfalls backed by canonical sources + retained free exploration), `3A` (hackathon completeness priority + dedicated Judge Tour), and interactive story-card teaching for self-complete long-term claims.
- **AI technical/design proposals**: 4-card story structure (`hook` -> `analogy/mechanism` -> `binaryCheck` -> `mentalLens`), instant `0ms` Card 0 entry for curated hooks, deterministic node projection over committed snapshots, and ephemeral `judge-sandbox` namespace.
- **Key risk & mitigation**: simplifying early stages must not weaken independent evidence integrity; mitigated by keeping program-controlled canonical rubrics, dual-layer anti-reskin audits, and exact-quote checks strictly over learner-authored reasoning prose.
- **Open decisions**: owner review of this specification and four-slice implementation plan before coding begins.

## Spec change history

| Version / date | Before-and-after difference and reason | Authorization / confirmation source |
| --- | --- | --- |
| v1 / 2026-12-01 | Initial design & sprint-planning specification reconciling owner PM/Designer review (`D-024`) | Owner explicit instruction on 2026-12-01 |

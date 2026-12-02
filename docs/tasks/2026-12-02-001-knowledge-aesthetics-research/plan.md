# Knowledge Aesthetics Research & Editorial Standard Plan

- Task ID: 2026-12-02-001-knowledge-aesthetics-research
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: `v2/self-complete-ux` clean at `c6d4ae8` (`116/116` tests passing).
- Affected files/modules:
  - `docs/specs/knowledge-aesthetics-standard.md`
  - `docs/tasks/2026-12-02-001-knowledge-aesthetics-research/{spec,plan,log}.md`
  - `docs/tasks/README.md`
  - User-facing Chinese synthesis artifact (`knowledge_aesthetics_research_zh.md`)

## Steps

- [x] 1. Conduct broad web research across 6 tracks: interactive explainers (*Explorable Explanations*, Nicky Case, Bartosz Ciechanowski, *The Pudding*), STEM intuition craft (*3Blue1Brown*, *Brilliant.org* critiques), high-taste financial journalism (*Matt Levine*, *The Economist*, *FT*, *晚点*, *远川*), cognitive learning science (*Harp & Mayer Seductive Details*, *Manu Kapur Productive Failure*, *Loewenstein Information Gap*, *Andy Matuschak Mnemonic Medium*), gamification pitfalls (*Duolingo* critique), and *AI Slop* / Chinese knowledge-pay cheapness critiques (*得到*/*混沌* fatigue, Wikipedia *Signs of AI writing*).
- [x] 2. Audit Become's current runtime copy, schemas, and visual patterns (`src/domains/finance/pack.json`, `src/domains/finance/instant-guides.ts`, `app/components/{Explore,Studio,Growth}.tsx`, `src/domain/assessment-feedback.ts`) against the researched aesthetic taxonomy.
- [x] 3. Author durable project standard `docs/specs/knowledge-aesthetics-standard.md` and Chinese owner-facing review artifact (`knowledge_aesthetics_research_zh.md`) with concrete verbatim Before/After rewrites and a phased internalization proposal.
- [x] 4. Record run evidence in `log.md`, update `docs/tasks/README.md` to `awaiting_acceptance`, commit docs cleanly on `v2/self-complete-ux` (no remote push), and present key findings & open aesthetic decisions to the owner.

## Verification plan

| Criterion | Check | Expected result |
| --- | --- | --- |
| KA-01..KA-04 | Inspect `docs/specs/knowledge-aesthetics-standard.md` and Chinese artifact against every spec criterion | Concrete cited frameworks, honest Become self-audit quoting real current lines, concrete Before/After upgrades, actionable phased plan |
| Code safety | `git status --short` | Only documentation/task records changed; runtime code & `.data/become.sqlite` untouched |

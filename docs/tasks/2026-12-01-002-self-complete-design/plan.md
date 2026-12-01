# Self-Complete Low-Friction Experience & Judge Tour Design Plan

- Task ID: 2026-12-01-002-self-complete-design
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: clean `v2/finance-alpha` baseline (`2fc184c`), owner product confirmations (`1A`, `2A`, `3A`, story-card teaching, self-complete 6-pillar claim, Judge Tour). No unresolved blockers for design/planning.
- Affected files/modules (this planning task):
  - `docs/decisions.md`
  - `docs/specs/become-v2-self-complete-design.md`
  - `docs/plans/become-v2-self-complete-plan.md`
  - `docs/tasks/2026-12-01-002-self-complete-design/{spec.md,plan.md,log.md}`
  - `docs/tasks/README.md`
- Shared interfaces/data (planned for subsequent implementation slices, untouched in this run): additive extensions to `src/domain/general.ts`, `src/domains/finance/pack.json`, `src/domain/learner-model.ts`, `src/server/zhihu/questions.ts`, `src/server/learning-app.ts`, and `app/components/{Explore,Studio,Growth,JudgeTour}.tsx`.

## Steps

- [x] 1. Inspect existing product, V1/V2 reviews, Phase 01 Zhihu API evidence, domain contracts (`general.ts`, `curriculum.ts`, `pack.json`), and UI components (`Explore.tsx`, `Studio.tsx`, `Growth.tsx`, `workspace.tsx`).
- [x] 2. Conduct PM/Designer critique with the owner and confirm material scope tradeoffs (`1A` scaffolded final output, `2A` relatable Zhihu business/wealth pitfalls + free exploration, `3A` self-complete sprint + dedicated Judge Tour, and story-card principle teaching).
- [x] 3. Record `D-024` in `docs/decisions.md`, write the unified specification (`docs/specs/become-v2-self-complete-design.md`), and define the reuse-first 4-slice execution roadmap (`docs/plans/become-v2-self-complete-plan.md`).
- [x] 4. Verify repository integrity (confirm `app/` and `src/` untouched, validate markdown relative links) and update `docs/tasks/README.md` to `awaiting_acceptance` for owner review before coding Slice 1.

## Verification plan

| Criterion / risk | Command or concrete operation | Expected result |
| --- | --- | --- |
| AC-01..AC-04 | Cross-check `docs/specs/become-v2-self-complete-design.md` and `docs/decisions.md` against all six long-term pillars and Judge Tour requirements | Every pillar, friction-reduction mechanism, evaluation guard, and sandbox boundary is explicitly specified |
| AC-05 (no unauthorized runtime changes) | `git status --short` and `git diff -- app src tests scripts package.json` | Zero modifications to runtime code, tests, dependencies, or `.data` |
| AC-05 (link integrity) | Verify all newly written markdown relative links resolve on disk | Zero broken relative links |

Builds and test suites are not re-executed as new feature evidence because no runtime code or dependency changed in this documentation-only planning task.

## Plan adjustments

None. Implementation of Slices 1–4 will proceed sequentially in dedicated authorized task(s) once the owner approves this blueprint.

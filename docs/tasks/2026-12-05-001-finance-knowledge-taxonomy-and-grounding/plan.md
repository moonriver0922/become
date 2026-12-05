# Finance Top-Down Knowledge Taxonomy & Academic Grounding Execution Plan

- Task ID: `2026-12-05-001-finance-knowledge-taxonomy-and-grounding`
- [Spec](spec.md) · [Execution log](log.md) · [Taxonomy Blueprint](../../specs/finance-knowledge-taxonomy.md)
- Prerequisites: Owner approval of Phase 1 Finance-only Taxonomy Blueprint (`"好，可以"`, 2026-12-05 13:23 UTC+8); zero runtime code changes until Phase 1 blueprint is accepted.
- Affected files/modules (Phase 1 — Docs/Specs Only):
  - `docs/specs/finance-knowledge-taxonomy.md` (new blueprint)
  - `docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md` (Round 5 archival)
  - `docs/decisions.md` (`D-036`)
  - `docs/references/finance/README.md` (cross-link to taxonomy blueprint)
  - `docs/tasks/2026-12-05-001-finance-knowledge-taxonomy-and-grounding/{spec,plan,log}.md`
  - `docs/tasks/README.md`

## Phase 1 Steps (Blueprint & Archival — Authorized)

- [x] 1. Audit all existing repository sources (`src/domains/finance/pack.json`, `docs/references/finance/README.md`, `src/domain/glossary.ts`) and verify external textbook/standard licenses and clauses via primary-source search (OpenStax Finance, OpenStax Economics 3e, CORE Econ 2.0, CFA Level I topics, PRC MOF《企业会计准则——基本准则》Art. 9).
- [x] 2. Author `docs/specs/finance-knowledge-taxonomy.md` (`v1`) covering Three-System architecture, honest source audit, vetted 3-layer reference architecture, 4-pillar / 16-module Finance skeleton (12 active + 4 `planned_hub`), and complete `FIN-PROFIT` Chinese Canonical Grounding Card exemplar.
- [x] 3. Archive Round 5 (`79b7589` audit + Three-System convergence) in `docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md`, record `D-036` in `docs/decisions.md`, cross-link `docs/references/finance/README.md`, create task records, and register in `docs/tasks/README.md`.
- [x] 4. Verify strictly docs-only diff, clean secret scan, zero changes to runtime code or `.data/become.sqlite`, commit cleanly on `v2/self-complete-ux`, and auto-sync non-force to `origin/v2/self-complete-ux` per `D-031`.

## Phase 2 Steps (Gated — Pending Owner Blueprint Approval)

- [ ] 5. Implement typed Finance taxonomy registry (`src/domains/finance/taxonomy.ts`) + dual-perspective Explore 4-pillar knowledge map + Studio knowledge coordinate breadcrumbs + post-exploration `FIN-PROFIT` Canonical Knowledge Grounding Card (Module A).
- [ ] 6. Close the 4 `79b7589` reviewer code-audit findings: `scaffoldOpened` evidence boundary, `detectProfitIntuitionPosture` negation guard, inline user rebuttal input on `"我不理解，为什么？"`, and `transferOrigin()` alignment (Module B).
- [ ] 7. Add unit/SSR tests, run `npm test` + `typecheck` + `build` + live Headless Chromium verification, and deliver for full owner hands-on trial.

## Verification plan

| Criterion / risk | Command or concrete operation | Expected result |
| --- | --- | --- |
| TAX-01 | Node script reading `src/domains/finance/pack.json` sources, passages, nodes, and `zhihuQuestions` cross-checked against blueprint Section 2 & 4 | Exact match: `13` sources, `22` passages, `12` active nodes (`8/12` with Zhihu URLs, `4/12` flagged for verified Zhihu anchors). |
| TAX-02..TAX-04 | Manual review of `docs/specs/finance-knowledge-taxonomy.md` against primary-source web search outputs | Verified licenses (`CC BY-NC-SA 4.0`, `CC BY 4.0`), exact MOF Decree No. 33 Art. 9 quote, OpenStax chapter numbers, and anti-spoiler rule present. |
| TAX-05 | `git diff --stat` & `git status -s` & secret regex scan | Strictly documentation files modified; zero runtime code/test/DB edits; zero secrets. Runtime `npm test`/`build` not re-run because zero runtime code changed since verified `79b7589`. |

## Plan adjustments

None.

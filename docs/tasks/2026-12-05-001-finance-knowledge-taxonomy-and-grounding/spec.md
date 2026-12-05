# Finance Top-Down Knowledge Taxonomy & Academic Grounding Specification

- Task ID: `2026-12-05-001-finance-knowledge-taxonomy-and-grounding`
- Created: 2026-12-05 (UTC+8)
- Spec version: `v2` (`docs/specs/finance-knowledge-taxonomy.md` revised to `v1.1` on 2026-12-05 14:35 UTC+8 incorporating verified OpenStax chapter/license/LLM-restriction fixes, PRC《企业会计准则第31号——现金流量表》+ 3-Statement Delta model + 5 accounting corrections, 3 typed knowledge relations, on-demand Phenomenon/Mechanism/Theory access, and 4-layer Zhihu-first bidirectional mapping; Phase 2 runtime coding remains gated on owner sign-off)
- Request source: Owner experiential feedback on `79b7589` (*"不学教材，但体验缺少体系感，背后缺少规范化的东西"*), reviewer `86/100` code audit, and owner instruction (`"好，可以"`, 2026-12-05 13:23 UTC+8)
- Authorization: Owner explicitly approved Phase 1 (authoritative source audit, `D-036` archival, and Finance Top-Down Taxonomy Blueprint in `docs/specs/finance-knowledge-taxonomy.md` scoped to Finance first) before modifying runtime application code.
- [Plan](plan.md) · [Execution log](log.md) · [Taxonomy Blueprint](../../specs/finance-knowledge-taxonomy.md) · Task index: `docs/tasks/README.md`

## Background and goal

While `D-035` (`79b7589`) established a coherent Practice Space and evolving Living Artifact (`judgmentHistory`) on `FIN-PROFIT`, hands-on trial revealed that the overall Finance experience still feels fragmented: the 12 curated topics were grown horizontally out of standalone regulatory FAQs/bulletins with 12 isolated `domainTag`s, lacking a visible Top-Down disciplinary skeleton and formal post-exploration academic grounding. Simultaneously, reviewer code audit of `79b7589` uncovered 4 concrete technical/UX gaps (`scaffoldOpened` evidence leak, `"不够发"` regex negation bug, legacy `transferOrigin()`, and passive `"我不理解，为什么？"` inquiry).

This task first audits all existing sources and establishes a rigorous, legally clean **Finance Top-Down Knowledge Taxonomy & Authoritative Reference Blueprint** (`Phase 1`), and prepares a scoped `Phase 2` plan (Explore dual-perspective knowledge map, post-exploration `FIN-PROFIT` Canonical Knowledge Grounding Card, and the 4 `79b7589` code-audit fixes) gated on owner review.

## Scope

- **Deliverables (Phase 1 — Authorized now)**:
  1. Complete audit of existing `pack.json` (`13` sources, `22` passages, `12` nodes, `8/12` Zhihu anchors) and `glossary.ts`.
  2. Formal blueprint [docs/specs/finance-knowledge-taxonomy.md](../../specs/finance-knowledge-taxonomy.md) documenting:
     - Three-System Architecture (`Knowledge System` × `Practice System` × `Growth System`) & 3 cognitive layers (`现象 -> 机制 -> 规范理论`);
     - Vetted open-access textbooks & public statutory/regulatory reference architecture with verified licenses (`OpenStax Principles of Finance` CC BY-NC-SA 4.0, `OpenStax Principles of Economics 3e` CC BY 4.0, `CORE Econ`, `CFA Level I` benchmark, PRC MOF《企业会计准则——基本准则》Article 9, plus existing 13 regulatory sources);
     - 4-pillar / 16-module Top-Down Finance skeleton mapping all 12 active nodes + 4 explicitly marked `planned_hub` bridges;
     - Full Chinese exemplar of the post-exploration **Canonical Knowledge Grounding Card** for `FIN-PROFIT` (`权责发生制与现金流`).
  3. Archival of Round 5 (`79b7589` review + Three-System convergence) in `docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md`, decision `D-036` in `docs/decisions.md`, cross-link in `docs/references/finance/README.md`, and task tracking records.
- **Outside Phase 1 (Gated for Phase 2 upon owner sign-off)**:
  - Any runtime UI, domain, backend, or test code changes (`Explore.tsx`, `ProfitPracticeWorkbench.tsx`, `Studio.tsx`, `profit-sandbox.ts`, `learning-app.ts`, `learning-store.ts`).
  - Building a separate standalone Economics top-level domain skeleton (deferred until Finance skeleton is validated).
  - Ingesting full textbook PDFs or copying copyrighted textbook prose.
- **Dependencies and prerequisites**:
  - Verified local inspection of `src/domains/finance/pack.json`, `docs/references/finance/README.md`, and `src/domain/glossary.ts`.
  - Verified online license and chapter checks for OpenStax *Principles of Finance*, OpenStax *Principles of Economics 3e*, CORE Econ *The Economy 2.0*, CFA Level I 10-topic structure, and PRC MOF《企业会计准则——基本准则》Article 9.

## Acceptance criteria

| ID | Input / action / check | Observable expected result |
| --- | --- | --- |
| TAX-01 | Inspect `docs/specs/finance-knowledge-taxonomy.md` Section 2 against `src/domains/finance/pack.json` | All 13 existing sources, 22 passages, 12 runtime nodes, and `8/12` Zhihu bindings are accurately inventoried with zero invented sources or missing nodes. |
| TAX-02 | Inspect Section 3 reference architecture & licenses | Every recommended textbook/standard states verified license and strict copyright/provenance usage boundaries (zero pirated PDF ingestion, explicit separation of public statutory/short excerpts from original Chinese explanations). |
| TAX-03 | Inspect Section 4 4-pillar Finance skeleton | All 12 existing runtime nodes map cleanly into 4 coherent pillars (`01 企业与财务`, `02 资产与价值`, `03 市场与工具`, `04 风险与决策`) alongside 4 honestly labeled `planned_hub` gaps and textbook/CFA coordinates. |
| TAX-04 | Inspect Section 5 `FIN-PROFIT` Canonical Grounding Card exemplar | Contains knowledge coordinate, formal Accrual Basis definition citing PRC《企业会计准则——基本准则》Art. 9 & SEC/OpenStax coordinates, simplified formulas, explicit boundary conditions, 3-statement & adjacent-node links, Zhihu-to-theory mapping, and strict post-intuition anti-spoiler placement rule. |
| TAX-05 | Verify repository safety & docs-only boundary | Zero runtime code, test, `.env*`, or `.data/become.sqlite` files modified in Phase 1; `D-036`, Round 5 archive, and task index stay aligned. |

## Discipline impact

| Discipline | Impact and required output, or reason it is not applicable |
| --- | --- |
| Product | Establishes the Top-Down Knowledge System leg completing `Knowledge × Practice × Growth` and clarifies Finance-first MVP scope. |
| Design | Defines dual-perspective Explore (4-pillar map + real-world problem cards with knowledge coordinates) and post-exploration Academic Grounding Card structure (no runtime UI changes yet). |
| Engineering | Zero runtime changes in Phase 1; specifies typed `taxonomy.ts` design and exact Phase 2 closure for the 4 `79b7589` audit items (`scaffoldOpened`, negation regex fix, active rebuttal inquiry, `transferOrigin`). |
| Testing | Proportionate documentation & source-inventory verification in Phase 1; runtime tests remain unchanged from `79b7589` (`126/126` passing). |
| Maintenance | Locks strict copyright/license hygiene (`CC BY 4.0` vs `CC BY-NC-SA 4.0` vs statutory public clauses) so future content expansion avoids legal or provenance debt. |

## Approach, risks, and open decisions

- **Primary Risk (Over-academizing Studio back into a textbook)**: Mitigated by strictly enforcing non-linear entry (knowledge map gives orientation, never chapter lockstep) and revealing the Canonical Knowledge Grounding Card *only after* Beat 1 raw intuition & active exploration.
- **License Risk (`CC BY-NC-SA 4.0` on OpenStax Finance)**: Mitigated by referencing OpenStax *Principles of Finance* strictly for chapter coordinates, standard concept names, and public mathematical formulas while authoring 100% original Become Chinese explanations.
- **Open Owner Decisions Gating Phase 2**:
  1. Approval of the 4-pillar naming, 16-module structure (12 active + 4 `planned_hub`), and `FIN-PROFIT` Grounding Card exemplar.
  2. Choice of Phase 2 scope: full `Module A + Module B` (recommended) vs. `Module A` + top 2 bug fixes (`scaffoldOpened` & `"不够发"`).

## Spec change history

| Version / date | Before-and-after difference and reason | Authorization / confirmation source |
| --- | --- | --- |
| v1 / 2026-12-05 | Initial Phase 1 Blueprint & `D-036` archival specification | Owner explicit sign-off (`"好，可以"`, 2026-12-05 13:23 UTC+8) |
| v2 / 2026-12-05 | Revised Blueprint to `v1.1`: fixed verified OpenStax chapter numbers (`Ch.11/12/15/16/17/18/19`) & `CC BY-NC-SA 4.0` + no-LLM ingestion rule; added PRC《第 31 号——现金流量表》, 3-Statement Incremental Delta & 5 precision fixes; added 3 typed knowledge relations (`prerequisite`/`extension`/`application`) & Pillar 01 continuous problem-network depth; elevated 4-layer Zhihu × Knowledge bidirectional loop & Zhihu-first Explore gravity | Owner shared `d68528c` review ("建议先修订为 v1.1，再进入 Phase 2") + Zhihu-alignment guardrail (`"我们这样是不是和知乎又有点偏了？"`, 2026-12-05 14:31 UTC+8) |

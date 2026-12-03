# Real-Case Depth, Formula Rigor, Clickable Glossary Popovers & Mastery Recap Spec (`v1`)

- Task ID: `2026-12-03-001-depth-real-cases-and-glossary-popover`
- Linked prior task: `2026-12-02-003-tiered-growth-and-topic-expansion`
- Branch: `v2/self-complete-ux`
- Governance basis: `D-025`, `D-027`, `D-028` (2026-12-03 14:15 HKT).
- [Plan](plan.md) · [Log](log.md)

## Purpose

Eliminate the "plastic / thin / repetitive" feeling identified during owner live testing by:
1. Auditing and fixing mathematical formula rigor (defining every symbol inline, starting with the reported undefined `r` / `i` in `FIN-INFLATION`).
2. Replacing static `【关键词】` visual tags with interactive clickable **Glossary Popover Cards** showing concise plain-language definitions, numerical anchors, and verified external Wikipedia / official reference links.
3. Rebuilding all 12 Finance instant guides around **real, fact-verified historical & market cases** + **non-repetitive 3-layer escalating principles** (hands-on SVG micro-mission -> deeper mechanism & "Second Aha" twist -> real-world case anatomy -> sharper checks) and propagating the same standard into dynamic LLM `guide` prompts.
4. Adding a calm post-assessment **Before → After 认知升级对照** summary card in Studio so learners clearly feel what changed between Card 0 and completion.

## Requirements & Observable Acceptance Criteria

- **DR-01 (Formula & Notation Rigor)**:
  - Every mathematical formula across `src/domains/finance/instant-guides.ts`, `src/domains/finance/pack.json`, and `app/components/ConceptExplorer.tsx` defines all variables inline (zero bare undefined `r` / `i`; Fisher formula explicitly states `(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1`).
- **DR-02 (Interactive Term Glossary Popover with Verified Wikipedia Links)**:
  - Create `src/domain/glossary.ts` with >=30 verified core financial/economic term entries (`term`, `aliases`, `en`, `brief`, `example`, `wikiUrl` starting with `https://zh.wikipedia.org/wiki/` or `https://en.wikipedia.org/wiki/` or `https://www.investor.gov/`).
  - Upgrade `app/components/HighlightedText.tsx` so any `【术语】` matching the glossary renders as a clean interactive button (`class="kw-pill kw-interactive"`) that toggles a positioned floating popover card above/below the term with plain explanation, numerical anchor, and real external link (`target="_blank" rel="noopener noreferrer"`), dismissing cleanly on `Esc`, close button, or outside click; non-glossary `【emphasis】` stays XSS-safe `<mark class="kw-pill">`.
- **DR-03 (Real-World Cases + Non-Repetitive 3-Layer Depth Across All 12 Nodes & Dynamic Prompts)**:
  - Rewrite all 12 nodes' `caseWalkthrough` and `mechanismPoints` in `src/domains/finance/instant-guides.ts` (and `readingBrief` in `pack.json` where helpful) so every node features:
    - Real, verifiable historical/commercial anchors (SVB 2023, QQQ vs TQQQ 2022, COSCO Shipping 2021–2023, Buffett 2008–2017 S&P 500 bet, AT&T 2022 dividend cut, BRK.A vs Apple 2020 split, Amazon/Costco negative working capital, JPY carry unwind, etc.) — eliminating dull placeholder phrasing (`某传统行业公司`, `一个家庭准备十年学费`, `两位投资者`).
    - Non-repetitive Step 2 deeper mechanism + "Second Aha" twist/boundary (never repeating Step 1 verbatim).
    - Zero banned tabloid words and zero exclamation marks (`！`).
  - Add a concrete 1-line **「动手验证」** interactive micro-mission inside `ConceptExplorer.tsx` simulators so Step 1 triggers active discovery rather than passive reading.
  - Update `instructions.guide` in `src/server/learning-app.ts` to require real concrete case anchors, explicit inline variable definitions for any formula, and a non-repetitive Step 2 twist/boundary.
- **DR-04 (Before → After Mastery Recap Card)**:
  - Render a restrained **「本次认知对照 · 5 分钟前 vs 现在」** card in `Studio.tsx` upon completion (`stage === "complete"`), juxtaposing the learner's recorded Card-0 `diagnosis`, the session's calibrated `mentalLens` core mechanism + verified score tier, and interactive glossary pills for key terms mastered in this session.
- **DR-05 (Regression, Privacy & Build Integrity)**:
  - All 106 original baseline tests + `SC-01..SC-23` + `AE-01..AE-05` + `TG-01..TG-06` + new `DR-01..DR-04` tests pass; `npm run typecheck`, `npm run build`, and `scripts/check-build.mjs` pass cleanly; `.data/become.sqlite` untouched.

## Discipline Impact
- **Product**: Shifts learning from single-bit summaries to deeply anchored real-world mental models with verifiable encyclopedia depth.
- **Design**: Interactive dotted-underline term popovers, SVG micro-mission cues, calm Before→After completion contrast card.
- **Engineering**: `src/domain/glossary.ts` (new), `app/components/HighlightedText.tsx`, `app/components/ConceptExplorer.tsx`, `app/components/Studio.tsx`, `app/globals.css`, `src/domains/finance/instant-guides.ts`, `src/domains/finance/pack.json`, `src/server/learning-app.ts`.
- **Testing**: Unit & SSR tests for formula rigor lint, glossary lookup/popover rendering & valid HTTPS Wikipedia URLs, real-case coverage across all 12 guides, and Before→After recap rendering.
- **Maintenance**: Zero new npm dependencies; all glossary entries static & audited in-repo; no paid API spend required during verification.

# Real-Case Depth, Formula Rigor, Clickable Glossary Popovers & Mastery Recap Plan

- Task ID: `2026-12-03-001-depth-real-cases-and-glossary-popover`
- [Spec](spec.md) · [Log](log.md)
- Prerequisites: `D-028` recorded; branch `v2/self-complete-ux` at `b269466`; historical case facts verified via web search.
- Affected files/modules:
  - `src/domain/glossary.ts` (new verified glossary with real Wikipedia/SEC links)
  - `app/components/HighlightedText.tsx` (interactive clickable popover cards)
  - `app/components/ConceptExplorer.tsx` (interactive micro-mission prompts + triggered insight cues)
  - `app/components/Studio.tsx` (Before → After cognitive mastery recap card)
  - `app/globals.css` (calm popover, micro-mission, and Before → After styles)
  - `src/domains/finance/instant-guides.ts` (formula rigor audit + real historical/market cases + non-repetitive Step 2 twist across all 12 nodes)
  - `src/domains/finance/pack.json` (formula variable definitions in `P-INF-POWER` / `readingBrief` preservation — note: keep all existing baseline passage hashes untouched; fix `P-INF-POWER` hash via deterministic script since it is a new task-003 passage not hardcoded in baseline tests)
  - `src/server/learning-app.ts` (real-case-first & formula-rigor directives in `guide` prompt)
  - `tests/self-complete-v2.test.ts` (add `DR-01..DR-04` tests)
  - `docs/{product,design,testing,project-status}.md`, `docs/tasks/README.md`

## Steps

- [x] 1. **Verified Glossary & Interactive Popover Component**: Author `src/domain/glossary.ts` (~40 core financial/economic terms with English names, concise explanations, numerical intuition anchors, and verified Wikipedia/SEC URLs) and upgrade `app/components/HighlightedText.tsx` to render clickable floating popover cards with smart top/bottom alignment, `Esc`/outside-click close, and real external links (keeping `<mark class="kw-pill">` fallback & XSS safety).
- [x] 2. **Formula Rigor Audit & 12-Node Real-Case Depth Rewrite**: Fix `(1 + r) ÷ (1 + i) - 1` -> `(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1` and audit every formula across all 12 nodes (`instant-guides.ts` + `pack.json` new passage hash recomputed cleanly); elevate all 12 nodes in `instant-guides.ts` with real historical/market cases (SVB 2023, TQQQ 2022, COSCO 2021–2023, Buffett 10-year bet, AT&T 2022, BRK.A vs Apple, Amazon negative working capital, JPY carry unwind, etc.) and non-repetitive Step 2 "Second Aha" twists; update `instructions.guide` in `src/server/learning-app.ts`.
- [x] 3. **SVG Micro-Missions & Before→After Mastery Recap**: Add crisp 1-line active discovery micro-missions with triggered insight feedback to `ConceptExplorer.tsx`, add the calm **「本次认知对照 · 5 分钟前 vs 现在」** card in `Studio.tsx` upon completion, and style everything cleanly in `app/globals.css`.
- [x] 4. **Tests, Build, Docs & Local Commit**: Add `DR-01..DR-04` tests in `tests/self-complete-v2.test.ts`, run `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), align discipline docs & task index (`awaiting_acceptance`), and commit locally on `v2/self-complete-ux`.
- [x] 5. **R002 Contrast-Table Layout Fix**: Override inherited `.material-table tbody th { width: 60px; }` and `overflow-x: auto` on `.material-table.contrast-table` in `app/globals.css` with fixed 22%/38%/40% editorial proportions, `vertical-align: middle`, `overflow: visible` (preventing glossary popover clipping), and responsive stacked mobile layout; rebuild and verify.

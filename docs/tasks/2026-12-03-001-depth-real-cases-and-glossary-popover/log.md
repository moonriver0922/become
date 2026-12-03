# Real-Case Depth, Formula Rigor, Clickable Glossary Popovers & Mastery Recap Execution Log

- Task ID: `2026-12-03-001-depth-real-cases-and-glossary-popover`
- [Spec](spec.md) · [Plan](plan.md)

## R001 — Formula rigor, interactive Wikipedia glossary popovers, 12-node real-case depth rewrite, SVG micro-missions & Before-After mastery recap (`spec v1`)

- Started: 2026-12-03 14:16 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Initial state: branch `v2/self-complete-ux` at `b269466` (`118/118` tests passing); historical case facts verified via web search (2022 QQQ/TQQQ, March 2023 Silicon Valley Bank, 2008–2017 Buffett S&P 500 bet, 2021–2023 COSCO Shipping, 2022 AT&T dividend cut, 2020 Apple 4-for-1 split & BRK.A).

### Material changes
1. **Interactive Term Glossary Popovers (`src/domain/glossary.ts` + `app/components/HighlightedText.tsx` + `app/globals.css`)**:
   - Authored 25 canonical glossary entries covering ~90+ term aliases across all 12 financial/economic nodes, each with English name, plain 1-sentence explanation, concrete numerical anchor, and verified HTTPS `zh.wikipedia.org` URL.
   - Upgraded `HighlightedText.tsx` so any `【术语】` matching the glossary renders a keyboard-accessible clickable dotted-underline trigger (`kw-term-trigger` wrapping `<mark class="kw-pill">` to preserve full test compatibility) that pops up a floating card above or below the word (`pos-top`/`pos-bottom`) with Wikipedia jump link and `Esc`/outside-click dismissal.
2. **Formula Rigor Audit & Real-World Case Depth Rewrite (`instant-guides.ts`, `judge-sandbox.ts`, `pack.json`, `learning-app.ts`)**:
   - Fixed the reported undefined `(1 + r) ÷ (1 + i) - 1` Fisher formula in both `instant-guides.ts` and `pack.json` (`P-INF-POWER`, SHA-256 hash cleanly recomputed; all 8 pre-existing baseline passage hashes untouched) to explicitly state `(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1，其中 r 为名义年利率，π 为同期年通胀率`, and audited inline variable definitions for all other formulas (duration approximation, installment average principal, FX home-currency net return, fee-drag compounding).
   - Replaced dry synthetic placeholder cases across all 12 nodes with concrete real-world products & landmark cases (2022 QQQ -33% vs TQQQ -79% + HK 7709, March 2023 Silicon Valley Bank $21B bond sale collapse, 2021–2023 COSCO Shipping 601919 cyclical P/E reversal, 2008–2017 Buffett S&P 500 +125.8% vs hedge funds ~36% bet + A/C fund share classes, 2022 AT&T 47% dividend cut, BRK.A vs Apple 2020 4-for-1 split, Amazon/Costco negative working capital vs B2B receivables, 1970s–1980s inflation & fixed-rate mortgage redistribution, credit-card 0.6%/mo IRR vs "12 期真免息" merchant subsidy, August 2024 JPY carry unwind & 4.5% USD deposit FX reversal, Apple buybacks vs dilutive M&A, 2021–2022 tech ETF overlap + 2022 60/40 stock-bond dual drawdown) and added non-repetitive Step 2 "Second Aha!" twists.
   - Updated `instructions.guide` in `src/server/learning-app.ts` to enforce real-world product/case grounding, inline formula variable definitions, and non-repetitive Step 2 twists for dynamic AI-generated lessons as well.
3. **Active SVG Micro-Missions & Before→After Mastery Recap (`ConceptExplorer.tsx` + `Studio.tsx`)**:
   - Added crisp 1-line `动手试一下` active discovery challenges + triggered `✓ 已亲手验证` insights across interactive SVG explorers.
   - Added the calm **「本次认知对照 · 5 分钟前 vs 现在」** card in `Studio.tsx` upon completion, contrasting initial Card-0 intuition against the calibrated concept framework, real-world case anchor, and clickable newly unlocked glossary terms.

### Verification evidence (2026-12-03 14:37 HKT)
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm test`: **119/119 passed, 0 failed** (`5.09s`), preserving all 106 baseline tests + `SC-01..SC-23` + `AE-01..AE-05` + `TG-01..TG-06` and adding `DR-01..DR-04` (Fisher formula symbol check, glossary URL/lookup/popover SSR check, real-world case keywords across flagship nodes, SVG micro-mission check, and completed Studio Before→After recap check).
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run typecheck`: **0 errors**.
- `PATH="/opt/homebrew/bin:/usr/local/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`): compiled cleanly and passed private/server-marker bundle scan.
- **Not run / limits**: Zero paid OpenAI API calls spent during this run (`instructions.guide` updates apply on the next live generation); live interactive browser testing of popovers, micro-missions, and Before→After recap after `npm start` restart remains with the owner for experience acceptance. `.data/become.sqlite` was not mutated.

### Handoff
- Completed: All 4 steps verified cleanly, docs aligned, task index updated to `awaiting_acceptance`.
- Remaining / next: Owner restarts `npm start` to test clickable term popovers + Wikipedia links, verify the fixed Fisher formula & real-world case depth (e.g. SVB 2023, COSCO 2021–2023, Buffett 10-year bet, TQQQ 2022), try SVG micro-missions, and inspect the Before→After mastery recap card. Local commit only on `v2/self-complete-ux` (no `git push` without explicit authorization).

## R002 — Contrast table column proportion & popover-clipping fix (`spec v1`)

- Started: 2026-12-03 15:20 HKT · Executor: Antigravity (AI) · Spec baseline: `v1`
- Trigger: Owner uploaded live screenshot (`media_1796282198258_086b7b77.png`) showing the Step-2 `维度 / 表面直觉 / 底层机制` contrast table looking sparse and awkward.
- Root cause: `.contrast-table` inherited `.material-table tbody th { width: 60px; }` (originally written for 1-digit row numbers in `TaskMaterial.tsx`) and `overflow-x: auto`, crushing 7-character Chinese labels like `信用卡账单分期` into 4 vertical lines and leaving ~70% blank vertical void under the right two columns while risking clipping `.kw-popover` tooltips.
- Changes:
  - Added dedicated `.material-table.contrast-table` rules in `app/globals.css`: `table-layout: fixed` with balanced `22% / 38% / 40%` column widths, `word-break: keep-all` on `tbody th` so dimension labels stay on one clean horizontal line, `vertical-align: middle`, refined hairline column dividers and warm/sage contrast tones, `overflow: visible` with corner cell radii so clickable glossary popovers never clip, and a clean stacked mobile layout at `max-width: 720px`.
- Verification: `npm test` (`119/119`), `npm run typecheck`, and `npm run build` (`next build && node scripts/check-build.mjs`) re-run cleanly after edit. Visual verification awaits owner `npm start` restart. Local commit only on `v2/self-complete-ux`.

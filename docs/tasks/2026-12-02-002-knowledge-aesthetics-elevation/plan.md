# Knowledge Aesthetics Elevation Implementation Plan

- Task ID: 2026-12-02-002-knowledge-aesthetics-elevation
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: `D-025` recorded; `v2/self-complete-ux` at `c6d4ae8`.
- Affected files/modules:
  - `src/domains/finance/pack.json`, `src/domains/finance/instant-guides.ts`, `src/server/finance-pack.ts`
  - `src/domain/assessment-feedback.ts`, `src/domain/learner-model.ts`, `src/domain/judge-sandbox.ts`
  - `src/server/learning-app.ts`
  - `app/components/ConceptExplorer.tsx` (new zero-dependency SVG explorable widgets)
  - `app/components/{Explore,Studio,Growth,JudgeTour}.tsx`, `app/globals.css`
  - `tests/self-complete-v2.test.ts`
  - `docs/{product,design,testing,project-status}.md`, `docs/tasks/README.md`

## Steps

- [x] 1. **Phase 1 (Content, Prompts & Tone)**: Elevate `pack.json`, `finance-pack.ts`, `instant-guides.ts`, `assessment-feedback.ts`, `judge-sandbox.ts`, and `learning-app.ts` prompts to Option A (*Economist / 晚点 / Matt Levine* calm peer tone, real commercial slices instead of pizza/bun-shop/A-B-company clichés, restrained stage labels `01 · 直觉反差`..`04 · 估值与周期`, max 1–2 `【关键词】` per card, zero tabloid hype).
- [x] 2. **Phase 2 (Explorable SVG Micro-Simulators)**: Build `app/components/ConceptExplorer.tsx` with pure deterministic calculation helpers (`simulateLeveragePath`, `simulateCashTiming`) and crisp calm *Economist*-style SVG interactive visualizers for `FIN-LEVERAGE` and `FIN-PROFIT`; embed seamlessly into `Studio.tsx` Step 1 (`analogy` stage) and `JudgeTour.tsx` Act 2.
- [x] 3. **Phase 3 (3-Layer Cognitive Revision Archive)**: Extend `src/domain/learner-model.ts` with deterministic `cognitiveTrails` (facts/source anchor -> initial intuition -> calibrated understanding -> verified judgment) and render the calm **认知演变档案** section in `Growth.tsx`; refine `Explore.tsx`, `JudgeTour.tsx`, and `app/globals.css` for calm editorial visual hierarchy (removing `热门实战` hype tags & pill confetti).
- [x] 4. **Tests, Build & Docs**: Update/expand `tests/self-complete-v2.test.ts` with `AE-01..AE-05` assertions (anti-slop lint across pack & guides, simulator math & SVG SSR, cognitive trail derivation & deletion recomputation), run `npm test`, `npm run typecheck`, `npm run build` (`check-build.mjs`), align discipline docs/log, and commit cleanly on `v2/self-complete-ux`.

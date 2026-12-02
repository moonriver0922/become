# Knowledge Aesthetics Elevation, Explorable Micro-Simulators & Cognitive Revision Archive Specification

- Task ID: 2026-12-02-002-knowledge-aesthetics-elevation
- Created: 2026-12-02 (Asia/Hong_Kong, UTC+8)
- Spec version: v1
- Request source: Owner explicit confirmation on 2026-12-02 21:44 HKT (`整体更偏向 A 吧，后面第二个都推进，第三个沉淀`; recorded as `D-025` in `docs/decisions.md`).
- Authorization: Execute Phases 1, 2, and 3 of `docs/specs/knowledge-aesthetics-standard.md` sequentially on branch `v2/self-complete-ux` (keeping `v2/finance-alpha` untouched at `2fc184c`), preserving all 106 original baseline tests, canonical source SHA-256 hashes, OpenAI configuration/limits, `.data/become.sqlite` records, and zero remote pushes.
- [Plan](plan.md) · [Execution log](log.md) · Task index: `docs/tasks/README.md`

## Background and goal

Elevate Become from functional low-friction cards into an **editorial-grade, intellectually dignified interactive learning product** aligned with `D-025` and [knowledge-aesthetics-standard.md](../../specs/knowledge-aesthetics-standard.md):
1. **Phase 1 — Editorial Voice & Visual Restraint (Option A)**: Rewrite all 5 Finance node hooks, instant 5-step guides, Mental Lens titles, feedback tiers, Judge Tour scripts, and LLM stage instructions in calm, peer-level *Economist / 晚点 / Matt Levine* Chinese — zero tabloid buzzwords (`照妖镜`, `排雷`, `暴雷`, `躺赢`, `热门实战`, `老手劝别抄底`), zero juvenile analogies (`披萨`, `包子铺`, `甲公司/乙公司`), zero cheerleading praise, and disciplined highlight restraint (1–2 pivotal highlights per card instead of pill confetti).
2. **Phase 2 — Purposeful Explorable Micro-Simulators**: Embed two zero-dependency React + SVG interactive micro-simulators directly inside flagship story cards (and Judge Tour Act 2):
   - **2x Daily-Reset Volatility Explorer** (`FIN-LEVERAGE`): adjust daily shock amplitude (`±5%` / `±10%` / `±20%`) and oscillation rounds (`1` / `2` / `3` / `5`) to see exact SVG trajectories of underlying vs. 2x daily-reset net value (`100 -> 80 -> 96` and steeper drag at higher volatility).
   - **Accrual Profit vs. Operating Cash Explorer** (`FIN-PROFIT`): switch B2B customer settlement terms (`现款结清` / `90 天账期` / `年底压货逾期`) to see synchronized SVG bar contrast between booked revenue, net profit, and bank cash flow (`+400 万` vs `-600 万`).
3. **Phase 3 — 3-Layer Cognitive Revision Archive**: Derive deterministic `cognitiveTrails` in `src/domain/learner-model.ts` linking each completed/guided session's primary source/Zhihu anchor (`事实与信源`), initial Card-0 intuition (`最初直觉`), calibrated model (`校准后理解`), and independent verification outcome (`独立检验`) — rendered calmly in `Growth.tsx` and cleanly recomputed on session deletion.

## Acceptance criteria

| ID | Check | Observable expected result |
| --- | --- | --- |
| AE-01 | Zero tabloid buzzwords & juvenile analogies across active curriculum and UI | `pack.json`, `instant-guides.ts`, `Explore.tsx`, `Studio.tsx`, `Growth.tsx`, `JudgeTour.tsx`, `judge-sandbox.ts`, and `assessment-feedback.ts` contain zero banned tabloid/slop terms (`照妖镜`, `排雷`, `暴雷`, `躺赢`, `热门实战`, `包子铺`, `披萨`, `老手劝别抄底`, `直觉非常老道`, `散户最容易踩的坑`); calm numbered stage labels (`01 · 直觉反差`..`04 · 估值与周期`) replace hype labels; all canonical passage SHA-256 hashes and 3-core-node invariants stay intact |
| AE-02 | Editorial prompt constitution & calm quantized feedback | `learning-app.ts` stage instructions embed the Option A editorial standard (zero exclamation marks, concrete specifics, peer tone, highlight restraint); `assessment-feedback.ts` uses restrained editorial tier labels (`逻辑完整` / `主干成立` / `部分抓准` / `前提有偏`) with strict honesty caps preserved |
| AE-03 | Explorable SVG Micro-Simulators in Studio & Judge Tour | `app/components/ConceptExplorer.tsx` provides pure-math deterministic helpers (`simulateLeveragePath`, `simulateCashTiming`) and crisp calm SVG visualizers rendered on Step 1 of `FIN-LEVERAGE` & `FIN-PROFIT` in `Studio.tsx` and in `JudgeTour.tsx` Act 2, with zero external chart dependencies and zero client-bundle private markers |
| AE-04 | 3-Layer Cognitive Revision Archive (`认知演变档案`) in `learner-model.ts` & `Growth.tsx` | `deriveLearnerProgress()` outputs deterministic `cognitiveTrails` (fact/source anchor -> initial intuition -> calibrated principle -> verification outcome + shift status), rendered cleanly in `Growth.tsx` and automatically removed on cascade-safe session deletion |
| AE-05 | Full verification gate | `npm test` (all 106 original baseline tests + updated/new aesthetic, simulator & trail tests), `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`) all pass cleanly with zero regressions |

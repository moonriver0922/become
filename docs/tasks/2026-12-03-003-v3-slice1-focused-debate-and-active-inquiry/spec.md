# V3 Slice 1: Focused Explore, Zhihu Hidden-Premise Debate Tension & Active Learner Inquiry Spec

- Task ID: `2026-12-03-003-v3-slice1-focused-debate-and-active-inquiry`
- Spec version: `v1`
- Date: `2026-12-03` (Asia/Hong_Kong, UTC+8)
- Status: tracked in [Task Index](../README.md)
- Decision basis: `D-030` (owner approved 3-Slice V3 roadmap and authorized starting Slice 1 on 2026-12-03 15:30 HKT).

## 1. Purpose

Address the top three non-engineering product blind spots identified after `v2/self-complete-ux` consolidation:
1. **Diffuse first-fold focus on Explore**: Replace the competing 12-card wall and bulky level banner with one unmistakable focal flow (top unified question/Zhihu-URL command bar, compact level bar, focused 1+3 spotlight shelf with collapsible full 12-node library, and elevated Zhihu real-discussion radar).
2. **Peripheral Zhihu role**: Put **dissecting the hidden premise inside a high-upvote Zhihu claim** (`知乎高赞观点 · 隐含前提拆解`) at the emotional center of Card 0, story cards, the post-assessment **回知乎补齐盲区** structured response draft, and the 3-minute Judge Tour.
3. **Single-rail "plastic" smoothness**: Give the adult learner real intellectual agency inside every lesson through (a) **0ms custom-number personal calculators** (`换成我的真实数字算一下`) in 6 high-stakes personal-finance SVG explorers, and (b) **mid-lesson Socratic counter-questions** (`对这一步有反例或疑问？随手追问一句`) backed by a bounded, low-effort `side_question` action strictly isolated from independent evaluation and evidence.

## 2. Scope

### In Scope
1. **Zhihu Debate Premise Registry (`V3S1-01`)**: Create `src/domain/debate-hooks.ts` providing Option-A calm editorial `popularClaim`, `hiddenPremise`, and 2 tailored `counterQuestions` for all 12 curated Finance nodes (zero exclamation marks, zero banned buzzwords). Upgrade `buildZhihuDraft` in `src/domain/general.ts` (replacing banned `抓手` and adding optional `popularClaim`/`hiddenPremise` structured framing).
2. **Focused Explore Subtraction (`V3S1-02`)**: Redesign `app/components/Explore.tsx` layout hierarchy: top unified free-question / pasted-Zhihu-URL command bar with compact optional voice/time/depth controls; streamlined 1-line Lv.1–Lv.4 status bar; 1 Featured Debate Spotlight card (showing its Zhihu popular claim tension) + 3 current-level cards on the first fold, with remaining 8 nodes cleanly tucked in an expandable `<details>` library (or revealed immediately via `01..04` filter tabs); elevated compact Zhihu real-discussion search/discovery panel. Preserve 100% compatibility with existing `Explore` SSR tests.
3. **Custom User-Number Calculators in Flagship SVG Explorers (`V3S1-03`)**: Extend pure simulation functions (`simulateInstallmentIrr`, `simulatePurchasingPower`, `simulateFxCarry`, `simulateFeeDrag`, `simulateBondPrice`, `simulateLeveragePath`) with backwards-compatible optional custom parameters, and add a clean collapsible **「换成我的真实数字算一下」** mode inside `AprVsIrrExplorer`, `RealPurchasingPowerExplorer`, `FxCarryExplorer`, `FeeDragExplorer`, `BondPriceRateExplorer`, and `LeveragePathExplorer` in `app/components/ConceptExplorer.tsx` (0ms instant recalculation and SVG re-render).
4. **Mid-Lesson Socratic Counter-Question (`V3S1-04`)**: Add bounded read-only-on-evidence server action `side_question` in `src/server/learning-app.ts` (`stageEffort("coach", cfg.effort)`, shared 500/day ceiling, 0 auto retries, explicit refusal during `stage === "independent"`, zero private rubric/reference exposure, zero mutation of evidence/attempts/originals). Wire `onSideQuestion` through `app/workspace.tsx` into `app/components/Studio.tsx` with 2 clickable node-specific counter-question chips + single-line free counter-question input on Steps 1–3.
5. **Studio Debate Anchor & Judge Tour Refresh (`V3S1-05`)**: Surface the node's `popularClaim` in Card 0 and `hiddenPremise` revelation inside Step 2/3 of `Studio.tsx`, feed debate context into `buildZhihuDraft` upon completion, and highlight the "Zhihu hidden-premise dissection + custom calculator + Socratic pushback" differentiation in `app/components/JudgeTour.tsx`.

### Out of Scope
- Slice 2 (`inlineGlossary`, universal `visualSpec`, auto-fetching `question answers` on pasted Zhihu URLs) and Slice 3 (cross-concept graph & 24h recall headlines) — tracked in subsequent slices after Slice 1 verification.
- Remote `git push`, branch merges, or SQLite schema migrations.
- Modifying `.data/become.sqlite`, `.env.local`, or baseline canonical passage SHA-256 hashes.

## 3. Acceptance Criteria

- **V3S1-01**: All 12 Finance nodes have non-empty Option-A-clean `popularClaim`, `hiddenPremise`, and 2 `counterQuestions` in `src/domain/debate-hooks.ts` passing zero-exclamation & banned-word lint; `buildZhihuDraft` omits banned buzzwords and formats optional `hiddenPremise` cleanly without breaking existing callers.
- **V3S1-02**: `Explore.tsx` surfaces the unified top command bar, compact Lv.1–Lv.4 bar, 1+3 first-fold spotlight + expandable remaining library, and Zhihu debate radar while passing 100% of existing `SC-17` and `TG-01` SSR checks.
- **V3S1-03**: Pure simulation helpers accept custom user parameters accurately (e.g., `36,000` yuan / `12` months / `0.65%` monthly fee -> ~`14.1%` IRR; `3x` leverage path) with backwards-compatible defaults, and all 6 flagship explorers render the `换成我的真实数字` toggle cleanly in SSR.
- **V3S1-04**: `side_question` returns structured calm peer responses (`answer`, `takeaway`) within `stage === "practice"`, respects the daily quota and `LEARNER LEVEL` directive, refuses calls during `stage === "independent"` (anti-cheat isolation), never leaks private criteria/reference, and creates `0` evidence/attempt mutations; `Studio.tsx` renders the counter-question UI & quick chips on Steps 1–3.
- **V3S1-05**: `npm test` (all 119 existing + new `V3S1-01..V3S1-05` tests), `npm run typecheck`, and `npm run build` (`scripts/check-build.mjs`) pass with zero regressions and zero leaked server markers.

## 4. Five-Discipline Impact

- **Product**: Refocuses first-impression identity on **Become × Zhihu** hidden-premise dissection and gives adult learners personal-stakes agency during lessons.
- **Design**: Reduces first-fold Explore clutter, elevates the unified input + 1+3 debate spotlight, adds calm custom-number calculator drawers and understated mid-lesson counter-question bars.
- **Engineering**: Adds pure `src/domain/debate-hooks.ts`, extends pure SVG simulator helpers, and adds isolated `side_question` action in `src/server/learning-app.ts` without any SQLite schema migration.
- **Testing**: Preserves all 119 existing tests and adds `V3S1-01..V3S1-05` automated coverage (including anti-cheat `independent` stage refusal and custom-number math accuracy).
- **Maintenance**: Zero new dependencies, zero budget/ceiling changes (`500/day`, `0` retries), zero changes to `.data` or remote git state.

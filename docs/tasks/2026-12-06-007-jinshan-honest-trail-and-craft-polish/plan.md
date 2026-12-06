# Execution Plan: 「进山 · Become」Causal Trail Honesty, AI Digest, Zero-Ghostwriting & UI Craft Elevation (`D-046`)

- Task ID: `2026-12-06-007-jinshan-honest-trail-and-craft-polish`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **Domain & pure trail-honesty logic (`src/domain/lever.ts`)**:
   - Add `answerDigest` (`min(12).max(110)`) to `answerComparisonItemSchema` and sanitize cleanly in `sanitizeAnswerComparisons`.
   - Replace `suggestedAddition` with `reflectionPrompt` (`min(8).max(84)`) on `inlineTryDesignSchema` (`predict_verify`) and `revealedReflectionPrompt` on `InlineTryRecord` (keeping hidden `privateReveals` stripped by `publicExploration()`).
   - Export pure helper `evaluateTrailHonesty({ stopIds, visitedIds, completedSpotlightCount, thoughtRevisionCount })` returning exact `visitedAnswerCount`, `contiguousVisitedIndex`, and `hasGenuineCognitiveShift` so both `MountainTrailStage.tsx` and unit tests verify causality deterministically.
2. **Model prompts & strict Chushan evidence boundary (`src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Update `COMPARE_INSTRUCTION` to generate a complete, self-contained, non-truncated `answerDigest` (24–54 chars ending cleanly) alongside `line`, `angleTag`, `spotlight`, `tensionQuestion`, `trailCue`.
   - Update `INLINE_TRY_INSTRUCTION` to output `reflectionPrompt` (a short reflective question inviting user's own revision, zero AI pre-written sentences).
   - Update `distillChushanInsight` input & `CHUSHAN_INSIGHT_INSTRUCTION` to split `userWrittenEvidence` (`thoughtRevisions`, `userRewrites`) from `readTryMaterials` (predict-verify choices & AI outcomes read), forbidding treating passive AI reveal reading as self-demonstrated understanding.
   - Wire `reflectionPrompt` through `prepare_inline_try` / `submit_inline_try` in `src/server/lever-app.ts`.
3. **Honest Animated Mountain Trail & Pointer Craft (`app/components/MountainTrailStage.tsx`)**:
   - Use `evaluateTrailHonesty` so jumping to Summit NEVER marks skipped nodes visited or falsely lights skipped trail segments or fake sunrise; unlock golden sunrise ONLY when `hasGenuineCognitiveShift === true`.
   - Persist `stepIdx` and `visitedIds` per exploration in `sessionStorage` for zero-friction state recovery.
   - Replace truncated `slice(0, 118) + "……"` with complete `answerDigest` labeled `要点摘要` + `查看下方完整回答 ↓` (which triggers scroll + highlight + auto-expand in `QuestionStreamPage.tsx`).
   - Implement pointer-captured horizontal trail swipe (`onPointerDown`/`Move`/`Up`/`Cancel`) with touch tolerance (`>=8px` deadzone), vertical-scroll gesture disambiguation, logarithmic rubber-band nudge, and subtle `navigator.vibrate?.(8)` haptics.
   - Upgrade SVG backdrop to multi-layer ink-wash (*shanshui*) Bézier mountains, soft mist drift, and authentic cognitive-shift dawn rays.
4. **Zero-Ghostwriting `InlineTryBox.tsx` & Auto-Expanding `QuestionStreamPage.tsx`**:
   - Display `revealedReflectionPrompt` inside `InlineTryBox` reveal card with pure `去修改我的想法 ↑` button (zero AI text appended to draft; shows quiet reflection cue above editor while keeping user's exact words intact).
   - Auto-expand target long answer card when navigated from the trail (`scrollToAnswer(url, { expand: true })`) with sticky-header `scroll-margin-top`.
5. **High-Craft Visual & Typographic Polish (`app/jinshan.css`, `app/components/JinshanWorkspace.tsx`)**:
   - Refine background wash, multi-layered card depth, optical typography (`clamp()`, `text-wrap: pretty/balance`, tighter display tracking, `tabular-nums`, baseline alignment), optical icon alignment, fine-pointer elevation micro-interactions, and spotless `390px` mobile spacing.
6. **Tests, Live Free-Choice Hot List Walkthrough, Visual Inspection & Auto-Push (`D-044`)**:
   - Update & expand `tests/jinshan-active-reading.test.ts` and `tests/zhihu-lever.test.ts`.
   - Run `npm run typecheck && npm test && npm run build`.
   - Run live real OpenAI + real `zhihu-cli` walkthrough on a **dynamically picked real Zhihu Hot List question** + mortgage sanity check.
   - Run Headless Chrome desktop (`1280×900`) + mobile (`390×844`) visual walkthrough on a **live Hot List question**, proving: (a) jumping to summit before shift shows honest misty unlit state, (b) trail shows complete `answerDigest` with zero `……` truncation, (c) spotlight try shows reflection prompt with zero AI injection into thought editor, (d) after user revises their own thought, summit genuinely blooms into golden sunrise, and (e) `390px` mobile has zero overflow & zero console errors.
   - Visually inspect every screenshot, update `log.md` and `docs/tasks/README.md`, scan outgoing diff for secrets/excluded files, commit on `v3/zhihu-lever`, and push non-force per `D-044`.

# Task Spec: 「进山 · Become」Causal Trail Honesty, AI Digest, Zero-Ghostwriting & UI Craft Elevation (`D-046`)

- Task ID: `2026-12-06-007-jinshan-honest-trail-and-craft-polish`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner explicitly approved the `D-046` action plan and UI/UX craft elevation (`"好，开工，然后就是 UI 优化，我之前提的那些特性可以多想想怎么加，美感提升 100 倍"`) on `2026-12-06 19:35 HKT`; public deployment remains deferred; standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.

## 1. Purpose and background

The judge's 86/100 (+3) review of `aad3104` (`D-045`) and the owner's hands-on inspection surfaced four precise convergence items to push 「进山 · Become」 to 90+ quality without adding bloated modules, plus an explicit owner request to elevate visual and interaction craft dramatically:
1. **P1 + Owner Feedback — Complete AI `answerDigest` instead of Mid-Sentence Ellipsis Truncation**: Trail cards mechanically sliced `answer.summary.slice(0, 118) + "……"`, causing abrupt headless cutoffs and verbatim repetition with the answer stream underneath. Replace raw slicing with a single complete AI-synthesized `answerDigest` (labeled honestly as `要点摘要`) inside the existing `compareThought` call, paired with `查看下方完整回答 ↓` that scrolls to, highlights, and auto-expands the full enriched human answer below.
2. **P0 — Honest Mountain Trail Causality (Viewpoint Navigation, Never Fake Progress)**: Clicking directly to the `出山` summit previously marked skipped waypoints visited (`idx <= stepIdx`), painted the entire path blue, and claimed `"走完 6 处知乎观点 · 视野已经打开了"`. Fix causality strictly: only visited stops count as visited; solid path reflects contiguous visited exploration; golden sunrise & celebration unlock ONLY after a genuine cognitive action (completing >= 1 spotlight verification OR revising `我的想法`).
3. **P0 — Preserve Independent User Thinking (Zero AI Text Injection & Strict Evidence Boundary)**: Remove AI-appended `suggestedAddition` text injection into the user's thought editor; replace with a concise reflection question (`reflectionPrompt`) and pure focus on the user's own original words. In `distillChushanInsight`, separate user-authored evidence (`thoughtRevisions`, `quick_rewrite` `userRewrite`) from read-only multiple-choice explanations so reading an AI reveal alone never counts as self-demonstrated mastery.
4. **P0 — Live Free-Choice Zhihu Hot List End-to-End Verification**: Run real live OpenAI + real `zhihu-cli` + Headless Chrome desktop & `390px` mobile verification on a freshly picked **live Zhihu Hot List question** (not just the mortgage starter).
5. **Owner Request — High-Craft UI/UX Elevation**: Systematically apply tactile interaction precision (pointer capture, touch tolerance, horizontal-vs-vertical gesture disambiguation, rubber-band drag resistance, pointer-cancel safety, subtle haptic feedback, fine-pointer hover intent), refined layered *shanshui* SVG atmospheric art, smooth spring continuity, session-persisted trail state restoration, optical typographic balance, sticky-offset scroll anchoring, and explicit AI trust calibration labels.

## 2. Scope

### In scope
- `src/domain/lever.ts` & `src/server/lever-model.ts` & `src/server/lever-app.ts`:
  - Add `answerDigest` (complete 20–60 char summary) to `AnswerComparison` (`compareThought`).
  - Replace `suggestedAddition` with `reflectionPrompt` on `predict_verify` options & `InlineTryRecord` (kept server-side in `privateReveals` until user commits — P0-1 preserved).
  - Separate `userWrittenEvidence` vs `readTryMaterials` in `distillChushanInsight` input and instruction.
- `app/components/MountainTrailStage.tsx`:
  - Honest `visitedIds` tracking (zero fake visits on jump), contiguous visited path rendering, genuine cognitive-shift sunrise gate (`hasGenuineCognitiveShift = completedSpotlights > 0 || revisions.length >= 2`), session-persisted trail step/visited state restoration, complete `answerDigest` display labeled `要点摘要`, pointer-captured horizontal swipe with gesture disambiguation & rubber-band resistance, subtle `navigator.vibrate` haptics, and upgraded multi-layer ink-wash SVG mountain art.
- `app/components/InlineTryBox.tsx` & `app/components/QuestionStreamPage.tsx`:
  - Show `revealedReflectionPrompt` after commit; clicking `去修改我的想法 ↑` focuses the user's own untouched text (zero AI injection) with the reflection prompt shown as a quiet caption above the editor.
  - Clicking `查看下方完整回答 ↓` from the trail scrolls smoothly (with sticky header `scroll-margin-top`), highlights the card, and auto-expands long enriched answers.
- `app/components/JinshanWorkspace.tsx` & `app/jinshan.css`:
  - Elevated visual hierarchy, cool-paper ambient wash, refined layered shadows, fluid optical typography, sliding tab polish, fine-pointer hover lift, and `390px` mobile craft.
- `tests/jinshan-active-reading.test.ts` & `tests/zhihu-lever.test.ts`:
  - Update schemas and add tests covering `answerDigest`, `reflectionPrompt` stripping/reveal, strict user-written vs read-only Chushan evidence separation, and pure trail honesty helper (`computeTrailProgress`).
- Real live verification + Headless Chrome desktop/mobile screenshots on a **live free-choice Zhihu Hot List question**.

### Out of scope
- Public cloud hosting / deployment (explicitly deferred by owner).
- New standalone pages, gamified XP/levels, or modifying protected branches (`main`, `v2/finance-alpha`, `v2/self-complete-ux`).

## 3. Observable acceptance criteria

1. **AC-1 (`answerDigest` & Auto-Expand Stream Handoff)**: Trail cards render a complete, non-truncated `answerDigest` explicitly labeled `要点摘要` (zero `slice(0, 118) + "……"` cutoffs); clicking `查看下方完整回答 ↓` scrolls to, highlights, and auto-expands the target enriched Zhihu answer below.
2. **AC-2 (Honest Trail Causality)**: Jumping directly to `出山` does NOT mark skipped stops visited, does NOT paint skipped path segments solid blue, and does NOT trigger golden sunrise or claim `"走完 N 处观点"` when no verification or thought revision occurred; completing a spotlight try OR revising `我的想法` authentically unlocks sunrise clarity with exact factual action counts.
3. **AC-3 (Zero AI Ghostwriting & Strict Chushan Evidence)**: `InlineTryBox` reveals a concise `reflectionPrompt` rather than appending AI text into the user's thought editor; `distillChushanInsight` receives explicit separation between user-written revisions/rewrites and read-only multiple-choice outcomes, never treating reading an AI reveal as self-demonstrated understanding.
4. **AC-4 (High-Craft Visual & Pointer Ergonomics)**: Layered ink-wash SVG ridges, smooth optical typography, `scroll-margin-top` anchoring, `sessionStorage` trail state recovery, pointer-captured horizontal trail swipe with vertical-scroll disambiguation & `pointercancel` safety, `prefers-reduced-motion` compliance, zero console errors, zero overflow on desktop (`1280×900`) and mobile (`390×844`).
5. **AC-5 (Live Free-Choice Hot List End-to-End Proof & Auto-Push)**: `npm run typecheck`, `npm test` (all existing + new suites), `npm run build` (privacy check), real live OpenAI + real `zhihu-cli` walkthrough on a live Hot List question, and Headless Chrome visual inspection across desktop & mobile all pass; verified commit auto-pushed non-force to `origin/v3/zhihu-lever` per `D-044`.

## 4. Five-discipline assessment

- **Product**: Directly aligns product reality with the core philosophy (*"不是因为走到山顶才成长，而是因为真的理解了新东西才出山"*) and proves transferability on a fresh live Zhihu Hot List topic.
- **Design**: Elevates visual polish (layered *shanshui* SVG, optical typography, crisp figure-ground hierarchy, trust calibration labels) and physical ergonomics (swipe gesture disambiguation, rubber-band resistance, spring transitions, subtle haptics) while reducing repetition.
- **Engineering**: Backward-compatible schema refinements (`answerDigest`, `reflectionPrompt`), pure testable trail-honesty helper in `src/domain/lever.ts`, zero new runtime dependencies.
- **Testing**: Offline unit + concurrency + honesty tests, plus real live Hot List API & Headless Chrome visual walkthrough with screenshots inspected by eye.
- **Maintenance**: Backward-compatible with existing SQLite rows; zero secret/excluded-path leaks; protected branches untouched; auto-push per `D-044`.

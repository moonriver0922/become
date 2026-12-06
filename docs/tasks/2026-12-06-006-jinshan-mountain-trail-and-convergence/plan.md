# Execution Plan: 「进山 · Become」Mountain Trail Interactive Animation & 83→90+ Convergence (`D-045`)

- Task ID: `2026-12-06-006-jinshan-mountain-trail-and-convergence`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **Extract 4th official Liu Kanshan motion asset**:
   - Extract `晃悠_320x320_3秒_20fps_透明.gif` from `/Users/wangguosheng/Downloads/zhihuhackthon/kanshan_material.zip` to `public/kanshan/walk.gif`.
2. **Domain contracts & pure helpers (`src/domain/lever.ts`)**:
   - Extend `ZhihuAnswerSnippet` (`commentSnippets`, `enrichedFromSearch`), `AnswerComparison` (`angleTag`, `spotlight`, `tensionQuestion`, `trailCue`), `ThoughtSynthesis` (`coveredAngles`, `missingAngles`, `synthesisLine`), `InlineTryDesign` / `InlineTryRecord` (`userPremise`, `shiftCondition`, `stance`, `suggestedAddition`, `focusGap`), `ChushanInsight` (`evidenceSufficient`, `insufficientReason`), `IndependentAttempt` (`assistedByHint`), and `LeverExploration` (`thoughtSynthesis`, `comparisonsError`, `answerableStatus` including `"insufficient"`).
   - Update `sanitizeAnswerComparisons` to enforce exact-URL matching AND deterministic cap of at most `2` `spotlight: true` items (prioritizing `contrasts` and `adds_premise`).
   - Keep `publicExploration` stripping `privateReveals` (including `suggestedAddition` inside hidden reveals until user commits!).
3. **Dual-source Zhihu enrichment (`src/server/lever-zhihu.ts`)**:
   - Add `fetchRichAnswersFromSearch` calling `zhihu-cli search zhihu` directly (preserving up to 1200 chars of `ContentText`, `AuthorName`, `VoteUpCount`, `CommentInfoList`, deduped by answer URL).
   - Run `fetchZhihuAnswerPage` + `fetchRichAnswersFromSearch` in parallel inside `loadQuestionContextUncached` for exact Zhihu questions; merge same-question rich answers in-place and place high-vote matched answers cleanly first while preserving pagination metadata and P0-2 provenance.
4. **LLM gateway upgrades (`src/server/lever-model.ts`)**:
   - Update `compareThought` to return `{ comparisons, synthesis }` with `spotlight` (<=2), `angleTag`, `tensionQuestion`, `trailCue`, and `coveredAngles`/`missingAngles`/`synthesisLine`.
   - Update `designInlineTry` to accept `comparison` (`relation`, `line`, `angleTag`, `tensionQuestion`) and enforce strict causal testing of that exact cognitive tension, returning visual-card fields (`userPremise`, `shiftCondition`, `stance`, `suggestedAddition`, or `focusGap`).
   - Update `distillChushanInsight` with `evidenceSufficient` / `insufficientReason` and tighten `MATCH_ANSWERABLE_INSTRUCTION` for core-mechanism isomorphism and independent main-part answerability.
   - Update `reviewAttempt` to accept `assistedByHint`.
5. **Atomic persistence & consistency fixes (`src/server/lever-store.ts`, `src/server/lever-app.ts`)**:
   - Add `LeverStore.update(id, owner, updater)` executing synchronous read-modify-write inside SQLite `BEGIN IMMEDIATE` transaction.
   - Refactor async handlers in `lever-app.ts` to merge strictly owned fields onto the latest DB snapshot after every `await`.
   - Auto-compare newly fetched answers on `fetch_answers(loadMore: true)` when a saved thought exists.
   - Clear stale `answerComparisons` & `thoughtSynthesis` on thought edits and record `comparisonsError` on AI failure; support explicit `retry_comparisons` action.
   - Pass matched `AnswerComparison` to `designInlineTry`, handle `evidenceSufficient === false` honestly in `load_answerable`, and store `assistedByHint` on `submit_independent_answer`.
6. **Interactive Animated Mountain Trail & Visual UI (`app/components/*`, `app/jinshan.css`)**:
   - Create `app/components/MountainTrailStage.tsx`: layered Zhihu blue-white SVG mountain path (`<= 6` stops + bright sunrise `出山 · 一片光明` summit), 4-state official Liu Kanshan motion (`idle`/`walk`/`laptop`/`wave`), interruptible spring glide, direct waypoint clicking & `跟着看山走一步 →` step button, smooth glide past ordinary answers, guided stop at 1–2 spotlight forks opening `InlineTryBox`, `视野对照` pills, and sunrise summit summary card.
   - Upgrade `app/components/InlineTryBox.tsx`: visual `你的原前提 × 新变量` condition bar, tactile stance cards with distinct glyphs, P0-1 lock-before-reveal, and 1-click `把这个前提融入我的想法`.
   - Upgrade `app/components/QuestionStreamPage.tsx`: mount `MountainTrailStage` above the freely scrollable answer stream, de-noise non-spotlight answers (prominent `进山试一下` ONLY on spotlight answers), add long-excerpt `展开完整片段 / 收起` toggle & selected comments display, surface `comparisonsError` retry bar, and wire Chushan honest insufficient-evidence copy.
   - Upgrade `app/components/JinshanWorkspace.tsx` (default to live `知乎热榜` with graceful fallback to `经典好题`), `app/components/ChushanChallenge.tsx` (track `hintOpened` and pass `assistedByHint`, show `独立试答` vs `查看提示后试答`), and `app/components/FootprintView.tsx` (display honest independent vs hint-assisted labels).
7. **Verification, visual inspection & auto-push (`D-044`)**:
   - Expand `tests/jinshan-active-reading.test.ts` to cover dual-source enrichment, causal `comparison` forwarding to `designInlineTry`, spotlight `<= 2` cap, `loadMore` auto-compare, stale-comparison clearing on failure, `evidenceSufficient: false`, `assistedByHint`, and real concurrent `Promise.all` save safety.
   - Run `npm test`, `npm run typecheck`, `npm run build`.
   - Run live real OpenAI + real `zhihu-cli` walkthrough on isolated `/tmp` SQLite verifying mortgage starter + free question + causal liquidity practice + trail data + Chushan.
   - Run Headless Chrome desktop (`1280×900`) + mobile (`390×844`) visual walkthrough capturing and visually inspecting screenshots of Home (live Hot List), Mountain Trail walking + spotlight fork + visual InlineTryBox, Summit sunrise clearing (`出山 · 一片光明`), Chushan challenge, and `390px` mobile view.
   - Update `log.md`, `docs/tasks/README.md`, scan outgoing files for secrets/excluded paths, commit on `v3/zhihu-lever`, and push non-force per `D-044`.

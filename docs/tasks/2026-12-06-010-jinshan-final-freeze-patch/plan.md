# Execution Plan: Final Freeze Patch (`D-049`)

- Task ID: `2026-12-06-010-jinshan-final-freeze-patch`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **Domain & Backend (`src/domain/lever.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Add `questionDetail?: string | null` to `LeverExploration` and `thoughtVersion?: number` to `InlineTryRecord`; raise `chushanInsightSchema.answerableQueries` max from `2` to `3`.
   - In `lever-zhihu.ts`, widen `discoverAnswerablePool` from 2 → 3 queries and add `markZhihuLiveFailed()` on live error paths.
   - In `lever-model.ts`, accept optional `questionDetail` in `compareThought` & `designInlineTry`; update `CHUSHAN_INSIGHT_INSTRUCTION` (2–3 queries) & `MATCH_ANSWERABLE_INSTRUCTION` (invitational cross-scenario transfer while still rejecting noise/duplicates).
   - In `lever-app.ts`, accept optional `questionDetail` on `start_question`; enforce `thoughtVersion` freshness in `prepare_inline_try` (and clear stale incomplete tries on thought edit); guard `load_answerable` `store.update` with `thoughtSnapshot` equality check.
2. **UI (`app/components/JinshanWorkspace.tsx`, `app/components/QuestionStreamPage.tsx`, `app/jinshan.css`)**:
   - Pass `questionDetail: item.summary` when opening a Hot List item (keeping full Hot List summary up to `600` chars in `fetchZhihuHotList`).
   - Render `exploration.questionDetail` cleanly below `<h1 className="js-q-title">` with a quiet 3-line fold + `展开问题背景 ▾` toggle when > 150 chars; render nothing when absent.
   - Make `QuestionStreamPage` & `MountainTrailStage` check `thoughtVersion` cleanly so editing a thought lets the user run fresh micro-practices on newly highlighted spotlights.
3. **Tests, Live Verification & Auto-Push (`D-044`)**:
   - Add `D-049` unit tests in `tests/jinshan-active-reading.test.ts` covering `questionDetail`, stale `inlineTries` regeneration after thought revision, stale `load_answerable` race protection, and `zhihuStatus` failure invalidation.
   - Run `npm run typecheck && npm test && npm run build`.
   - Run live Headless Chrome verification (`scratch/d049-final-freeze-qa.mjs`) on a real Hot List question with concrete Before→After shift + live Chushan match + visual screenshot audit.
   - Update `log.md`, `docs/tasks/README.md`, scan outgoing diff, commit on `v3/zhihu-lever`, and push non-force per `D-044`.

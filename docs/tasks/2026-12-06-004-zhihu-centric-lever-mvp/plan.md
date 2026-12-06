# Plan: Zhihu-Centric "Small Lever" MVP (`v3/zhihu-lever`)

- Task ID: `2026-12-06-004-zhihu-centric-lever-mvp`
- Spec baseline: `v1` (`D-042`)

## Execution Steps

1. **Verify real Zhihu starter pool via live `zhihu-cli` (Read-Only)**:
   - Run targeted read-only `zhihu-cli` searches (`search zhihu` / `question recommend` + `question answers`) to collect 4 genuine, high-curiosity cross-domain Zhihu questions (`生活科学`, `商业金融`, `职业与决策`, `创作与表达`) with verified canonical `https://www.zhihu.com/question/...` URLs and confirmed live answer summaries.
2. **Build clean domain contract & additive SQLite store**:
   - Create `src/domain/lever.ts`: Zod schemas for `Exploration`, `ZhihuSnippet`, `LeverPractice` (`condition_compare` | `text_rewrite` | `scenario_judge`), `BeforeReading`, `AfterReview`, `AnswerableQuestion`, `IndependentAttempt`, plus deterministic verbatim quote verifier and URL allowlist sanitizer.
   - Create `src/server/lever-store.ts` and register singleton in `src/server/runtime.ts`: additive `lever_explorations` SQLite table with owner isolation (`local` / `guest-*`), transactional upsert/delete, and zero-call archive reads.
3. **Build real Zhihu adapter & clean LLM micro-practice engine**:
   - Create `src/server/lever-zhihu.ts`: wraps `src/server/zhihu/questions.ts` for live cross-domain search, canonical URL resolution, real answer summary retrieval (with warm cache), verified 4-domain starters, and multi-query candidate discovery for "现在，轮到你回答了".
   - Create `src/server/lever-model.ts` & `src/server/lever-app.ts`: 4 fast, restrained structured calls (`lever_prepare`, `lever_review`, `lever_match_answerable`, `lever_review_attempt`) using existing `modelClient`/`modelConfig`/`stageEffort` and shared daily usage ledger (`getUsageStore()`), enforcing zero curriculum routing, strict Zhihu URL grounding, and strict verbatim quote checks.
   - Add API routes `app/api/lever/state/route.ts` and `app/api/lever/action/route.ts` reusing `authorizeRequest` / `PreviewAuthError` and existing Settings/Voice endpoints.
4. **Build minimalist editorial frontend**:
   - Create `app/components/LeverWorkspace.tsx` (Home + navigation + unlock/settings compatibility), `app/components/PracticeCanvas.tsx` (unified `Before → Zhihu Thinking & Action → After → Follow-up`), `app/components/AnswerChallenge.tsx` (pure hint-free, answer-hidden independent attempt space for "现在，轮到你回答了"), and `app/components/JourneyTimeline.tsx` (honest `Before / Action / After` + independent attempts history).
   - Switch `app/page.tsx` and `app/layout.tsx` metadata cleanly to the new `Become` Lever workspace and add calm editorial styles in `app/globals.css`.
5. **Comprehensive automated & live real-model / real-Zhihu / browser verification**:
   - Write `tests/zhihu-lever.test.ts` covering AC-1..AC-5 (question sovereignty, direct-fact bypass, Zhihu URL grounding & summary boundary, all 3 standardized interaction modes, non-presumptive accurate/partial/misconception handling, verbatim quote enforcement, capability-based candidate filtering & honest empty state, owner isolation, and deletion).
   - Run full `npm test` (all 158 prior tests + new Lever tests), `npm run typecheck`, `npm run build` (`check-build.mjs`).
   - Run real live OpenAI + real `zhihu-cli` end-to-end walkthrough across cross-domain questions (including a completely free user search + "现在，轮到你回答了" independent attempt) and inspect Headless Chromium desktop + mobile screenshots (`0` console errors, `0` horizontal overflow).
6. **Record evidence, commit cleanly on `v3/zhihu-lever`, and hand off for owner trial**.

## Affected Modules

- New: `src/domain/lever.ts`, `src/server/lever-store.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`, `app/api/lever/state/route.ts`, `app/api/lever/action/route.ts`, `app/components/LeverWorkspace.tsx`, `app/components/PracticeCanvas.tsx`, `app/components/AnswerChallenge.tsx`, `app/components/JourneyTimeline.tsx`, `tests/zhihu-lever.test.ts`
- Updated: `src/server/runtime.ts`, `app/page.tsx`, `app/layout.tsx`, `app/globals.css`, `docs/decisions.md`, `docs/tasks/README.md`, `docs/tasks/2026-12-06-004-zhihu-centric-lever-mvp/*`
- Untouched: legacy course runtime files (`src/server/learning-app.ts`, `src/server/learning-store.ts`, `app/components/Studio.tsx`, `app/workspace.tsx`), `v2/self-complete-ux`, `v2/finance-alpha`, `main`, `.data/become.sqlite` existing tables.

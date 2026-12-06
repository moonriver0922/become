# Plan: 「进山 · Become」Zhihu-Native Active Reading Layer (`D-043`)

- Task ID: `2026-12-06-005-jinshan-active-reading-pivot`
- Spec baseline: `v1` (`D-043`)

## Execution Steps

1. **Extend real Zhihu CLI adapter (`src/server/lever-zhihu.ts` & `src/server/zhihu/questions.ts`)**:
   - Add `fetchZhihuHotList` calling real `zhihu-cli hot --limit 10` (15-min cache, clean promo filter, graceful fallback).
   - Add pagination (`offset` / `limit` / `nextOffset` / `isEnd`) to `fetchZhihuAnswerSummaries` so users can browse 5–8 real answers and click "加载更多回答".
   - Enforce strict provenance separation (`originQuestionUrl` vs `relatedQuestionUrl` / `relatedQuestionTitle`) so free user questions are never misrepresented as identical to a retrieved Zhihu thread (P0-2).
2. **Evolve domain model & server engine (`src/domain/lever.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Add `thoughtRevisions` (single evolving thought history), `answerComparisons` (1-line per-answer comparison keyed strictly by exact answer URL — zero cross-answer URL remapping, P0-2), and `inlineTries` keyed by exact answer URL (`predict_verify` with hidden-until-predicted outcome & `quick_rewrite` fixing P0-1).
   - Add lightweight endpoints/actions: `fetch_hot`, `fetch_answers` (fast non-blocking answer load + pagination), `save_thought` (saves single thought + runs crisp per-answer comparison), `prepare_inline_try` (generates 15s predict/rewrite micro-experiment for ONE specific answer), `submit_inline_try` (commits prediction or rewrite & returns concise feedback), and `load_answerable` with full cross-history URL deduplication (P0-3).
   - Keep full backward compatibility with existing `lever.ts` tests and legacy tests!
3. **Build Zhihu Blue-White + Liu Kanshan craft UI**:
   - `app/jinshan.css`: Zhihu blue-white design system (`#0066FF`, `#F6F6F6`, `#FFFFFF`), `16px` Chinese typography, tabular numerals, optical alignment, Fitts `>=40px` hit targets, hover-media guard, interruptible spring transitions (`prefers-reduced-motion`), scroll anchoring, 2-column desktop + clean `390px` mobile.
   - `app/components/JinshanWorkspace.tsx`: Zhihu top nav (`进山 become` + search + `我的足迹`), faceted Home tabs (`精选探索` / `知乎热榜`), scroll restoration, race-safe fetchers, local draft persistence, preview unlock & settings.
   - `app/components/QuestionStreamPage.tsx`: Instant progressive question reader, ONE evolving `我的想法` card with optimistic save & collapsible revision history, real Zhihu answer stream with 1-line `与你的对照`, inline scroll-anchored `进山试一下` (predict/rewrite before reveal), and bottom `出山试试` card.
   - `app/components/ChushanChallenge.tsx`: Truly spoiler-free independent attempt space (reasoning collapsed by default, fixing P0-3) + verbatim quote feedback + voluntary Zhihu participation bar.
   - `app/components/FootprintView.tsx`: Clean personal thinking archive (`我的足迹`).
   - Mount in `app/page.tsx` and `app/layout.tsx`.
4. **Verify thoroughly (offline + live OpenAI & `zhihu-cli` + Headless Chrome visual inspection)**:
   - Add comprehensive `tests/jinshan-active-reading.test.ts` covering AC-1..AC-5 & P0-1/2/3.
   - Run `npm test`, `npm run typecheck`, `npm run build` (`check-build.mjs`).
   - Run real live OpenAI + real `zhihu-cli` (`hot`, `answers`, `save_thought` comparison, `prepare_inline_try` + `submit_inline_try`, `load_answerable` + `submit_independent_answer`) on isolated `/tmp` DB.
   - Capture and visually inspect 5 Headless Chrome desktop + `390px` mobile screenshots; fix any visual blemish before final commit on `v3/zhihu-lever`.

# Plan: 「进山 · Become」v4 100x Quality Elevation (`v4/jinshan-100x`)

- **Task ID**: `2026-12-07-001-jinshan-100x-elevation`
- **Spec Baseline**: `v1`

## Execution Steps

1. **Domain Contracts & Pure Utilities (`src/domain/`, `src/client/`)**:
   - Extend `src/domain/lever.ts` additively with optional rich author metadata (`authorBadgeText`, `commentCount`, `editTime`, `authorityLevel`), `DiscrepancyFollowup` records, `ChushanRevealedAnswers` cache, and deterministic AI plain-Chinese copy sanitizer (`sanitizeAiProse`).
   - Create `src/domain/thought-diff.ts` (deterministic Chinese clause/word diff, verbatim quote span highlighter, and clean Markdown reflection exporter).
   - Create `src/client/hash-router.ts` (pure URL hash serializer/parser supporting `#/`, `#/q/<id>`, `#/c/<id>/<encodedUrl>`, `#/footprint`, `#/settings`).

2. **Server & Zhihu Open Platform Upgrade (`src/server/`)**:
   - Upgrade `src/server/zhihu/http-runner.ts` with `quota` (`GET /api/v1/quota`) support and structured `Code: 30001` rate-limit detection.
   - Upgrade `src/server/lever-zhihu.ts` to preserve `AuthorBadgeText`/`CommentCount`/`EditTime`/`AuthorityLevel`, add `fetchZhihuQuota`, optimize `discoverAnswerablePool` to prefer `zhihu_search` (5,000/day) before `question_discovery` (100/day), and add `revealChushanQuestionAnswers`.
   - Upgrade `src/server/lever-model.ts` with hardened `extractJsonPayload`, `answerDiscrepancyFollowup` structured gateway method, enriched author-credential context in `compareThought`, and deterministic AI-ese punctuation hygiene.
   - Upgrade `src/server/lever-app.ts` to fix OpenRouter `loadMore` auto-compare, `questionDetail` forwarding, `知乎问题 #` placeholder resolution, expose `voiceAvailable` & `zhihuQuota` action, implement bounded `ask_discrepancy_followup`, and implement spoiler-gated `reveal_chushan_answers`.

3. **UI Craft, Icons, Motion & Interactive Components (`app/`)**:
   - Fix `app/layout.tsx` title (`看山无数次，不如亲自进山一次`).
   - Create `app/components/Icons.tsx` (crisp vector SVG icons) and `app/components/ThinkingSteps.tsx` (calm stepped progress indicator) and `app/components/ThoughtDiffView.tsx` (visual word-level thought evolution diff).
   - Upgrade `app/components/JinshanWorkspace.tsx`: hash routing + Back/Forward/reload survival, global keyboard shortcuts, toast notifications, `知乎发现` topic pills, smart Zhihu URL paste badge + clear button, explored-stage indicators on feed items, random-mountain quick launch, and live Zhihu quota bars in Settings.
   - Upgrade `app/components/QuestionStreamPage.tsx` & `app/components/MountainTrailStage.tsx` & `app/components/InlineTryBox.tsx`:
     - Starter posture chips + optional voice transcription (reusing `VoiceRecorder` + `/api/transcribe` only when `voiceAvailable`).
     - Synchronized dual-track Trail ↔ Answer Stream, `thoughtVersion`-consistent `InlineTryBox` keying, silent spotlight pre-warming on waypoint visit, cognitive landscape spectrum bar, answer stream perspective filters, author credential badges & comment counts, bounded Socratic `"追问这处分歧"` thread, and atmospheric *shanshui* SVG upgrades.
   - Upgrade `app/components/ChushanChallenge.tsx`: verbatim quote highlighting inside user's answer, editable user-owned polish-and-copy drawer preserving frozen original attempt, post-submission spoiler-gated 「看看知乎原帖里的真实回答」 reveal, and 「顺着这题继续进山 →」 chained exploration.
   - Upgrade `app/components/FootprintView.tsx`: anti-collision 12-peak interactive *shanshui* mountain range with floating peak preview, stage + keyword filters, word-level thought diff, parent chain badges, and 1-click Markdown reflection export.
   - Upgrade `app/jinshan.css` with refined typography, smooth *shanshui* motion (`prefers-reduced-motion` safe), crisp vector icon alignment, diff highlights, filter pills, follow-up thread styling, toast styling, and `390px` mobile perfection.

4. **Automated Tests & Build Verification**:
   - Create `tests/jinshan-v4-elevation.test.ts` covering every new domain helper, bug fix, quota fallback, Socratic follow-up bound, spoiler-free reveal gate, and hash routing round-trip.
   - Run `npm run typecheck`, `npm test`, and `npm run build` (including `scripts/check-build.mjs`).

5. **Live Production-Build Server + Headless Chrome Visual QA & Iterative Polish**:
   - Start local production server against an isolated QA SQLite DB (`BECOME_DB_PATH=.data/qa-v4/become.sqlite`), run a real end-to-end Zhihu + OpenAI walkthrough, capture desktop (`1440×900`) and mobile (`390×844`) screenshots across all major views and states, visually audit every screenshot via `read_file`, fix any polish issues discovered, re-verify tests/build/screenshots, and commit cleanly on `v4/jinshan-100x` (leaving `main` and `v3/zhihu-lever` untouched!).

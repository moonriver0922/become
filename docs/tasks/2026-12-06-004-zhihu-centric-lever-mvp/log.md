# Execution Log: Zhihu-Centric "Small Lever" MVP (`D-042`)

- Task ID: `2026-12-06-004-zhihu-centric-lever-mvp`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — New Branch `v3/zhihu-lever` End-to-End Implementation

### Start and context
- Time: `2026-12-06 14:04 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner approved `D-042` ("第一点，可以开工了，新分支开工。第二点，暂时先不考虑，还是按照我们目前的 OpenAI 来。").
- Spec baseline: `v1`
- Initial state: Created clean branch `v3/zhihu-lever` off `45035eb` (`v2/self-complete-ux`, `v2/finance-alpha`, and `main` preserved untouched).

### Execution and changes

| Step / checkpoint | Actual operation, result, and evidence | Files / decisions / issues |
| --- | --- | --- |
| 1. Live `zhihu-cli` starter verification | Probed official `zhihu-cli` across 4 cross-domain areas (`生活科学`, `商业与理财`, `职场与选择`, `思考与表达`) and confirmed 4 real Zhihu questions with live answer summaries (`2089681005284176799`, `1978057953316733169`, `1983858000163800466`, `2040391971181679913`). | `src/server/lever-zhihu.ts`, `D-042` |
| 2. Domain contract & additive SQLite store | Created clean `src/domain/lever.ts` (`Before`/`Action`/`After` schemas, 3 standardized interaction modes `condition_compare`/`text_rewrite`/`scenario_judge`, `verifyVerbatimQuotes()`, `sanitizeZhihuAngles()`, `sanitizeAnswerableCandidates()`) and additive owner-isolated `lever_explorations` SQLite table in `src/server/lever-store.ts` registered via `src/server/runtime.ts`. | `src/domain/lever.ts`, `src/server/lever-store.ts`, `src/server/runtime.ts` |
| 3. Real Zhihu adapter, LLM lever engine & API routes | Created `src/server/lever-zhihu.ts` (live search, 0ms entry background warm-up for real Zhihu answer summaries, multi-query capability candidate pool without Finance-seed pollution), `src/server/lever-model.ts` (4 restrained structured calls reusing `modelClient`/`modelConfig`/`network-tuning.ts`), `src/server/lever-app.ts` (shared 500/day usage ledger, preview-mode settings lock, strict URL/quote guards), and `/api/lever/{state,action}` routes reusing `preview-auth.ts`. | `src/server/lever-zhihu.ts`, `src/server/lever-model.ts`, `src/server/lever-app.ts`, `app/api/lever/state/route.ts`, `app/api/lever/action/route.ts` |
| 4. Minimalist editorial frontend | Built `LeverWorkspace.tsx`, `PracticeCanvas.tsx`, `AnswerChallenge.tsx` (pure hint-free, answer-hidden independent attempt space for "现在，轮到你回答了"), `JourneyTimeline.tsx`, and dedicated calm stylesheet `app/lever.css`. Switched `app/page.tsx` and `app/layout.tsx` cleanly to the new workspace (legacy course code left untouched). | `app/components/LeverWorkspace.tsx`, `app/components/PracticeCanvas.tsx`, `app/components/AnswerChallenge.tsx`, `app/components/JourneyTimeline.tsx`, `app/lever.css`, `app/page.tsx`, `app/layout.tsx` |
| 5. Live real-OpenAI + real-`zhihu-cli` verification & visual QA polish | Executed full live end-to-end flow on isolated QA SQLite across: (a) Fridge starter (`condition_compare`, 3 real answers -> 2 traceable angles -> verbatim quotes -> real live `"现在，轮到你回答了"` matching `移动空调的排热管为什么必须伸到窗外?` & `把空调内外机反着装是不是也能凑合着用？` -> pure independent attempt `applied` in 2.9s); (b) Expression starter (`accurate` posture respected -> auto-selected `text_rewrite` with 3 real Zhihu angles); (c) unrehearsed live search `"为什么飞机要逆风起飞"` returning 3 real Zhihu questions; (d) pure factual lookup `"珠穆朗玛峰海拔是多少米？"` cleanly bypassing practice (`direct_fact`). Inspected all 5 Headless Chrome screenshots and fixed 4 real layout/copy polishes (removed legacy `globals.css` import causing bare `header`/`nav` flex collisions on Home and Journey, added `nowrap` to `原回答 ↗`, improved `direct_fact` timeline card preview). | `tests/zhihu-lever.test.ts`, `evidence/01-home-desktop.png` .. `05-journey-mobile-390.png`, `evidence/browser-report.json` |

### Bugs caught and fixed during run
1. **Legacy `globals.css` tag-selector collision**: Initial visual inspection of `01-home-desktop.png` and `05-journey-mobile-390.png` revealed bare `header` and `nav` rules leaked from `app/globals.css`, placing `<header className="lv-hero">` title/subtitle side-by-side and squishing `我的探索` vertically on `390px` mobile. Removed unused `globals.css` import from `app/layout.tsx` and added a clean root reset in `app/lever.css`.
2. **Wrapped external link label & `direct_fact` card copy**: Added `white-space: nowrap; flex-shrink: 0` on `.lv-ext-link-sm` so `原回答 ↗` stays single-line, and displayed `directAnswer` + `"查看解答"` for `direct_fact` records in `JourneyTimeline` and `LeverWorkspace`.

### Verification evidence

| Check | Actual command / operation | Actual result & limits |
| --- | --- | --- |
| Offline unit & contract suite | `npm test` | **162/162 passed** (`0` failures, `0` skipped — all 158 prior baseline tests + 4 new `zhihu-lever.test.ts` suites covering AC-1..AC-5). |
| TypeScript & production build | `npm run typecheck && npm run build` | Passed (`0` TS errors, clean 2.1s Turbopack build, `scripts/check-build.mjs` confirmed zero private traces or leaked server markers). |
| Live real OpenAI + real `zhihu-cli` run | `node --env-file=.env.local --import tsx .../scratch/verify-lever-live.ts` (isolated `/tmp/become-lever-live-qa.sqlite`) | Passed end-to-end: Fridge full loop (`11.7s` prepare + `4.5s` review + `4.2s` real Zhihu answerable match returning 2 genuine related questions + `2.9s` independent attempt), Expression accurate-posture `text_rewrite`, live unrehearsed search `"为什么飞机要逆风起飞"`, and factual bypass `"珠穆朗玛峰海拔是多少米？"`. |
| Headless Chrome desktop + mobile (`390px`) walkthrough | `node .../scratch/lever-browser-qa.mjs` against production `next start` | Passed with `consoleErrors: []`, `homeOverflow: false`, `mobile390Overflow: false`, `homeMobile390Overflow: false`; all 5 screenshots visually inspected (`evidence/01-home-desktop.png` .. `05-journey-mobile-390.png`). |
| Human acceptance & public deployment | Pending | Owner hands-on live trial on `v3/zhihu-lever` remains pending; domestic model/public deployment deferred per owner instruction. |

### Handoff and run end
- End time: `2026-12-06 15:26 HKT`
- Branch: `v3/zhihu-lever` (local commit only; `v2/self-complete-ux`, `v2/finance-alpha`, and `main` untouched).
- Index status at run end: `awaiting_acceptance`.
- User acceptance: pending.

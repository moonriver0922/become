# Task Spec: 「进山 · Become」Full Logic-Chain Bug Closure, Copy Calibration & Full-Site High-Craft UI (`D-047`)

- Task ID: `2026-12-06-008-jinshan-e2e-audit-and-full-site-craft`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner explicitly approved the `D-047` audit & full-site UI craft plan (`"好，开工"`) on `2026-12-06 20:03 HKT`; public deployment remains deferred; standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.

## 1. Purpose and background

Combining the owner's hands-on trial (`《家有儿女》` summit Chushan UX, search/URL pasting audit, copy audit removing `"经典好题"`, single-line Liu Kanshan sidebar tagline, and full-site UI elevation across Home, Question, Chushan, Footprint, and Settings) with the reviewer's 88/100 (+2, Design 9/10) audit of `2f07d15`:
1. **Logic-chain bug closure (zero broken buttons / zero deadlocks)**:
   - **Zhihu URL & share-text pasting**: Support `https?://(www\.|m\.)?zhihu\.com/question/(\d+)` (including `/answer/...`, `?utm_...`, and long Zhihu App copy-share strings up to `800` chars); resolve arbitrary unknown Zhihu URLs directly via `fetchZhihuAnswerPage` + QID search instead of feeding raw URLs into keyword search.
   - **In-place Summit Chushan feedback & calibrated threshold**: Display Chushan loading, matched real Zhihu candidates, or honest `empty` / `insufficient` / `error` status directly inside the Mountain Summit card (so clicking `"试答知乎新问题"` gives immediate in-place feedback instead of hiding results below 6 long answers); calibrate `distillChushanInsight` to block empty/no-stance filler (`"不知道/随便看看"`) while honoring genuinely engaged concise thoughts + completed verifications.
   - **Settings & Footprint self-consistency**: Respect the user's saved `reasoning.effort` in `lever-model.ts` (instead of silently clamping `medium`/`high` back to `low`), clear stale errors when loading models, and lock Footprint delete per-item with graceful error feedback.
2. **Copy alignment & evidence-gap honesty (Reviewer 88→90+)**:
   - Replace all `"经典好题"` exam-like wording with `"经典问题"`; align copy across all 5 views to calm growth-oriented Zhihu tone.
   - Rename trail handoff button to `"展开原回答片段 ↓"` (honestly matching official excerpt boundary).
   - State summit header strictly factually (`已完成 X 处分歧推演` / `已留下新的判断`) instead of over-claiming cognitive transformation.
   - Add an explicit evidence-gap clause to `INLINE_TRY_INSTRUCTION`: when supplied Zhihu excerpts lack objective statistical facts to settle a debate, guide the user to identify *which missing evidence is needed* rather than pretending a fixed right/wrong answer exists.
3. **Full-site high-craft Zhihu blue-white UI elevation**:
   - Widen desktop container (`1060px`) & sidebar (`336px`) and tune Liu Kanshan brand card so `"看山无数，不如亲自进山一次。"` fits cleanly on a single line.
   - Upgrade Home (glassmorphic nav, search focus ring, Hot List Top-3 craft, sliding tab indicator, atmospheric Liu Kanshan brand header), Question/Trail (lighter mobile spacing, in-place summit Chushan cards), Chushan Challenge (calm focus writing sheet, live char count & shortcut cue), Footprint (visual personal thought-evolution timeline with stat cards and before→after diff), and Settings (daily quota bar, Zhihu API status indicator, clean grouped cards).
4. **Full end-to-end live proof**: Verify pasted Zhihu URL, keyword search, single-line sidebar tagline, a real Hot List question carried all the way through **Chushan independent attempt submission**, Footprint timeline, and Settings in Headless Chrome (desktop `1280×900` + mobile `390×844`).

## 2. Scope

### In scope
- `src/domain/general.ts`, `src/server/lever-zhihu.ts`, `src/server/lever-app.ts`, `src/server/lever-model.ts`
- `app/components/JinshanWorkspace.tsx`, `app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/InlineTryBox.tsx`, `app/components/ChushanChallenge.tsx`, `app/components/FootprintView.tsx`, `app/jinshan.css`
- `tests/jinshan-active-reading.test.ts`, `tests/zhihu-lever.test.ts`
- Live real OpenAI + `zhihu-cli` + Headless Chrome full-site verification (`evidence/*`) & auto-push per `D-044`.

### Out of scope
- Public internet hosting / cloud deployment (deferred by owner).
- Adding new feature modules or altering protected branches (`main`, `v2/finance-alpha`, `v2/self-complete-ux`).

## 3. Observable acceptance criteria

1. **AC-1 (Search & Arbitrary Zhihu URL / Share-Text Pasting)**: Pasting `https://m.zhihu.com/question/660749312/answer/3552916959?utm_...` or a >200-char Zhihu App share string cleanly extracts `https://www.zhihu.com/question/660749312`, resolves title/preview, and opens directly as `questionSource: "zhihu_url"`; keyword search returns real Zhihu questions cleanly.
2. **AC-2 (In-Place Summit Chushan & Calibrated Honesty)**: Clicking Chushan inside the Mountain Summit displays loading, ready candidates (with direct `不看答案，自己试答 →`), or honest `empty`/`insufficient` feedback immediately in place; concise engaged thoughts with completed verifications pass cleanly while empty guesses (`"不知道/随便看看"`) remain blocked.
3. **AC-3 (Settings & Footprint Self-Consistency)**: `lever-model.ts` honors configured `effort`; Settings clears stale errors on model fetch; Footprint delete locks per item with safe error handling; zero broken buttons or deadlocks across all 5 views.
4. **AC-4 (Copy Honesty & Evidence-Gap Practice)**: Zero occurrences of `"经典好题"` in UI; trail button reads `"展开原回答片段 ↓"`; summit header states actual actions factually; `INLINE_TRY_INSTRUCTION` explicitly supports identifying missing evidence when facts are unavailable.
5. **AC-5 (Full-Site Visual Craft & Single-Line Sidebar Tagline)**: Desktop `"看山无数，不如亲自进山一次。"` renders cleanly on 1 line (`lineCount === 1`); Home, Question/Trail, Chushan Challenge, Footprint Timeline, and Settings all upgraded in cohesive Zhihu blue-white editorial craft with zero console errors and zero horizontal overflow on desktop (`1280×900`) and mobile (`390×844`).
6. **AC-6 (Full Live Hot List → Chushan Independent Attempt Proof & Auto-Push)**: `npm run typecheck`, `npm test`, `npm run build` (privacy check), and live Headless Chrome full-site walkthrough (including a real Hot List question carried through to submitted Chushan attempt + Footprint + Settings + pasted URL) all pass; verified commit auto-pushed non-force to `origin/v3/zhihu-lever`.

## 4. Five-discipline assessment

- **Product**: Resolves the final honesty and reliability friction points separating an 88-point build from a rock-solid 90+ hackathon submission.
- **Design**: Unifies visual polish across every surface (Home, Question/Trail, Chushan, Footprint, Settings), resolves the 2-line sidebar tagline wrap, and lightens mobile card spacing.
- **Engineering**: Closes 5 real logic/edge-case bugs discovered during full-chain audit without introducing external dependencies or breaking legacy tests.
- **Testing**: Adds unit tests for mobile/long-share URL parsing, unknown-URL recognition, and effort honoring, plus end-to-end live Chrome verification across all 5 views including Chushan independent attempt submission.
- **Maintenance**: Zero secrets/excluded paths; `.data/become.sqlite` remains backward compatible; auto-push non-force per `D-044`.

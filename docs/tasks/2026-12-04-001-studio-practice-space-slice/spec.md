# Studio Practice Space Vertical Slice Spec (v2)

- Task ID: `2026-12-04-001-studio-practice-space-slice`
- Spec version: `v2` (updated 2026-12-05 11:25 UTC+8 under `D-035` after owner trial & code audit of `b5cb9c3`; owner authorized `"没问题，更新存档，然后开工"`)
- Status: `awaiting_acceptance` (`R003` against `spec v2` / `D-035` executed & verified; owner hands-on trial pending)
- Authority: `D-034` + `D-035` (2026-12-05 UTC+8) — archived in [studio-paradigm-reset-discussion-2026-12-04.md](../../reviews/studio-paradigm-reset-discussion-2026-12-04.md).
- Branch: `v2/self-complete-ux` (never touching `main` or `v2/finance-alpha`).

## 1. Purpose & Problem Statement

Even after minimalist subtraction (`D-033`, `6535b66`), entering Studio still feels like taking a structured 5-step lesson (`1. 现象 -> 2. 机制 -> 3. 案例 -> 4. 小测 -> 5. 结论卡 -> 考卷 -> 结论卡/Lv.1–4`), where the system directs every step and the user mostly clicks along.

This task designs and validates a **single, focused Studio vertical slice** on `FIN-PROFIT` (*"为什么一家公司赚了钱，却可能发不出工资？"*) that flips Studio from a **passive micro-lesson / chat room** into an **Action-First Practice Space** embodying Become's defining ethos: **"有意识地不替代人"** (accompanying the user to work through and complete something themselves).

## 2. Scope & Explicit Non-Goals

### In Scope (Vertical Slice on `FIN-PROFIT`)
1. **New Practice Space Workbench (`app/components/ProfitPracticeWorkbench.tsx`)**:
   - Triggered cleanly inside `Studio.tsx` when `session.nodeId === "FIN-PROFIT"` (keeping all other 11 Finance nodes, arbitrary free-topic exploration, Judge Tour, and all 124 existing tests 100% intact and unregressed).
   - Removes course progress bars (`直觉起步 | 机制推演 | ...`), 5-step chapter tabs, and textbook chrome from the vertical slice.
2. **Beat 1 — Immediate Action & Raw Intuition (Before Zhihu Viewpoints)**:
   - Displays the real problem (`为什么一家公司赚了钱，却可能发不出工资？`) and 3 concrete operating facts (`确认收入 1,000 万` | `已付成本 600 万` | `客户账期 90 天`).
   - Captures the user's raw initial intuition (`如果你是老板，现在最担心的是什么？`) via 1-sentence text/voice OR light starting hunches OR `"先让我动手试一下"`, strictly **before** showing any Zhihu community answers.
3. **Beat 2 — Central Practice Object + Living Judgment Artifact + Quiet Become Catalyst**:
   - **Live Practice Object (`ProfitSandbox`)**: Direct-manipulation continuous slider (`客户当前已支付: 0 万元 — 1,000 万元`, step `50 万`) with live paired giant readouts (`本笔业务账面利润 +400 万` staying visibly frozen while `本笔业务净现金流` swings from `-600 万` to `+400 万`, alongside `应收账款`) + two clickable counter-example toggles (`反例：客户违约仅回款 200 万` / `反例：签约先收 500 万预付款`).
   - **Living Judgment Draft (`我的判断`)**: Persistent working artifact (`action: "draft"`) right beneath the sandbox that the user directly writes, edits, and refines (text or voice).
   - **Restrained Become Catalyst Strip (NOT a chat wall)**:
     - Reacts to actual slider experiments locally at 0ms, and invokes existing `action: "practice"` + `coach` (or bounded `side_question`) ONLY when the user clicks an action or submits their working judgment for feedback.
     - Invisible role switching inside `instructions.coach` (`rethink` → Mentor pointing to 1 concrete experiment; `developing` → Sparring Partner probing the 1 missing gap; `ready` → Challenger inviting unassisted verification) — **zero user-facing mode buttons**.
     - 4 clean action controls: `给我一点提示`, `我想试个反例`, `看看知乎怎么吵` (lazy read-only `zhihu_answers` on verified `https://www.zhihu.com/question/1920461239680739034`, unlocked only after Beat 1), and primary CTA `去独立检验我的判断`.
4. **Beat 3 — Unassisted Challenge With Neutral Tools Retained**:
   - Explicitly withdraws Beat 2's sandbox hints, AI coaching nudges, and revealed Zhihu viewpoints (`已收起探索提示与 AI 引导，以下由你独立完成`).
   - **Retains neutral tools**: arithmetic scratchpad (`计算草稿`) and neutral term glossary popovers remain freely usable during Challenge.
   - Reuses existing anti-reskin `transfer` (+ 0ms `fallback_transfer` safety net) and exact-quote/anti-polarity evaluation (`evaluate`).
5. **Beat 4 — Radically Honest 4-Line Cognitive Diary + Organic Curiosity Bridge**:
   - Deterministic `buildCognitiveDiary(session)` (`src/domain/learner-model.ts`) rendering strictly observed user state across 4 lines (`最初的我` / `我发现了什么` / `我现在能做到` / `后来再次用到`), never inventing flattering AI mastery copy:
     - Unpassed attempt honestly records unmet gap(s);
     - `已辨识` (0-typing) honestly records recognition-only without claiming independent production;
     - Unverified 24h status explicitly displays `待验证（24 小时后再遇新情境时检验）`.
   - Voluntary collapsible Zhihu reply draft (`净利润较高，为何现金流却表现不佳？`, prefilled from the user's own judgment/numbers).
   - Quiet organic curiosity bridge at bottom (`顺着这个逻辑，你可能会好奇：…` linking naturally to 1–2 adjacent real paradoxes like `FIN-DIVIDEND-TRAP` / `FIN-PE`), replacing `"恭喜完课"`.

### Explicit Non-Goals (Deferred Until Vertical Slice Passes Experiential Review)
- No full rewrite of `Explore.tsx`, `Growth.tsx`, or the other 11 Finance nodes.
- No new gamified "agency score" or replacement leveling system.
- No Zhihu infinite feed, no unverified Zhihu personal-favorites/collections OAuth flow, and no automatic external posting.
- No SQLite schema migration or breaking changes to the 106 original baseline tests.

## 3. Acceptance Criteria

### Experiential Product Criteria (Owner Trial Gate)
1. **Immediate Action**: On entering `FIN-PROFIT`, the learner acts on the concrete business numbers immediately without reading a syllabus or 5-step lecture.
2. **Real Path Divergence**: Submitting a wrong/stuck intuition (`"已经赚了 400 万，现金够发工资"`) vs. a sharp intuition (`"账面利润和回款不同步，现在净现金流缺 600 万"`) produces visibly different Become guidance (concrete sandbox experiment vs. direct counter-example / challenge readiness).
3. **Cognitive Restraint**: AI responses stay concise (<= 3–4 lines), push the user to manipulate the sandbox or refine their own judgment, and never write the final conclusion for them.
4. **Independent Artifact With Neutral Tools**: Challenge withdraws AI coaching/sandbox hints while keeping neutral calculator & glossary accessible, and evaluates strictly on the learner's own output.
5. **Honest Diary & Organic Next Pull**: Closing diary reflects exact observed status (including honest non-pass / pending 24h states) and ends with a natural curiosity bridge rather than a course-completion celebration.

### Engineering & Verification Criteria
- All 106 original baseline tests remain untouched and green; existing V2/V3 tests stay green; new vertical-slice tests verify `buildCognitiveDiary` honesty (pass, recognized, failed, early-exit, retained states), slider math (`simulateProfitSandbox`), and `FIN-PROFIT` Practice Space rendering/isolation.
- `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and outgoing privacy scan pass cleanly.
- Live Headless Chromium walkthrough against an isolated temporary SQLite DB verifies Beat 1 → continuous slider drag → counter-example toggle → post-intuition Zhihu answers drawer → working draft save → AI coach turn → desk-cleared Challenge with neutral calculator → honest 4-line Cognitive Diary with `0` console errors and `0` horizontal overflow.

## 4. Five-Discipline Impact

- **Product**: Validates the "Practice Space > Chat Room > Classroom" paradigm on one flagship real problem before scaling across topics.
- **Design**: Minimalist editorial single-canvas workbench; giant live KPI contrast (`+400 万` vs `-600 万`), zero stepper/progress clutter, calm quiet AI strip.
- **Engineering**: Zero SQLite schema changes — natively leverages existing `diagnostic -> practice (s.turns + s.draft) -> independent -> complete` state machine, `canStartTransfer`, `zhihu_answers`, and `coach` lease pipeline; isolated in a dedicated `ProfitPracticeWorkbench.tsx` component + pure `simulateProfitSandbox` & `buildCognitiveDiary` helpers.
- **Testing**: Unit tests for sandbox math, honest diary derivation, and component isolation + live Headless Chromium interactive walkthrough.
- **Maintenance**: Zero new dependencies, zero extra required credentials, `.data/become.sqlite` and `.env.local` untouched; clean feature-scoped isolation makes rollback or generalization trivial.

## 5. Risks & Open Decisions for Owner Sign-Off

1. **Live Coach Latency (~3–8s per AI nudge)**: Local slider manipulation and counter-example switching are `0ms`, while clicking `给我一点提示` or submitting a draft for adaptive AI feedback invokes `gpt-6.2-sol` (`~3–8s`). *Mitigation*: Instant 0ms local visual feedback on every sandbox interaction + crisp loading state only on explicit AI catalyst calls.
2. **Entry Point for Testing**: Confirmed (`FIN-PROFIT` enters Practice Space directly; other 11 nodes stay untouched).
3. **Challenge Path**: Confirmed (direct Challenge entry allowed without mandatory AI chat; non-coercive save & exit allowed at any time).

## 6. v2 Addendum (`D-035`, `R003`) — Continuous Living Artifact, Data Spine & Feedback-as-Exploration

- **PS-04 (Unified Data Spine — Closing Audit Findings `01`, `03`, `05`)**:
  - Persist optional append-only `judgmentHistory: Array<{ text: string; stageLabel: string; at: number }>` and `exploredModes: string[]` on `Session` (`src/domain/general.ts`, `src/server/learning-store.ts`, `action: "record_artifact"` or extended `practice`/`draft`), **never cleared** when `transfer` clears `s.draft`.
  - Pass `practiceHistory: { judgmentHistory, exploredModes }` into `coach`, `transfer`, and `review_transfer` (`src/server/learning-app.ts`), omitting unread legacy `storyContext` for Practice Space sessions so audit freshness reflects what the user actually explored.
  - Extend `buildCognitiveDiary(session, allSessions?)` (`src/domain/learner-model.ts`) to inspect child recall sessions (`child.parentId === session.id`) for `Retained` evidence so Line 4 updates truthfully across 24h recall; update `deriveLearnerProgress` so a `FIN-PROFIT` Practice Space session is not prematurely elevated to `"guided"` solely from hidden `s.guide` initialization before actual user practice/judgment evolution.
- **PS-05 (Purposeful Operating Task, Real Path Divergence & Live Zhihu Application — Audit Findings `02`, `04`)**:
  - Detect Beat 1 intuition posture (`detectProfitIntuitionPosture(diagnosis)` in `src/domain/profit-sandbox.ts`): beginners who miss the cash shortfall start on the `90 天账期` `0 万` cash-crunch slider; learners who already diagnose the profit-vs-cash gap skip basic slider intro and open directly onto the harder counter-example (`default_200` bad debt / `prepay_500` prepayment) + a live Zhihu high-upvote claim critique prompt (`用你的判断检验知乎高赞：哪句成立，哪句漏了前提？`).
  - Render the persistent **Living Artifact (`我的判断演变`)** right inside the workbench so the learner sees `v1 -> v2 -> v3` deepen as they work, and can save a revision or exit peacefully without being forced into an exam.
- **PS-06 (Path-B-First Independent Challenge, In-Place Green/Red Review & Inline `"我不理解，为什么？"` Re-Exploration)**:
  - In `FIN-PROFIT` Beat 3 (`independent`), lead with **Path B** (direct 2–3 sentence/voice judgment with neutral `中性计算草稿` & glossary) and collapse controversial options behind an optional on-demand scaffold (`暂时没头绪？展开争议观点帮我找切入点`), preserving `已辨识` vs `已通过检验` honesty.
  - On `complete`, replace the confusing shifting denominator & vanished options with an **in-place option & claim review** (preserving the exact original question, stances, and choices marked green ✓ / red ✕ / dashed missed) and add an inline **`我不理解，为什么？`** button on every red/unmet item calling read-only `side_question` (tailored to probe the exact disputed claim with a concrete counter-example, never altering the frozen attempt verdict).

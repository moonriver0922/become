# Strategic Product Review Archive: Studio Paradigm Reset (2026-12-04)

- Date: 2026-12-04 (Asia/Hong_Kong, UTC+8)
- Branch baseline at review time: `v2/self-complete-ux` @ `6535b66` (`124/124` tests, typecheck, production build, and live 10-step Headless Chromium walkthrough passing)
- Participants: Project Owner, External Product Reviewer / Judge, Antigravity (AI)
- Related Decision: `D-034` ([docs/decisions.md](../decisions.md))
- Resulting Planning Task: [2026-12-04-001-studio-practice-space-slice](../tasks/2026-12-04-001-studio-practice-space-slice/spec.md)

## 1. Context: Why a Strategic Reset Was Triggered Despite Clean Execution

By `6535b66`, `v2/self-complete-ux` had resolved its earlier UI clutter, formula alignment, stance bias, anti-polarity grading, and browser-walkthrough bugs (`124/124` passing tests, `0` console errors). Yet the owner's own live usage and a high-altitude strategic critique exposed a deeper problem that further polish could not solve:

> 「Become 正在从一个改变人的学习行为的产品，演变成一个优化知识教学体验的产品。」
> — Strategic critique, Round 1 (2026-12-04)

The owner confirmed that this matched their lived experience of the app: openings felt flat and textbook-like, the middle still felt like sitting through a lesson, and every incremental fix was digging deeper into a **courseware local optimum** while drifting away from Become's original mission (eliminating the gap between subjective "feeling of growth" / symbolic actions and genuine autonomous capability).

## 2. Three-Round Dialectical Convergence

### Round 1 — Diagnosis of the Courseware Local Optimum
Key structural findings confirmed against actual code (`src/domain/learner-model.ts`, `app/components/Studio.tsx`, `app/components/Growth.tsx`):
1. **Problem shift**: From *"Why do adults fail to turn curiosity into real capability?"* to *"How do we make a micro-lesson clearer and better graded?"*
2. **Active interaction ≠ Learner agency**: Clicking A/B hooks, sliders, and quizzes inside a fixed 5-step syllabus rail keeps the system in control of goal, sequence, examples, test, and next step.
3. **Symbolic action substitution risk**: Collecting `本课结论卡` and grinding `Lv.1 → Lv.4` (`verifiedTotal / 12` curated nodes) risks replacing "bookmarking articles / buying courses" with a higher-grade symbolic behavior.
4. **The User A vs. User B test (confirmed in live code)**:
   - **User A**: Finishes all 12 curated Finance lessons, reaches `Lv.4`, still waits for the system to assign the next lesson.
   - **User B**: Completes 2–3 explorations, then starts bringing real financial statements, Zhihu debates, and life decisions to investigate independently.
   - *Code-level confirmation*: In `6535b66`, `deriveLearnerProgress` computes `levelProfile` strictly from the 12 curated Finance nodes, meaning User B bringing 10 real-life free topics and passing unassisted checks still displays `Lv.1 · 已通过 0/12`.

### Round 2 — Antithesis ("Zhihu Investigation Workbench") & Four Guardrails
AI proposed flipping the workflow into a live "Zhihu Real-Question Investigation & Answering Workbench" (live Zhihu conflict stream → workbench investigation → comment-section pushback → Zhihu reply & personal knowledge base). The reviewer recognized one core breakthrough — **changing the reason learning happens ("为了弄懂一件事而学习" instead of "为了学习而学习")** — and immediately surfaced four critical guardrails against over-correcting:
1. **Six-layer product hierarchy (do not over-couple to Zhihu)**:
   - **Motivation**: Eliminate the gap between subjective growth and real capability.
   - **Mission**: Turn curiosity into genuine capability.
   - **Methodology**: Real-problem-driven active exploration and micro-practice.
   - **Product**: An AI-guided personal knowledge practice space (`由真实好奇心驱动的 AI 主动学习与实践空间`).
   - **Entry Point**: Real Zhihu questions & discussions (plus arbitrary real-life problems).
   - **MVP**: Financial real-world problem exploration.
2. **Guard against collapsing into Deep Research ("查到答案" ≠ "获得能力")**: If AI searches, calculates, compares both sides, and drafts a strong answer, the *problem* is solved while the *human* did not change. Unassisted transfer/challenge and delayed verification remain essential.
3. **Adaptive scaffolding rather than zero teaching**: Distinguish *mandatory teaching sequence* (weaken) from *on-demand adaptive scaffolding* (retain). AI should adapt seamlessly across four roles: **Mentor** (when stuck) → **Sparring Partner** (partial grasp) → **Challenger** (independent boundary check) → **Supporter** (steps back).
4. **No infinite Zhihu feed & no unverified technical assumptions**: Keep Explore curated to a handful of high-tension real problems (avoid re-creating scrolling/bookmarking loops), and verify real state-machine cost and `zhihu-cli` boundaries directly in code rather than estimating loosely.

### Round 3 — Final Convergence: Studio as a Practice Space (Vertical Slice First)
The final convergence sharpened the design down to one concrete, testable focal point:

> 「如果只能重点打透一件事，我会选择重新设计 Studio。」
> 「不要把原来的五步微课，简单地变成一个带有交互工具的苏格拉底式 AI 聊天窗口。」

Five binding design principles locked in for the vertical slice:
1. **Practice Space, not Chat Window (Action-First)**: Action is the *organizing center* of Studio, not an output after a lesson. A concrete **Practice Object** (live interactive model + the learner's evolving working judgment) sits at the center of the workspace; AI stays quiet and restrained at the margin, intervening only to move the learner's work forward ("有意识地不替代人").
2. **Invisible Adaptation (Complexity Inside, Simplicity Outside)**: Never ask the user to choose "Mentor / Sparring / Challenger mode." Adapt silently from the user's actual manipulation and written/spoken attempt.
3. **Intuition Before Community Viewpoints**: Record the learner's own raw intuition *before* exposing Zhihu high-upvote answers, so community viewpoints expand perspective rather than anchoring initial thinking.
4. **Unassisted Challenge Keeps Neutral Tools**: Withdraw AI reasoning hints, revealed clues, and coaching nudges during Independent Challenge, while **retaining neutral real-world tools** (arithmetic scratchpad and neutral term glossary). Real practitioners use calculators and references; only AI thinking-for-you is withdrawn.
5. **Radically Honest 4-Line Cognitive Diary**: Replace flattering AI summaries and gamified proxy scores (`Lv.1–4`, `X/12`, `%`) inside the slice with a strict 4-line record built only from observed user state:
   - `最初的我` (actual opening intuition)
   - `我发现了什么` (actual recorded practice/revision turns — never copied textbook copy)
   - `我现在能做到` (strictly requires verified independent pass; honestly states unmet gaps or "尚未进入独立检验" otherwise)
   - `后来再次用到` (only populated after real `>= 24h` `Retained` verification; otherwise explicitly `待验证`)

## 3. Five Experiential Product Acceptance Criteria (Replacing Pure Engineering Metrics)

Every future vertical-slice review should be judged primarily against these five human questions:
1. **Immediate Action**: Can the user begin acting on a real problem immediately upon curiosity, without reading a lesson plan first?
2. **Real Path Divergence**: Do different learner attempts genuinely alter what happens next in exploration?
3. **Restraint ("有意识地不替代人")**: Does AI leave the critical cognitive work to the user instead of solving or writing it for them?
4. **Meaningful Independent Artifact**: Does the user finish with a real, self-authored judgment/artifact that survives without AI coaching?
5. **Organic Next Curiosity**: Upon finishing, does the user feel *"原来是这样，那另外一件事是不是也一样？"* rather than *"终于上完这一课了"*?

## 4. Scope Decision: Vertical Slice Before Site-Wide Refactor

Do **not** overhaul Explore, Growth, all 12 Finance nodes, and the full curriculum upfront. Build **one exemplary Studio vertical slice** on `FIN-PROFIT` (*"为什么一家公司赚了钱，却可能发不出工资？"*) while preserving all existing 11 nodes, free exploration, and all 124 baseline/V2 tests intact. Validate the 5 experiential acceptance criteria in real owner use before generalizing.

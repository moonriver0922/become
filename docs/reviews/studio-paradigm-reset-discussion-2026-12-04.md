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

---

## 5. Round 4 Addendum (2026-12-05): Owner Hands-On Trial & Reviewer Audit of `b5cb9c3`

After delivering `b5cb9c3`, both a code-level audit by the external reviewer and the owner's own hands-on trial of `FIN-PROFIT` converged on the same structural diagnosis: **Beat 1 and Beat 2 entered the new Practice Space paradigm (and felt noticeably better), while Beat 3, Beat 4, and the backend spine remained anchored in the legacy exam/micro-lesson paradigm.**

### Confirmed Findings (Code-Verified)
1. **Frontend New / Backend Old**: `coach` still received legacy `guide.practice`, and `transfer` / `review_transfer` referenced unread `storyContext` instead of the learner's real sandbox history (`exploredModes`) and evolving judgment.
2. **Feedback Divergence Without Path Divergence**: Every Beat 1 answer opened the exact same `0 万` 90-day credit sandbox and sequential counter-example button.
3. **Working Judgment Wipe Bug (`learning-store.ts:765`)**: Updating `我的判断` after a coaching turn persisted only to `s.draft`, which `transfer` cleared (`s.draft = ""`), causing the Cognitive Diary to revert to an earlier unrevised turn.
4. **Zhihu Still a Side Drawer**: Real Zhihu answers loaded (`3` items), yet remained optional reference material rather than a live venue where learners apply their judgment to critique real community arguments.
5. **Cross-Session Diary & Status Drift (`learning-store.ts:813`, `learner-model.ts`)**: Delayed `Retained` evidence commits on the child recall session while `buildCognitiveDiary` read only the parent session; meanwhile initializing hidden `s.guide` on entry could prematurely elevate a Practice Space node to `"已学机制"`.
6. **Owner's Lived Trial in Beat 3/4**: Dynamic denominator (`3/6` from 1 stance + 3 truths + 2 selected traps), vanished original options on the result screen (with `查看原题` lacking options), and dead-end red cards when the learner genuinely wondered *"为什么这条不对？我觉得它挺有道理"*.

### Four Binding Principles Locked for `FIN-PROFIT` Slice v2 (`D-035`)
1. **Living Artifact as the Single Spine**: Treat **`我的判断` (`judgmentHistory`)** as the central evolving artifact across the whole session (initial hunch -> sandbox discovery -> counter-example revision -> real Zhihu critique -> independent verification), never wiped by `transfer`.
2. **Purposeful Operating Task + True Starting Path Divergence + Zhihu Application**: Anchor exploration on making a real Friday-payroll operating decision (identifying what is stuck and what must be checked); route learners who already spotted the profit-vs-cash time lag directly past basic slider intro into counter-examples and real Zhihu high-upvote claim critique.
3. **Path B Primary / Path A Optional Scaffold + In-Place Transparent Review**: Default Independent Challenge invites direct learner judgment in 2–3 sentences/voice (Path B) with neutral tools open; controversial viewpoints stay available as an optional on-demand scaffold (Path A, still honestly graded as `已辨识` without original prose). Post-submission feedback keeps the exact original prompt & choices **in-place** (green ✓ / red ✕ / dashed missed) instead of vanishing them behind a jumping denominator.
4. **Feedback Is the Start of Next Exploration, Not a Verdict ("我不理解，为什么？") + Non-Coercive Exit**: Every red or unmet item offers an inline **`我不理解，为什么？`** trigger re-entering restrained Become inquiry (never handing over a dry answer key, never altering the frozen attempt's verdict); learners may also save their evolving judgment and exit without being forced into an exam.


---

## 6. Round 5 Addendum (2026-12-05): `79b7589` Review (86/100) & Top-Down Knowledge System Convergence (`D-036`)

Following delivery of `79b7589` (`FIN-PROFIT` Practice Space v2), the external reviewer scored the build **86/100** (confirming that Living Artifact evolution, post-assessment inquiry, and starting path divergence establish a distinct, coherent product direction and advising against further paradigm pivots) while surfacing **4 concrete technical/UX issues**:
1. **Path B Evidence Integrity Leak (`Studio.tsx:691`, `learning-app.ts:581`)**: Opening the collapsed Path A options scaffold and paraphrasing those points into `learnerProse` currently still qualifies for unassisted `Independent` evidence because `scaffoldOpened` is not tracked.
2. **Regex Negation Bug (`profit-sandbox.ts:14`)**: `/够发/` falsely matches `"不够发"` inside `"客户还没回款，公司现金不够发工资"`, misclassifying a lag-aware answer as `cash_blind`; furthermore, regex rules must be honestly framed as a lightweight entry heuristic rather than semantic path adaptation.
3. **Residual Legacy Spine (`transferOrigin()` & coarse exploration events)**: `transferOrigin()` still points to legacy `guide.practice` on `FIN-PROFIT`, and exploration logs do not yet link specific sandbox hypotheses or inspected Zhihu arguments to judgment revisions.
4. **Passive vs. Active Post-Assessment Inquiry**: `"我不理解，为什么？"` immediately sends a canned explanation prompt instead of letting the learner voice their own counter-argument or objection to the evaluation.

Simultaneously, the **owner's own hands-on trial surfaced a foundational missing pillar**:
- *"不学教材，但是体验缺少体系感"* — Home questions feel scattered across disconnected one-off stories, and finishing `"工厂 600 万发不发工资"` leaves no formal, structured academic grounding (exact concept name, statutory/textbook definition, boundary conditions, and connections to financial statements and adjacent concepts).

### Dialectical Resolution — Three-System Architecture (`D-036`)
We had previously conflated **how knowledge is organized** with **how learners navigate it**:
- **Knowledge System**: Top-Down, structured, rigorous, anchored in vetted open textbooks and public standards (OpenStax *Principles of Finance* / *Economics 3e*, CORE Econ, CFA curriculum benchmarks, PRC《企业会计准则》, and existing SEC/IFRS/CFPB/BIS sources).
- **Practice System**: Bottom-Up, non-linear, problem-driven, starting from real decisions and Zhihu debates (never forcing linear textbook chapter lockstep).
- **Growth System**: Continuous Living Artifact (`judgmentHistory`) + honest independent/retention evidence.

Owner approved first completing the authoritative source audit and Finance Top-Down Taxonomy Blueprint ([docs/specs/finance-knowledge-taxonomy.md](../specs/finance-knowledge-taxonomy.md)) before starting Phase 2 runtime implementation (`"好，可以"`, 2026-12-05 13:23 UTC+8).

---

## 7. Round 6 Addendum (2026-12-05): `d68528c` Blueprint Audit & Zhihu × Knowledge Synthesis (`v1.1`)

An independent review of `d68528c` (`docs/specs/finance-knowledge-taxonomy.md` v1) combined with the owner's critical guardrail question (*"我们这样是不是和知乎又有点偏了？"*) produced three decisive refinements locked in **`v1.1`**:
1. **Verified Reference & Legal Corrections**: Corrected OpenStax *Principles of Finance* chapter coordinates (`Ch.11` Stock/Dividends, `Ch.12` Markets/Returns, `Ch.15` Risk/Return/CAPM, `Ch.16` Capital Budgeting, `Ch.17` Capital Structure, `Ch.18` Forecasting, `Ch.19` Working Capital); corrected OpenStax *Economics 3e* license to `CC BY-NC-SA 4.0` and enforced OpenStax's explicit **no-LLM/GenAI ingestion** restriction (strictly human bibliography coordinates only, zero RAG/prompt ingestion); added PRC MOF《企业会计准则第 31 号——现金流量表》and fixed 5 accounting-precision statements alongside a live **3-Statement Incremental Delta** model.
2. **Typed Knowledge Graph & Pillar 01 Depth Over 16-Module Breadth**: Disclaimed the 12 existing runtime nodes as v1 MVP coverage rather than a complete Finance syllabus; introduced 3 explicit relation types (`prerequisite` 前置知识, `extension` 原理延伸, `application` 跨场景应用); focused near-term depth on making **Pillar 01（企业与财务）** a continuous problem-driven exploration network; made `现象 · 机制 · 理论` mutually accessible on demand *after* Beat 1 raw intuition (cleanly separated from the personal Cognitive Diary).
3. **Zhihu Returned to Center of Gravity (4-Layer Bidirectional Loop)**: Crystallized Become's complete positioning — *"从知乎的一个问题出发，建立属于自己的知识体系：用教材的严谨性组织知识，用知乎的鲜活性激发探索，用 AI 的适应性帮助人成长"* — elevating Zhihu from an optional drawer into a 4-layer loop (`发现问题 -> 定位知识 -> 实践与辨析 -> 能力迁移`) and keeping real Zhihu questions as the primary Explore hero with the 4-pillar knowledge skeleton as an expandable orientation map.

# Specification: Zhihu-Centric "Small Lever" MVP (`v3/zhihu-lever`)

- Task ID: `2026-12-06-004-zhihu-centric-lever-mvp`
- Spec version: `v1`
- Decision reference: `D-042`
- Branch: `v3/zhihu-lever` (branched cleanly from `v2/self-complete-ux` `45035eb`; `v2/self-complete-ux`, `v2/finance-alpha`, and `main` preserved untouched)
- Provider baseline: existing local OpenAI configuration (`gpt-6.2-sol` / `medium`, 500 calls/day shared ceiling, 0 automatic retries) + official `zhihu-cli` 0.6.3

## 1. Purpose

Reposition Become from a self-contained Finance course platform into a **Zhihu-centric cognitive-transformation lever**:

> **从一个想问的问题，到一个能回答的问题。**
> **A small lever for a world of knowledge. Less consuming. More becoming.**

Directly address the two founding observations:
1. Symbolic actions (bookmarking, planning, badges, course completion bars) give premature satisfaction and lower action desire.
2. Reading compelling answers (on Zhihu or from AI) creates an illusion of mastery without actual capability.

## 2. Scope & Boundaries

### In Scope (Must Deliver)
1. **Real Zhihu Question Discovery & Unified Intake (`Explore`)**:
   - Minimal editorial homepage: `become.` — *「今天，你想真正弄懂什么？」*
   - Single unified input supporting live `zhihu-cli` question search, pasted `zhihu.com/question/...` URLs, or arbitrary user questions (which also trigger live Zhihu discussion lookup).
   - 4 cross-domain starter cards (`生活科学`, `商业金融`, `职业与决策`, `创作与表达`) backed by real Zhihu questions verified via `zhihu-cli` during this run. Featured starters and free user inputs enter **100% the exact same micro-practice engine**.
2. **Unified `Practice Canvas` (Dynamic Content, Standardized Interaction)**:
   - Only 3 fixed structural milestones: **Before（你怎么看）→ Action（亲自试一次）→ After（现在怎么理解）**.
   - Direct-fact escape hatch: pure factual queries receive a direct concise answer + Zhihu links without forced practice.
   - Traceable Zhihu grounding: actual retrieved Zhihu answer summaries (`question answers` / `search zhihu`) are woven directly into the practice prompt as the exact community reasoning/premises being examined, with clickable original links and honest disclosure that summaries ≠ full text.
   - Standardized low-friction interaction primitives inside ONE component (no arbitrary LLM code/formula execution):
     - `condition_compare`: 2–3 switchable concrete conditions/premises tied to the Zhihu viewpoints showing concrete tension/outcomes + user's finding.
     - `text_rewrite`: short 2–4 sentence snippet illustrating the issue/flaw + user's own edited rewrite.
     - `scenario_judge`: concrete boundary case/counterexample + stance selection and 1–2 sentence reasoning.
   - Non-presumptive starting diagnosis: explicitly recognizes `misconception`, `partial`, and `accurate` starting points without artificially manufacturing conflict or assuming the user is wrong.
   - `After` review: side-by-side **Before / Action / After** + restrained feedback quoting the user's **exact verbatim prose** (program-verified!) and classifying honest growth (`revised` / `deepened` / `verified` / `exploring`). Zero AI answer ghostwriting.
   - Lightweight natural follow-up input to continue investigating a newly surfaced question.
3. **Signature Highlight — "现在，轮到你回答了" (`AnswerChallenge`)**:
   - Extracts 1 specific reasoning handle actually demonstrated by the user in `After` and generates targeted Zhihu discovery queries.
   - Calls real `zhihu-cli` (`question recommend` + `search zhihu`), excludes origin/exposed URLs and promo spam, and uses AI to strictly filter 0–2 genuinely answerable real Zhihu questions with an explicit capability-based reason (honestly showing none when no strong match exists).
   - Clicking opens a **pure, answer-hidden, hint-free independent attempt space** displaying only the user's 1-line insight and the new real Zhihu question.
   - Submitting produces verbatim-quoted migration feedback plus a voluntary manual copy/open-Zhihu action (zero automatic publishing).
4. **Honest Personal Exploration Timeline (`JourneyTimeline`)**:
   - Clean chronological archive of explorations (`原问题 + 知乎链接 + Before / Action / After + 独立试答的新问题`), reopenable with zero new model calls, plus clean per-item deletion.

### Explicitly Out of Scope (Not Building)
- Self-authored subject knowledge bases, curriculum trees, or node routing.
- 4 separate dynamic simulation engines or LLM-generated executable formulas.
- Levels (`Lv.1–Lv.4`), XP, points, complex mastery rubrics, or mandatory knowledge graph.
- Domestic model migration or public cloud deployment (deferred per owner's second decision).
- Automatic Zhihu posting or AI answer ghostwriting.

## 3. Non-Negotiable Acceptance Criteria

- **AC-1 (Question Sovereignty & Engine Unity)**: User's original question is never replaced by an approximate curriculum node; featured starters and arbitrary searched/pasted/typed questions execute the exact same server pipeline and UI canvas.
- **AC-2 (Traceable Zhihu Integration)**: Live `zhihu-cli` search, question recommendation, and answer summaries are genuinely wired; every Zhihu viewpoint cited in practice maps to an actual retrieved URL/summary (or honestly discloses unavailability when none returned), and factual queries skip artificial practice.
- **AC-3 (Genuine Cognitive Action & Honest Verbatim Evidence)**: Standardized low-friction interactions require real user action (`Before`, `Action`, `After`); feedback quotes only program-verified verbatim substrings from user-written prose; AI never ghostwrites answers; accurate starting judgments are respected rather than artificially contradicted.
- **AC-4 (Capability-Based "现在，轮到你回答了" Pure Attempt Space)**: Recommended new questions are filtered strictly from real `zhihu-cli` candidates using the user's demonstrated insight (allowing empty results honestly); opening one shows an answer-hidden, hint-free independent attempt view rather than a new lesson, with voluntary manual Zhihu participation.
- **AC-5 (Verification, Isolation & Safety)**: Additive SQLite table (`lever_explorations`) preserves `.data/become.sqlite` legacy records and `preview-auth.ts` guest isolation; all 158 existing tests + new Lever unit/integration tests + `typecheck` + `build` + live end-to-end real-OpenAI + real-`zhihu-cli` + Headless Chromium walkthrough pass with zero console errors and zero leaked secrets/markers.

## 4. Five-Discipline Impact

- **Product**: Shifts core unit from `Finance Concept Node` to `Real Zhihu Question` and core differentiator to `Capability-based Answerable Question Recommendation`.
- **Design**: Radical editorial minimalism (3 views: Home, Unified Practice Canvas, Personal Exploration Timeline; zero chrome clutter, zero exclamation hype, desktop + mobile responsive).
- **Engineering**: Clean new domain/server/UI modules (`src/domain/lever.ts`, `src/server/lever-*.ts`, `app/api/lever/*`, `app/components/Lever*.tsx`) reusing `zhihu/questions.ts`, `learning-model.ts`, `preview-auth.ts`, `runtime.ts`, and `VoiceInput.tsx` without mutating legacy course code.
- **Testing**: Offline unit/contract/persistence/isolation/quote-verification/URL-allowlist tests + live real-OpenAI & real-`zhihu-cli` end-to-end verification + Headless Chromium visual inspection across desktop & mobile.
- **Maintenance**: Additive SQLite schema, shared 500/day usage ledger, loopback + invite-preview auth compatibility, clean branch isolation (`v3/zhihu-lever`).

## 5. Risks & Mitigations

- **Risk 1: `zhihu-cli` returns noisy or empty candidates for "现在，轮到你回答了"**.
  - *Mitigation*: Run both `question recommend` and `search zhihu` on AI-distilled mechanism queries, filter promos/origin URLs, enforce strict AI relevance screening, and honestly display "暂未筛到特别契合的知乎新题" (with option to search manually) rather than pushing irrelevant questions.
- **Risk 2: LLM hallucinates Zhihu summaries or fake user quotes**.
  - *Mitigation*: Programmatically enforce `sourceUrl` allowlisting against actually fetched Zhihu answer URLs and verbatim substring validation against actual user text before saving/rendering.
- **Risk 3: Latency across multi-step LLM + CLI calls hurts the low-friction 3-minute feel**.
  - *Mitigation*: Fetch Zhihu answers in parallel / immediately on opening a question (while the user writes `Before`, so answers are already warm!), use `"low"` reasoning effort for fast structured stages, and show crisp non-blocking progress feedback.

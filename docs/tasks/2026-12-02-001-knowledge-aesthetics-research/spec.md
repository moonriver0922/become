# Knowledge Aesthetics Research & Editorial Standard Specification

- Task ID: 2026-12-02-001-knowledge-aesthetics-research
- Created: 2026-12-02 (Asia/Hong_Kong, UTC+8)
- Spec version: v1
- Request source: Owner strategic prompt on 2026-12-02 21:28–21:31 UTC+8 ("不着急，继续推进。其实我觉得知识审美是很重要的，就是到底什么样的内容是用户会喜欢，什么样的内容是一看就很地摊、很廉价、很劣质、没有吸引力，我觉得这一点很重要。这就需要你发散思维，去看一些研究、报道、成果以及市面上已有的内容，然后再回来吸收内化。")
- Authorization: Perform broad external research across cognitive science, interactive learning products, editorial journalism, and Chinese/English critiques of cheap knowledge products & AI slop; audit Become's current content/UI honestly against those findings; produce a durable Knowledge Aesthetics Standard and concrete internalization proposal for owner alignment prior to content/UI rewrites.
- [Plan](plan.md) · [Execution log](log.md) · Task index: `docs/tasks/README.md`

## Background and goal

In `2026-12-01-003-self-complete-implementation` (R001–R006), Become shifted from dry exam-style prompts to low-friction interactive cards, zero-typing discrimination, and real-world finance hooks. However, shifting away from dry textbooks risks overcorrecting into a second failure mode: **cheap, tabloid "knowledge-pay" or "AI slop" aesthetics** (sensational clickbait framing, buzzwords like `照妖镜`/`排雷`/`暴雷`/`躺赢`, juvenile textbook analogies like pizza slices/steamed-bun shops, cheerleading praise, and noisy badge confetti).

This research task investigates **Knowledge Aesthetics (知识审美)** across empirical learning science, acclaimed interactive explainers, and high-taste editorial journalism, then internalizes those insights into:
1. A durable editorial & cognitive-design standard (`docs/specs/knowledge-aesthetics-standard.md`) reusable by any AI or human contributor;
2. A ruthless, verbatim self-audit of Become's existing copy, UI patterns, and prompt rules;
3. A concrete, prioritized internalization blueprint for owner decision before code modification.

## Scope

- Deliverables:
  - `docs/specs/knowledge-aesthetics-standard.md` (durable English project standard & checklist).
  - Chinese owner-facing research synthesis, Become audit, and concrete Before/After internalization proposal (delivered as a user-facing artifact).
  - Task records (`spec.md`, `plan.md`, `log.md`) and task index update (`docs/tasks/README.md`).
- Outside this task:
  - Rewriting production code, `pack.json`, `instant-guides.ts`, or UI components before the owner reviews and confirms the aesthetic direction and scope.

## Acceptance criteria

| ID | Check | Expected result |
| --- | --- | --- |
| KA-01 | Broad cross-disciplinary external research | Synthesizes concrete principles from cognitive psychology (*Seductive Details*, *Productive Failure*, *Information-Gap Curiosity*, *Mnemonic Medium*), interactive explainers (*Explorable Explanations*, *3Blue1Brown*, *Bartosz Ciechanowski*, *The Pudding* vs *Duolingo*), high-taste financial journalism (*Matt Levine / Money Stuff*, *The Economist*, *Financial Times*, *晚点/远川*), and AI-slop / Chinese knowledge-pay critiques |
| KA-02 | Clear aesthetic taxonomy | Articulates observable criteria distinguishing **high-taste magnetic knowledge** from both **dry textbook bureaucracy** and **cheap tabloid / AI-slop knowledge-pay** |
| KA-03 | Honest verbatim audit of current Become | Identifies exact existing Become copy/UI defects across `pack.json`, `instant-guides.ts`, `Explore.tsx`, `Studio.tsx`, and `assessment-feedback.ts` with concrete Before -> After rewrites |
| KA-04 | Executable internalization proposal | Proposes a small, high-leverage implementation roadmap (copy/editorial rubric, interactive micro-mechanism widgets, prompt & UI restraint) ready for owner approval without premature code churn |

## Discipline impact

| Discipline | Impact |
| --- | --- |
| Product | Establishes Become's editorial positioning and taste bar (intellectual peer, neither textbook nor 9.9-RMB tabloid course) |
| Design | Defines visual restraint, typographic calm, highlight-budget limits, and purposeful interactive micro-mechanics |
| Engineering | Prepares future prompt-rubric, static-pack editorial, and interactive widget updates (no runtime edits in this research task) |
| Testing | Defines qualitative editorial lint rules and anti-slop checklists for future content reviews (no test suite edits here) |
| Maintenance | Preserves clean durable documentation on `v2/self-complete-ux` for both Antigravity and Codex |

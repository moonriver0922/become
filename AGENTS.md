# Project Collaboration Rules

## 1. Collaboration model and scope

- The user owns product direction, scope tradeoffs, important constraints, and final acceptance.
- AI owns research, requirements, product proposals, design, engineering, testing, maintenance, and execution records.
- Product, Design, Engineering, Testing, and Maintenance are five responsibilities, not five required people or systems.
- Current direction after the first user pilot: a general, prompt-centered learning workflow for adults. Topic is a runtime input, not an economics-only product boundary or a sample the owner must supply. AI should substantively plan, teach, adapt and generate meaningful transfer. The user rejected the arithmetic reskin, dense report-like UI and conspicuous model branding. See the feedback audit and general-learning design.
- Task007 has wired the general system policy, dynamic learning artifacts, configurable models and concise UI into the actual app. Its84-test suite/typecheck/build and corrected live full assessment flow pass; user experience acceptance and true24h human retention remain pending. Real provider/flow checks do not prove product value. R002 adds semantic practice signals and primary next-step progression, structured quantitative materials/calculation aid, explicit voice transcription and a500/day shared call ceiling. The hardware microphone permission/device check remains with the owner; synthetic speech integration passed. R003 recovered the old user evaluation; V1 originals remain read-only.
- Desktop Web, Chinese UI, private user pilot, hosted model APIs and voluntary manual contribution remain confirmed. The owner approved6.2-sol/medium as the new default after live verification; model settings remain configurable outside the normal learning flow. The owner authorized initial Git/private GitHub synchronization on2026-11-30; repository/data boundaries are documented in docs/repository.md. This does not grant blanket authorization for future pushes or visibility changes. Official Zhihu Skill/CLI and local credential are verified in Phase01: real discovery/search/answer paging and one approved private source upload/recall work. Actual RAG Content equaled a provider summary, so canonical primary-source resolution remains required. The active product now has task005’s explicitly selected Finance starter using local canonical source retrieval/frozen rubrics; these remote probes are not live product source matching. Cross-session node scheduling and node certification remain later work. The archived V1 contains a curated pool.
- On2026-11-30 the owner approved the V2 baseline: Finance-first content with general exploration retained, Phase01 validation followed by the three-core-node alpha slice; eight-node expansion follows its usage gate. Reuse the current engineering base and installed/public components. V2 is authorized work, not an already implemented or accepted release.
- Between 2026-12-01 and 2026-12-03, dedicated branch `v2/self-complete-ux` (isolated from Codex's `v2/finance-alpha` `2fc184c`) executed `D-024`–`D-028`: low-friction binary hooks and 5-step story cards, OpenSSL 3.6 TUN TLS hardening, truth/trap 0-typing independent checks, accepted Option A editorial aesthetics (`D-025`/`D-026`, `docs/specs/knowledge-aesthetics-standard.md` v1.1), deterministic Lv.1–Lv.4 soft mastery ladder, 12-node real-case pan-Finance library with 10 SVG micro-simulators and `动手试一下` missions, inline formula variable rigor, clickable Wikipedia-backed glossary popovers, Before→After mastery recap, read-only official `zhihu-cli` search/answers synergy, and 3-layer Cognitive Revision Archive (`119/119` passing tests). Always consult [the milestone retrospective](docs/reviews/v2-self-complete-retrospective.md) to avoid repeating prior product/engineering blind spots; final acceptance of `2026-12-02-003` and `2026-12-03-001` remains pending owner trial.
- These rules apply to every AI working in this project. Explicit user instructions take precedence; explain conflicts and update affected records.

## 2. Language policy

- Use Chinese for conversations with the user unless they request otherwise.
- Use English for project instructions, specifications, plans, logs, decisions, templates, technical documentation, and newly written code comments and identifiers.
- Summarize user requirements in English in project records without changing their meaning or treating assumptions as confirmations.
- Preserve original-language quotations, third-party material, localization content, and user data when their original language is required. Explain their role in English where useful.
- The user has separately confirmed a Chinese product interface. Keep technical records in English; write localized product content in the approved interface language.

## 3. Required reading before work

1. Read this file and [README](README.md).
2. Read the [task index](docs/tasks/README.md), then the current task's spec.md, plan.md, and latest log.md run.
3. Read affected discipline documents and the [decision log](docs/decisions.md), then inspect the relevant implementation and actual environment.
4. When resuming, check files, command results, and existing commits before repeating work.
5. Identify the run goal, existing authorization, blockers, and verification method. Do not rely on chat memory alone.

## 4. Required task records

Each independent task lives in docs/tasks/YYYY-MM-DD-NNN-short-name/ and contains:

- spec.md: purpose, requirements, scope, acceptance criteria, discipline impact, risks, and open decisions.
- plan.md: execution steps, affected files or modules, dependencies, and verification methods.
- log.md: each execution run, actual changes, evidence, deviations, and handoff.

Use the [spec](docs/templates/spec.md), [plan](docs/templates/plan.md), and [log](docs/templates/log.md) templates. **Write the spec and plan before changing task deliverables.** Creating these records does not recursively require another task.

- Record independent project research, documentation edits, features, fixes, and maintenance this way.
- Continue the same task across sessions by appending R001, R002, and subsequent runs to its log.
- Version specs as v1, v2, and so on. Each run identifies its spec baseline. Scope or acceptance changes increment the version and record the before/after difference and authorization.
- Small changes still need a spec, but background, scope, acceptance, and relevant impact can be brief. A three-step plan and short log are sufficient.
- General questions that neither change the project nor perform project-specific research do not require a task.
- The [task index](docs/tasks/README.md) is the sole authority for current task status. Do not maintain competing status fields elsewhere.

## 5. Default execution workflow

Follow the [full workflow](docs/workflow.md):

1. Identify the user goal and existing authorization; create or resume a task.
2. Complete the spec and plan with observable acceptance criteria.
3. Assess all five disciplines; explain non-applicable areas.
4. Execute step by step and record material progress, decisions, and blockers.
5. Run verification proportionate to the change and inspect actual results.
6. Update affected documents, plan, log, and index; deliver a reviewable result.

Each run records its start, material changes, verification, and completion or interruption. Record meaningful work checkpoints, not a verbatim transcript of every tool call. Preserve failures, retries, and corrections as well as successes.

## 6. Autonomy and user decisions

Independently complete reversible implementation, checks, and fixes within existing authorization. Do not repeatedly request permission for already-authorized steps.

Ask the user to decide:

- Unresolved direction, core users, core flows, or scope tradeoffs that materially change the result.
- Scope expansion, changes to confirmed acceptance criteria, or departures from explicit resource or budget constraints.
- Payments, external publication, messages to others, and irreversible or destructive actions that have not been authorized.

AI selects ordinary implementation details and records the rationale. Before requesting a decision, complete authorized work that does not depend on the answer and explain the concrete options and impact. Silence is not approval. Tool-level permission requirements still apply.

## 7. Five disciplines

| Discipline | AI responsibility | Current project record |
| --- | --- | --- |
| Product | Users, problems, scenarios, scope, acceptance, priorities | [Product](docs/product.md) |
| Design | User flows, interface, interaction, loading/empty/error states | [Design](docs/design.md) |
| Engineering | Architecture, interfaces, data, code, configuration, integration | [Engineering](docs/architecture.md) |
| Testing | Verification strategy, cases, regressions, evidence, limits | [Testing](docs/testing.md) |
| Maintenance | Deployment, operation, diagnosis, cost, rollback, handoff | [Maintenance](docs/operations.md) |

Task records explain what changed; discipline documents hold current facts. Update affected documents when shared interfaces, data formats, or core flows change. Label unimplemented items as planned or undecided.

## 8. Implementation and integration

- Prioritize the smallest useful core experience. Verify the real end-to-end path before expanding features.
- **Reuse before building.** Before designing or implementing a capability, inspect both local prior work (this repository, known existing projects/modules, installed tools and dependencies) and existing public/open-source solutions, including GitHub repositories, official SDKs, libraries, services, infrastructure and reusable components. Do not assume reuse means only this repository.
- Compare relevant candidates against the actual requirement: API/runtime/data compatibility, Chinese-language behavior where relevant, license/usage terms, maintenance, integration effort and operating cost. Read original documentation/source and verify the essential behavior; popularity alone is not compatibility evidence.
- Prefer an existing compatible solution as-is. When changes are needed, use the smallest adapter/configuration change or focused extension that fits existing project conventions. Preserve working interfaces and behavior; avoid unrelated refactoring, duplicated frameworks and unjustified dependencies.
- Build from scratch or replace a working module only when existing options are materially incompatible or inadequate. Record the options checked, concrete incompatibility, minimum new work, tradeoff and verification in the task plan/log before implementation. Do not reinvent a solved component merely for stylistic consistency or a preferred architecture.
- Once product and stack are selected, document actual versions and install, start, build, and test commands. Do not invent commands beforehand.
- Verify observable behavior for features and fixes; cover important logic with necessary tests. Use proportionate checks for low-impact documentation and styling instead of mechanically adding tests.
- Clearly label mock data and interfaces; they do not prove real integration.
- Once Git exists, keep changes focused and commits understandable. Per `D-031` (2026-12-03) and `D-044` (2026-12-06), the owner granted standing authorization to automatically push verified commits on active branch `v3/zhihu-lever` (and previously `v2/self-complete-ux`) non-force to private `origin` (`git@github.com:moonriver0922/become.git`) after checks and secret/excluded-file verification; never force-push, never alter `main`, `v2/finance-alpha`, or `v2/self-complete-ux`, never change visibility/collaborators, and never deploy publicly without separate explicit authorization.
- Default to sequential execution by the current AI. Obtain user authorization before parallel AI work; define ownership, writable files, and interfaces, and isolate conflicting edits.

## 9. Change, evidence, and record discipline

- Update the spec before changing scope or acceptance; preserve the rationale and authorization for changed agreements.
- Update the plan when execution steps change. Record failures and deviations in the log; add lasting decisions to the [decision log](docs/decisions.md).
- Evidence includes actual commands or operations, results, checked objects, relevant environment details, and limits. Reference durable project paths or stable URLs for screenshots and logs.
- Write not run with a reason when no check ran, and failed when it failed. Plans, mocks, self-reviews, and third-party claims are not executed tests.
- Save a handoff before ending or switching context: completed work, remaining work, blockers, verified results, and next steps.
- Append history; annotate corrections rather than silently overwriting failures or user decisions. Use Asia/Hong_Kong (UTC+8). Do not invent timestamps or commit hashes.
- Do not store keys, tokens, real test passwords, or sensitive user data. Use environment configuration and secure credential transfer; document access methods rather than secret values.

## 10. Delivery and acceptance

Before delivery, map acceptance criteria to evidence, pass necessary checks or disclose limitations, align documentation with implementation, update the plan and log, and provide a result the user can inspect.

- After AI execution and verification, set the task to awaiting_acceptance.
- Only explicit user acceptance permits accepted; record the date and confirmation source.
- Reuse the task for requested corrections and append a run. Create a linked task for an independent new goal.
- Preserve pending acceptance honestly; it does not block unrelated, already-authorized work.

The final reply states the deliverables, key files, actual verification, limitations, and what needs user acceptance. Final product acceptance must not become approval of every ordinary technical step.

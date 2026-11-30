# Become MVP Development Plan

> Implementation is authorized by the user on 2026-11-28. Execute sequentially under task 005 and the project workflow. Missing credentials gate live-provider acceptance, not independent development. No external publication is authorized.

**Goal:** Deliver one reliable stock-market fundamentals practice-to-evidence path with curated real questions, voluntary manual contribution and basic recall.

**Architecture:** One full-stack Web application, three primary pages, a program-controlled workflow, one model gateway, a curated-source adapter and transactional storage. Four AI roles are logical responsibilities, not separate services.

**Tech Stack:** AI selected Node 22.23.2, npm, Next.js/React/TypeScript and node:sqlite for the private local pilot. OpenAI Responses/Structured Outputs is the hosted model boundary; accessible model ID and key are supplied by the user.

**Spec:** [Become MVP v0.3](../specs/become-mvp.md), with [source review and Q-01 through Q-06](../reviews/become-v1-review.md).

**Planning task:** 2026-11-28-003-become-mvp-planning, spec v3.

## Global constraints

- Audience: adult self-directed learners, including workers and undergraduate/postgraduate students.
- Subject: economics/stock-market fundamentals. AI-selected first unit: stock price versus market capitalization, under explicit user delegation.
- Desktop Web, Chinese UI, English project records.
- Manual verified real-question pool and manual contribution; official integration is not a P0 dependency.
- Preserve original attempts, separate assisted/independent/delayed evidence, and keep contribution voluntary.
- No unreviewed arbitrary-domain promises, invented provenance, automatic publishing, new community, full courses or agent cluster.
- Accepted P0: three pages, four mechanisms and minimal recall.
- Initial pilot: the user alone, using experiential feedback; no public signup or cohort study.
- Track: AI x Knowledge and Exploration.
- Hosted model APIs only; no model/GPU self-hosting. Verify Zhihu resources first; OpenAI API is the user-provided fallback.
- No implementation in the current documentation/resource-research task.

## Execution readiness and decisions

| Gate | Required decision/evidence | What it blocks |
| --- | --- | --- |
| G0: Product | Objective delegated/selected and P0 accepted; explicit authorization to begin code remains a separate next action | Product implementation |
| G1: Runtime and resources | Private context and read-only Zhihu inspection complete; configure the recommended OpenAI path and technical limits, then verify a minimal call; choose runtime/storage with no public exposure | Runtime, storage and provider calls |
| G2: Content | Human-reviewed materials, rubric and fresh task family; manually verified question metadata and allowed use | Independent/evaluation/matching release |
| G3: Evaluation | Source-grounded calibration cases and deterministic arithmetic checks; supported, incorrect, assisted and uncertain outcomes satisfy evidence rules | Evidence-bearing pilot |
| G4: Pilot/release | User-only experiential feedback and behavior checks, privacy/cost/recovery readiness; separate authorization before any external release | Private test readiness and any later deployment |

Q-06 is resolved: AI x Knowledge and Exploration. Submission remains future work. This plan remains reviewable while gates are open; it must be refined into runnable tasks rather than pretending missing runtime commands exist.

## Architecture alternatives

Recommended, pending G1: a single full-stack application with local module boundaries and one model gateway. It minimizes deployments, shared-interface coordination and operational overhead for one user supervising AI.

Alternative: a separate frontend and backend if hosting constraints or existing reusable services justify them. This adds deployment, authentication and cross-service contracts. There is no established infrastructure requiring it today. AI recommends the single-app approach within its development responsibility; confirm actual runtime versions during authorized implementation, not by asking the user to choose ordinary module details.

Use SQLite only if the selected demo host provides durable single-instance storage. Otherwise evaluate a persistent relational service such as PostgreSQL. Do not deploy file-backed state to an ephemeral environment and claim persistence.

## Proposed file ownership map

Paths below assume the source's TypeScript full-stack candidate. They are planning targets, not created files or approved APIs. Resolve G1 first; if the stack changes, revise this map before implementation.

| Area | Proposed paths | Responsibility |
| --- | --- | --- |
| Shared domain | src/domain/contracts.ts, workflow.ts, evidence.ts, matching.ts, recall.ts | Versioned types, allowed transitions, eligibility, matching and time rules |
| Vetted content | src/content/economics/pilot.json, rubric.json, assessments.json, questions.json | Reviewed objective, materials, training/fresh contexts, rubric and source provenance; stock-price/market-cap unit selected under delegation; asset versions freeze before use |
| Persistence/identity | src/server/storage/schema.ts, repository.ts, identity.ts | Learner scope, transactions, operation uniqueness, immutable records, deletion |
| Model boundary | src/server/ai/gateway.ts, schemas.ts, prompts.ts | Provider configuration, structured validation, versioning, bounded retry and cancellation |
| Application/source boundary | src/server/application.ts, src/server/sources/curated.ts | Scoped use cases and curated source access; no official endpoint assumptions |
| Experience | src/features/explore/, src/features/studio/, src/features/growth/ | Three primary experiences with shared Studio stages; routing follows chosen framework |
| Behavior checks | tests/domain/, tests/integration/, tests/e2e/ | Acceptance-linked unit, persistence/integration and core-flow checks |

Keep contracts in one place. Avoid premature interfaces, services or folders that do not support the approved path. Store fixtures and Chinese product copy as required localized content; technical explanations remain English.

## Contract handoff

The spec defines stages, eligibility, verdicts, provenance and the minimum data model. Before consumer work, Task D2 records concrete schemas for LearningSession, PracticeTask, SourceQuestion, Attempt, Evaluation, CapabilityEvidence, RecallRecord and Contribution. Preserve spec names and enum meanings across modules.

Every state-changing operation consumes learner identity and a stable operation ID where retries are possible. The application validates stage and ownership. Storage commits an attempt/evaluation/evidence update atomically or returns an explicit incomplete operation. AI output is data, never authority to advance state or publish.

## Review focus

1. A previously exposed or feedback-assisted answer is presented as a fresh independent result: D1/D3/D4 must reject it.
2. Duplicate submit, evaluation success followed by storage failure, or resumed pending work creates extra/partial evidence: D2/D4/D7 must preserve idempotency and save-state honesty.
3. Missing/invalid question provenance or malicious source text influences stages or labels: D1/D5/D7 must fail safely.
4. Clock-controlled tests, overdue tasks, recall failure or seeded history are mistaken for real retention: D6/D7 must distinguish them.
5. The private pilot is unintentionally public, or deletion leaves orphaned evidence: D2/D6/D7 must enforce its access boundary and reference cleanup; a multi-user account system is deferred.

## D0: Freeze scope and execution prerequisites

**Dependencies:** none; decisions required from G0/G1.

**Files:** product/spec/review documents, docs/architecture.md, docs/operations.md, a new implementation task's spec/plan/log.

**Consumes:** confirmed constraints, the resolved product decisions and remaining Q-04 resource facts.

**Produces:** accepted MVP scope, delegated/selected objective, private single-user context and verified runtime/resource decisions, concrete implementation tasks and a command registry.

- [ ] Carry forward the recorded product decisions; obtain an instruction to begin implementation rather than repeating already answered scope questions.
- [ ] Select stack and persistence according to hosting and identity constraints. Document actual versions, install/start/typecheck/test/build commands and credential access methods, without secrets.
- [ ] Define configured call/time/retry/token limits and data notice/retention/deletion behavior within the user's budget.

**Verification:** a fresh executor can identify the supported objective, data owner, real commands and provider/host limits without guessing. No framework version or command is selected by this planning document.

## D1: Establish the reviewed economics content pack

**Dependencies:** D0; resolves G2 content prerequisites.

**Files:** proposed src/content/economics/ assets; content/calibration fixtures; product/design records.

**Consumes:** approved objective and learner boundary.

**Produces:** vetted material/rubric versions, one diagnostic/guided task family, fresh independent/retry/recall contexts, and manually verified real-question metadata.

- [ ] Define the learning behavior and variable/assumption conventions. For the selected stock-price/market-cap unit, use same-currency single-share-class cases, explicit shares outstanding, correct arithmetic and a separate insufficient-information case. Do not infer valuation attractiveness from price or market cap alone.
- [ ] Prepare worked material and unseen contexts, mark answer-equivalent/exposure families, and specify what happens when fresh contexts are exhausted.
- [ ] Manually verify real URLs, titles, allowed material use, dates, availability, capability tags and prerequisites; create no fake Zhihu fixture presented as real.
- [ ] Review rubric cases for correct concept, critical misconception, incomplete reasoning, weak expression and insufficient information.

**Verification:** content/rubric consistency review plus asset checks for required provenance and exposure separation. Expected: teaching and assessment are distinct, and claims are supported. Maps to M-01/M-03/M-04/M-10.

## D2: Establish the state and persistence foundation

**Dependencies:** D0 and D1 contracts; G1 resolved.

**Files:** contracts/workflow, schema/repository/identity, model gateway schemas, application entry and corresponding domain/integration checks.

**Consumes:** vetted task/rubric versions, identity and runtime decisions.

**Produces:** concrete shared schemas, scoped session/checkpoint operations, operation uniqueness, immutable attempt storage and an initially narrow real-model-to-store path.

- [ ] Write failing behavior checks for disallowed transitions, private-boundary/owner access, duplicate IDs and partial evidence commits.
- [ ] Implement the minimal contracts and transactional persistence; save checkpoint and unsaved/error outcomes honestly.
- [ ] Add a server-side provider boundary with structured-output validation, cancellation and bounded retry. Persist model/prompt versions without logging secrets or unnecessary personal text.
- [ ] Run the first real vertical slice: supported input -> structured goal -> stored session -> displayed saved result. A stub is labeled and cannot close this milestone's real-integration check.

**Verification:** domain/persistence tests and an authorized real provider call under recorded limits. Expected: refresh restores committed state and invalid operations cannot advance it. Maps to M-01/M-07/M-08/M-09/M-10.

## D3: Deliver guided-to-independent Studio behavior

**Dependencies:** D1/D2.

**Files:** Explore/Studio, application operations, workflow and assistance records; domain and experience checks.

**Consumes:** saved session, content/rubric versions, unseen context IDs and stage rules.

**Produces:** diagnostic and guidance history, fresh independent task and immutable original submission.

- [ ] Write failing checks for Tutor access during independent mode, help invalidating eligibility, answer-equivalent reuse and feedback-before-submit leakage.
- [ ] Implement supported-interest boundaries, original diagnosis, bounded guidance, phase/save indicators and fresh task selection.
- [ ] Implement help/stop/resume and submit behavior with server-side eligibility checks, not just disabled UI controls.
- [ ] Verify Chinese copy, keyboard use, loading/cancel/save errors and long answer handling within the desktop scope.

**Verification:** state tests and an operated core flow. Expected: help never produces independent credit and new assessment does not reveal the worked solution. Maps to M-01/M-02/M-08/M-10/M-11.

## D4: Deliver assessment, evidence and Growth

**Dependencies:** D1-D3; calibration addresses G3.

**Files:** evaluator schemas/prompts, application/evidence logic, attempt/revision persistence, Growth and assessment fixtures.

**Consumes:** immutable original, eligibility snapshot and frozen rubric/reference versions.

**Produces:** validated criterion results, supported verdicts, saved evidence and inspectable original/revision history.

- [ ] Write failing cases for critical concept error, expression-only weakness, uncertain output, assisted revisions and a save failure after successful evaluation.
- [ ] Implement structured evaluation and application-owned promotion. Preserve original text and require a new context after feedback/help.
- [ ] Commit evaluation/evidence/scheduling consistently and show incomplete/retry state when persistence fails.
- [ ] Run calibration against human-reviewed cases and inspect disagreements; update versioned rubrics/prompts without rewriting historical records.

**Verification:** fixture tests, transaction checks and manual calibration comparison. Expected: no critical error or uncertain/assisted answer is promoted; every label opens its supporting original and rubric. Maps to M-03/M-07/M-08/M-10.

## D5: Deliver curated matching and manual contribution

**Dependencies:** D1/D2/D4; no official Zhihu calls.

**Files:** curated adapter, matching logic, source cards, Studio draft/export controls and corresponding checks.

**Consumes:** evidence/gaps, reviewed source metadata and learner-authored draft.

**Produces:** explained candidates with prerequisite gaps, explicit no-match behavior, saved draft/export event and outbound source link.

- [ ] Write failing cases for invalid provenance, missing prerequisites, invalidated sources, no match and copy/open-link being marked published.
- [ ] Implement filtering/ranking/reasons over the small curated pool and honest real-question/teaching labels.
- [ ] Implement voluntary save/edit/copy and source navigation while preserving independent originals. Do not add OAuth, publish calls or feedback ingestion.

**Verification:** matching/domain tests and operated export/navigation/skip cases. Expected: source identity is checkable and manual contribution does not masquerade as integration or publication. Maps to M-04/M-05/M-10/M-11.

## D6: Deliver recall, recovery and learner control

**Dependencies:** D2-D4; may follow D5 for integration convenience.

**Files:** recall/evidence logic, Growth due list, shared Studio entry, scoped deletion/recovery operations and tests.

**Consumes:** saved evidence, actual server time, approved schedule and fresh task family.

**Produces:** due recall, valid delayed records, retained historical achievement with current consolidation need, and inspectable/deletable private records.

- [ ] Write failing checks for same-session retention credit, overdue status erasing ability, recall help/failure, fresh-task exhaustion, private-boundary/owner access and orphan references after deletion.
- [ ] Implement the due list and same-Studio recall flow without notifications or a new review subsystem.
- [ ] Implement history-preserving consolidation state and scoped deletion/checkpoint recovery.
- [ ] Run clock-controlled tests as tests only; begin an actual elapsed-time pilot only when authorized. Do not claim Retained from seeded/test timestamps.

**Verification:** time/state/deletion tests and browser recovery checks; real-delay outcomes require later actual participant evidence. Maps to M-06/M-08/M-09/M-12.

## D7: Integrated acceptance, pilot and demo readiness

**Dependencies:** D1-D6; release/pilot requires G4.

**Files:** end-to-end tests, demo fixtures clearly marked as such, runbook, task evidence and product/spec records.

**Consumes:** the implemented core path and milestone evidence.

**Produces:** user-inspectable acceptance evidence, known limitations, reproducible runtime/recovery instructions and a truthful demo path.

- [ ] Operate all M-01 through M-12, including duplicate submit, save failure after model success, prompt injection, exposed-task reuse, identity isolation and recall failure/time boundaries.
- [ ] Run the selected project's actual type/build/test checks; test the authorized target environment and restoration procedure. Record commands and outputs in that implementation task.
- [ ] Review source labels, privacy notice, secrets, spending limits, failure recovery, Chinese usability and optional contribution.
- [ ] Let the user run the private pilot and record concrete experiential feedback, failures, assistance and real recall intervals. Do not impose a cohort study or claim general learning efficacy from this single-user test.
- [ ] Rehearse one concise demo with genuine core operations, labeled seed history and disclosed manual integration; deliver for user acceptance.

**Verification:** acceptance matrix with linked evidence, clear remaining gaps and user decision. No percentage outcome is promised merely because software checks passed.

## Deferred work

Official retrieval/authentication/publication/feedback, multi-domain content, advanced memory scheduling and extra product modules require separate linked scopes. If official integration becomes mandatory later, revise G0/G1 and the critical path explicitly; do not quietly treat the curated MVP as satisfying that new requirement.

## Hosted-provider verification before D2

See [Kanshan/Zhida research](../research/kanshan-workbench.md). The USD 800 Workbench points are not a documented external inference wallet. Signed-in inspection showed Zhida 0 / 2, no Access Secret and zero recharge/trial balance. Prefer the user-offered OpenAI API as the primary path for repeated multi-stage development; its configuration and successful inference remain pending. Zhida is optional, not established as a working provider. Its official contract guarantees only model/messages/stream, not JSON Schema or tool calls. Keep validation/retry/evidence transitions application-owned. Use the recommended OpenAI API path without self-hosting a model; do not create a Zhihu key merely to complete the already finished read-only inspection.

Model API hosting and application hosting are separate. Start with the user's private test context; do not interpret API use as authorization for a public app release or paid hosting. No provider call or key creation has happened in this task.

## Execution records and change control

Each implementation task receives its own spec, plan and log; continuations append runs. Use acceptance IDs and shared contracts to avoid fragmented module ownership. Small internal steps do not need repeated user approval once authorized. Scope/acceptance changes go back to the user and update the product spec first.

After scope and stack decisions, refine only the next milestone into exact commands/signatures/tests. This document is deliberately a dependent milestone plan rather than a fabricated executable checklist for an unselected runtime.

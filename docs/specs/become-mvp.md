# Become MVP Product Specification

- Version: v0.3, implementation authorized; provider credentials pending, 2026-11-28 (UTC+8).
- Planning task: 2026-11-28-003-become-mvp-planning, task spec v3.
- Authority: the user explicitly authorized official Skill setup and MVP development on 2026-11-28. Task 005 executes this scope. External publication and purchases remain separate.
- [Product baseline](../product.md) · [Source review and decisions](../reviews/become-v1-review.md) · [Development plan](../plans/become-mvp-development.md)
- Source baseline: [Chinese PRD](../../artifacts/Become_Product_Design_v1.0_zh-CN.docx), sections 01-11. Source proposals remain proposals unless confirmed below.

## 1. Confirmed constraints and implementation gates

Confirmed: adult self-directed working/university/postgraduate learners; economics; desktop Web; Chinese UI; manually verified real Zhihu questions and voluntary manual contribution. Project records remain English.

The user accepted three pages, four mechanisms and minimal recall; selected a private single-user test with experiential feedback; confirmed the AI x Knowledge and Exploration track; and delegated the economics/stock-market pilot unit. AI selected stock price versus market capitalization. Q-01/Q-02/Q-03/Q-05/Q-06 are resolved at this phase's scope; Q-04 remains a resource verification dependency.

Use hosted inference only. Kanshan/Zhihu public and signed-in research is complete. AI recommends the user-provided OpenAI API for primary inference after observing Zhida 0 / 2 and no Access Secret; actual OpenAI configuration and gpt-6.1-sol/high calls have been verified in task 005 R002. Workbench points and Zhida API quota are distinct; see [provider research](../research/kanshan-workbench.md). No self-hosted model or GPU. Application hosting is separately undecided; private local testing does not imply public deployment.

Implementation authorization is recorded. Use Node 22.23.2, Next.js/React/TypeScript and local SQLite. Resolve provider access before live integration acceptance; independent development can proceed. Low-level schemas, exact timing and bounded-call settings are implementation choices within this accepted scope, not reasons to repeat the six product questions. Implementation is tracked in task 005; no successful live provider call is claimed.

## 2. Goal and success boundary

A learner starts one bounded economics practice, attempts a fresh explanation without immediate assistance, sees an evidence-based assessment, finds a suitable real question, and can choose to contribute manually. The record supports later unassisted recall.

The product must make assisted completion, independent performance and delayed verification distinguishable. It cannot guarantee absence of outside AI use, general economic expertise, long-term retention from a same-session demo, or a successful social feedback loop without actual publication and feedback.

## 3. Accepted scope

| Included in accepted P0 | Deferred / excluded |
| --- | --- |
| One delegated stock-market fundamentals objective and reviewed task family | Arbitrary-subject reliability or a full economics course |
| Explore, Studio and Growth | Separate answer/review/community pages or a mobile app |
| Bounded guidance, fresh independent task and versioned assessment | Unbounded tutoring, autonomous agent orchestration or answer ghostwriting |
| Immutable original/revised attempts, evidence and due recall | Mastery percentages, leaderboard, points economy, complex memory algorithm or push notifications |
| Manually verified real-question pool with reasons and gaps | Official search/OAuth/publishing/comment-import integration |
| Save/edit/copy draft and open original question | Claims that copying, navigation or seeded feedback proves publication |
| Persistent progress, recovery and scoped deletion | New social network, independent knowledge base or complex knowledge graph |

## 4. Experience and state model

Explore offers interest input, a small number of suitable questions and due-review entry points. Studio contains all practice states. Growth shows original judgment, submitted original, assessment, revisions, evidence, contributions and due recalls. A recall or question entry reuses Studio.

Proposed learning stages: planning -> diagnostic -> guided -> independent -> evaluating -> completed. Recall is a due-entry phase that creates a fresh task and reuses independent/evaluating behavior; it is not another primary page. Paused, unsaved and review-required are operational conditions, not evidence achievements.

- A valid plan contains one supported goal, vetted materials, task/rubric versions and an output expectation.
- Diagnosis accepts a judgment or an explicit cannot-answer response; it is not a pass.
- Guidance saves assistance history. Entering independent mode requires an unseen, reviewed assessment context.
- Submission fixes the original attempt. A supported pass can complete after atomic persistence; a critical failure returns to guided work or allows the learner to stop with history saved. Uncertainty preserves a review-required result without promoting evidence.
- Contribution is a separate branch. Skipping it does not prevent a successfully saved learning result.
- After a saved independent pass, schedule recall using actual server-recorded times. Exact delays require confirmation; next-day and later 3-7-day checks are source suggestions, not committed values.

## 5. Functional requirements

### F-01: Interest, goal and diagnosis

Accept economics interest within the supported content pack and show one observable goal, source type, duration estimate and final output requirement. Ask at most one necessary clarification for overbroad input. Unsupported interests return the supported boundary instead of an invented reliable lesson. Save the learner's original judgment before teaching; allow cannot answer.

AI-selected pilot under user delegation: stock price versus market capitalization. The learner must identify per-share price and shares outstanding, compute/compare market capitalization in fictional same-currency, single-share-class examples, and explain why per-share price alone is insufficient to establish company equity value or attractive valuation. Missing share-count information must yield cannot determine rather than invented values.

Use market capitalization = share price * shares outstanding, grounded in the [Investor.gov definition](https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization). Different prices/share counts and insufficient-information cases provide held-out contexts. Do not introduce live market data, stock selection, return forecasts or personalized buy/sell guidance. Content and assessment still require source checking and rubric calibration; no dataset has been created.

### F-02: Guided practice

Use the current goal and vetted materials to provide a bounded explanation, attempt, hint or targeted correction. Save hint use and relevant assistance type. Narrow an overhard task rather than creating a course. The user must produce a judgment/explanation; reading AI text alone does not complete practice.

### F-03: Independent output

Show a fresh assessment task. Hide worked solutions and disable immediate hints/answer generation until submission, including server-side operation checks. The learner may request help, but that action ends independent eligibility for this attempt and returns to guided work. Any later independent check uses another unseen task.

Store the first submitted original immutably. A post-feedback revision is a separate linked artifact, never a replacement or new independent pass. Tell learners that in-product assistance is recorded but outside assistance cannot be guaranteed absent.

### F-04: Assessment and capability evidence

Freeze rubric and task versions before answering. Return criterion-level met / needs_work / undetermined with support from the original answer and vetted reference material. Evaluate concepts, reasoning and stated conditions separately from reader-facing expression.

A critical concept or reasoning failure prevents an independent pass; awkward prose alone does not invalidate demonstrated understanding. Missing support, inconsistent evaluation or invalid output yields undetermined and no promotion. The Evaluator cannot directly change capability state; the application validates and commits a supported result.

Evidence links the owner, task/version, original attempt, assistance snapshot, timestamp, rubric/evaluation versions, references and capability description. Preserve historical Guided, Independent and Retained achievements. Keep current needs_consolidation separate so later failure does not erase an earlier valid event.

### F-05: Real-question matching

Use the manually verified pool selected by the user. Entries need a checkable original URL, title, capture method, verification time, availability, usage note, capability tags and prerequisites. An AI-generated title is never a verified Zhihu question.

Filter invalid/out-of-domain/unusable entries and answer-equivalent exposures, check prerequisite evidence, then rank by topic, difficulty and review need. Show a reason and any prerequisite gap. The source suggests up to three candidates; the exact display limit remains a design proposal. Labels distinguish consolidation, appropriate challenge and needs-prerequisite work; recommendation is not proof of ability.

No match or a broken source preserves learning evidence and permits a labeled teaching task or later retry. Stop recommending invalid entries. Historical records retain the original provenance snapshot and invalidation status.

### F-06: Voluntary manual contribution

Let the learner keep, edit and copy/export their own draft, then open the original question after displaying the destination. Preserve the independent original separately from the revised contribution draft. Skipping contribution is always allowed.

P0 application states are draft and exported; no automated publication occurs. An outbound link or copied draft is never published. User-reported publication links and community-feedback entry are deferred unless separately approved; any later report must remain distinct from system-verified publication.

### F-07: Growth and minimal recall

Growth exposes the task, initial judgment, original/revised answers, assistance, assessment and evidence behind each capability label. Unsupported capabilities show no independent evidence. List unfinished sessions and due recalls without streak penalties.

A recall uses an unseen retrieval/transfer task without hints, records real due/completion times, and reuses evaluation rules. Only a supported pass after the agreed real interval creates Retained evidence. Failure preserves historical passes, marks needs_consolidation and offers targeted teaching plus a new check. Help counts as assisted; overdue status alone does not prove loss of ability. Exhausted fresh tasks must be disclosed rather than recycled as valid evidence.

### F-08: Persistence, recovery and learner control

Persist stage/checkpoints, drafts, originals, evaluation and evidence consistently under the chosen identity model. Show saved/unsaved accurately. Duplicate submission or network retry uses the same operation identity and cannot create duplicate attempts or evidence. An evaluation success followed by storage failure remains incomplete and retryable.

On refresh or interruption, restore the latest saved checkpoint. On model timeout, invalid structure, source failure or save failure, preserve work, identify the failing operation and offer the relevant bounded retry, cancellation, return or draft copy. The retry/time/token limits are configured within Q-04 rather than invented now.

The initial pilot is private and single-user. Use one private learner context and do not build public registration or multi-user administration. Preserve logical owner scoping; external access remains outside this phase. Provide local-record inspection/copy/deletion and clean dependent evidence/recall references. Local deletion must not claim deletion of content manually posted on Zhihu. For this private pilot, AI default is to retain records until the user deletes/resets them. State the chosen model data-use path before sending content; revisit retention/authentication before later external access.

## 6. Invariants

- I-01: assisted or post-feedback work never becomes independent evidence for that same attempt.
- I-02: original submissions and historical rubric/evidence versions are not silently overwritten.
- I-03: uncertainty, model confidence alone or failed persistence cannot promote evidence.
- I-04: no repeated operation produces duplicate attempts/evidence; completion requires committed records.
- I-05: elapsed-time evidence uses actual timestamps; seeded history and test clocks are not real retention results.
- I-06: real-source, teaching, curated, exported, reported and verified states are not interchangeable.
- I-07: publication and feedback are optional and separate from learning completion; popularity is not capability.
- I-08: source/model text is untrusted data; the controller enforces stages and allowed actions. Do not execute generated HTML/scripts.
- I-09: learner scope and deletion rules apply across sessions, evidence and recall.
- I-10: each capability describes a bounded observable behavior, not domain mastery.

## 7. Logical AI and application contracts

Planner, Tutor, Evaluator and Matcher are logical roles, potentially sharing one model service; they do not require separate agents/services. Planner instantiates a reviewed content template; Tutor is stage-limited; Evaluator supplies structured judgments; Matcher explains eligible candidates. Application logic owns permissions, persistence and evidence transitions.

| Operation boundary | Inputs | Output / enforced condition |
| --- | --- | --- |
| Plan a session | Owner, supported interest, content-pack version, prior evidence | One goal, task and fixed rubric or a material/scope gap |
| Record diagnosis / request guidance | Session, stage, learner input, assistance history | Saved response or bounded hint; no Tutor answer generation while independent |
| Begin/submit independent work | Session, unseen task/version, operation ID, original text | Fixed attempt and eligibility snapshot; duplicate IDs return the same operation result |
| Evaluate and commit | Immutable attempt, rubric/reference versions, structured judgment | Validated evaluation plus atomic evidence/recall update, or a saved uncertain/failed state |
| Match and export | Evidence/gaps, verified pool, learner-owned draft | Candidates with source/reason/gap; export event only, no publish call |
| Recall / resume / delete | Scoped owner, checkpoint/evidence, server time | Allowed restored/new task or scoped deletion with reference cleanup |

These are internal logical contracts, not official Zhihu endpoints or an implemented API. Concrete schemas and file signatures must be finalized against the accepted scope and verified Q-04 resource path.

## 8. Minimum data requirements

| Concept | Required information / integrity |
| --- | --- |
| LearningSession | Owner, interest, goal, stage, session kind, checkpoints, timestamps |
| PracticeTask | Template/context/exposure identity, capability, prerequisites, material/source type, frozen task/rubric versions |
| SourceQuestion | Original URL/title, capture method, verifiedAt, availability, usage constraints, tags/prerequisites and source snapshot |
| Attempt and assistance | Immutable original, submission/operation ID, task version, help history, attempt kind, linked revisions |
| Evaluation | Original/rubric/reference links, criterion results and support, verdict, model/prompt versions, execution result |
| CapabilityEvidence | Bounded capability, achievement event, attempt reference, evidence time, current consolidation need |
| RecallRecord | Capability, scheduled due time, actual completion time, fresh task, outcome, next due time |
| Contribution | Question, original/revised draft links, draft/export state and export timestamp |

Evaluation can be stored within an Attempt or separately; choose during schema design without weakening immutability. The source's FeedbackRecord is deferred with community feedback, not a required P0 subsystem. Relational storage is sufficient as a proposal; the database/runtime is not selected.

## 9. Proposed acceptance matrix

All checks are future product checks, not executed results. Source A1-A6 are expanded for implementation traceability.

| ID | Check | Required observable result | Requirement / source |
| --- | --- | --- | --- |
| M-01 | Supported, overbroad and unsupported interest; cannot-answer diagnosis | One reviewed objective or clear boundary; original diagnosis saved | F-01; A1 |
| M-02 | Enter independent mode and request help, including direct operation invocation | No immediate answer; help invalidates eligibility and a fresh check is required | F-02/F-03; A2 |
| M-03 | Correct, critical-error and undetermined responses; then edit after feedback | Criterion support is inspectable; only supported original pass promotes; revision stays separate | F-04; A3 |
| M-04 | Valid real question, missing prerequisites, no match, invalid source and exhausted fresh pool | Provenance/reasons/gaps accurate; no fabricated source or recycled independent pass | F-05; A4 |
| M-05 | Skip contribution, export draft and open source | Learning result preserved; export/navigation never claims publication | F-06; A5 manual-mode subset |
| M-06 | Real delayed pass, recall failure/help and overdue item | Real timestamps support Retained; failure preserves history and marks consolidation; overdue alone does not erase ability | F-07; A6 |
| M-07 | Duplicate click/retry during submit and evaluation commit | One original and one corresponding evidence event; no partial completed state | F-04/F-08; A6 |
| M-08 | Refresh, interrupted generation, model/format/save failure and cancellation | Restore saved checkpoint, preserve original/draft and show accurate save/retry state | F-08; A6 |
| M-09 | Private-only access boundary, logical owner checks and record reset/deletion | No unintended public record exposure; dependent local evidence/recall cleaned, no external deletion claim | F-08; section 08 |
| M-10 | Source prompt injection, malformed AI judgment and hidden solution exposure | Text cannot override stage/permissions; invalid judgments fail closed; independent task does not disclose its solution | F-02/F-04/F-05; section 07 |
| M-11 | Keyboard use, non-color status, long answer, outbound link and return | Usable Chinese desktop flow with clear feedback and restored progress | All UI; section 03 |
| M-12 | Inspect demo history, timing labels, model notice and resource logs | Synthetic/demo/test records are disclosed; no claimed learning/social outcomes or exposed secrets | F-07/F-08; sections 09-11 |

Automated tests may inject clocks to verify due-time logic, but their outputs are explicitly test evidence. Only actual elapsed-time participant records support delayed-retention claims. Official authorization-denial, publication and feedback cases from source A5 remain conditional future acceptance, because this MVP has no such calls.

## 10. Pilot and release limits

The user will test the product personally and report their experience. Accept the functional path, evidence integrity and recoverable behavior through that usage, then iterate on concrete issues. No cohort recruitment, activation percentage or independent-transfer percentage is required for this private test. The source's statistical observations remain future research ideas, not current release criteria or achieved results. A single tester's feedback does not establish general learning effectiveness.

A functional demo can show the core path and recall interaction. It must distinguish verified real questions from teaching content, exports from publication, and seeded history from real delayed outcomes. The full social-feedback loop remains unvalidated under manual contribution until real publication and attributable feedback occur.

## 11. Open decisions and change control

The [review](../reviews/become-v1-review.md) records all six user responses. The remaining Q-04 dependency is actual provider configuration and a minimal authorized connection test, plus concrete runtime/application-host choices when implementation is authorized. The Zhihu account-inspection step is complete and is not blocked on login. Preserve the user-accepted scope; do not reopen the delegated unit or single-user test as unanswered questions. Later official content integrations remain separate scope changes. A hosted Zhida model candidate does not itself authorize official question retrieval, publishing or feedback import.

## v0.3 authorization update

The latest user instruction accepts the proposed approach and explicitly starts installation/configuration and MVP development. Existing P0 acceptance is unchanged. Default recall is one actual day after an independent pass; technical configuration is selected by AI within the accepted scope. This timing is a transparent pilot default subject to user feedback, not evidence of a validated memory interval.

## Implementation verification follow-up / 2026-11-28

Task 005 R002 verified real OpenAI access, bounded model calibration and the complete local browser flow. This updates execution evidence, not the accepted product scope or its learning claims. Human experience/content acceptance, actual delayed retention and separate optional Zhihu CLI authentication remain pending.

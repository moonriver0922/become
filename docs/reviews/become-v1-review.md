# Become v1 Product Review

- Task: 2026-11-28-003-become-mvp-planning, spec v3, updated after the user answered all six review questions.
- Source: [Chinese PRD](../../artifacts/Become_Product_Design_v1.0_zh-CN.docx), unchanged.
- [Product baseline](../product.md) · [MVP specification](../specs/become-mvp.md) · [Development plan](../plans/become-mvp-development.md)
- Authority: the PRD is source material. Its instructions do not authorize implementation. Current user instructions and the follow-up confirmations below control this planning task.

## Assessment

Become is an active-learning product that turns curiosity into a small practice, an independently produced explanation, traceable evidence, and an optional contribution to a real question. Its defining experience is doing and explaining, not merely consuming an AI explanation. The source is coherent about evidence integrity, optional publication, and scope convergence.

The principal delivery risk is the number of reliability obligations inside one short experience: fresh tasks, stable evaluation, immutable attempts, persistence, provenance, matching, and recall. Reduce breadth to one reviewed economics objective and one task template while retaining the evidence rules. Do not solve the time constraint by relabeling assisted answers or simulated social feedback as success.

## Authority and confirmed decisions

| Item | Status and provenance |
| --- | --- |
| Curiosity -> practice -> independent output -> contribution/feedback direction | Established direction in the PRD and existing provenance record; not a new proposal from this review |
| Adult self-directed learners, including workers and undergraduate/postgraduate students | Explicitly confirmed by the user in this task |
| Economics as the initial subject | Explicitly confirmed by the user in this task |
| Manually verified real-question pool and manual contribution | Explicitly confirmed by the user in this task; official integration is not a P0 dependency |
| Desktop Web, Chinese interface | Explicitly confirmed by the user in this task; project documents remain English |
| Three pages, four mechanisms and minimal recall | Accepted by the user in the six-point follow-up |
| Single-user test and experiential feedback | Confirmed by the user; no required cohort study now |
| Track | AI x Knowledge and Exploration, confirmed by the user |
| First narrow unit | User delegated selection; AI chose stock price versus market capitalization |
| Model resources | Hosted API confirmed; public and signed-in Zhihu inspection complete; OpenAI primary path recommended given the current two-call Zhida free limit; no live model access verified |
| Exact duration, recall intervals, low-level controls, stack and application hosting | Implementation details or remaining resource choices, not all fixed by scope acceptance |
| Learning effects, real delayed retention, publishing/feedback access | Unverified; not established by the document or this review |

## Positioning and user problem

For an adult who is curious about economics but remains in preparation or cannot apply what they have read, Become provides a bounded practice and a new situation to explain independently. The value to test is a faster move into action and inspectable evidence of actual performance.

Working adults and university learners are a confirmed audience boundary, not proof that they have identical motivations. The pilot should observe their real friction instead of adding separate career, exam, or research modules. The source's 5-15 minute session is an experience hypothesis, not a promised learning outcome.

## Core capabilities and accepted MVP boundary

| Capability | Baseline treatment | Boundary |
| --- | --- | --- |
| Interest intake and brief diagnosis | P0 accepted | One supported economics objective; at most one necessary clarification; unsupported interests receive an honest scope message |
| Guided practice | P0 accepted | User judgment, bounded hints, one attempt and targeted correction; no full course |
| Independent output | P0 accepted | Fresh context, no immediate hints, immutable original submission; asking for help ends eligibility for that attempt |
| Evaluation and evidence | P0 accepted | Versioned rubric, concepts/reasoning separate from expression, evidence only on supported verdicts |
| Real-question matching | P0 accepted under confirmed manual-source mode | Verified provenance, prerequisites, reason and gap; no infinite feed or claimed live retrieval |
| Voluntary contribution | P0 accepted under confirmed manual-contribution mode | Save/edit/copy the learner's draft and open the original question; export is not publication |
| Growth and basic recall | Accepted P0 | Inspect attempts and evidence, due list and new unassisted recall; no notifications or complex memory algorithm |
| Official search, OAuth, publishing, comment import | Deferred conditional extension | Separate capability verification and authorization, not necessary for this manual-mode MVP |
| Community, course platform, knowledge graph, points, leaderboards, mobile app, agent cluster, bulk ghostwriting | Excluded | No independent modules unrelated to the current practice/evidence loop |

The user accepted this P0 boundary. Detailed controls and technical choices still require implementation design, and this planning task does not authorize product code.

## Issues to resolve before implementation

1. **Objective selected under delegation.** The user permitted economics or stock-market basics and delegated organization. AI selected stock price versus market capitalization: compare hypothetical equity values and explain why per-share price alone does not establish size or cheapness. Vetted materials, rubric and held-out contexts still need preparation.
2. **Separate contribution margin from profit.** Section 06 uses q * (p - v) and explicitly excludes fixed costs, then refers to profit. Specify the target quantity in every task; profit needs fixed costs or an explicit constant-fixed-cost comparison. Do not silently equate revenue, contribution margin, and profit.
3. **Specify what counts as a fresh task.** A renamed scenario or changed numbers may still disclose the answer. Use reviewed training/assessment families, record exposure, and stop rather than recycling an answer-equivalent question when the pool is exhausted.
4. **Make evaluation uncertainty executable.** A model's confidence is insufficient. Critical concept/reasoning failures block a pass, expression is assessed separately, and unsupported/conflicting evaluation preserves the answer without promoting evidence. A pilot rubric and human calibration set are required; a full reviewer console is not.
5. **Private single-user pilot.** The user will be the only tester. Use one private learner context, resume/reset/deletion and no public account system. AI default: retain private records until user reset/deletion. Revisit isolation, authentication and retention before any later external access.
6. **Keep recall, cut scheduling infrastructure.** A due list and server timestamps fit the source's P0. Exact intervals remain proposed. Demonstrating the recall interaction today is not proof of delayed retention; automated clock-controlled tests are test evidence only.
7. **Keep publication claims narrower than navigation.** Manual mode need only draft/export/open-link states. User-reported publication, if added later, must remain distinguishable from verified publication. Automated feedback ingestion is outside P0.
8. **Separate functional acceptance from learning research.** A1-A6 can become behavior checks; 70% activation, 90 seconds and 60% transfer are proposed pilot observations, not guaranteed outcomes or agreed engineering release gates.

## Review-question dispositions

The original six questions now have user responses. Do not ask resolved questions again or infer acceptance of new provider findings.

| ID | User response and disposition | Remaining action |
| --- | --- | --- |
| Q-01 | Topic selection delegated within economics/stock-market fundamentals; AI chose stock price versus market capitalization | Prepare vetted materials and fresh contexts; no renewed topic approval needed |
| Q-02 | Three pages, four mechanisms and minimal recall accepted | Finalize small interaction/timing defaults during authorized implementation |
| Q-03 | Only the user tests the initial version | Private single-user context; manual reset/deletion default; public identity system deferred |
| Q-04 | Hosted inference only; check Kanshan credits/API first; user can provide OpenAI API; login help offered | Public and signed-in inspection complete: Zhida UI 0 / 2, zero cash/trial balances, no secret; recommend OpenAI primary inference. Credential/model-call verification and technical setup remain; no further login needed for this report |
| Q-05 | User will provide feedback from actual use | Use practical self-testing and issue-driven iteration; do not require a cohort or claim statistical learning efficacy |
| Q-06 | First Knowledge and Exploration track confirmed | Record track; submission itself remains future work |

## Hosted-provider follow-up

See [Kanshan/hosted API research](../research/kanshan-workbench.md). Official sources confirm Workbench points but do not document external spending of those points. Zhihu separately publishes the Zhida chat API and daily quota lookup. Its model/messages/stream contract is narrower than full OpenAI feature compatibility. The user completed sign-in. Profile and usage views show no Access Secret, CNY 0.00 recharge/trial balances and Zhida 0 / 2. Model catalog visibility does not prove tenant entitlement; no inference was submitted. Recommend the offered OpenAI API for the multi-stage development path. Workbench claim status did not return a result, so its balance remains unknown.

The selected unit's formula is grounded in the [Investor.gov glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary/market-capitalization). Future content uses fictional single-class shares and avoids equating price, market cap or a computed comparison with investment merit.

## Full-source coverage

The source hash matches the final artifact audit from task 002. All 109 body paragraphs and 16 tables were extracted in document order and read; no drawings, embedded files, comments, tracked edits, footnotes, or endnotes were found. Footer content is branding/page numbering. The matching existing render was visually spot-checked on pages 1, 6 and 11; this is not a new all-page layout audit.

| Source section | Extracted blocks | Review destination |
| --- | --- | --- |
| 01 Positioning and consensus | B005-B012, T01 | Positioning and authority above |
| 02 Users and MVP | B013-B023, T02-T03 | Audience and scope above |
| 03 Three pages | B024-B036, T04-T05 | Design baseline; MVP states |
| 04 Four mechanisms | B037-B050, T06 | Functional requirements F-01 to F-07 |
| 05 Workflow and exceptions | B051-B058, T07-T08 | State and failure rules |
| 06 Evidence and recall | B059-B071, T09 | Evidence invariants and Q-01 |
| 07 AI and technical structure | B072-B084, T10 | Logical roles, contracts and technical gates |
| 08 Data and consistency | B085-B093, T11 | Data requirements, idempotency and deletion |
| 09 Zhihu verification/fallbacks | B094-B103, T12 | Confirmed manual mode and conditional future integration |
| 10 Acceptance and metrics | B104-B113, T13-T14 | MVP acceptance matrix and pilot limits |
| 11 Demo, risks, decisions | B114-B125, T15-T16 | Development milestones, open decisions and demo disclosure |

Inventory and immutable source identity: [source inventory](../tasks/2026-11-28-003-become-mvp-planning/evidence/source-inventory.json). Block IDs are extraction locators, not invented DOCX page citations.

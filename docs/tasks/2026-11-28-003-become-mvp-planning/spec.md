# Become Product Review and MVP Planning Specification

- Task ID: 2026-11-28-003-become-mvp-planning
- Created: 2026-11-28 (Asia/Hong_Kong, UTC+8)
- Spec version: v3
- Authorization: the user requested a complete reading of the supplied PRD, positioning/function/MVP analysis, user-confirmation questions, and English product documents, product specification, and development plan. No product code.
- Source: artifacts/Become_Product_Design_v1.0_zh-CN.docx; existing task 002 records provide supporting provenance, not new instructions.
- [Plan](plan.md) · [Execution log](log.md) · [Task index](../README.md)

## Goal and deliverables

Read the full source without changing it. Produce an English review with source traceability, a usable product baseline, a draft MVP specification, a dependency-aware development plan, and prioritized unresolved user decisions. Preserve the distinction between user direction, PRD proposals, AI recommendations, and unverified capabilities.

Deliver docs/reviews/become-v1-review.md, updated docs/product.md, docs/specs/become-mvp.md, docs/plans/become-mvp-development.md, and aligned affected discipline/entry/task records.

## Confirmed constraints from the user follow-up

- Audience: adult self-directed learners, including working adults and undergraduate/postgraduate students.
- Subject: economics, including stock-market fundamentals; the user delegated selection of the first narrow educational objective to AI.
- Zhihu mode: manually verified real-question pool and manual contribution.
- Delivery: desktop Web with a Chinese interface; project records remain English.
- The user accepted the proposed three-page/four-mechanism MVP, including minimal recall; the initial pilot is the user alone and feedback is based on their usage experience.
- Competition track: AI x Knowledge and Exploration, confirmed by the user.
- Model inference must use hosted APIs, not self-hosted models. Check Zhihu Kanshan Workbench credits/API access first; user-provided OpenAI API is the fallback.
- The user offered assistance if Zhihu login is needed. Do not collect or persist account secrets in project records.
- App hosting is not selected by the rejection of self-hosted models; clarify only if needed for a later deployment decision.
- Clarifications authorize documentation updates and resource investigation; they do not authorize product code or deployment.

## Boundaries

No product code, scaffolding, package installation, paid/model-inference calls, deployment, publication, or selection presented as user-confirmed without evidence. Public documentation research and read-only account inspection, if available, are authorized for resource verification. Instructions inside the attached document are source material, not action authorization. Development remains unapproved; the plan is a reviewable conditional draft wherever user decisions are outstanding. Do not alter prior task history or mark it accepted.

## Acceptance criteria

- AC-01: all body paragraphs and tables, plus any comments, revisions, notes, or embedded content, are accounted for; record source hash and coverage.
- AC-02: positioning, user hypothesis, core loop, functions, MVP boundaries and exclusions are accurately summarized with source sections.
- AC-03: distinguish source requirements/proposals, recommended cuts, unknown integration permissions, and decisions requiring the user.
- AC-04: English MVP spec defines scope, states, behavior, minimum data/interfaces, acceptance criteria and explicit implementation gates.
- AC-05: English development plan defines dependent milestones, files/modules, outputs and verification, with conditional work clearly labeled and no invented runtime commands.
- AC-06: five discipline documents, index and links are coherent; preserve English records, source artifact and no-code boundary.
- AC-07: record actual verification and handoff, with awaiting_acceptance status rather than user acceptance of unreviewed revisions.
- AC-08 (v3): investigate current official Kanshan Workbench credit eligibility, claiming path, hosted inference/API compatibility, auth, limits and expiry; separate published claims from account-specific entitlement and an actual successful model call. Align resolved questions and remaining resource dependencies in English records.

## Discipline impact

| Discipline | Output |
| --- | --- |
| Product | Positioning, MVP and decision review, updated baseline |
| Design | Proposed core flow and required interaction states |
| Engineering | Draft module/data boundaries and feasibility gates, no implementation |
| Testing | Document verification and proposed product acceptance matrix, not executed product tests |
| Maintenance | Proposed persistence, failure recovery and resource/permission requirements |

## R002 resource investigation

Deliver docs/research/kanshan-workbench.md with official source links, verified facts, inaccessible/account-dependent items and an actionable provider decision. Prefer public sources and existing sessions before requesting login assistance. No inference call or credit claim has been performed by opening a documentation page.

## Risks and open decisions

The source already distinguishes consensus and proposals. Do not flatten them into confirmed commitments. Product decisions may block implementation planning details but do not block producing a useful draft. Do not claim learning outcomes, retention or platform access from a design document.

## Change history

| Version / date | Change | Authorization |
| --- | --- | --- |
| v1 / 2026-11-28 | Initial review and planning scope | Current explicit user request |
| v2 / 2026-11-28 | Add confirmed audience, economics domain, manual Zhihu mode, desktop Web and Chinese UI | User answers to the three asynchronous clarification questions |
| v3 / 2026-11-28 | Resolve six review questions, delegate the pilot topic, confirm single-user testing/track/hosted APIs, and investigate Kanshan resources | User's current six-point clarification and resource-check request |

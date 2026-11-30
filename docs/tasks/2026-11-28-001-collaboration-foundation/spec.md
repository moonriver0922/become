# Collaboration Foundation Specification

- Task ID: 2026-11-28-001-collaboration-foundation
- Created: 2026-11-28 (Asia/Hong_Kong, UTC+8)
- Spec version: v2
- Request: establish collaboration rules before choosing the product direction.
- Authorization: the user authorized the documentation and subsequently requested English project files. Final acceptance remains pending.
- [Plan](plan.md) · [Execution and verification](log.md) · [Task index](../README.md)

## Goal and value

Establish a lightweight workflow for a personal demo developed with AI. The user owns direction, scope tradeoffs, and final acceptance. AI owns research, requirements, design, implementation, testing, maintenance, and records. A new session must be able to resume from project files.

## Scope and deliverables

1. Root AGENTS.md: mandatory agent instructions, authority boundaries, and delivery requirements.
2. README.md and docs/workflow.md: project entry point and complete workflow.
3. Responsibilities and current facts for Product, Design, Engineering, Testing, and Maintenance.
4. A task index, decision log, and spec, plan, and execution-log templates.
5. This task's own specification, plan, execution history, verification evidence, and handoff.
6. In v2, translate all existing project documents into English and establish English as the default for future project files; continue user conversations in Chinese.

Product direction, track, stack, and deployment remain undecided. This task does not create an application, install dependencies, deploy services, or initialize Git. Product interface language is a separate future product decision.

## Collaboration and state requirements

- Create a spec and plan before changing task deliverables. Small tasks may use short records.
- Continue the same task with the same spec; append R001, R002, and subsequent execution sections to its log.
- Assess all five disciplines; mark irrelevant items not applicable with a reason.
- AI independently advances reversible work within existing authorization, without repeated permission requests.
- The user decides scope expansion and changes to confirmed direction; never invent user approval.
- Record implementation, verification, and user acceptance separately. Only explicit user acceptance permits accepted status.
- Keep durable project records and exclude secrets and sensitive data.
- Preserve the meaning, dates, failures, evidence, identifiers, and acceptance history when translating existing records. Record this authorized language revision explicitly.

## Acceptance criteria

- AC-01: AGENTS.md provides actionable instructions and working entry links.
- AC-02: all five disciplines have responsibilities, minimum outputs, and current status; product and stack remain undecided.
- AC-03: spec, plan, and log templates cover scope, acceptance, execution, verification, and handoff.
- AC-04: the workflow covers task creation, execution, changes, blockers, verification, user acceptance, and resumption.
- AC-05: actual execution is recorded without claiming user acceptance.
- AC-06: local Markdown links work and template examples are not presented as product facts.
- AC-07: uninitialized Git and the absence of an application are explicit; no application tests or deployments are claimed.
- AC-08 (v2): all 16 project Markdown files are in English, including templates and execution history; the language policy distinguishes Chinese conversation from English project files. Historical commands remain identifiable and current verification works against the English templates.

## Discipline impact

| Discipline | Impact |
| --- | --- |
| Product | Establish ownership, scope, and acceptance conventions; product remains undecided |
| Design | Establish flow, state, and design-delivery conventions; no product mockups |
| Engineering | Establish architecture, interface, code, and environment conventions; no application code |
| Testing | Establish proportionate verification; this task checks documents only |
| Maintenance | Establish operation, incident, rollback, and handoff conventions; no live service |

## Risks and open decisions

- Documentation overhead: allow concise tasks and record facts, decisions, and evidence without copying every tool output.
- State drift: the task index owns current task status; discipline documents own current project facts.
- Translation drift: preserve operative requirements and historical outcomes; record the authorized migration in R002.
- Product direction, track, stack, and deployment await the user; they do not block this task.

## Spec change history

| Version / date | Change and reason | Authorization |
| --- | --- | --- |
| v1 / 2026-11-28 | Initial collaboration rules and complete task records | User's explicit setup request |
| v2 / 2026-11-28 | Add English project-file policy and AC-08; translate existing documents while preserving history and Chinese conversation | User's explicit language preference in the follow-up |

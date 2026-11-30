# Human-AI Workflow

This workflow covers project research, product/design work, development, fixes, documentation, and maintenance. The user owns direction and acceptance; AI advances execution and keeps resumable records. Write project files in English and converse with the user in Chinese.

## 1. Start or resume

Read [AGENTS](../AGENTS.md), the [task index](tasks/README.md), and the current task's three files before inspecting affected disciplines and implementation.

- Continuing the same goal: reuse its directory, append a run to log.md, and resume remaining steps.
- Independent new goal: generate a date/sequence/English-slug task ID, copy the [spec](templates/spec.md), [plan](templates/plan.md), and [log](templates/log.md), and register it in the index.
- A new session checks files and evidence; a statement that a previous run finished is not proof of actual state.

## 2. Write the spec and establish prerequisites

Define the goal, scope, and observable acceptance criteria, then assess all five disciplines. Mark unknowns and whether they block this task.

Record authorization from the current user request, earlier confirmation, or necessary steps within an authorized task. Existing authorization and clear scope do not require another approval of the same spec before execution.

When unresolved direction or a material choice changes the deliverable, ask a concrete question and continue independent authorized work. Do not present an AI assumption as a user decision.

## 3. Plan and choose proportionate verification

In plan.md, define checkable steps, affected files/modules, dependencies, and verification. For shared interfaces, establish requests, responses, errors, and data contracts first.

| Task scale | Minimum requirements |
| --- | --- |
| Small copy, style, or documentation edit | Short spec; change/check/handoff plan; short run log |
| Feature, fix, or integration | Relevant spec details; stepwise plan; key behavior checks and necessary regression coverage |
| Deployment, data change, or higher-risk operation | Above, plus environment, impact, authorization, and recovery method |

Every task retains spec.md, plan.md, and log.md. Write not applicable with a reason for irrelevant fields; do not invent requirements to fill the template.

## 4. Execute and track

Set the index to in_progress. Append R001, R002, or the next run to log.md with the time, goal, spec version, context, and initial state.

Execute steps, check completed plan items, and record material results. Update the log at important changes, verification, blockers, and run end, before context can be lost.

Default to sequential work. Before authorized parallel AI execution, assign tasks, writable files, interfaces, and an integration owner.

## 5. Handle changes and blockers

- Same goal, different implementation: AI decides, updates the plan and log, and records lasting choices in [decisions](decisions.md).
- Changed goal, scope, or acceptance: increment the spec version first; record before/after differences and the confirmation source or pending decision. Do not implement unauthorized new scope.
- Failure: record symptoms, reproduction, evidence, and cause before fixing and verifying. Preserve both failed and corrected results.
- External dependency or required decision: set blocked and record the blocker, release condition, and independent work that can continue.
- User interruption or pause: record the stop point and next step, preserve the actual status, and do not claim delivery.

## 6. Verify and self-review

Run the relevant planned checks and map evidence to spec acceptance criteria. Low-impact documentation need not have code tests; core application flows require real operation or appropriate tests.

Record commands/operations, actual results, checked revision or object, and uncovered areas in log.md. Large sanitized evidence belongs in the task's evidence/ directory.

Update affected disciplines and resolve mismatches among implementation, interfaces, UI, and documentation. Label self-review accurately; do not claim independent review or user acceptance.

## 7. Deliver for user acceptance

Update plan and log, and set awaiting_acceptance in the index. Provide:

- What changed and how to inspect it.
- Key files or an experience entry point.
- Actual verification and limitations.
- Remaining user judgments, known issues, and next steps.

After explicit user acceptance, append the confirmation and set accepted. For requested corrections, reuse the task and add a run; preserve earlier evidence and feedback.

## 8. Save the handoff

For completion, failure, blockers, and pauses alike, record completed work, remaining work, verified results, risks/blockers, next steps, and acceptance status.

Resume from the next step after checking environment changes. A run is not automatically a new requirement, and a tool call is not an independent task.

[Project entry](../README.md)

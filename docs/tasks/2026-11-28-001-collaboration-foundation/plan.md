# Collaboration Foundation Implementation Plan

> For agentic workers: execute this user-authorized documentation task directly. Apply stepwise execution without application worktrees, dependency installation, or product-code tests. Future tasks follow the project workflow.

**Goal:** Establish reusable human-AI collaboration rules and real execution records.

**Task ID:** 2026-11-28-001-collaboration-foundation

**Architecture:** AGENTS.md defines behavior; the workflow defines steps; discipline documents hold current facts. Each task directory holds its spec, plan, and append-only execution history. The index owns current task status.

**Tools:** Markdown; existing Python 3 is used only for document verification and does not select the product stack.

**Spec:** [Task specification](spec.md), v1 for R001; v2 for R002.

## Global constraints

- The user owns direction and acceptance; AI owns execution.
- Product, track, and stack remain undecided.
- Each task requires a spec; each execution requires a log entry.
- Do not initialize Git, create an application, install dependencies, or deploy.
- User acceptance has not occurred; do not mark accepted.
- Under v2, project files use English and conversations with the user use Chinese.

## Review focus

1. Small tasks remain practical with concise records.
2. New sessions can find authoritative status and a concrete next step.
3. Existing authorization is not obstructed by repeated confirmation requests.
4. All five disciplines have clear responsibilities and allow justified non-applicability.
5. Verification evidence remains separate from user acceptance.
6. Translation preserves requirements and historical outcomes, and verification targets the correct document revision.

## Task 1: Task records and templates

**Files:** docs/tasks/README.md, this task's three files, and the three files under docs/templates/.

**Interfaces:** the task ID connects the directory, index, spec, plan, and log.

- [x] Create this task's spec, plan, and first execution record.
- [x] Establish the index, state definitions, and three reusable templates.
- [x] Check requirements, acceptance, planning, logging, and handoff fields.

Verification: read the templates and this example. Expected: scope and next steps are understandable without chat history.

## Task 2: Project rules and discipline documents

**Files:** AGENTS.md, README.md, docs/workflow.md, docs/product.md, docs/design.md, docs/architecture.md, docs/testing.md, docs/operations.md, docs/decisions.md.

**Interfaces:** README links rules and tasks; discipline documents hold current facts, while task logs hold execution history.

- [x] Define reading order, authorization boundaries, workflow, delivery standards, and record discipline.
- [x] Establish all five discipline documents and the decision log.
- [x] Check that no product direction, stack, or commands have been invented.

Verification: inspect responsibilities and entry links. Expected: another task can start under these rules before product implementation begins.

## Task 3: Verification and handoff

**Files:** all Markdown documents, this log, index, and plan.

- [x] Check local Markdown links and required document structure; record actual output.
- [x] Walk through small edits, new features, bug fixes, and session recovery.
- [x] Self-check AC-01 through AC-07 and record evidence and limits.
- [x] Update the plan, log, and index to awaiting_acceptance.

Expected: link and structure checks pass; user acceptance remains pending. Git commits are not applicable because this is not a Git repository.

## Task 4: English documentation revision (R002, spec v2)

**Files:** all 16 Markdown documents; preserve paths and the existing task ID.

- [x] Record the user-requested revision in spec v2 and open R002 before translating other deliverables.
- [x] Translate the rules, workflow, five disciplines, templates, index, decisions, and task history into English.
- [x] Establish the language policy and explicitly preserve historical verification context.
- [x] Check language coverage, local links, template copying, task identity, and current status; review preserved requirements and outcomes.
- [x] Record actual results and handoff; return the task to awaiting_acceptance.

Expected: AC-08 and existing requirements pass. No new product or technical decisions are introduced. Translation is an authorized revision of this task, not a new product task.

# General Learning Workflow Revision Specification

- Version: v1 / 2026-11-28 (UTC+8).
- Authorization: user pilot feedback and clarification requesting a general, parameterized AI learning system rather than a topic-specific lesson. AI owns ordinary design/engineering choices; final acceptance belongs to the user.
- [Plan](plan.md) · [Log](log.md)

## Goal

Translate the rejected first pilot into reviewable requirements, a prompt-centered architecture and development sequence. Topic is a runtime variable; do not require the user to supply a sample topic or maintain a fixed subject whitelist.

## Scope and acceptance

- AC-01: Trace user feedback to implemented limitations and the original intended product flow. Distinguish a successful fixture check from user acceptance and product value.
- AC-02: Describe a reusable system prompt plus runtime variables for interest/goal, prior knowledge, time, depth, preferences and observed progress; use defaults or at most necessary clarification. AI generates an appropriately bounded learning plan and authentic applications.
- AC-03: Specify instruction/context separation, concrete adaptive decisions and distinct explanation/practice/transfer/evaluation responsibilities. Transfer changes the task/decision, not merely names/numbers.
- AC-04: Main UI is concise and model-neutral; provider/model/reasoning configuration lives in settings. Do not label static curated links as live Zhihu search; authenticated search/matching remains a later milestone.
- AC-05: Create English requirements/prompt design and an executable staged plan, with unresolved product decisions labeled. No unapproved product rewrite or misleading completion claim.

## Discipline impact
Product: general learning value and adult relevance. Design: concise progressive guidance. Engineering: dynamic prompt/session/artifact contracts replacing the fixed arithmetic schema. Testing: multiple unseen topics/task forms and adversarial/generation/failure cases. Maintenance: provider diagnostics, configurable models, costs and prompt versions.

## Boundaries
Fix the present evaluation defect in task 005. Historical records remain intact. This task defines the revised experience; a topic list, a single user-selected case or a longer prompt pasted onto the existing fixed schema is not a solution.

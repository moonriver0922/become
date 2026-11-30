# Execution Log: [Task name]

> Copy to the task's log.md. Append one run per execution; do not overwrite previous failures, evidence, or handoffs. Start at R001 and continue R002, R003, etc. Use UTC+8. Small tasks may be concise but retain evidence and handoff. Write in English.

- Task ID: [same as spec]
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001

### Start and context

- Time: [actual date/time; do not invent precision]
- Executor: [AI or human]
- Goal and authorization: [this run's goal and existing authorization]
- Spec baseline: [spec version; record any version change during the run and why]
- Initial state: [completed work, workspace changes, environment, blockers]

### Execution and changes

| Step / checkpoint | Actual operation, result, and evidence | Files / decisions / issues |
| --- | --- | --- |
| [step] | [facts, including failures and retries; future plans are not completed work] | [path or reference] |

### Decisions, deviations, and blockers

[Differences from the plan, rationale, and impact; authorization for spec changes; decisions needed from the user and release conditions. Add lasting decisions to the decision log. Write none when applicable.]

### Verification evidence

| Criterion / check | Actual command or operation | Actual result, evidence, and limitations |
| --- | --- | --- |
| [AC-01] | [reproducible steps] | [passed / failed / not run / not applicable with reason; exit code where relevant] |

Store large sanitized evidence under the task's evidence/ directory. Label self-review; do not claim independent review if none occurred.

### Handoff and run end

- End/interruption time: [actual date/time]
- Completed: [inspectable outputs]
- Remaining / limitations: [including unverified items]
- Verified: [key evidence]
- Blockers / risks: [none if absent]
- Next step: [a concrete action another executor can resume]
- Index status at run end: [historical snapshot only; the index owns current status]
- User acceptance: [pending / explicit acceptance date and source / requested corrections]

Append acceptance feedback later; silence is not acceptance. Continue with R002 and the same fields for another run.

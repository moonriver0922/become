# Independent final review and resolution

- Reviewer: one fresh, read-only agent using requesting-code-review template; no parallel implementation. Current files reviewed because the project has no Git repository.
- Initial verdict: fixes required before learning-evidence acceptance. Reviewer reproduced repeated Retained promotion using in-memory SQLite. No credentials were read or providers/browser invoked.

| Severity | Finding | Resolution in one fix pass |
| --- | --- | --- |
| Critical | A settled failed recall followed by feedback/retry could reuse its due record and grant Retained | Recall settlement is now once-only; feedback retry marks recall assistance, preserves original completion time and permits only Independent plus a new interval. Regression RED -> GREEN. |
| Important | A stale browser task could submit/draft/request help against a replacement task | All independent operations require the rendered task ID; stale/absent IDs are rejected by the server. Client carries task ID. Regression RED -> GREEN. |
| Important | Public DTO exposed answer-revealing family such as equal | Explicit public field allowlist omits solution and family. Regression RED -> GREEN. |
| Important | Session-level revision/contribution overwrote prior artifacts; all sources were snapshotted as eligible | Artifacts now keyed by immutable attempt ID; browser cache includes attempt; selected source and its actual match status are saved. Historical artifacts remain inspectable. Regression RED -> GREEN. |
| Important | Cancellation failure/race still displayed success | Only confirmed pending server state reports cancellation; already committed results report completion; unknown/network failure reports unconfirmed. Result classifier regression RED -> GREEN. |
| Important | UI claimed human verification for AI browser curation; weak metadata validation | UI displays actual AI browser verification/pending user review; invalid/empty fields and invalid calendar dates are filtered. Regression RED -> GREEN. |
| Important | Inherited OPENAI_MODEL could call another model while UI claimed Sol | Gateway pins the explicitly user-selected gpt-6.1-sol; inherited model cannot override it. Regression RED -> GREEN. |

## Deferred minor

Deleting an individual session clears the local learner's entire operation ledger. A manually replayed successful start operation for another session could then create a duplicate session. Ordinary browser flows use new operation IDs and do not expose per-session deletion yet; reset is explicit. Defer targeted operation-ledger cleanup. This does not permit duplicate attempts/evidence for an existing submitted original.

## Behaviors not judged in the review

- Live OpenAI/Zhihu authentication, real evaluator-to-contribution browser operation and human delayed retention: credentials/elapsed-time dependencies remain.
- Multi-user/public deployment: excluded from the private single-user pilot. Public exposure is not authorized or supported.

No second review was dispatched. The seven material regressions and complete suite/type/build reruns provide the fix-pass evidence; actual user acceptance remains pending.

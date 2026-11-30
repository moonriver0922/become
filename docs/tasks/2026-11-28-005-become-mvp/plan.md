# Become MVP Implementation Plan

[Spec](spec.md) · [Log](log.md)

Follow docs/plans/become-mvp-development.md D0-D7 sequentially, using this log as the durable execution ledger (project AGENTS.md record format takes precedence over scratch-ledger defaults).

1. D0: Freeze actual runtime/configuration, create package/lockfile and ignored local configuration; carry forward user authorization.
2. D1: Establish content, assessment families, rubric and source metadata; tests first for mathematical/eligibility invariants.
3. D2-D4: Tests first for persistence, transitions, assistance, immutable submissions, idempotency and evidence; implement validated bounded model boundary and application API.
4. D5-D6: Tests first for sources/contribution, due recall/history, recovery and deletion; implement the three-page Chinese UI against those contracts.
5. D7: Run full tests, type checks, production build and operated local browser flow; run a real provider smoke check only when configured. Perform one sequential fresh review as required by the execution skill, fix material findings, update discipline docs and hand off for the user's pilot.

## Shared interfaces / preflight
Content -> workflow: server-only answers and family IDs; public task DTO must omit solutions. Workflow -> gateway: immutable original and versioned rubric; unknown/refusal/incomplete results fail closed. Storage -> UI: committed state and explicit errors; retries cannot duplicate evidence. Recall -> workflow: actual due timestamp and unseen family; no synthetic retention. Curation -> matching: real verified URL plus prerequisites; empty pool is disclosed.

## Verification
Use actual package commands once created: unit/integration tests for M-01..M-10/12; typecheck/build; browser operations for M-01/02/05/08/11. Missing credentials block only live integration acceptance, not local implementation. Record RED/GREEN results and all material deviations in log.md.

## R001 milestone checkpoint

D0 local runtime/setup complete; live credential gate open. D1 pack and two browser-curated sources complete, pending user content review. D2-D6 implemented and locally verified; live tutoring/evaluation calibration and resulting contribution UI await credentials. D7 local suite/typecheck/production build/artifact checks and one independent review/fix pass complete. The user's pilot, real provider evidence and actual delayed recall remain pending. No implementation acceptance is inferred.

## R002 milestone checkpoint

The user supplied the Key. Real smoke, three negative calibrations, full browser happy path, cancellation/retry, failed arithmetic/history preservation and corrected-feedback regression passed. D0-D6 functional implementation and D7 AI verification are complete for the private MVP. User pilot/content acceptance and actual delayed recall remain future human evidence; optional official Zhihu authentication is tracked separately.

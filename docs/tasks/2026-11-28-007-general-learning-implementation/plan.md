# General Learning Implementation Plan

> Execute sequentially using the project task log as the durable ledger and superpowers:executing-plans/TDD. The user explicitly authorized execution; do not stop for another plan approval.

**Goal:** Connect the approved universal prompt/workflow and configurable model settings to the actual product, then test it fully.
**Architecture:** New generic learning session/artifact boundary beside preserved legacy tables; one hosted model gateway, program-controlled stages, concise three-page UI.
**Stack:** Existing Node22/Next16/React19/TypeScript/Zod/node:sqlite.
**Spec:** [Task spec](spec.md), [approved design](../../specs/general-learning-workflow.md), [prompt policy](../../prompts/general-learning-system.md).

## Shared interfaces / review focus

1. Public task DTOs must omit private references/answers; stage permissions and task IDs guard stale tabs and help contamination.
2. Atomic snapshot transactions plus immutable-attempt guards and operation hashes must survive duplicated submits, failed saves and interrupted generations.
3. Topic/time/depth and observed work must affect the AI-generated goal/guide, without fixed arithmetic fields or subject branches.
4. Transfer novelty needs an independent semantic check and deterministic overlap/output-form guards, not just a new ID or model self-label.
5. Model settings validation must use the proposed settings, preserve the old configuration on failure, omit unsupported optional reasoning when automatic, and never expose keys or raw provider errors.

## Steps

- [x] 1. Contracts/prompt/TDD: create src/domain/general.ts, feedback/transfer guards and src/server/learning-policy.ts from the approved reusable policy. Test arbitrary subjects, schema validation, private DTOs, unsupported criterion evidence and reskins (RED -> GREEN).
- [x] 2. Persistence/TDD: implement src/server/learning-store.ts with owner-scoped generic session snapshots, immutable originals, generation leases, operation IDs, atomic evidence/recall, contribution/revision and deletion. Existing legacy tables/records remain intact. Test duplicate/stale/cancel/rollback/recall/ownership (RED -> GREEN).
- [x] 3. Models/settings/TDD: create src/server/model-config.ts and learning-model.ts for configurable SDK calls, server-side model listing, compatibility-before-save and prompt/stage versions. Test custom model/effort, automatic omission, incompatible-save rollback and sanitized failures (RED -> GREEN).
- [x] 4. Orchestration/TDD: create learning-app.ts and route actual APIs through create/plan/diagnose/guide/coach/transfer/submit/evaluate/recall commands. Test generation retry, semantic transfer veto, immutable task-bound evaluation and original recovery (RED -> GREEN).
- [x] 5. Product UI: replace fixed workspace with focused Explore/Studio/Growth/Settings components; concise text, free-form outputs, optional preferences, progress/recovery, legacy history and local model settings. Verify real browser behavior, not static text assertions.
- [x] 6. Integration: run full suite/typecheck/build/private-artifact checks; use isolated QA persistence for real cross-topic flows, model setting compatibility and cancellation/retry. Inspect all failures and fix with regression evidence. Perform one fresh read-only final review and fix material findings.
- [x] 7. Update English product/architecture/design/testing/operations, task records and actual evidence; preserve user records and return the verified main app for personal acceptance.

## Verification commands

npm test; npm run typecheck; npm run build (includes artifact checks). Real checks use saved server-only configuration, existing quotas and isolated QA records. Actual delayed human retention remains a later participant result, not a simulated test claim.

## R002 correction plan / Spec v3

Execute sequentially with systematic-debugging, receiving-code-review, writing-plans, executing-plans and TDD. The owner previously opted out of repeated design approval and authorized actual MVP corrections. The existing task records override skill scratch/commit defaults; no Git exists.

- [x] A. Reproduce ignored readiness through observable rendered UI and canonical coaching tests; change feedback/primary CTA before optional detail/retry. Canonical model verdict produces ready, with legacy-ready fallback. Tighten equivalent-method coaching and focused actual-attempt context.
- [x] B. Add validated optional stored task presentation and required generated tables/fields; public DTO allowlists, safe arithmetic and draft compose/parse tests. Extract Answer/TaskMaterial components, add structured entry and arithmetic scratchpad; preserve old frozen task content.
- [x] C. Add bounded secure transcription API and a reusable voice recording controller/component. Test no auto-record, denial, cancel/late permission/unmount, editable append, invalid/oversized audio, sanitized failures, quota and stale results. Use explicit microphone permission only at user click; synthetic audio for real provider QA.
- [x] D. Change500 default/template/private ceiling with RED->GREEN config tests; preserve key/model/data/usage. Run full unit/type/build/private artifact checks, real coaching/structured lesson/transcription checks and native browser practice/CTA/material/recording-control verification in isolated QA persistence. One sequential fresh final read-only review per execution workflow; fix material issues with regression tests.
- [x] E. Update English product/design/architecture/testing/operations/decision/task records and evidence; restart verified main app, preserve participant records and hand off for owner acceptance.

Review focus: ready must never force another attempt; critique is not string-matched to reference; public tables must not disclose private values; structured field/voice drafts must survive refresh; cancelled/late voice permission or transcription must stop tracks and avoid stale append; audio must not be silently retained/logged; per-day500 quota cannot be bypassed by transcription.

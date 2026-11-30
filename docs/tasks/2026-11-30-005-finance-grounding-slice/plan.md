# Finance Grounding Slice Execution Plan

**Goal:** Wire a validated Finance starter pack and canonical local retrieval into the existing learning product.
**Architecture:** Static versioned curated pack + MiniSearch/Intl.Segmenter adapter; optional immutable grounding snapshots in existing JSON sessions/frozen tasks; existing model/transaction/UI pipeline.
**Spec:** [spec.md](spec.md), [approved V2 design](../../specs/become-v2-candidate.md).

Execute inline/sequentially with writing-plans/executing-plans/TDD, task log as ledger. Keep existing V2 branch and private QA isolation. No push/merge/release/new knowledge upload. One fresh final review at completion, fix Important issues with regressions; no repeat review.

- [x] 1. Curate primary sources and define the minimal DAG/objectives/rubrics. Add meaningful RED tests for pack readiness, duplicate/missing/cyclic source/criterion bindings and hash tampering; implement src/domain/curriculum.ts and src/domains/finance data plus src/server/finance-pack.ts.
- [x] 2. Verify pinned MiniSearch package/license, install only that dependency; RED retrieval tests for Chinese finance topics, aliases, no-match, partial objective coverage and accurate source identity/hash; implement src/server/retrieval/local.ts with native Intl.Segmenter and a thin attributed-resource snapshot.
- [x] 3. RED integration tests for explicit node selection, no-spend invalid nodes, actual resource envelopes, fixed rubric injection, unknown/missing declared-source rejection and frozen-source evaluation after pack change. Extend optional Session/FrozenTask metadata and existing learning-app/store; generic schemas/flow remain compatible.
- [x] 4. RED public DTO tests for source/reference exclusion and clear local provenance. Add concise Finance core entry actions and optional source metadata in current Explore/Studio; preserve existing Answer/VoiceInput and strong next-step feedback.
- [x] 5. Run full suite/type/build/private checks. Use isolated QA persistence for real Finance plan/guide/coach/transfer/audit/evaluation; inspect source support and novelty rather than HTTP success. Operate the real browser and verify source metadata and correct progression.
- [x] 6. One sequential fresh final review; resolve material findings with meaningful regressions/evidence, align product/engineering/testing/operations/task records, commit locally and deliver the usable slice for acceptance.

## Review focus

- A source that supports a definition may not support an accounting/risk claim; coverage must bind objectives to actual verified passages.
- Public metadata must not carry private evaluator text or a fake citation, and provider summaries cannot substitute canonical original text.
- New snapshots/rubrics must not rewrite old originals or assume every resumed legacy session has a curriculum.
- User text is still arbitrary in general mode; selected Finance node/corpus is explicit and frozen, not silently guessed by a topic whitelist.
- Source/version changes, missing objective coverage and invented citation IDs fail before claiming grounded evidence; task evaluation never performs a fresh retrieval.

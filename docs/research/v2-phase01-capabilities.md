# V2 Phase01 Capability Checkpoint

2026-11-30. This report distinguishes real local checks from documented remote capabilities. A missing credential is not a successful API verification.

## Actual verified baseline

- Dedicated branch: v2/finance-alpha, preserving4da614e as the V1 source baseline.
- Reuse-first policy includes public/open-source/GitHub and local prior work; [candidate assessment](v2-reuse-assessment.md) records inspected original sources and reuse/defer decisions.
- Python/SQLite built-in online backup and isolated restore both pass integrity and complete table-content equality checks. Private files are0600 under ignored .data/backups; no live source writes or data migration.
-84/84 tests, production build/private-artifact checks and post-build standalone typecheck pass. Initial standalone typecheck failed on duplicate generated LayoutProps; the rebuild corrected generated output without changing runtime source. Both results are retained.
- Official CLI0.6.3/Skill0.7.5 installed and compatible. Optional update lookup was unavailable; no automatic reinstall/upgrade or latest-version claim.

## Capability matrix

| Capability | Available contract / existing component | Actual account result | Next required evidence |
| --- | --- | --- | --- |
| Authentication | Official CLI supports protected credential source; Access Secret differs from browser login/OpenAI key | Local CLI status and project configuration show no configured secret | Owner supplies local Access Secret; intended API request validates it |
| Quota | quota command; lookup does not consume business group quotas | Not run, missing credential | Actual account totals/used/remaining for required groups |
| Question discovery | Topic mode returns title/URL; recommendation and summaries share question_discovery | Not run, missing credential | One real Finance-relevant question and original response field shape |
| Zhihu search | Existing official search zhihu command | Not run, missing credential | Bounded Finance query, actual fields and inspectable original URL |
| Answer summaries | question answers; sparse/empty pages with IsEnd/NextOffset | Not run, missing credential | Actual summary response/pagination; never describe summaries as full authoritative answers |
| Knowledge bases/items | Scoped base/item listing and opaque item cursor | Not run, missing credential | Inspect only relevant accessible bases and designated known material |
| Knowledge search/provenance | Explicit-base/scope search; installed docs guarantee Content strings but not complete per-hit attribution | Not run, missing credential | Source-checked passage from a designated base; classify missing attribution rather than invent it |
| File upload | Existing official upload --progress, one exact source file/base, no automatic retry | Not run; no exact source/base approved | Select/review one professional source and target; obtain explicit upload approval if required |
| Local fallback | SQLite capability plus screened MiniSearch/FlexSearch candidates; current app has no local Finance retriever | Not implemented/tested | Benchmark at the authorized content/retrieval gate; label fallback and unmet remote-RAG gate honestly |

## Errors and budgets

Installed contracts document authentication/permission, invalid request, frequency/quota, processing/parse failure, empty result and retrieval failure states. These are documented, not deliberately induced live errors. No invalid-key spam, quota exhaustion experiment, automatic retry or repeated upload was performed. Fixture tests for integration error behavior belong with the actual adapter implementation.

The existing500/day limit applies to the saved OpenAI model gateway; Zhihu account quotas are separate and remain unknown until queried. No business API or model call was made at this checkpoint.

## Current gate

Local baseline/reuse/restore checks pass. Live question and source-attributed remote knowledge retrieval remain pending authentication. Phase01 is not fully accepted or marked complete. Do not start content ingestion, migrations, public deployment or full V2 features based on this local-only checkpoint.

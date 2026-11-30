# V2 Reuse Assessment

Checked2026-11-30 for Phase01. The owner explicitly requires searching both public/open-source/GitHub solutions and local prior work before new implementation. This inventory records actual candidates, not installed/adopted features.

## Already compatible and reused

| Need | Existing implementation | Decision and verification |
| --- | --- | --- |
| Model gateway/config/quotas | src/server/learning-model.ts, model-config.ts and existing OpenAI SDK | Reuse unchanged; no new model wrapper/framework; baseline84 tests pass |
| Stages/evidence/drafts/recall | learning-app.ts, learning-store.ts, general.ts, Answer/Studio/Growth/VoiceInput | Extend later at explicit node/resource seams; preserve immutable attempts, transactions, semantic feedback and voice lifecycle |
| Zhihu capability probes | Installed official CLI0.6.3 / Skill0.7.5 | Reuse the verified absolute binary path and documented CLI commands; no custom HTTP/signature/client implementation for Phase01. R001 initial observation: compatible locally, auth not configured then; R002 now verifies environment auth and intended API calls. Optional update status was unavailable, not proof of latest version |
| Consistent SQLite backup | [SQLite Online Backup API](https://www.sqlite.org/backup.html), exposed by Python standard-library sqlite3.Connection.backup | Reused on a consistent read snapshot; backup and independent restored copy pass integrity and whole-table fingerprint comparisons. No new backup service/dependency or raw main-file copy |
| Contracts/testing | Existing Zod, node:test/tsx, SQLite failure-injection fixtures | Keep tools and locked versions; no replacement validation or test framework |

Reuse means adaptation only where necessary. Known local prior work was inspected; no unrelated personal directories were scanned. Source inventory and current V1 boundaries are already documented in the V2 baseline audit, so this task links that work instead of duplicating a new architecture report.

## Public OSS candidates for the later local retrieval fallback

| Candidate / original source | Verified documented fit | Remaining compatibility work / current decision |
| --- | --- | --- |
| [MiniSearch](https://github.com/lucaong/minisearch) | MIT; JavaScript in-memory full-text search for Node/browser, ranking/prefix/fuzzy options and customizable tokenization | Default space/punctuation tokenization is not sufficient evidence for Chinese finance queries. Verify Chinese segmentation, source/chunk mapping, deterministic expected-hit cases and Node22/TypeScript API against a pinned release before adoption. No install in Phase01 |
| [FlexSearch](https://github.com/nextapps-de/flexsearch) | Apache-2.0; Node/browser full-text search, documented CJK encoder preset and persistence options | Test the smallest CJK setup against the same representative corpus; compare complexity, relevance and source-ID preservation with MiniSearch/existing SQLite capability. No install in Phase01 |
| Existing SQLite full-text capability | SQLite is already in the app's persistence stack | Check the actual Node build's extension/tokenizer availability and short Chinese-query behavior before selecting it; not assumed working merely because SQLite is installed |

Both public repositories and their original documentation were inspected online; no code was downloaded/executed and no claim of exhaustive maintenance/security review is made. License compatibility and public APIs are initial screening facts, not a proven retrieval-quality result. Latest-release/maintenance verification and exact-version selection belong to the adoption gate, avoiding an unsupported dependency choice now.

## Selection rule for subsequent implementation

First benchmark the existing options on a small source-attributed Finance corpus. Choose the smallest compatible component/configuration that passes required retrieval/source tests. Implement only a thin application contract/adapter for node/version/provenance boundaries. Build a new search engine or framework only if checked options have a recorded material incompatibility; document the minimum custom work, costs and tests before writing it. No broad refactor or new infrastructure is justified by Phase01.

## Phase01 live follow-up

The configured official CLI successfully exercised quotas, discovery/search/answer paging, approved source upload, base listing and RAG without a replacement client. Current web docs add required per-document IDs/names beyond the earlier installed contract. Actual RAG returns the provider Abstract for this source; a thin canonical-source resolver is still needed at the grounding seam. This finding favors reusing the CLI/provider with minimal provenance adaptation rather than treating remote summary text as a new home-built knowledge engine. No production resolver/retriever was implemented in Phase01.

## Task005 adoption gate

Registry/package check selected MiniSearch **7.2.0 / MIT**, pinned exactly in package-lock/package.json. It supports Node22/TypeScript and a custom tokenizer; its original repository documentation was checked. Reuse native `Intl.Segmenter('zh')` through a small tokenizer adapter, with MiniSearch doing the actual indexing/ranking. This small, curated in-memory corpus needs neither a vector service nor framework migration. FlexSearch and SQLite were screened alternatives, not executed benchmarks; the selected component passed the required behavior, so further candidates were not installed.

Executed `tests/finance-retrieval.test.ts`: Chinese profit/cash, EPS/weighted ordinary shares, P/E/value-risk and English aliases retrieve expected verified passages; unrelated and partial-coverage queries do not claim sufficient knowledge. Source-declaration tests reject fabricated IDs or incomplete objectives. Pack validation rejects altered text hashes and invalid dependencies. These are representative fixtures for this six-passage corpus, not a universal relevance/semantic benchmark or a production-scale latency claim. Installation audited40 packages with0 reported vulnerabilities; that is not an exhaustive security audit.

Only the domain contract/source bindings/frozen snapshots are project-specific. Existing Zod, model gateway, SQLite transaction/idempotency/evidence policies, table inputs, voice lifecycle and UI shell remain in use. Current runtime source mode is `local_canonical`; remote Zhihu document-summary recall is not presented as verbatim grounding or silently substituted into teaching.

# Become V2 Candidate: Baseline and Platform Audit

Reviewed2026-11-30. This is a planning review, not an implementation or account-capability test.

## Verified baseline

HEAD is4da614e3c08bc45d32858d99679ac63944395c2b. `git diff 4da614e -- app src tests scripts package.json package-lock.json` is empty. Existing uncommitted reference archival files are preserved. A fresh `npm test` passed84/84; output is retained in task003 evidence. No new build, provider call, branch, migration, database backup or account mutation was performed.

| Existing module | What actually exists | V2 extension point |
| --- | --- | --- |
| src/server/learning-app.ts | Program-controlled plan/guide/coach/transfer/separate audit/evaluation; two availableResources arrays are empty | Resolve a node/learning action, retrieve verified sources and freeze the actual context before generation |
| src/server/learning-policy.ts | Runtime-topic generic adult-learning policy; original-output assessment, uncertainty and no fabricated retrieval | Add domain-mode context; do not silently replace it with a financial subject whitelist |
| src/domain/general.ts | Zod tasks/criteria, explicit public DTO, frozen task and assistance/model/rubric metadata | Optional versioned node bindings, resource snapshot IDs and question/exposure metadata |
| src/server/learning-store.ts | Two additive generic tables storing JSON session/operation snapshots; BEGIN IMMEDIATE, idempotency, leases and immutable originals | Transactionally settle node evidence/profile/review updates with existing assessment; avoid an uncoordinated second store |
| Existing evidence/recall | Session-goal evidence and a real24h recall condition; no stable curriculum node IDs | Preserve historical evidence; introduce explicit versioned mappings without retroactive certification |
| Explore/Studio/Growth/Answer/VoiceInput | Concise flow, clear ready feedback/next step, optional structured fields/calculator and explicit voice transcription | Incremental resume/path/source/question entry points; preserve feedback, literal drafts and voice lifecycle |
| src/server/learning-model.ts / model-config.ts | Official OpenAI gateway, strict schemas, zero retries and configured6.2-sol/medium | Reuse gateway; bound any mapping/reranking calls under the same500/day ledger |
| src/server/runtime.ts | Local owner and process-wide SQLite instances; loopback API boundary | Private single-owner alpha; public deployment is a separate authentication/storage readiness gate |

The actual V1 outcome is a technically verified, still-unaccepted private pilot. A working evidence table is not already a node-level learner model, and a scheduled recall is not proof of human retention.

## Source review

The archived technical guide has16 PDF pages. All extracted text was read; pages8 and13 were rendered and visually checked because they contain OAuth/deployment examples. Original PDF and SHA256 remain unchanged. References below use one-based PDF pages.

| Source | Supports | Does not establish |
| --- | --- | --- |
| Technical guide pp7–8 | Search, question discovery/answer summaries, knowledge upload/RAG and quota are documented capabilities | Account permission, quota amount, retrieval quality or per-passage provenance |
| Technical guide pp10–12 | Workbench event credits are described | An app-callable external inference API or replacement for the saved OpenAI gateway |
| Technical guide pp13–15 | AI Works deployment flow and lack of independent DB hosting; database-writing apps need a suitable environment | Safe durable SQLite writes, process identity/authentication or a valid production architecture for this app |
| Installed official Zhihu Skill0.7.5 and HTTP/CLI references | Request fields, knowledge search/upload, discovery pagination and quota groups | A current authenticated successful call or a guarantee that the installed contract is the latest live contract |
| Official developer docs landing page | Reachable through web lookup | The lookup returned no readable body; no additional current contract is inferred |

The guide's sample instruction to put secrets into source and suggestion to replace a DB with JSON are third-party examples, not project instructions. Keep server-side credentials, Git exclusions and transactional SQLite. File format changes cannot replace transaction/idempotency guarantees.

## Contract gaps to resolve in Phase01

1. Question recommendation documents only Title/Url; do not invent answer count, creation date, difficulty or a full question body. Capability matching must work with available fields, or reject insufficient candidates. Public community recommendations are not learner mastery estimates.
2. Answer summaries are service-provided Summary fields, not full answers or authoritative ground truth. Pagination uses IsEnd/NextOffset, including sparse/empty pages. Keep summaries off the pre-answer DTO and off teaching paths that would leak the same task's solution.
3. Installed knowledge-search documentation describes ordered Content strings without guaranteeing a stable source/chunk/page identifier for each string. Phase01 must inspect the actual response and verify attribution against a known source. A successful search alone is insufficient for the proposed traceable-RAG gate.
4. If per-hit provenance is absent, use a verified canonical local corpus to map exact passages to source/locator/version, or use the explicit local retriever. Do not attach a generic source URL to an unrelated returned passage. Remote-RAG traceability remains failed/incomplete until proven.
5. Knowledge upload is a non-idempotent mutation, maximum100MiB in the installed contract; no automatic retry. Select and approve one exact non-sensitive source file and target base before upload. A locally archived technical guide is not financial teaching material or permission to upload it.
6. Search/list/upload share the knowledge group; recommendation/answer summaries share question_discovery. Actual quotas are account-specific. The app's500 OpenAI-call limit is a different ledger and does not promise500 Zhihu calls.
7. Access Secret, browser sign-in and OAuth are distinct. A single-owner alpha does not require collecting OAuth profile/creator/follow data just to retrieve public questions and a designated knowledge base.
8. Deployment needs persistent writable storage AND an appropriate nonlocal access/authentication boundary. Copying this loopback single-owner service to a cloud host is not a completed deployment test.

## Curriculum and evidence corrections

- Profit → EPS → P/E is a useful core chain, but share/per-share units and price interpretation are prerequisites to diagnose or remediate. Do not silently assume them merely to fit three visible lessons.
- Finance-first is a candidate content focus, changing the previously approved generic product scope. Recommended: retain a generic engine and optional general exploration; only verified domain-bound work updates Finance node states. Out-of-pack questions must not fabricate nodes or certifications.
- Eight beta nodes are a proposed scope, not a supplied validated DAG. Propose/review the exact list and market/accounting context before beta expansion; alpha needs the core chain plus honest prerequisite handling.
- A session pass must not promote every topically related node. Require frozen criterion-to-node bindings and node-specific evidence; undetermined/assisted results cannot unlock dependent nodes as Independent.
- Current status and historical achievement differ: retain evidence while needsConsolidation/nextDue/current uncertainty can change. A failed later review must affect scheduling without deleting the earlier result.
- Prefer one authoritative review queue with a compatibility mapping for old session recalls. Avoid creating parallel queues that independently settle the same review.

## Verified primary reference candidates

These were checked for planning the prerequisite audit, not ingested, uploaded, licensed as a full corpus or accepted as the Finance pack. Market-specific definitions and permissions still need content review.

- [Investor.gov P/E glossary](https://www.investor.gov/introduction-investing/investing-basics/glossary/price-earnings-pe-ratio): ties P/E to price and EPS; supports explicitly checking those prerequisites.
- [SEC financial statements guide](https://www.sec.gov/about/reports-publications/beginners-guide-financial-statements): a candidate introductory source for statements and earnings concepts. It does not replace jurisdiction-specific accounting definitions.

## Checks not run

No live Zhihu auth/search/quota/RAG/upload, no actual three-session V2 trial, no24h human recall, no deployment, no Git push and no V2 product code. These are future phase gates, not missing evidence silently marked passed.

## Sequential builder check

One fresh read-only software-engineer check read the candidate spec/roadmap/audit, without credentials, participant databases, external calls or edits. It asked three substantive questions: deletion of derived state, prerequisite evidence thresholds, and the observable scope of question exposure. The executor resolved all three as proposed alpha defaults in the candidate spec and added corresponding roadmap tests. These are reviewable implementation decisions, not claims of owner confirmation.

- Deletion cascades derived records and recomputes qualification/queue from surviving evidence; deleted support cannot leave ghost mastery. History-coverage limits replace hidden deleted-answer/ID retention.
- Guided supports learning access, not certification of prerequisites. Independent/Retained support (or explicit all-tested cold challenge) gates target certification; due/failure paths and historical achievement are separated.
- A title alone is prompt exposure; solutions/coaching are assistance; pre-answer external-link opening is conservatively unknown/assisted. External/manual exposure uses declaration; novelty claims are bounded to retained app history.

Remaining owner questions are the already listed product direction/execution scope and later exact source-upload selection. No second review or new code was requested.

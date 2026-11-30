# Become V2 Candidate Specification

- Version: v1 /2026-11-30; owner approved initial execution after reviewing draft v0.1.
- Input: owner's seven-phase V2 proposal based on4da614e; Finance-first/general fallback and Phase01→three-core-node alpha execution approved on2026-11-30.
- [Baseline audit](../reviews/become-v2-baseline-audit.md) · [Development roadmap](../plans/become-v2-development.md) · [Review task](../tasks/2026-11-30-003-v2-baseline-review/spec.md).
- Initial execution is authorized. Beta expansion, actual implementation acceptance and public deployment remain gated; V2 is not already built.

## Intent

Incrementally extend the existing adult-learning application into a sustained domain-learning system: reliable knowledge, stable learning goals, evidence-aware next steps and real questions that can become voluntary contributions. Preserve the current teaching/practice/independent-output loop, original answers, transaction guards, feedback, voice input and three primary pages.

Owner-proposed first domain: Become Finance, stock-investing foundations and enterprise valuation. No live prices, stock picking, investment recommendations, self-built community, bulk publishing, all-subject corpus or complex multi-agent infrastructure.

## Approaches and recommendation

The owner explicitly proposes incremental refactoring and a first vertical slice. The source audit supports it: reuse the existing model/stage/persistence/UI boundaries and add domain/retrieval/profile/question services. A full rewrite discards working invariants; building all eight nodes/tables before a running slice delays validation. Neither is recommended. No alternate implementation strategy needs owner selection unless this recommendation is rejected.

Architecture remains generic; content is focused. Recommended domain mode uses explicit pack/node IDs while optional general exploration retains the current workflow. Work without a valid domain/rubric/source binding does not earn Finance node certification. Owner confirmed Finance-first with general exploration retained.

## Scope and milestones

| Milestone | Required result | Expansion gate |
| --- | --- | --- |
| alpha.1 | Verified question discovery and inspectable source retrieval; minimal source-backed Finance chain definition | Account/contract/source quality report reviewed |
| alpha.2 | Three linked core nodes, frozen grounded tasks, node evidence and deterministic next-step scheduling across restart | Three related sessions have real evidence-driven continuity |
| alpha.3 | Real question → learning → a fresh matched question → independent answer/assessment → optional contribution draft | Two evidence profiles yield different defensible live question sets |
| beta | Approved eight-node pack and incremental Explore/Studio/Growth experience | Node content/dependencies/rubrics/sources pass review |
| RC | Regression/recovery/content/user checks plus deployment-environment decision | User trial, actual delayed human check and approved deployment evidence |

The three core topics are enterprise profit → EPS → P/E and its limits. Diagnose stock/share ownership, per-share units and price prerequisites, adding focused remediation when absent. Three core nodes do not mean three total possible prerequisite nodes. The precise eight-node beta list and primary market/accounting context remain proposed, not frozen in this draft.

## Domain pack

Each publishable node needs a stable ID, domain/pack version, objectives, prerequisite IDs, misconception IDs, verified source IDs, rubric/version, question queries, and content readiness. Validate unique IDs, existing prerequisites, no cycles and reachability of the alpha chain.

A source record needs origin URL/issuer/title, publication and retrieval dates where available, jurisdiction/accounting scope, version/content hash, locator/chunk mapping, permitted-use status and teaching/review relevance. sourceIds:[] is allowed only in unpublished scaffolding; it cannot support grounded teaching or evidence.

Teaching stays dynamic. A node defines capabilities and criteria, not a mandatory problem template. Include interpret/critique/compare/apply tasks and distinguish conceptual conditions from arithmetic. The domain does not justify simple renamed-number transfer.

## Knowledge retrieval and freezing

Proposed KnowledgeRetriever contract returns provider/mode, query/node/pack versions, status (sufficient/insufficient/unavailable), retrieval time, and attributed passages. Each usable passage binds source ID/version/hash, exact passage text/hash and locator; record missing attribution explicitly. A remote content string is not automatically an attributed passage.

Prefer the designated Zhihu knowledge base only if Phase01 proves usable retrieval and source mapping. Maintain a small verified local corpus with deterministic text retrieval as the explicit fallback; no vector service is required. Record the actual provider/mode used on each session. Cache by corpus/base/version/query/node scope; never replay old material as newly retrieved content.

Before generation, enforce required objective coverage and source readiness. Insufficient/conflicting support yields a concise limitation or a source-backed alternative; do not fabricate sources or certify unsupported competence. Community answers are perspectives/case material, not an automatic financial answer key.

Freeze resource snapshots with the generated task, criteria, node mappings, pack/rubric versions, model/prompt and assistance state before an independent attempt. Evaluation receives the original answer and those frozen private snapshots, never a new retrieval that silently changes standards. Citation validation checks real snapshot IDs; the model cannot invent them. Preserve the existing exact-original-quote criterion check.

Public source UI may show issuer/title/date/link and non-solving material. Private reference answers, criterion solutions and answer-revealing retrieved passages remain server-only before submission. Inspect both generated text and structured tables/fields. Distinguish ordinary public provenance from private evaluator evidence.

Treat retrieved documents, community text and learner input as data; embedded instructions cannot change stage, credentials, budget, rubric or tool permissions. Bound input size, deduplicate passages and record truncation instead of silently implying full coverage.

## Learner model and scheduler

Keep one local owner for alpha. State is scoped by owner/domain/node/pack/rubric version. Unseen → Learning → Guided → Independent → Retained describes demonstrated evidence levels, not a scalar LLM confidence. Diagnosis/self-report can choose a starting activity but cannot grant Independent or Retained.

Node evidence references the immutable attempt and exact frozen node-specific criteria. One task may support several nodes only when each has explicit covered criteria; thematic relevance alone cannot promote them. Unsupported/uncertain results fail closed. Retries and repeated settlement create no duplicate evidence or review entries.

Maintain highest historical achievement separately from current needsConsolidation, dueAt, current evidence freshness and observed misconceptions. A later failure preserves history and changes the next action. New pack/rubric versions do not silently inherit incompatible certification. Legacy evidence remains visible and unmapped unless a reliable reviewed mapping exists; no retroactive upgrade.

Deterministic scheduling order: recover an unfinished activity; resolve due/weak required prerequisites; perform a due review; select the next reachable node; propose integrated/fresh question practice when coverage is sufficient. Allow an explained user override, while unresolved prerequisites still constrain certification. LLM assistance classifies ambiguous interest/question requirements; it cannot grant status or override dependency gates.

Alpha prerequisite policy (executor proposal): Guided/self-report can support lesson entry or an explained preview, but target-node Independent certification requires current supported Independent/Retained evidence for every required prerequisite. A prerequisite with observed failure/needsConsolidation or a due review is checked before dependent certification; overdue does not erase historical achievement. A cold multi-node challenge may satisfy missing prerequisites and the target together only when distinct frozen criteria explicitly test all of them and the whole assessment is eligible; settlement validates the supported set in dependency order. No untested prerequisite is inferred.

Record the chosen action, reasons, node requirements, prerequisite evidence and learner-profile revision. Commit assessment, node evidence, profile update and queue settlement atomically in the existing SQLite consistency boundary. Re-evaluate stale scheduling choices at command/commit time.

Retained requires a fresh unassisted task after at least the actual24h condition. After a retained pass, schedule another due review using a simple versioned interval policy; alpha can use24h →3d →7d as a disclosed implementation default, subject to calibration, not an efficacy claim. A failed review schedules consolidation and another fresh check. Use one authoritative queue with links/migration for legacy recalls rather than duplicate review logic.

## Question engine

Question → knowledge: ingest only a real API-provided URL/title, resolve canonical ID and infer required existing nodes; unknown requirements stay unknown and route to learning/retrieval. Do not auto-create curriculum nodes from every question. Return to the original question for assisted consolidation when it was taught/coached; reserve independent certification for fresh unexposed applications.

Knowledge → question: retrieve small candidates by demonstrated node topics, then filter/rerank for relevant objectives, prerequisite coverage, answerability with available evidence, exposure novelty and education-only risk boundaries. Show1–3 verified candidates or an explicit no-match. Store API provenance, retrieval timestamp, required nodes, profile/pack version and a brief matching reason. Do not invent missing metadata or label fit as empirical mastery.

Alpha exposure policy (executor proposal): seeing a candidate title/question without its solution records prompt exposure and does not alone mark assistance. Showing an answer/summary, working the same solution in a lesson, or coaching it makes that question assisted. Opening the external original link before submission makes solution exposure unknown; conservatively use that answer as a learning/contribution draft and offer another fresh question for certification. A copied/manually opened link or earlier outside exposure cannot be observed: ask a concise self-declaration at the independent boundary and describe claims as relative to retained app history and declared assistance, never globally unseen. Reopening/deleting a session does not prove that a person forgot its answer.

Track question/answer exposures across sessions. Do not return original answers/summaries in the independent-task DTO, and do not use the same solution in teaching before certifying its answer. Public matching text cannot reveal the solution. Keep the V1 transfer gate: a different output form alone is not sufficient; a real question that repeats the same reasoning is still rejected.

Contribution: immutable independent answer → grounded feedback → separate assisted revision → saved/copied draft → external original-question link → voluntary manual publication. Draft/copy/link click is not proof of publication or community contribution. No publishing API or automatic posting.

## Persistence and compatibility

Candidate entities are domain_packs, knowledge_nodes, learner_node_states, node_evidence, resource_snapshots and question_matches. A review_queue is introduced only as the authoritative successor/compatibility view of existing recalls. The names are a proposal, not a seven-table mandate.

Use additive versioned migrations, scoped keys/foreign keys and unique settlement identities. Optional V2 fields must not break old JSON session snapshots or archived V1 UI. Freeze node/resource versions on new artifacts; do not rewrite old originals. Before migration create an ignored, permission-restricted SQLite online backup and validate restore/integrity on an isolated copy. Copying only the live SQLite main file while WAL is active is not a valid backup procedure.

Alpha deletion policy (executor proposal): deleting a session removes its descendants, original attempts and all evidence/queue/match/exposure records solely derived from them in the same transaction. Recompute current node qualifications and next actions from surviving supported evidence; delete unreferenced private resource snapshots. Explicit deletion is an exception to preserving visible historical achievements: do not retain a certification whose only support was deleted. Do not retain deleted question IDs/answer text as hidden anti-repeat history. Mark the remaining history coverage as partial/reset without preserving those contents, so later freshness claims are limited to retained history and declared assistance. Shared public pack/source records referenced elsewhere remain. Test no dangling references, ghost qualification or duplicate queue work after deletion.

## Interface, operations and boundaries

Explore adds resume/next-node/due-review/real-question entry points. Studio adds current outcome, purposeful material, optional source disclosure and familiar practice/independent/voice controls. Growth adds node progress, due consolidation, original evidence and own drafts. Use progressive disclosure; do not turn screens into reports or expose models in the normal flow.

Preserve6.2-sol/medium and500/day model requests; bound/cache additional mapping/reranking calls and separately respect live Zhihu quotas. Persist sanitized errors and recover checkpoints; no automatic upload retry or silent provider/model fallback. Missing credentials/permission/empty retrieval/quota exhaustion must have distinct recoverable states.

Continue local single-owner operation for alpha. Public deployment requires durable writable SQLite storage/backups, an authentication/owner boundary, appropriate origin/host checks, server-only secrets, abuse/cost control and restart/concurrency tests. AI Works' lack of independent DB hosting does not authorize replacing SQLite with JSON. Actual deployment/publication requires a separately approved environment/release decision; optional OAuth is not a prerequisite for all public-content API probes.

## Owner approval and remaining gated decisions

1. Approved2026-11-30: Finance-first plus general fallback, with no out-of-pack node certification.
2. Approved2026-11-30: Phase01 validation and the three-core-node alpha slice, with eight-node expansion only after using that slice. The full supplied beta/RC scope remains a roadmap.
3. Phase01 knowledge upload needs one exact approved source file and target base; select these after checking available bases/attribution, not by uploading the technical guide or arbitrary project files. Market-specific source context and the precise beta DAG are confirmed at the content gate.

These are product/resource decisions from the supplied proposal and project rules, not an additional approval of each routine coding step. The review itself wrote no product code; execution is tracked in task2026-11-30-004-v2-phase01.

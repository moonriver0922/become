# Become V2 Candidate Development Roadmap

Version v1 /2026-11-30; initial scope approved by the owner. Based on the owner's proposal and [candidate specification](../specs/become-v2-candidate.md), with [baseline findings](../reviews/become-v2-baseline-audit.md). Phase01 and the three-core-node alpha slice are authorized; execution starts under task2026-11-30-004-v2-phase01. Later beta/RC expansion remains gated.

## Execution discipline

Incremental refactoring, one implementer, existing stack and task spec/plan/log/evidence. Do not change API key/model/500-day limit, overwrite participant records, auto-publish or push unrelated work. Each phase gets its own authorized task or clearly versioned run. Mark live/fixture/synthetic/manual/delayed checks separately. Real provider failures remain failed checks; no metric counts a model's self-certification as product acceptance.

Owner confirmed scope; first make a clean V2 baseline without absorbing unrelated changes: review and checkpoint the already authorized reference archival/planning files in a focused local commit; create a V2 branch from the actual reviewed HEAD and record its relation to4da614e. No force/stash/drop of pending work. Perform an online SQLite backup into an ignored0600 local directory and prove integrity/restore on a separate path before migrations. A Git branch does not back up .data.

## Phase01 — Engineering baseline and capability validation

| Task | Concrete work | Result/check |
| --- | --- | --- |
|1.1 | Review routes/domain/store/model/UI and V1 invariants; rerun necessary baseline checks | Module map and actual results, preserving task007 acceptance status |
|1.2 | Create authorized V2 branch; safe SQLite backup/restore rehearsal | Baseline SHA, ignored backup metadata and integrity result; no real originals in evidence |
|1.3 | Inspect official CLI status and configure Access Secret through protected local credential handling with owner help if missing | Distinguish local configured state from actual verified auth; no key in chat/source/client |
|1.4 | Minimum bounded topic discovery/search/answer-summary probes | At least one real canonical question URL, exact response fields, sparse/end/offset behavior and a sanitized fixture |
|1.5 | List only needed bases/items; choose one exact authorized source/base; upload only if needed; retrieve known passages | Actual provenance fields, upload/processing outcome and a source-checked passage |
|1.6 | Read quota and classify documented errors; use fixtures for destructive/expensive error paths | Separate model/Zhihu budgets and actual permission/empty/rate-limit/parse-failure recovery |

Use a small explicit probe budget selected against the live quota; stop on missing authentication/permission/zero quota rather than loop. No default personal content/follow/creator reads. Existing content can be used if ownership/access/provenance are verified; a new upload is not mandatory merely to fill a checklist.

Gate: authenticated retrieval of a real question plus a passage verifiably attributable to a designated knowledge source. A search success with opaque strings fails the attribution subgate. If remote RAG is unavailable, record Phase01 as conditional with that subgate unmet; an explicitly labeled, source-verified local fallback can permit the alpha learning work. It does not claim remote RAG passed.

## Phase02 — Domain pack and content readiness

| Task | Concrete work | Result/check |
| --- | --- | --- |
|2.1 | Propose exact stable IDs/DAG/market context; build profit→EPS→P/E core with price/share prerequisites diagnosed or remediated | No cycles/missing IDs; novice and knowledgeable-entry paths |
|2.2 | Define pack/node/rubric/source version contracts in the existing domain organization | Zod validation, stable IDs and publish readiness; empty sources block publication |
|2.3 | Curate primary education/filing sources, verify locators/version/usage permission and misconceptions | Reviewed sources for every enabled objective; no unlicensed corpus dump or manufactured citations |
|2.4 | Define applied assessment criteria and at least one meaningfully different transfer per core capability | Equivalent methods accepted; wrong reasoning/insufficient evidence fail; no numerical reskin |

Gate: one complete content chain with source-backed objectives, prerequisites, misconceptions and criteria. Initial course content is a reviewed pack, while scenarios/teaching remain dynamic. The eight-node beta list is approved at this stage's expansion gate; alpha does not wait for all beta content.

## Phase03 — Retrieval and source-bound generation

| Task | Concrete work | Result/check |
| --- | --- | --- |
|3.1 | Add KnowledgeRetriever/status/attributed-passage contracts and fixture boundary | sufficient/insufficient/unavailable distinct; malformed/unknown source IDs rejected |
|3.2 | Implement Zhihu adapter only against validated fields; local curated text retriever for fallback | No guessed source metadata; selected-base scope and mode recorded |
|3.3 | Link node objectives to queries/passages; add version-scoped bounded caching | Source change invalidates affected retrieval; outage never masquerades as fresh remote success |
|3.4 | Wire both availableResources generation paths and the separate evaluation envelope | Actual retrieved context reaches guide/transfer; evaluation sees frozen resources rather than new search |
|3.5 | Freeze snapshots/criterion-node bindings and validate citations/public DTO | No reference/solution leakage through tables, sources or provenance snippets |
|3.6 | Run representative positive/negative source queries, contamination and source-change cases | Expected source/locator supports each claim; missing evidence produces honest insufficiency |

Gate: inspect an actual generated lesson/task against its frozen passage and locator. Change/remove the live corpus afterwards and prove the submitted original is evaluated against its own snapshot. Simulated remote behavior is test coverage, not live success. No-source/counterexample/prompt-injection cases must not create unsupported node evidence.

## Phase04 — Node learner model and deterministic orchestration

| Task | Concrete work | Result/check |
| --- | --- | --- |
|4.1 | Add versioned migrations and node/profile/evidence/resource persistence in the existing consistency boundary | V1 opens unchanged; migrate twice safely; restore backup; injected failures roll back all derived updates |
|4.2 | Bind supported criteria to explicit nodes, derive historical level/current consolidation separately | Assisted/undetermined/self-report cannot unlock; related nodes without tested criteria stay unchanged |
|4.3 | Implement deterministic action selection with stored reasons/profile revision and optional bounded LLM classification | Prerequisite gaps, due review, continuation and evidence differences produce defensible actions |
|4.4 | Reconcile legacy recalls with one authoritative queue; use a versioned simple interval policy | No duplicate recalls or settlements; actual24h eligibility preserved; failure retains history and triggers consolidation |
|4.5 | Run three linked sessions, then restart between sessions | Previous actual performance changes the next node/remediation; original attempts/evidence remain immutable |

Gate: two synthetic QA learner profiles with different independently evaluated work produce different paths. Replay/retry/cancel/stale-tab cases are safe. Add deletion/recompute/partial-history cases: no ghost qualification, dangling source/attempt reference or resurrected review after removing its only supporting session. Verify Guided lesson entry differs from prerequisite-gated independent certification, including cold multi-node and due-prerequisite cases. Human learning claims still need actual use; simulated clock success never grants a real human-retention claim.

## Phase05 — Bidirectional real-question matching and contribution

| Task | Concrete work | Result/check |
| --- | --- | --- |
|5.1 | Real question→known node requirements with explicit unknown/unsupported states | No fabricated nodes or inferred mastery; preserve original canonical URL |
|5.2 | Demonstrated node state→bounded real candidates→filter/rerank |1–3 suitable questions or no-match; source/time/profile/pack/matching reason retained |
|5.3 | Track cross-session question/solution exposures and freeze independent question tasks | Previously taught/solved question is assisted consolidation, not fresh certification |
|5.4 | Add original→feedback→separate revision/draft→manual original-question link | No original overwrite, automatic posting, answer reveal before attempt or false publication count |
|5.5 | Test live matching for two genuinely different evidence states | Both sets contain actual reachable API-derived URLs and defensible fit; deterministic fixture tests remain separate |

Gate: two live profile-specific match sets and one fresh independent answer use the same source/evidence rules. No-match, inaccessible/empty material, too-advanced prerequisites and answer-summary contamination have recoverable outcomes. Title-only exposure, external-link opening, declared external help and partial/deleted exposure history follow the candidate alpha policy; do not claim absolute novelty.

## Phase06 — Incremental product integration

Explore: continue/next node/due review/real question entry. Studio: stable goal/context, optional real provenance, dynamic teaching and familiar strong feedback/next-step/structured/voice controls. Growth: node history and current consolidation, due work, originals and own drafts. No full frontend replacement, unsolicited technical status prose or model branding.

Gate: operated browser novice→practice→ready→next action→independent→result; immediate focused refresh; interrupted calls; changed task during voice permission/transcription; no source-answer leak; reopening recovers the correct node/activity. UI polish is not the primary V2 milestone.

## Phase07 — End-to-end, acceptance and deployment readiness

Run all existing and new necessary tests/type/build/private-artifact checks, migration/rollback/restart/failure/quota regressions, grounded-content review and owner end-to-end trial. Include at least one actual later unassisted human recall after24h; keep it pending until that time/user attempt actually occurs.

Choose the deployment environment after validating persistence, server-side secrets, single-owner authentication/origin boundaries and API budgets. Local operation remains the alpha default. A hosted durable filesystem alone does not fix loopback-only APIs or missing public-user isolation. Public deployment/publication remains separately authorized. Record preview/release/restart behavior without claiming an unavailable DB service exists.

Gate: engineer checks + source/curriculum checks + owner product acceptance, with actual deployment evidence only for an approved environment. No promised schedule until Phase01 and the first slice give useful evidence.

## Vertical slice order within the phases

Validate real APIs → publish the minimal source-backed core chain → one grounded lesson/frozen task → one atomic node-state update → deterministic next node/remediation → repeat for three sessions/restart → retrieve a fresh real question → independent original/evaluation → due review and voluntary draft. Thin Explore/Studio/Growth integration happens as each step becomes useful; avoid building every service/table before trying a lesson.

## Core acceptance matrix

| Area | Observable result | Evidence type |
| --- | --- | --- |
| Baseline/compatibility | Existing84 cases plus relevant new regressions pass; old records still open | Actual commands and isolated DB restore/migration |
| Grounding | Exact retrieved source/locator/version supports the lesson and frozen evaluation | Live known-source retrieval + passage inspection; negative fixtures |
| Learning continuity | Three related sessions/restart use prior work to choose next action | Actual QA interaction and persisted action reasons |
| Evidence | No assisted/uncertain/unmapped upgrade; atomic/idempotent per-node settlement | Regression and failure-injection tests |
| Question loop | Two different evidence profiles get suitable live candidate sets; fresh independent answer and own draft | Real API/browser inspection, separate from fixture sets |
| Experience | Clear advancement/feedback, source disclosure, literal drafts and voice remain usable | Owner/browser trial; hardware mic distinguished |
| Retention | Fresh unassisted attempt actually after24h | Human dated attempt, not mocked time |
| Release | Persistence/secrets/access and restart verified on the approved environment | Actual environment evidence; otherwise not run |

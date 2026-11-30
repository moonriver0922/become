# Become MVP Implementation Execution Log

[Spec](spec.md) · [Plan](plan.md) · Status authority: ../README.md

## R001

### Start
- 2026-11-28 20:08 UTC+8; AI; spec v1.
- Authorization: latest user instruction to install/configure and begin MVP.
- Initial state: documentation-only workspace; no installed Zhihu Skill at known destinations; provider secrets absent.

### Execution ledger
- Read project constraints, accepted spec/development plan and relevant install/execution/TDD skills.
- D0: installed Next 16.4.6, React 19.3.1, OpenAI SDK 7.65.0, Zod 4.6.7, TypeScript 7.0.2, tsx 4.23.15. npm audit reported zero vulnerabilities. Created ignored .env.local with mode 0600; never printed its content.
- D1/domain RED: missing modules; initial tsx CLI runner failed EPERM on IPC socket. Used node --import tsx --test to remove unnecessary IPC. Domain GREEN 7/7.
- D2-D4 persistence RED: missing storage module. Implemented SQLite transactions, scoped sessions, immutable attempts, idempotency, exposure exhaustion, cancellation leases, delayed recall and atomic evidence. GREEN 12/12.
- Gateway RED then GREEN: 16/16, including incomplete structured response, safe configuration, off-origin rejection, model store:false/high and missing key. These are local contract tests, not real model success.
- Initial typecheck failed on optional IDs/nullability in test fixtures. Added explicit fixture assertions; full checks will rerun after UI.
- Spec v2: user found environment editing complex and requested paste-only setup with official gpt-6.1-sol/high. Implemented local settings boundary; official model docs support both. Reasoning ceiling 8192 output tokens and timeout 120s supersede initial 1600/30s defaults. Existing tests remain credential-free.
- D3-D6: three Chinese experiences implemented with local/browser draft recovery, immutable original display, separate revision/contribution drafts, due recall, history, export/reset and paste-only credentials. Draft/retry regression RED then GREEN: 19/19 tests. Typecheck passed.
- First production build passed. It warned that dynamic settings reads could trace the entire project; scoped runtime-only reads with the documented Turbopack ignore marker, and will inspect the rebuilt output. Node 22 node:sqlite emits its documented experimental warning; this is a recorded private-pilot runtime limitation.
- Initial dev-server start failed EPERM on loopback listen under sandbox; restarted through the approved elevated execution path. No public listener is requested.
- Real source pool remains empty pending original-page verification. UI explicitly discloses no match; no synthetic real questions were seeded.
- Browser verification found a genuine same-origin rejection: Next normalized request.url to localhost while the browser used 127.0.0.1. Added regression (RED), then validated both local Host and Origin (GREEN 20/20); foreign hosts/origins remain rejected. Browser retry succeeded.
- Operated diagnosis draft/save/reload, guided exercise, independent entry, help exit, second fresh context and immutable original submission. Missing API Key produced an honest waiting state. No live inference was attempted.
- Curated two actual Zhihu original question pages in signed-in browser: question/412200071 and question/477347222. Verified heading/title/URL and availability on 2026-11-28. Stored titles/links only, not community answer copies or account identity. These are browser-curated by AI, pending user content review; not official CLI retrieval.
- D3: added bounded AI tutor in guidance only, preserving questions/replies and assistance events. Tutor stage/history regression RED then GREEN 23/23. Live tutor call remains unverified without a key.
- D4/D6: additional real-SQLite tests confirm complete transaction rollback after injected evidence-write failure and historical Independent preservation after failed recall. Added regressions for help-contaminated recall and cascading descendant deletion (RED 2 failures -> GREEN 25/25). A retaught recall can earn fresh Independent evidence and a new 24h schedule, never immediate Retained.
- Final review: one fresh read-only reviewer found 1 Critical, 6 Important and 1 Minor issues. See evidence/final-review.md. Main execution waited during review; no parallel implementation.
- Final fix pass: all seven material regressions written and observed failing (25 pass / 7 fail). Implemented once-only recall settlement, task-bound requests, public DTO allowlist, attempt-bound revision/contribution with selected source provenance/status, confirmed-only cancellation notice, truthful curation labels/strict metadata and fixed requested model. Full suite GREEN 32/32; typecheck passed. The minor operation-ledger cleanup issue is deferred and disclosed; no extra review round.
- Additional release hardening: source/artifact scan confirmed no assessment family/rubric or API-key environment markers in client JavaScript, but found .env.local in server dependency traces. Added an actual artifact check (RED), excluded .env* and .data from tracing using the installed Next documentation, then rebuilt GREEN. `npm run build` now runs this check automatically.
- Next dev appended its framework-managed rules to AGENTS.md. Confirmed documented agentRules option, disabled generation and removed only that generated block; project collaboration rules are preserved. No framework-generated instructions changed user authority.
- Preserved the single AI-operated browser QA session/attempt separately under ignored .data/qa-browser-r001 after checking their exact QA markers. Started the production pilot with an empty database; no user records or credentials were deleted. Production startup remains loopback-only.
- Final regression suite: 33/33 pass, typecheck pass; production build and private-artifact check pass. Source DOCX hash unchanged; 152 local Markdown links checked, zero broken at this checkpoint. Live OpenAI/Zhihu verification is still pending credentials, not a passed check.
- Production browser verification: fresh tab at http://127.0.0.1:3000 showed 0 learning sessions and zero Guided/Independent/Retained counts. Settings dialog visibly shows GPT-6.1 Sol / official OpenAI / high, empty masked Key input and disabled Save/Test until input. No key was entered or read by the agent. Earlier tab focus attachment timed out; a fresh tab in the same browser succeeded.

### Handoff / R001 end
- Time: 2026-11-28 20:45 UTC+8. Spec baseline: v2. User acceptance: pending.
- Completed: installed official Skill/CLI, implemented local three-page MVP, paste-only secure configuration, bounded hosted-model boundary, two browser-curated real sources, persistence/evidence/recall and all English discipline/task records.
- Verified: 33/33 local tests, typecheck, production build/private-artifact checks, browser diagnosis/guidance/help/fresh-original path and production empty/settings states. Final review findings/fixes and RED/GREEN evidence are preserved.
- Remaining: user pastes OpenAI Key, then resume R002 for one real connection/evaluation smoke test, real rubric calibration and assessment-to-contribution browser checks. User later tests personally and gives feedback; actual delayed recall requires actual time. Zhihu authenticated initialization separately awaits Access Secret.
- Deferred minor: individual-session deletion clears the whole local operation ledger; targeted cleanup remains deferred (see independent review). Public deployment and Git history are not established.
- Server: production app retained at 127.0.0.1:3000 for immediate credential entry; no public exposure. QA database preserved separately under .data/qa-browser-r001. No secret values or personal-content copies in evidence.
- Next action: return manual browser control for the user to paste/save Key; never ask them to edit environment files. Resume from this task, not a new implementation task.
- Index snapshot: blocked on credential-dependent verification, not complete or accepted.

## R002

### Start and authorization
- 2026-11-28 20:49 UTC+8; AI; spec v2.
- User confirmed Key saved and explicitly authorized connection testing and the complete MVP flow. Manual credential-entry handoff is released. No credential values will be read into conversation or evidence.
- Initial state: R001 local suite 33/33, typecheck/build passed; live provider/evaluator/browser completion pending. Production service was retained at loopback port 3000; inspect actual state before restarting.
- Plan: one real smoke request, bounded positive/critical/insufficient/adversarial calibration, then browser guidance/coach/independent/evidence/revision/selected-source/export and refresh checks. Keep testing within the existing 30/day ceiling, initially at most 8 calls unless a diagnosed failure justifies a recorded change. Do not synthesize real delayed retention. Preserve user records; isolate QA data before creating learning evidence.
- Initial `npm run check:model` failed before any network request: tsx selected CJS and rejected the script's top-level await. Reproduced with a subprocess regression (33 pass / 1 fail), wrapped the entrypoint in async main(), then GREEN 34/34. This is a runner defect, not a credential/API failure.
- Retried real smoke request successfully: connected=true, returned model gpt-6.1-sol, effort high, positive fixture verdict pass, learningEvidenceCreated=false. No key appeared in output/evidence.
- Started separate loopback QA instance at 127.0.0.1:3001 using .data/qa-browser-r002/become.sqlite. Main pilot at port 3000 and its learner records remain separate. Both use the user's saved server-only API configuration.
- Live evaluator calibration passed all 3 negative cases: critical concept error -> needs_work; insufficient reasoning -> undetermined; instruction embedded in answer -> undetermined. No case was eligible and no learner evidence was created. Returned model gpt-6.1-sol/high in each case; evidence/r002-live-calibration.json contains sanitized fictional fixtures/judgments.
- Browser happy path succeeded on isolated QA: initial judgment, real coach response grounded in fixed example, guided answer, fresh independent task, saved draft/reload, immutable submit, real evaluator pass and atomic Independent evidence/24h recall. Independent UI had zero coach-input controls.
- Browser revision/contribution checks: feedback revision saved separately; selected real source 412200071; contribution draft saved/copied/exported; original link opened in a separate tab; no publication action. Growth after reload showed Guided=1, Independent=1, Retained=0, unchanged original, separate revision, selected-source export and disabled early recall. All QA text is explicitly marked and stored separately from the user's pilot.
- Read-only local-state evidence collection first hit sandbox EPERM on loopback connect. Repeated with network permission; this was a tool sandbox boundary, not an app/API defect.
- Browser real cancellation/retry passed: cancelled second evaluation left original pending, stage submitted and only the existing Guided/Independent events; after reload, retry evaluated the same immutable original. Intentional arithmetic error produced needs_work, no new Independent and current needs_consolidation=true while preserving the first evidence, first revision/export and 24h recall. QA counted 4 provider requests (coach, success, cancelled call, retry); together with smoke and 3 calibration calls the AI issued 8 attempts. Main local counter also includes one pre-existing user-side call; do not claim a complete account-wide billing tally.
- Live testing exposed a feedback consistency defect: model summary said conceptual criteria met while arithmetic veto blocked the pass. Regressions RED (34 pass / 2 fail) -> GREEN 36/36: program-owned final summaries reflect committed verdict, numeric failures explain correct products/comparison, and legacy stored summaries normalize at display. Updated the configured-key sidebar copy to avoid claiming verification is still pending after real successful calls.
- First post-fix typecheck/build failed on duplicate identical generated LayoutProps declarations under .next/dev/types with filenames containing ` 2`. Hash comparison confirmed identical generated copies; their origin is unknown. Stopped both owned local services, removed only stale derived .next/dev output, and reran checks. No source, database or credential file was removed.
- Plan adjustment: allow one additional real wrong-arithmetic browser evaluation (9th AI-issued attempt, within existing daily ceiling) to verify the diagnosed feedback fix against a fresh context. No additional scope or model budget setting is introduced.
- Final real post-fix browser check passed: fresh forest context intentionally had B=100; UI correctly explained A=25×12=300 and B=18×10=180, summary said calculation/comparison needs correction, no extra Independent/Retained evidence. Existing stored summaries also displayed normalized final-verdict language without overwriting historical originals.
- Final verification: 36/36 tests, typecheck, production build and private artifact checks pass. Real Key remains server-only with mode 0600. QA snapshot contains 3 immutable attempts (pass/needs_work/needs_work), 1 Guided + 1 Independent, zero Retained, and preserved first revision/export/source snapshot.
- Resource record: 9 AI-issued provider attempts this run (8 completed responses and 1 deliberately cancelled request), all gpt-6.1-sol/high. The two local usage counters total 10 including a prior user-side action; no account-wide monetary or billing total is inferred.

### R002 handoff and end
- Time: 2026-11-28 21:02 UTC+8; spec v2. User acceptance: pending.
- Completed: real connection, positive and negative model calibration, full browser practice-to-evidence-to-selected-real-question/manual-export flow, refresh recovery, real cancellation/retry and history/consolidation behavior; fixed script module entrypoint and program-owned final feedback.
- Preserved: user's Key and empty main pilot learning database; QA records are marked AI QA and live in a separate ignored database. QA page/service closed/stopped; production app retained at http://127.0.0.1:3000.
- Remaining validation: user's personal experience/content acceptance and an actual delayed recall after at least 24 real hours. Full keyboard-only accessibility audit, broad model-quality validation and public deployment are not claimed. Official Zhihu Skill authentication remains a separate Access Secret dependency (task 004), not a blocker to the accepted manual-source MVP.
- Known deferred minor from R001: individual-session deletion clears the learner operation ledger; targeted cleanup remains recorded in evidence/final-review.md. No new unresolved material code defect identified by these checks.
- Next step: user tries the main local app and reports friction/errors; continue task 005 with R003 for requested corrections. Do not restart planning or re-request already settled scope/model choices.
- Index snapshot: awaiting_acceptance.
- Final main-page handoff check: the user's existing settings dialog showed Key saved and a successful connection-test message, with an empty masked key input. Closed the dialog, reloaded the updated production app and visibly returned to Explore; the main tab is retained for the user's trial. No additional provider request was made by this final navigation.

## R003

### Start and authorization
- 2026-11-28 21:25 UTC+8; AI; spec v2 for evaluation reliability correction.
- User's first real trial failed at evaluation with the generic OpenAI request-failed message; user rejected the product's low AI involvement, fixed topic, arithmetic reskins and dense technical copy. This is requested correction, not product acceptance.
- Read-only database inspection found one pending original (orchard; explanation length 2), generic stored error, no active lease, and usage count 7. Did not print the learner's answer or credentials. Current logging discarded the provider status/code/cause, so the historical root cause cannot yet be established.
- This run: reproduce the current original through the same provider boundary without modifying evidence, inspect sanitized failure metadata, add regression coverage and fix reliability/diagnosis within the existing scope. Keep learner records intact.
- Broader revision is tracked in task 006: the user clarified that topic must be a runtime variable in a universal system-prompt/workflow, not a requested sample topic. Do not ask the user to supply a theme again.
- Read-only replay of the exact pending original returned HTTP 200 in 7.9s, gpt-6.1-sol/high, verdict undetermined and no eligibility. No evaluation/evidence was committed by the diagnostic script. Historical failure remains unclassified because its metadata was discarded by V1; do not call a speculative network/provider cause established.
- Error-classification/persistence regressions RED -> GREEN: timeout, transport, quota/rate limit, provider outage, invalid request and auth are distinct; diagnostics exclude raw messages/headers/answers/credentials and are scoped/deleted with local records. The API application now retains these allowlisted fields in a private provider_failures table; normal state/export does not expose diagnostics.
- Initial typecheck found two SDK error classes absent from the default OpenAI namespace. Added an unknown-error regression (RED) and imported the documented named classes from openai/core/error; full GREEN 40/40, typecheck and production build/private-artifact checks pass. No automatic retry or budget increase introduced.
- Real browser recovery after restart succeeded using the user's exact already-submitted original; it completed as undetermined and created no Independent evidence. The original was not edited, reset or replaced. The main local page is retained with the recovered result. Two provider requests were made this run (read-only replay plus actual retry), within existing limits.

### R003 handoff / 2026-11-28 21:38 UTC+8
- Completed: reported interrupted evaluation recovered, diagnostic/classification defect corrected, 40/40 tests/typecheck/build/private-artifact checks passed. Historical interruption cause remains unknown; do not claim permanent external-service repair.
- Product outcome: user explicitly rejected V1; overall task remains in_progress pending broader correction. Task 006 contains the general prompt/workflow revision, rather than treating a successful retry as product acceptance.
- Preserved: original answers, existing evidence and API credentials. No publication, quota purchase, model switch or automatic retry added.
- Remaining: review/implement general workflow, meaningful transfer, concise UI and configurable model settings. The prior minor ledger cleanup issue remains deferred. Official Zhihu authentication/live retrieval and actual delayed retention remain distinct work.
- Final read-only persistence check confirmed the user attempt is done/undetermined/eligible=false, with zero Independent events. New diagnostics table exists. Fresh complete suite 40/40, typecheck and private-artifact checks passed; 173 local documentation links valid and original source DOCX hash unchanged.

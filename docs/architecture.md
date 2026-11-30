# Engineering and Architecture

Node22.23.2, Next16.4.6, React19.3.1, TypeScript7.0.2, Zod4.6.7, OpenAI SDK7.65.0; exact lockfile retained. Local single process, persistent SQLite via experimental node:sqlite. No self-hosted model, GPU or public deployment. Local Git was initialized for the owner-authorized private source synchronization on2026-11-30; see [repository boundaries](repository.md) and its task record.

## Active path

API state/action routes enforce loopback/same-origin and call learning-app.ts. Domain general.ts defines validated generic plans, free-form tasks, criteria, transfer gates, immutable originals and public DTOs. learning-store.ts persists additive learning_sessions snapshots and learning_operations idempotency records beside legacy tables.

Shared policy learning-policy.ts matches docs/prompts/general-learning-system.md; stage instructions in learning-app.ts scope plan/guide/coach/transfer/review/evaluate. Learner text stays in the data envelope. Evaluation uses a dedicated frozenTask/originalOutput envelope, excluding guides and prior practice to avoid grading the example instead of the learner. Topic/time/depth, diagnosis, actual practice, prior originals and exposures influence generation. No subject switch or fixed numeric answer fields.

learning-model.ts uses Responses strict schemas, store:false, bounded output/timeout and zero auto retries. model-config.ts honors configured model/effort; auto omits reasoning. Account models are fetched server-side. Settings performs a bounded strict-output compatibility call BEFORE atomic0600 persistence/environment update. Blank key preserves existing credentials. Each generation snapshots the model and prompt version. No secret/raw provider message enters normal DTOs.

## Consistency

Mutations run in BEGIN IMMEDIATE transactions. Operation ID plus payload hash rejects conflicting replays. Generation leases prevent parallel/stale commits; no transaction remains open over model I/O. One provider call gets150s lease including margin; transfer plus audit gets270s, with each provider call still capped120s. Cancellation invalidates the token; late responses cannot commit. Original/task/assistance/time/rubric fields are guarded against mutation. Draft writes are bound to stage/task.

Assessment, evidence and recall settlement share one atomic snapshot transaction. Each criterion must cover frozen IDs and quote an exact original substring; missing support prevents a pass. Program derives final eligibility. A generic activity blueprint chooses a distinct action from practice output form, constrains the generation schema with a literal, and requires a separate semantic audit of freshness, self-contained material and learner-aligned criteria. Deterministic overlap/submission guards veto known cosmetic patterns. This is conservative and cannot prove all semantic quality. Frozen private references/criteria never enter public tasks; assessment details disclose criterion descriptions after evaluation.

A real24h due condition and fresh unassisted task govern retention. Settled recalls cannot be reused. Help/revision preserves previous evidence and requires a new independent task. Deletion removes owned session/descendant snapshots and corresponding operations; historical V1 tables are not reinterpreted or rewritten.

Usage and sanitized provider diagnostics reuse the legacy Store. BECOME_USAGE_DB_PATH can share the main usage ceiling while BECOME_DB_PATH isolates QA learning; BECOME_SETTINGS_PATH isolates QA setting writes. These optional paths are server-only. Legacy gateway/application remain regression-tested archival modules, not the new product runtime.

Build excludes .env*/.data from server traces and private policy/config markers from client JavaScript. The private pilot is not an authenticated multi-user service.

## R002 practice/structured input/voice boundaries

Canonical coaching output has a semantic verdict; normalization derives readiness. Requests and leases bind to a concrete turnId, and commits attach to that turn. Historical first-unanswered lookup is not used. Public presentation tables/fields are validated, obvious complete private-reference duplication is vetoed/filtered, and transfer audit additionally checks noAnswerLeak. Basic arithmetic uses a bounded parser, never eval.

Drafts persist values keyed by field ID separately from literal reasoning (draftState); the text original is composed only for submission. Historical plain strings stay literal rather than guessing labels. Tab cache is versioned. Draft saves bind stage/task/practice and afterTurnId; Answer instances are keyed by session/task/round so microphone/transcription controllers are disposed across scopes.

VoiceRecorder is a testable lifecycle controller with epoch cancellation, bounded90s capture/6MB accumulation, explicit send intent and no upload on device stop/elapsed limit. api/transcribe enforces same-origin loopback, MIME/container and streamed6MB input limits before shared quota/provider use. Raw audio remains transient in memory. Server byte bound is independent of the client90s recording timer; it does not attest arbitrary uploaded audio duration. Model defaults to gpt-transcribe with optional OPENAI_TRANSCRIBE_MODEL; the existing key is server-only. Text/transcription share the owner-authorized500-call/day counter, zero automatic retries.

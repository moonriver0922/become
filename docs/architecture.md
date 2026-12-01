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

## Finance grounding / task005

The versioned static Finance pack reuses Zod validation, stable IDs and source/passage/objective/criterion bindings. Source metadata includes HTTPS origin, issuer, jurisdiction, usage/checked version and exact passage-text hash. Text distinguishes short primary quotes from attributed editorial explanation. MiniSearch7.2.0/MIT plus Node22 Intl.Segmenter performs lexical retrieval from the small verified corpus; incomplete objective coverage fails closed. No vector framework is added.

Explicit create.nodeId is resolved server-side; client source objects are ignored. Optional session.grounding freezes the node/rubric/corpus/resources, and guide/transfer generation declares provided passage IDs. Server-controlled canonical criteria replace model-authored criteria in this mode, with source coverage checked before commit. FrozenTask.grounding is copied into immutable originals; evaluation reads that copy and uses the task-specific rubric version, not a new retrieval/current corpus. Recall children carry the origin's frozen grounding. These additive JSON fields preserve old records without a SQL migration.

The public source DTO is an allowlist (publisher/title/URL/version/jurisdiction), with explicit local_canonical mode. Private passages/criteria/references are excluded, and artifact checks include Finance server markers. Current Zhihu provider summaries remain a separate document-recall capability; no production remote adapter/matcher is claimed.

The final review strengthened the source boundary: all listed objective passages are required together; pack validation/index creation is lazy and isolated so broken current content cannot disable general learning or valid frozen originals. Grounding/task checksums cover source versions, node/rubric and full task/reference; they are verified before spending or settling assessment. Checksums detect inconsistency, not a database attacker who can recompute them. Finance provenance notes are server-owned even in old-snapshot public projection.

## Self-complete V2 extensions / `v2/self-complete-ux`

- **Additive contracts (`src/domain/general.ts`, `src/domain/curriculum.ts`)**: optional `zhihuQuestions` and `starterHook` on pack nodes (preserving existing `sources`, `passages`, `sha256`, and `core` flags); optional `diagnosticChoice`, `story` (`StoryGuide` + `MentalLens`), `stanceOptions`, `originQuestion`, `targetQuestion`, `storyProgress`, and immutable attempt `stance`/`selectedCheckpoints`/`learnerProse`. OpenAI Responses strict schemas use `.nullable().default(null)` so both live strict-mode generation and legacy fixtures parse cleanly.
- **Quote isolation**: when `learnerProse` is supplied on a scaffolded independent attempt, `evaluateEvidence` checks exact original substrings strictly against `learnerProse`, never crediting pre-written UI stance labels.
- **Cached official Zhihu CLI adapter (`src/server/zhihu/questions.ts`)**: wraps installed `zhihu-cli 0.6.3` (`question recommend`) with 15-minute TTL caching, canonical URL normalization (stripping tracking query params), node-relevance noise filtering, exposure exclusion (`pickTargetZhihuQuestion`), and honest fallback to verified pack seeds when `ZHIHU_ACCESS_SECRET` is absent or unavailable.
- **Deterministic learner model (`src/domain/learner-model.ts`)**: derives per-node tiers (`unseen`/`guided`/`independent`/`retained` + `needsConsolidation`), prerequisite readiness, unified Mental Lens Deck, and returning-user `NextBestAction` purely from committed sessions/attempts/recalls in `LearningStore`, ensuring cascade-safe session deletion leaves zero ghost certification.
- **Isolated Judge Tour (`src/domain/judge-sandbox.ts`, `app/components/JudgeTour.tsx`)**: completely read-only sandbox reusing `deriveLearnerProgress` and `buildZhihuDraft` without writing to `.data/become.sqlite` or bundling server-only markers checked by `scripts/check-build.mjs`.

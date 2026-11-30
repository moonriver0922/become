# General Learning Implementation Specification

- Version: v1 / 2026-11-28 (UTC+8).
- Authorization: user explicitly approved the general scheme and instructed direct implementation, configurable models, concise UI and complete testing before another trial. No further design confirmation is required.
- [Plan](plan.md) · [Log](log.md) · [Approved design](../../specs/general-learning-workflow.md)

## Goal and scope

Replace the fixed economics experience with the approved universal prompt-centered workflow in the existing private local app. Topic is a runtime input; AI produces meaningful plans, adaptive guidance, fresh transfer tasks and supported assessment. Preserve all existing records and credentials. Live Zhihu search remains deferred; existing curated source records must not masquerade as live retrieval.

## Acceptance

| ID | Observable behavior |
| --- | --- |
| G-01 | Arbitrary topic text plus optional depth/time produces a substantive AI plan and low-pressure diagnostic; no subject whitelist or hard-coded lesson branch. |
| G-02 | AI guidance responds to the diagnostic and actual practice; support/difficulty adapts and useful context is explicit. |
| G-03 | Independent task changes meaningful application/operation/representation; numerical or cosmetic reskins fail a separate transfer-quality gate. No private reference is returned before submission. |
| G-04 | Original answers/task/rubric/model snapshots are immutable; malformed/unsupported assessment cannot promote evidence; committed evidence and due recall are atomic/idempotent. |
| G-05 | Refresh, model failure, cancellation, stale tabs and retries preserve checkpoints; historical achievements remain after failure; Retained requires real elapsed time and unassisted fresh recall. |
| G-06 | Settings accept model ID from the account list or manual entry, configurable reasoning, and existing server-only key. A bounded compatibility test precedes saving changes; unsupported settings leave the previous working configuration intact. |
| G-07 | Main Chinese Explore/Studio/Growth contain concise next actions and no model branding. Technical details/history are disclosed on demand. Legacy records stay inspectable without reinterpretation. |
| G-08 | Automated tests, typecheck/build/private-artifact checks, real cross-topic model checks and operated browser core/recovery flows pass before handoff. QA data is separate from the user database. |

## Discipline impact

Product: universal useful learning and meaningful transfer. Design: concise single-action workspace, progressive details and configurable settings. Engineering: generic versioned artifacts, AI orchestration, atomic SQLite snapshots and safe provider boundaries. Testing: cross-topic and negative/stale/cancel/rollback/model-compatibility cases. Maintenance: preserved legacy records, prompt/model snapshots, safe diagnostics and bounded resource use.

## Constraints and decisions

Reuse Next.js/React/TypeScript/SQLite and local loopback startup. No public deployment, additional service architecture or provider purchase. Keep existing model/key as the initial default; no secret values in records. Existing daily limits remain, and live checks are budgeted/reported. Single implementer executes sequentially; one fresh final review is permitted by the execution skill, with no parallel implementation. Current workspace has no Git repository; do not fabricate commits or relocate user data.

## Spec v2 / 2026-11-28

The owner explicitly changed the daily request ceiling to200 after approving additional live verification. This supersedes the original30-call constraint and the temporary10-call proposal; all other acceptance criteria remain unchanged. Per-call timeout120s, zero automatic retries, saved model/key and isolated QA persist.

## Spec v3 / R002 / 2026-11-28

Authorization: owner reported weak practice feedback/stalled progression, requested readable structured numerical tasks, microphone-based spoken reasoning input and explicitly raised the request ceiling to500/day. This is a correction/extension of the same unaccepted MVP. Prior instruction to execute without repeated design gates persists.

- F-01: Practice feedback immediately distinguishes ready, developing and rethink, highlights demonstrated understanding, and discloses detailed feedback second. A ready response makes independent application the primary next action; another practice is optional. Open responses are judged by meaning/reasoning, never literal reference wording. Correct alternative methods pass; numerical mistakes are identified specifically. Guided readiness is not Independent evidence.
- F-02: New quantitative tasks carry public tables and optional labeled/unit-bearing answer fields; non-numeric tasks remain free text. Formatting contains facts, not private answers. Existing frozen tasks remain unchanged and get lossless segmented material presentation. A safe local basic arithmetic scratchpad supports calculation without solving conceptual reasoning. Structured/free-text/voice drafts and immutable submitted originals preserve values and units.
- F-03: Explicit user-started microphone recording -> Stop/send for API transcription -> editable text -> normal submission. Never record on page load or submit automatically. Support permission denied/unavailable, cancel, late permission grants, unmount, timeout and failed upload without losing typed content. Audio is bounded90s/6MB and transient, not stored in learning records. API/model secrets stay server-only; recorded audio is sent to the configured official transcription service. Spoken words are learner evidence, not inferred private thoughts.
- F-04: Default/template/private configuration use500 model requests per UTC day, shared by text and transcription. Preserve current6.2-sol/medium/key; no auto retries. Do not reset usage or actual records.

Implementation choices: use existing React/Next/SQLite/OpenAI SDK; no new dependencies, no self-hosting. Use MediaRecorder/getUserMedia and the current official recorded-speech transcription model, verified against docs/account availability. Do not capture actual ambient user audio during AI QA; validate the provider with synthetic speech and clearly distinguish mocked browser lifecycle tests from a live microphone test.

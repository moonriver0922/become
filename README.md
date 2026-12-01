# Become

Private source repository: [moonriver0922/become](https://github.com/moonriver0922/become). Current V2 development: [`v2/finance-alpha`](https://github.com/moonriver0922/become/tree/v2/finance-alpha); default branch `main` preserves the earlier source snapshot.

A private Chinese desktop Web pilot for adults: turn a changing interest into useful understanding, practice and an independently assessed application. Topic, time and depth are runtime inputs. The shared system policy plans, teaches and adapts; the application controls stages, immutable originals and evidence.

Current implementation: [task 007](docs/tasks/2026-11-28-007-general-learning-implementation/spec.md). The narrow economics V1 was rejected after personal use; its records remain read-only in Growth. Product acceptance of the new experience is pending. See [feedback](docs/reviews/become-v1-pilot-feedback.md) and [general design](docs/specs/general-learning-workflow.md).

## Run locally

Use Node22 (22.23.2 verified; `.nvmrc` included), npm and a persistent writable local disk. After a fresh clone, create local configuration and install the locked dependencies:

```sh
cp .env.example .env.local
npm ci
npm run dev
# Production:
npm run build
npm start
```

Open http://127.0.0.1:3000. The app binds loopback and rejects off-origin/nonlocal API requests. No public deployment is configured.

A fresh clone has no API key or learning history. Open Settings to paste your own official OpenAI API key and validate/save. The local database is created on first use.

The owner-approved default is gpt-6.2-sol with medium reasoning. In Settings, use the saved OpenAI key or paste a key, choose an account-available model/manual ID and reasoning effort, then validate and save. Blank key preserves the existing secret. Validation uses a strict Responses request with the proposed configuration; failure preserves the previous configuration. Automatic effort omits the optional reasoning parameter. Available model IDs do not prove all reasoning levels are supported.

The ignored `.env.local` is server-only, atomically saved with0600 permissions. `.env.example` documents defaults. Every actual model call uses the configured model/effort; generated tasks and evaluations retain their own configuration/prompt snapshots. Provider/model names stay in Settings and audit metadata.

The owner-authorized ceiling is500 model requests per UTC day,8192 maximum output tokens including reasoning,120s timeout per provider call and zero automatic retries. A session normally needs6 calls (planning, guide, coach, transfer, separate transfer audit, evaluation). Higher reasoning levels may exceed the timeout; errors preserve progress, with explicit retry/cancel. No silent model fallback or hidden budget increase.

## Verification and records

```sh
npm test
npm run typecheck
npm run build
npm run check:artifacts
# One bounded live compatibility request, no learning evidence:
npm run check:model
```

Tests use real SQLite, provider fixtures and controlled clocks. Actual live/API/browser evidence and limitations are recorded in [task007 log](docs/tasks/2026-11-28-007-general-learning-implementation/log.md). Human learning value and real elapsed24h retention require the user's subsequent experience.

Learning data lives in `.data/become.sqlite`. Generic tables coexist with preserved legacy tables. Growth supports per-session deletion; credentials and API usage are preserved. There is no whole-database reset/export button in this revision. Never delete `.data` to troubleshoot.

## Zhihu

[Reference materials](docs/references/README.md) include the supplied [Zhihu Hackathon S3 technical guide](docs/references/zhihu-hackathon-s3-technical-guide.pdf).

Official Skill0.7.5 and CLI0.6.3 are installed. Phase01 verified local API authentication, real question/search/summary responses and one approved private knowledge upload/document recall. The learner product now offers an explicitly selected three-core-node Finance starter with verified local canonical retrieval; remote provider summaries are not used as original authority. Live question matching remains pending. Two original question links exist only in the archived V1 pool. This revision does not claim live Zhihu question matching or publication. A learner may save and copy their own contribution draft for voluntary manual sharing.

## Collaboration

Read [AGENTS.md](AGENTS.md), [task index](docs/tasks/README.md), current spec, plan and latest log before work. Project files are English; conversation and UI are Chinese. Human owns direction/acceptance; AI owns sequential execution, testing and records.

[Product](docs/product.md) · [Design](docs/design.md) · [Architecture](docs/architecture.md) · [Testing](docs/testing.md) · [Operations](docs/operations.md) · [Decisions](docs/decisions.md)

## Practice and voice update

Task007 R002 adds strong semantic practice feedback, an explicit primary next step after success, structured numerical materials/optional entry fields, a safe arithmetic scratchpad and user-started voice input. Open reasoning accepts equivalent methods rather than exact reference wording. Audio transcription returns editable text before submission. Permission denial and cancellation preserve typing; raw recordings are not saved by the app. Default call ceiling is now500/day per the owner's latest instruction. The first actual microphone permission/device check is for the user; synthetic provider/lifecycle checks are separate evidence.

## V2 proposal

The [candidate V2 specification](docs/specs/become-v2-candidate.md), [baseline/platform audit](docs/reviews/become-v2-baseline-audit.md) and [phased development roadmap](docs/plans/become-v2-development.md) reconcile the owner-proposed Finance-first upgrade. The owner approved Finance-first with general fallback and Phase01→three-core-node alpha execution. Phase01 is tracked in [task004](docs/tasks/2026-11-30-004-v2-phase01/spec.md); [Phase01 results](docs/research/v2-phase01-capabilities.md) verify real question APIs and document-linked summary recall; remote verbatim grounding remains conditional. [Task005](docs/tasks/2026-11-30-005-finance-grounding-slice/spec.md) now adds the source-backed Finance starter, MiniSearch local canonical retrieval and frozen teaching/evaluation sources in the existing product.

## Project map

| Path | Purpose |
| --- | --- |
| `app/` | Chinese Web UI, shared styles and local API routes |
| `src/domain/` | Learning contracts, evidence rules, feedback and structured tasks |
| `src/server/` | Prompt policy, model API, SQLite persistence and transcription |
| `src/client/` | Voice lifecycle and recoverable drafts |
| `tests/` | Domain, persistence, UI, model boundary and voice regressions |
| `scripts/` | Build checks and explicit manual QA/diagnostics; may consume calls |
| `docs/` | Product/design/engineering/testing/maintenance and task history |
| `artifacts/` | Original editable product design document (historical proposal) |
| `AGENTS.md` | Human/AI responsibilities and required execution records |

See [current development status](docs/project-status.md) and [repository/data boundaries](docs/repository.md). Git synchronizes source and reviewed records; local keys, learning history, audio, account observations and raw historical state captures are excluded. Some historical task links refer to local-only evidence and are intentionally unavailable in a fresh clone.

## Source-backed Finance starter

For the V2 starter after cloning, run `git fetch origin` and `git switch v2/finance-alpha` before installing the locked dependencies. The default branch is intentionally retained as the earlier comparison baseline.

Explore retains free topic input and adds enterprise profit/cash → EPS → P/E entries. Each entry freezes the current pack/node/objectives/rubric and retrieved canonical passages; suggestions identify prerequisites without claiming they have been certified. Studio offers optional original-publisher links and explicitly labels local verified source mode. No actual learning-node scheduler, multi-session node certification, eight-node course or live Zhihu ability matching is claimed by this slice.

Sources are curated/versioned in [the Finance pack](src/domains/finance/pack.json), with [usage and jurisdiction notes](docs/references/finance/README.md). The retriever reuses MiniSearch7.2.0/MIT and native Intl.Segmenter; it is lexical small-corpus retrieval, not semantic/vector search. Insufficient objective coverage and invented source IDs cannot produce a grounded task. The evaluator uses the independent task's frozen original resources/criteria, never a fresh retrieval. Old sessions remain compatible without a schema migration.

# Maintenance and Operations

Use npm ci, npm run dev, or npm run build followed by npm start. Scripts bind127.0.0.1:3000. One process and persistent writable local disk are required. No public hosting, automation or publication is configured. Private source versioning is documented in [repository boundaries](repository.md).

## Configuration

The server-only ignored .env.local stores the saved key and model/effort. Settings lists account-available IDs or accepts a manual ID, validates strict Responses support with the proposed effort, then saves atomically0600. Blank key preserves existing key. Failed validation preserves old settings. Auto omits the optional reasoning field. Higher reasoning settings may time out; there is no silent fallback. All stages use the configuration captured for that operation.

Current ceiling:500 model calls per UTC day,8192 output tokens including reasoning,120s per-call timeout,0 auto retries. These are local technical limits, not account monetary guarantees. Transfer uses generation plus separate audit, so a usual one-practice session requires6 calls. Count all failed/compatibility calls. API model listing is separate from Responses usage. Do not increase ceilings without a reason within user authorization.

## Recovery and diagnosis

Refresh and resume from Growth. Stop invalidates the active lease, and retry begins a new request without replacing the original. A service failure creates no capability evidence. Provider diagnostics are allowlisted in private provider_failures; raw errors/headers, keys and learner text are excluded. User-facing errors remain concise. Inspect request kind/status/request ID if available; a past generic error does not establish its historical cause.

Restart the server after production builds/server-class changes. Derived .next output may be rebuilt; never delete .data or .env.local as troubleshooting. Generic and legacy tables coexist. Growth deletes only explicitly selected sessions/descendants; usage and credentials remain. No whole-database reset/export control is shipped in this revision. Back up the local SQLite file safely while the app is stopped, including sidecars when relevant.

## Isolated QA

Use BECOME_DB_PATH=.data/qa-general-007/become.sqlite, BECOME_USAGE_DB_PATH=.data/become.sqlite and BECOME_SETTINGS_PATH=.data/qa-general-007/settings.env with port3001. This separates learning/configuration writes and shares the established local usage ledger. Do not print keys or actual learner originals. QA artifacts are not participant learning evidence. A test settings file containing a copied key remains ignored and0600; do not include it in evidence/builds.

Official Zhihu Skill/CLI remain installed. Phase01 now verifies environment-based Access Secret auth and actual API access; product integration remains pending, and the earlier settings/model work did not itself connect Zhihu. User-assisted login/auth is separate. No automatic publication is authorized.

## R002 resource and voice operation

The owner explicitly raised the daily ceiling to500; this supersedes the earlier200 ceiling. Model6.2-sol/medium and the saved key stay unchanged. Transcription counts against the same ledger, with a separate optional server-only OPENAI_TRANSCRIBE_MODEL (defaultgpt-transcribe). No audio file is written by the endpoint or included in diagnostics. Synthetic QA speech under .data/qa-r002 is explicitly generated test data, not a learner recording.

Recording requires a browser that exposes MediaRecorder/getUserMedia and a secure context (loopback qualifies). The first actual user click prompts microphone permission. Denial/unavailability leaves typing available. Limit/device stop releases capture and waits for Send/Discard; cancellation, leaving the form or switching tasks stops recording and invalidates late transcription. Quota exhaustion returns429 with an explicit limit message. Server upload cap6MB and browser timer90s have different enforcement boundaries.

## V2 Phase01 baseline

Use the dedicated v2/finance-alpha branch in the existing checkout. Restore rehearsal metadata is recorded in task2026-11-30-004-v2-phase01/evidence/backup-verification.json; actual backup/restored databases stay ignored and0600 under .data/backups. Reuse SQLite's built-in online backup API rather than copying only a live WAL database's main file. No live migration has run.

Optional ZHIHU_ACCESS_SECRET is server-only and can be placed in ignored0600 .env.local for Phase01 validation; it is distinct from OPENAI_API_KEY and browser login. The official CLI supports the process environment. Load it through the existing Node env-file support and invoke the official CLI without putting secrets in shell arguments/output. Do not source untrusted env text as shell code. No secret is included in the template. Account/business verification must be supported by actual responses; Phase01 has now recorded these, while learner-product integration remains pending.

### Phase01 live credential and RAG follow-up

The local environment credential has now succeeded against intended quota/business endpoints using the official CLI. This does not change keychain settings or authorize personal-data sweeps. One owner-approved source file is present in the private default base; do not re-upload blindly. Current live docs note first-use Zhida knowledge initialization. Actual successful RAG carried document IDs and a summary; primary-source grounding must resolve the local canonical file/version. See the Phase01 report for the exact limits; no live product integration or new API secret in tracked files.

## Finance starter operation / task005

The runtime pack is local/versioned; no automatic web fetch, source refresh or new remote upload occurs during a learner session. See docs/references/finance/README.md for excerpt usage, U.S./IFRS scope and version maintenance. Update hashes and versions through reviewed changes; do not rewrite frozen historical resources. No database schema migration is needed for optional JSON grounding fields. Missing source coverage blocks a node rather than inventing provenance. Generic sessions retain the existing fallback of clearly illustrative material, without falsely claiming Finance sources.

MiniSearch7.2.0 is pinned; npm ci reuses the lockfile. QA uses .data/qa-finance-005/become.sqlite and shares only the main usage ledger. scripts/qa-finance.ts is an explicit manual paid-call tool, with zero automatic retries, not a CI script. The loopback QA server uses port3002; ordinary user records stay in .data/become.sqlite at port3000. Keys, model/effort and500/day shared ceiling remain unchanged. No automatic public deployment or future GitHub push is authorized.

Post-review: current-pack validation is isolated; invalid content disables only course entries, with an explicit selection error, while general sessions and valid frozen originals remain available. Grounding/task checksums are checked before spend and assessment; damaged or pre-release Finance snapshots without integrity metadata cannot gain new source-backed evidence. Existing generic user records are unaffected; do not rewrite originals to manufacture a digest. BECOME_FINANCE_QA_ROOT selects the explicit diagnostic root; .data/qa-finance-005-fixed is the post-review QA run. Three provider timeouts are recorded before explicit manual retries; SDK/application still retry zero times automatically.

Final source-grounding QA completed after explicit actual-page recovery. Normal loopback user service remains on port3000 with original .data/become.sqlite; isolated QA port3002 was stopped. Transport diagnostics do not prove a permanent root cause or reliability fix; preserve originals and use explicit retry.

## Self-complete branch, multi-agent isolation & private sync / 2026-12-01 – 2026-12-03

Antigravity executed `2026-12-01-003` through `2026-12-03-002` on dedicated branch `v2/self-complete-ux` branched cleanly off Codex's synced `v2/finance-alpha` (`2fc184c`), preserving both `v2/finance-alpha` (`2fc184c`) and `main` (`4da614e`) untouched so agents and the owner can diff, review, merge, or attach worktrees cleanly without collisions. Pre-change online SQLite backup `.data/backups/2026-12-01-pre-self-complete/become.sqlite` (`0600`) passed integrity checks. Official `zhihu-cli 0.6.3` read-only adapter (`src/server/zhihu/questions.ts`) covers `question recommend`, `search zhihu` (promo-filtered), and lazy `question answers` using a 15-minute in-memory TTL cache, `28s`/`30s` timeouts, URL tracking-param stripping, server-only `ZHIHU_ACCESS_SECRET` from process env when present, and honest offline seed fallbacks. OpenAI transport runs `src/server/network-tuning.ts` at module load across all server entrypoints: IPv4-first DNS, 500ms Happy Eyeballs timeout, and normalizing `tls.DEFAULT_ECDH_CURVE` from `"auto"`/ML-KEM to classical TLS 1.3 curves (`X25519:P-256:P-384`), preventing Node 25+ / OpenSSL 3.6 oversized post-quantum `ClientHello` packets from hanging on macOS TUN virtual interfaces (`UND_ERR_CONNECT_TIMEOUT` at 10s). Fast generation stages (`plan`/`guide`/`coach`/`transfer`/`review_transfer`) route `medium`/`high` down to `low` effort while `evaluate` and `compatibility` retain full configured effort. Verification runs `npm test` (`120/120`), `npm run typecheck`, `npm run build`, and `npm run check:artifacts`. Existing OpenAI model (`gpt-6.2-sol/medium`), `500/day` ceiling, `0` auto retries, and loopback-only binding remain unchanged. On 2026-12-03 (`D-029` / `D-031`), the owner authorized pushing `v2/self-complete-ux` non-force to private `origin` and granted standing auto-sync for verified commits on `v2/self-complete-ux` (`docs/repository.md`); no `main`/`v2/finance-alpha` merge, force push, visibility change, or public deployment is authorized.


## Remote Friend-Preview Isolated Mode (`D-037`, Option A)

Default local usage (`npm run dev` / `npm start`) remains strictly loopback-only (`127.0.0.1`, `owner="local"`, `.data/become.sqlite`). To share a temporary live demo with trusted friends without risking CSRF, leaking `.data/become.sqlite`, mixing progress across users, or exposing API key settings:

1. One-time prerequisite on macOS: `brew install cloudflared`.
2. Start an isolated friend-preview instance + temporary HTTPS tunnel:
   - `bash scripts/start-friend-preview.sh` (pass `--build` after fresh edits, or set custom `BECOME_INVITE_CODE=...` / `MODEL_DAILY_CALL_LIMIT=120`).
   - Runs Next.js production server on `127.0.0.1:3010` using isolated `.data/friend-preview/become.sqlite` (`.env.local` read-only by Next.js, `.data/become.sqlite` untouched).
   - Enforces `BECOME_INVITE_CODE` unlock via `/api/unlock`, sets an HMAC-SHA256 signed `HttpOnly` cookie assigning each friend an isolated `guest-*` owner namespace, locks Settings (`BECOME_LOCK_SETTINGS=1`, blocking `settings` and `models` server-side), enforces same-origin CSRF checks on `*.trycloudflare.com` (or `BECOME_ALLOWED_HOSTS`), and shares a single global daily call cap across all guests.
   - Pressing `Ctrl+C` tears down both `cloudflared` and the local preview server immediately.

## Operating the two-node pilot

Registered questions, guided activities and map history run locally. Resolving an unfamiliar title can consume one call from the shared daily limit. An unavailable classifier offers local candidate choices or general learning. Missing metadata on an unfamiliar URL prompts for the title. Live answer citations are checked against the official read-only answer summaries. If verification fails, the learner can remove the citation and save their judgment. The fixed backup challenge must pass the freshness check against the learner’s saved exposure history. When a fresh challenge is unavailable the guided activity remains accessible.

## Private finance foundation pilot

Use an owner-only loopback server and a dedicated learning database, with BECOME_USAGE_DB_PATH pointing at the existing shared usage ledger. QA uses a different learning database. Open the prior Growth archive from the disclosure on the new map. A missing credential, unsupported question or expired thread lookup must leave the learning session intact. Update source versions, exact passage text hashes and objective bindings together. Inspect stage and durationMs on new model stamps and timing on routing/discovery responses.

## Continuity pilot

The owner preview uses loopback port 34725, an isolated production build and a separate local learning store at `.data/finance-continuity-pilot.sqlite`. Its initial data come from a read-only SQLite backup of the task 007 pilot. Both previews use the normal shared daily ledger. The previous release at 34719 retains its own store. For synthetic browser QA use a disposable database, an ephemeral invite and separate guest cookies. Pass the QA endpoint, Playwright module, Chrome executable and screenshot directory to `scripts/qa-lesson-continuity-browser.cjs` through its environment. Keep guest cookies, database copies and credentials local.

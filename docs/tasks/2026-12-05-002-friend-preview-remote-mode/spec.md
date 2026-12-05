# Remote Friend-Preview Isolated Mode & HTTPS Tunnel Startup Specification

- Task ID: `2026-12-05-002-friend-preview-remote-mode`
- Created: 2026-12-05 (UTC+8)
- Spec version: `v1`
- Request source: Owner request (`"这个项目我朋友也想体验，怎么部署比较合适呢…"`) and explicit selection of Option A (`"好，方案A"`, 2026-12-05 15:52 UTC+8)
- Authorization: Owner authorized implementing isolated remote friend-preview mode (invite code, per-guest cookie owner isolation, locked settings, Cloudflare Tunnel startup script) without modifying default loopback behavior, `.data/become.sqlite`, or deploying publicly automatically.
- [Plan](plan.md) · [Execution log](log.md) · Task index: `docs/tasks/README.md`

## Background and goal

Become currently enforces strict loopback-only access (`requireLocal` in `src/server/gateway.ts`), writes all learning sessions under a single `OWNER = "local"`, and allows live settings/API-key edits from the Settings page. While ideal for private solo testing, this prevents trusted friends from trying the app remotely via a temporary HTTPS tunnel without risking CSRF, leaking the owner's personal `.data/become.sqlite` records, exposing API-key settings, or mixing multiple users' progress.

This task implements an opt-in **Remote Friend-Preview Mode** (Option A, `D-037`) that keeps default localhost behavior 100% unchanged while enabling safe, zero-cost, multi-friend testing over a temporary Cloudflare HTTPS tunnel (`cloudflared`) backed by an isolated SQLite database. The exact same access-control and multi-owner isolation layer will also be 100% reusable if the owner later promotes the app to a 24/7 container deployment (Option B).

## Scope

- **Deliverables**:
  1. New server access-control & multi-owner isolation module (`src/server/preview-auth.ts`):
     - Strictly preserves default loopback-only behavior when preview env vars are unset;
     - When `BECOME_INVITE_CODE` is configured (with `BECOME_ALLOW_TUNNEL=1` and/or explicit `BECOME_ALLOWED_HOSTS`), validates host allowlist, strict same-origin `Origin` header (accounting for `X-Forwarded-Host` / `X-Forwarded-Proto`), and HMAC-SHA256 signed `HttpOnly` cookie (`become_preview=<guestId>.<sig>`);
     - Includes simple in-memory brute-force throttling on failed invite-code submissions;
     - Locks Settings (`settingsLocked: true`) automatically whenever `BECOME_INVITE_CODE` or `BECOME_LOCK_SETTINGS=1` is active.
  2. Wire `authorizeRequest` & per-request `owner` through `app/api/state/route.ts`, `app/api/action/route.ts`, `app/api/transcribe/route.ts`, `src/server/learning-app.ts`, `src/server/transcription.ts`, plus new `app/api/unlock/route.ts` (POST unlock / DELETE logout).
     - Each guest browser receives an isolated `guest-<id>` owner namespace in `LearningStore` (sessions, Cognitive Diaries, Living Artifacts never mix with other guests or the owner), while sharing the single global daily model-call ceiling (`usage.reserveCall("local", dailyLimit)`).
  3. Frontend calm Option-A unlock screen in `app/workspace.tsx` (triggered only on `401 requiresUnlock`) and read-only locked view in `app/components/Settings.tsx` + `app/components/types.ts` when `config.settingsLocked` is true.
  4. Turnkey local startup script `scripts/start-friend-preview.sh` (using isolated `.data/friend-preview/become.sqlite` on port `3010`, default `MODEL_DAILY_CALL_LIMIT=120`, `BECOME_LOCK_SETTINGS=1`, `BECOME_ALLOW_TUNNEL=1`, auto-generated or custom `BECOME_INVITE_CODE`, loading existing `.env.local` read-only, cleanly tearing down server + `cloudflared` on exit) + concise operational docs in `docs/operations.md`.
  5. Comprehensive automated tests in `tests/preview-auth.test.ts` verifying default loopback invariance, tunnel host allowlist & CSRF rejection, invite-code verification + signed cookie forgery rejection + brute-force limit, per-guest session isolation, global daily quota sharing, settings hard-lock (`settings`/`models` blocked), and voice transcription over authorized tunnel requests.
- **Outside this task**:
  - Do NOT automatically install `cloudflared` globally or launch a live public tunnel during this implementation run (owner launches `scripts/start-friend-preview.sh` when ready to share with friends).
  - Do NOT touch `.data/become.sqlite`, `.env.local`, or any of the 106 original baseline tests.
  - Do NOT build Dockerfile/cloud hosting (Option B) or AI Works packaging unless separately authorized.

## Acceptance criteria

| ID | Input / action / check | Observable expected result |
| --- | --- | --- |
| FP-01 | Default mode (no preview env vars) across `/api/state`, `/api/action`, `/api/transcribe` | Identical to prior loopback-only behavior (`127.0.0.1`/`localhost` allowed, foreign hosts/origins rejected `403`, `owner="local"`, `settingsLocked=false`); all 127 existing tests pass untouched. |
| FP-02 | Preview mode (`BECOME_INVITE_CODE` + `BECOME_ALLOW_TUNNEL=1`): unauthenticated request, forged cookie, wrong invite code, cross-origin POST, disallowed host | Unauthenticated/forged cookie returns `401 requiresUnlock`; wrong invite code returns `401` (and `429` after rate limit); cross-origin or disallowed host returns `403`. |
| FP-03 | Preview mode: Guest A and Guest B unlock independently via `/api/unlock` and create sessions | Guest A and Guest B receive distinct signed `HttpOnly` cookies (`guest-*`), never see each other's sessions/artifacts, share the single global daily quota ledger, and cannot call `settings` or `models` (`400` locked error). |
| FP-04 | Voice `/api/transcribe` in preview mode | Allowed for authenticated same-origin `*.trycloudflare.com` request (consuming shared daily quota); rejected `401` without valid cookie and `403` on foreign origin. |
| FP-05 | Build, typecheck, privacy check & startup script syntax | `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), `bash -n scripts/start-friend-preview.sh`, and secret scan all pass cleanly. |

## Discipline impact

| Discipline | Impact and required output, or reason it is not applicable |
| --- | --- |
| Product | Enables safe, zero-friction remote friend trials with clean per-person cognitive history and clear trial boundaries. |
| Design | Adds a calm Option-A invite-code unlock card and read-only Settings view when settings are locked; zero changes to core learning flows. |
| Engineering | Introduces `src/server/preview-auth.ts`, `/api/unlock`, per-request `owner` threading in `learning-app.ts`, and `scripts/start-friend-preview.sh`. |
| Testing | New dedicated security & isolation suite `tests/preview-auth.test.ts` + full regression (`127+` tests) + build/privacy verification. |
| Maintenance | Documents safe friend-preview startup, daily quota control, and instant teardown in `docs/operations.md`. |

## Approach, risks, and open decisions

- **Risk (Tunnel exposure of OpenAI quota)**: Mitigated via mandatory `BECOME_INVITE_CODE` with timing-safe HMAC cookie signing, brute-force throttle, `BECOME_LOCK_SETTINGS=1`, default `MODEL_DAILY_CALL_LIMIT=120`, and isolated `.data/friend-preview/become.sqlite`.
- **Prerequisite for owner before first friend session**: `cloudflared` is not currently installed on this Mac (`which cloudflared` returned not found). Owner runs `brew install cloudflared` once before running `bash scripts/start-friend-preview.sh`.

## Spec change history

| Version / date | Before-and-after difference and reason | Authorization / confirmation source |
| --- | --- | --- |
| v1 / 2026-12-05 | Initial specification for Option A remote friend-preview mode | Owner explicit selection (`"好，方案A"`, 2026-12-05 15:52 UTC+8) |

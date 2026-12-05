# Remote Friend-Preview Isolated Mode Execution Plan

- Task ID: `2026-12-05-002-friend-preview-remote-mode`
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: Owner explicit approval (`"好，方案A"`, 2026-12-05 15:52 UTC+8).
- Affected files/modules:
  - `src/server/preview-auth.ts` (new)
  - `app/api/unlock/route.ts` (new)
  - `app/api/state/route.ts`, `app/api/action/route.ts`, `app/api/transcribe/route.ts`
  - `src/server/learning-app.ts`, `src/server/transcription.ts`
  - `app/components/types.ts`, `app/components/Settings.tsx`, `app/workspace.tsx`, `app/globals.css`
  - `scripts/start-friend-preview.sh` (new)
  - `tests/preview-auth.test.ts` (new)
  - `docs/operations.md`, `docs/decisions.md`, `docs/tasks/README.md`

## Steps

- [x] 1. Implement `src/server/preview-auth.ts` (default loopback invariance, allowlisted tunnel host + strict same-origin CSRF check, HMAC-SHA256 signed `HttpOnly` guest cookies, brute-force throttle, settings lock helper).
- [x] 2. Thread per-request `owner` & `settingsLocked` through `src/server/learning-app.ts`, `src/server/transcription.ts`, `app/api/state/route.ts`, `app/api/action/route.ts`, `app/api/transcribe/route.ts`, and add `app/api/unlock/route.ts`.
- [x] 3. Add Option-A invite-code unlock screen in `app/workspace.tsx` and locked read-only Settings view in `app/components/Settings.tsx` (+ minimal CSS in `app/globals.css`).
- [x] 4. Create `scripts/start-friend-preview.sh` (isolated `.data/friend-preview/become.sqlite`, port `3010`, read-only `.env.local`, `cloudflared` tunnel + graceful teardown) and update `docs/operations.md`.
- [x] 5. Add `tests/preview-auth.test.ts` covering `FP-01..FP-05`, run `npm test`, `npm run typecheck`, `npm run build`, `bash -n scripts/start-friend-preview.sh`, secret scan, update log/index, commit, and auto-sync to `origin/v2/self-complete-ux` per `D-031`.

## Verification plan

| Criterion / risk | Command or concrete operation | Expected result |
| --- | --- | --- |
| FP-01..FP-04 | `npm test` (including new `tests/preview-auth.test.ts`) | All existing `127` tests + all new preview-auth security & multi-guest isolation tests pass with `0` failures. |
| FP-05 | `npm run typecheck && npm run build && bash -n scripts/start-friend-preview.sh` + secret scan | `0` TS errors, clean production build & `check-build.mjs`, valid bash syntax, zero secrets, `.data/become.sqlite` untouched. |

## Plan adjustments

None.

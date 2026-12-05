# Execution Log: Remote Friend-Preview Isolated Mode

- Task ID: `2026-12-05-002-friend-preview-remote-mode`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Implementation of Opt-In Friend-Preview Isolation, Invite Unlock & Tunnel Startup Script

### Start and context

- Time: 2026-12-05 15:53 HKT
- Executor: Antigravity (AI)
- Goal and authorization: Owner selected Option A (`"好，方案A"`) to enable safe remote friend trials over a temporary Cloudflare HTTPS tunnel without altering default loopback behavior or `.data/become.sqlite`.
- Spec baseline: `v1`
- Initial state: `v2/self-complete-ux` clean at `bb61ac4` (`127/127` tests passing). Checked local machine: `cloudflared` not yet installed (`brew install cloudflared` required once by owner before starting tunnel).

### Execution and changes

| Step / checkpoint | Actual operation, result, and evidence | Files / decisions / issues |
| --- | --- | --- |
| 1. Access-control & signed cookie isolation | Implemented `src/server/preview-auth.ts`: strict loopback invariance when preview env vars are absent; allowlisted tunnel hosts (`*.trycloudflare.com` under `BECOME_ALLOW_TUNNEL=1` + optional `BECOME_ALLOWED_HOSTS`), strict same-origin CSRF verification honoring `X-Forwarded-Host`/`X-Forwarded-Proto`, timing-safe SHA-256 invite-code comparison with 10-failure/10-min throttle, HMAC-SHA256 signed `HttpOnly` guest cookie (`become_preview=guest-<id>.<sig>`), and automatic settings lock. | `src/server/preview-auth.ts`, `D-037` |
| 2. Multi-owner API & voice threading | Added `app/api/unlock/route.ts` (POST unlock / DELETE sign-out) and threaded `authorizeRequest` + per-request `owner` through `app/api/state/route.ts`, `app/api/action/route.ts`, `src/server/learning-app.ts` (isolating guest sessions & hiding owner's legacy V1 archive while sharing the single `"local"` daily quota ledger and blocking `settings`/`models` when locked), and `src/server/transcription.ts`. | `app/api/unlock/route.ts`, `app/api/state/route.ts`, `app/api/action/route.ts`, `src/server/learning-app.ts`, `src/server/transcription.ts` |
| 3. Frontend unlock screen & locked Settings | Added Option-A invite-code unlock card in `app/workspace.tsx` (shown only on `401 requiresUnlock`), switched header `设置` -> `状态` when locked, added read-only status + `退出试玩口令` view in `app/components/Settings.tsx`, and added minimal styling in `app/globals.css`. | `app/workspace.tsx`, `app/components/Settings.tsx`, `app/globals.css` |
| 4. Turnkey friend-preview script & ops docs | Created executable `scripts/start-friend-preview.sh` (isolated `.data/friend-preview/become.sqlite` on port `3010`, default `MODEL_DAILY_CALL_LIMIT=120`, `BECOME_LOCK_SETTINGS=1`, `BECOME_ALLOW_TUNNEL=1`, auto-generated or custom `BECOME_INVITE_CODE`, read-only `.env.local` via Next.js, graceful `Ctrl+C` teardown of both Next.js and `cloudflared`) and documented usage in `docs/operations.md`. | `scripts/start-friend-preview.sh`, `docs/operations.md` |
| 5. Security & isolation tests + full build | Added `tests/preview-auth.test.ts` (`FP-01..FP-04`); ran `chmod +x`, `bash -n`, `npm test`, `npm run typecheck`, `npm run build` (`scripts/check-build.mjs`), and secret scan. | `tests/preview-auth.test.ts` |

### Verification evidence

| Criterion / check | Actual command or operation | Actual result, evidence, and limitations |
| --- | --- | --- |
| FP-01..FP-04 (Security, isolation, voice) | `npm test` (including `tests/preview-auth.test.ts`) | **131/131 passed** (`0` failures, `3.73s`; all 106 original baseline tests + 21 V2/V3/Practice-Space/Taxonomy tests + 4 new friend-preview tests green). |
| FP-05 (Build, typecheck, script, privacy) | `bash -n scripts/start-friend-preview.sh && npm run typecheck && npm run build` + secret scan | Passed (`0` TS errors, clean production build with `/api/unlock` dynamic route, `scripts/check-build.mjs` clean, zero secrets, `.data/become.sqlite` untouched). |
| Live `cloudflared` tunnel test | Not run by AI | `cloudflared` is not installed yet on this Mac (`brew install cloudflared` required once by owner) and live public exposure requires explicit owner launch. |

### Handoff and run end

- End time: 2026-12-05 16:12 HKT
- Completed: Opt-in remote friend-preview mode (`D-037`), verified (`131/131` tests, typecheck, production build, `bash -n`), ready for commit & non-force push to `origin/v2/self-complete-ux` per `D-031`.
- Next step: Owner runs `brew install cloudflared` once, then runs `bash scripts/start-friend-preview.sh` to generate a temporary HTTPS URL + invite code to share with friends.
- Index status at run end: `awaiting_acceptance`.
- User acceptance: pending.

## R002 — Automatic `localhost.run` SSH HTTPS Tunnel Fallback for Cloudflare Quick Tunnel `429`

### Start and context

- Time: 2026-12-05 16:51 HKT
- Trigger: Owner ran `bash scripts/start-friend-preview.sh` and encountered Cloudflare Quick Tunnel exit-IP rate-limiting (`quick tunnel provisioning failed with status 429: [10000] Tunnelstore request failed`, common on shared VPN/proxy exit IPs).

### Execution and changes

- `src/server/preview-auth.ts`: Extended `BECOME_ALLOW_TUNNEL=1` host allowlist to also permit `*.lhr.life`, `*.lhr.rocks` (`localhost.run`), and `*.pinggy.link` while keeping strict same-origin CSRF, HMAC cookie signing, invite-code auth, and locked settings intact.
- `scripts/start-friend-preview.sh`: Added `BECOME_TUNNEL_PROVIDER` (`auto` | `cloudflare` | `ssh` | `none`); in `auto` mode, tries `cloudflared --protocol http2` first and automatically falls back to built-in macOS SSH `localhost.run` (`ssh -R 80:127.0.0.1:$PORT nokey@localhost.run`) when Cloudflare returns non-zero (e.g., `429`), so friends still get a free HTTPS URL immediately without extra installs.
- `tests/preview-auth.test.ts`: Added assertion verifying `*.lhr.life` tunnel authorization.

### Verification evidence

- `chmod +x scripts/start-friend-preview.sh && bash -n scripts/start-friend-preview.sh && npm test && npm run typecheck && npm run build` -> passed (`131/131` tests, `0` TS errors, clean production build, pushed as `4bd443c`).

## R003 — Fix macOS Bash 3.2 Unbraced Variable Expansion Before Full-Width Punctuation

### Start and context

- Time: 2026-12-05 17:05 HKT
- Trigger: Owner ran `BECOME_TUNNEL_PROVIDER=ssh bash scripts/start-friend-preview.sh` and hit `scripts/start-friend-preview.sh: line 65: TUNNEL_PROVIDER: unbound variable` under macOS `/bin/bash` (Bash 3.2), where unbraced `$VAR` immediately preceding UTF-8 multibyte punctuation (`（`, `，`) absorbs leading bytes into the identifier name.

### Execution and changes

- `scripts/start-friend-preview.sh`: Braced all `${VAR}` expansions in double-quoted output and dispatch blocks (`${PORT}`, `${PREVIEW_DB}`, `${DAILY_LIMIT}`, `${INVITE_CODE}`, `${TUNNEL_PROVIDER}`, `${SERVER_PID}`, `${CF_STATUS}`), preventing Bash 3.2 identifier over-consumption on lines 65, 77, and 96.

### Verification evidence

- `/bin/bash -n scripts/start-friend-preview.sh` -> passed.
- `LC_ALL=C /bin/bash -u -c ...` test of all three Chinese-punctuated output lines -> passed with zero unbound variable errors.
- Live macOS `/bin/bash` smoke run (`BECOME_PREVIEW_PORT=3019 BECOME_PREVIEW_DB_PATH=/tmp/become-preview-smoke.sqlite BECOME_TUNNEL_PROVIDER=none /bin/bash scripts/start-friend-preview.sh`) -> booted Next.js cleanly, printed full banner including `隧道方式：none（支持 auto / cloudflare / ssh / none）` and `已跳过内置隧道；本地试玩服务持续运行在 http://127.0.0.1:3019（按 Ctrl+C 退出）。`, then cleaned up process and temp SQLite files.

## R004 — Switch SSH Tunnel Default to Pinggy (`free.pinggy.io:443`) + Serveo Fallback

### Start and context

- Time: 2026-12-05 17:24 HKT
- Trigger: Owner ran `BECOME_TUNNEL_PROVIDER=ssh bash scripts/start-friend-preview.sh`; `localhost.run` printed `** your connection id is 143.244.44.142:2537 **` and immediately closed (`Connection to localhost.run closed.`), consistent with `localhost.run` dropping anonymous `nokey@` sessions from shared VPN/datacenter IPs.

### Execution and changes

- `src/server/preview-auth.ts`: Expanded `BECOME_ALLOW_TUNNEL=1` host allowlist to include `*.pinggy.io`, `*.pinggy.online`, `*.serveo.net`, and `*.serveousercontent.com` alongside `*.trycloudflare.com`, `*.pinggy.link`, and `*.lhr.life`/`.rocks`.
- `scripts/start-friend-preview.sh`: Switched `ssh` / `pinggy` to Pinggy SSH over port `443` (`ssh -p 443 -T -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30 -R0:127.0.0.1:${PORT} free.pinggy.io`, which uses the user's existing SSH key or Enter for blank password and works over VPN/443), added `serveo` and `lhr` providers, and updated `auto` cascade to `cloudflare` -> `pinggy` -> `serveo`.
- `tests/preview-auth.test.ts`: Added host allowlist assertions for `*.a.free.pinggy.link`, `*.free.pinggy.io`, and `*.serveo.net`.

### Verification evidence

- `/bin/bash -n scripts/start-friend-preview.sh && npm test && npm run typecheck && npm run build` -> verified (`131/131` tests, `0` TS errors, clean production build with updated `preview-auth.ts`, pushed as `73d8530`).

## R005 — Whitelist `*.pinggy-free.link` Tunnel Domains & Surface Rejected Hostname

### Start and context

- Time: 2026-12-05 17:32 HKT
- Trigger: Pinggy SSH tunnel connected and served the app, but Pinggy's free tier assigned `*.run.pinggy-free.link` (hyphenated `pinggy-free.link`), which missed `/\.pinggy\.(link|io|online)$/i` and returned `403 当前域名未在试玩白名单中。`.

### Execution and changes

- `src/server/preview-auth.ts`: Extended Pinggy tunnel allowlist regex to `/^[a-z0-9.-]+\.pinggy(-free)?\.(link|io|online|app|cloud)$/i` and multi-label `*.serveo.net` / `*.serveousercontent.com`; included the rejected `effective.hostname` in the 403 message for immediate diagnostics.
- `tests/preview-auth.test.ts`: Added assertions for `*.run.pinggy-free.link` and `*.serveousercontent.com`.

### Verification evidence

- `npm test && npm run typecheck && npm run build` -> verified (`131/131` tests, `0` TS errors, clean production build updating `.next`).

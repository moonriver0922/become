# Execution Log: OpenRouter, Pure HTTPS Zhihu API & DigitalOcean Packaging (`D-050`)

- Task ID: `2026-12-06-011-openrouter-and-digitalocean-public-demo`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Zero-Password Guest Isolation, Pure HTTPS Zhihu Transport, OpenRouter MiniMax M4 Adapter & DigitalOcean Packaging

### Start and context
- Time: `2026-12-06 22:08 HKT` – `2026-12-06 22:19 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner confirmed DigitalOcean + OpenRouter (`minimax/minimax-m4`) + zero-password per-visitor isolation + fixed updatable URL (`2026-12-06 22:02–22:05 HKT`); standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.
- Spec baseline: `v1`
- Initial state: Branch `v3/zhihu-lever` clean at `88eab53` (synced with `origin/v3/zhihu-lever`).

### Material changes
1. **Zero-Password Public Demo Mode with Per-Visitor Isolation (`BECOME_PUBLIC_DEMO=1`)**:
   - [src/server/preview-auth.ts](../../../src/server/preview-auth.ts), [app/api/lever/state/route.ts](../../../app/api/lever/state/route.ts), [app/api/lever/action/route.ts](../../../app/api/lever/action/route.ts): added `isPublicDemoMode(env)` and automatic HMAC-SHA256 signed `HttpOnly` `guest-<16hex>` cookie minting on first visit (zero invite code / login screen), strictly scoping each visitor's SQLite explorations to their own isolated owner namespace while hard-locking Settings (`isSettingsLocked === true`) and enforcing host allowlisting + CSRF origin checks.
2. **OpenRouter (`minimax/minimax-m4`) Structured Adapter**:
   - [src/server/lever-model.ts](../../../src/server/lever-model.ts) & [src/server/lever-app.ts](../../../src/server/lever-app.ts): added `isOpenRouterEnabled(env)`, `hasLeverModelConfigured(env)`, `extractJsonPayload`, and `runOpenRouterStructured` calling `https://openrouter.ai/api/v1/chat/completions` with `OPENROUTER_MODEL` (default `minimax/minimax-m4`), `zodResponseFormat` + automatic `json_object` fallback on HTTP 400/422, `<think>` / markdown-fence stripping, and strict Zod `schema.parse()`. Local OpenAI Responses API remains untouched when `OPENROUTER_API_KEY` is absent.
3. **Official Pure HTTPS Zhihu API Transport**:
   - [src/server/zhihu/http-runner.ts](../../../src/server/zhihu/http-runner.ts), [src/server/lever-zhihu.ts](../../../src/server/lever-zhihu.ts), [src/server/zhihu/questions.ts](../../../src/server/zhihu/questions.ts): implemented `createZhihuHttpRunner` calling official `https://developer.zhihu.com/api/v1/{content/hot_list,content/zhihu_search,user/question_recommendations,content/question_answers}` with `Authorization: Bearer` + `X-Request-Timestamp`; auto-selected whenever `ZHIHU_TRANSPORT=http` or `zhihu-cli` binary is absent on Linux cloud hosts.
4. **DigitalOcean Fixed-URL Updatable Packaging**:
   - Added [Dockerfile](../../../Dockerfile), [.dockerignore](../../../.dockerignore), [docker-compose.prod.yml](../../../docker-compose.prod.yml), [Caddyfile.prod](../../../Caddyfile.prod), [.env.production.example](../../../.env.production.example) (zero real keys; `.env.production` remains gitignored), and executable [scripts/deploy-do.sh](../../../scripts/deploy-do.sh) (`git pull --ff-only && docker compose -f docker-compose.prod.yml up -d --build`) preserving SQLite `/data` volume and fixed public URL across post-submission updates.
5. **Regression Tests**:
   - Added [tests/production-deploy.test.ts](../../../tests/production-deploy.test.ts) covering zero-password multi-guest isolation, locked Settings, OpenRouter `minimax/minimax-m4` Chat Completions + `<think>` extraction, and pure HTTPS Zhihu API mapping (`174/174` passing tests).

### Verification & Evidence

| Check | Command / Scope | Result |
| --- | --- | --- |
| Bash syntax | `bash -n scripts/deploy-do.sh` | **Pass** |
| TypeScript | `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` | **Pass** (`0` errors) |
| Unit & integration suite | `PATH="/opt/homebrew/bin:$PATH" npm test` | **Pass** (`174/174` passed, `0` failed, `0` skipped) |
| Production build & privacy gate | `PATH="/opt/homebrew/bin:$PATH" npm run build` | **Pass** (`3.6s`; zero private traces) |
| Live pure-HTTPS Zhihu API probe | `ZHIHU_TRANSPORT=http`, `ZHIHU_CLI_PATH=/nonexistent/zhihu-cli` calling real `https://developer.zhihu.com` (`hot_list` + `zhihu_search`) | **Pass** (`LIVE_HTTPS_HOT: live_api 5`, `LIVE_HTTPS_SEARCH: live_api 3`, zero CLI binary) |

### Handoff & Next Steps
- Live OpenRouter (`minimax/minimax-m4`) inference and live DigitalOcean HTTPS reachability will be verified once the owner places their OpenRouter key and Zhihu Access Secret into `.env.production` on the DigitalOcean Droplet and brings up `docker-compose.prod.yml`.
- Next deliverable ready to draft immediately: S3 final product plan (and optional demo video script).

## R002 — One-Click Interactive DigitalOcean Bootstrap Script (`scripts/setup-digitalocean.sh`)

- Time: `2026-12-06 22:30 HKT`
- Change: Added executable [scripts/setup-digitalocean.sh](../../../scripts/setup-digitalocean.sh) automating Docker/Compose installation, UFW 80/443 allowance, public IPv4 auto-detection with `<ip>.sslip.io` fixed HTTPS default, masked secret prompts for `OPENROUTER_API_KEY` (`minimax/minimax-m4` verified live via OpenRouter `/api/v1/models`) and `ZHIHU_ACCESS_SECRET`, `chmod 600 .env.production` generation, and initial `docker compose up -d --build`.
- Verification: `bash -n scripts/setup-digitalocean.sh` passed; live OpenRouter `/api/v1/models` verified exact slug `minimax/minimax-m4` (`MiniMax: MiniMax M4`, `1,000,000` context).

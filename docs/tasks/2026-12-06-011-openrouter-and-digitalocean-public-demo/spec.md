# Task Spec: 「进山 · Become」Production Deployment Readiness — OpenRouter (`minimax/minimax-m4`), Pure HTTPS Zhihu API, Zero-Password Per-Visitor Isolation & DigitalOcean Packaging (`D-050`)

- Task ID: `2026-12-06-011-openrouter-and-digitalocean-public-demo`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner explicitly confirmed deployment configuration on `2026-12-06 22:02–22:05 HKT`: OpenRouter API with MiniMax M4 (`minimax/minimax-m4`) as online model, DigitalOcean cloud server, zero invite password with strict per-visitor data isolation, fixed public URL, and ability to update code after submission. Standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.

## 1. Purpose and background

Prepare the frozen `v3/zhihu-lever` codebase (`88eab53`) to run reliably 24/7 on the owner's DigitalOcean cloud server with zero product-feature drift:
1. **OpenRouter (`minimax/minimax-m4`) Structured Adapter**:
   - Support `OPENROUTER_API_KEY` + `OPENROUTER_MODEL` (default `minimax/minimax-m4`) + `OPENROUTER_BASE_URL` (default `https://openrouter.ai/api/v1`) via standard OpenAI-compatible **Chat Completions** (`zodResponseFormat` + resilient JSON extraction + strict Zod `schema.parse`), while leaving local OpenAI Responses API (`OPENAI_API_KEY`) 100% intact.
2. **Official Zhihu Pure HTTPS Transport**:
   - Implement `zhihuHttpRunner` calling `https://developer.zhihu.com/api/v1/{content/hot_list,content/zhihu_search,user/question_recommendations,content/question_answers}` with `Authorization: Bearer <ZHIHU_ACCESS_SECRET>` and `X-Request-Timestamp: <unix_seconds>`, automatically engaged on Linux/cloud hosts where `zhihu-cli` is absent (or `ZHIHU_TRANSPORT=http`).
3. **Zero-Password Public Demo Mode with Per-Visitor Cookie Isolation**:
   - Add `BECOME_PUBLIC_DEMO=1` + `BECOME_SESSION_SECRET` + `BECOME_ALLOWED_HOSTS` in `src/server/preview-auth.ts`.
   - Visitors open the fixed URL with ZERO password/invite prompt; the server automatically mints a signed `HttpOnly` `guest-<16hex>` cookie on first visit so every browser gets an isolated SQLite `owner` namespace, while Settings remain hard-locked (`isSettingsLocked === true`) and daily call limits remain enforced.
4. **DigitalOcean Container & Fixed-URL Update Packaging**:
   - Add `Dockerfile` (Node 22, binding `0.0.0.0:3000`, persistent `/data`), `docker-compose.prod.yml` (Next.js app + Caddy automatic HTTPS reverse proxy), `Caddyfile.prod`, `.env.production.example`, and `scripts/deploy-do.sh` (`git pull --ff-only && docker compose up -d --build`) for seamless post-submission updates on a fixed URL.

## 2. Observable acceptance criteria

1. **AC-1 (OpenRouter Adapter)**: When `OPENROUTER_API_KEY` is configured, `createOpenAILeverGateway` calls `https://openrouter.ai/api/v1/chat/completions` with `OPENROUTER_MODEL` (`minimax/minimax-m4`), parses structured JSON strictly through Zod schemas, and handles markdown-fenced JSON gracefully; when absent, OpenAI Responses API continues unchanged.
2. **AC-2 (Official Zhihu Pure HTTPS Transport)**: `zhihuHttpRunner` maps `hot`, `search zhihu`, `question recommend` (with/without `--query`), and `question answers` to official `https://developer.zhihu.com/api/v1/*` endpoints and passes a live probe against `https://developer.zhihu.com` with `ZHIHU_TRANSPORT=http`.
3. **AC-3 (Zero-Password Per-Visitor Isolation)**: Under `BECOME_PUBLIC_DEMO=1`, two fresh browsers hitting `/api/lever/state` receive distinct signed `HttpOnly` `become_preview` cookies without any 401/unlock gate, cannot read or mutate each other's explorations, and cannot access `settings` or `models`.
4. **AC-4 (DigitalOcean Packaging & Verification)**: `Dockerfile`, `docker-compose.prod.yml`, `Caddyfile.prod`, `.env.production.example`, and `scripts/deploy-do.sh` contain zero hardcoded secrets; `npm run typecheck`, `npm test`, and `npm run build` (+ privacy check) all pass; verified commit auto-pushed non-force to `origin/v3/zhihu-lever`.

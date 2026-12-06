# Execution Plan: OpenRouter, Pure HTTPS Zhihu API & DigitalOcean Packaging (`D-050`)

- Task ID: `2026-12-06-011-openrouter-and-digitalocean-public-demo`
- [Spec](spec.md) · Branch: `v3/zhihu-lever`

## Steps

1. **Zero-password public-demo isolation (`src/server/preview-auth.ts`, `app/api/lever/{state,action}/route.ts`)**:
   - Add `isPublicDemoMode(env)` (`BECOME_PUBLIC_DEMO === "1"` or `"true"`).
   - Extend `AuthorizedContext` with optional `setCookieHeader?: string`.
   - In `authorizeRequest`, when `BECOME_PUBLIC_DEMO=1`, verify allowed host & CSRF origin, read existing valid signed `become_preview` cookie using `BECOME_SESSION_SECRET` (or `BECOME_INVITE_CODE` fallback), or mint a brand-new `guest-<16hex>` signed `HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000` cookie automatically with zero 401 unlock wall, and lock Settings.
   - Attach `Set-Cookie` on `/api/lever/state` and `/api/lever/action` responses whenever `auth.setCookieHeader` is present.
2. **Official Zhihu Pure HTTPS Runner (`src/server/zhihu/http-runner.ts`, `src/server/lever-zhihu.ts`, `src/server/zhihu/questions.ts`)**:
   - Implement `zhihuHttpRunner` using native Node `fetch()` against `https://developer.zhihu.com/api/v1/{content/hot_list,content/zhihu_search,user/question_recommendations,content/question_answers}` with `Authorization: Bearer <ZHIHU_ACCESS_SECRET>` and `X-Request-Timestamp`.
   - Automatically select `zhihuHttpRunner` when `env.ZHIHU_TRANSPORT === "http"` or when the configured/default `zhihu-cli` binary path does not exist on disk.
3. **OpenRouter (`minimax/minimax-m4`) Chat Completions Adapter (`src/server/lever-model.ts`, `src/server/lever-app.ts`)**:
   - Add `hasLeverModelConfigured(env)` checking `OPENROUTER_API_KEY` or `OPENAI_API_KEY`.
   - Inside `runLeverStructured`, when `OPENROUTER_API_KEY` is present, call OpenRouter `chat.completions.create` (`baseURL: env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1"`, `model: env.OPENROUTER_MODEL || "minimax/minimax-m4"`, `response_format: zodResponseFormat(schema, ...)` with resilient JSON fence parsing + strict `schema.parse`, plus automatic retry without `response_format` if a provider node rejects strict JSON schema while keeping `json_object` + Zod validation).
4. **DigitalOcean Production Packaging (`Dockerfile`, `docker-compose.prod.yml`, `Caddyfile.prod`, `.env.production.example`, `scripts/deploy-do.sh`, `.dockerignore`)**:
   - Package Next.js production build on `node:22-slim` listening on `0.0.0.0:3000` with persistent `/data` volume (`BECOME_DB_PATH=/data/become.sqlite`), Caddy automatic HTTPS (`Caddyfile.prod`), and idempotent update script `scripts/deploy-do.sh`.
5. **Tests, live Zhihu HTTPS verification & auto-push (`D-044`)**:
   - Add unit tests in `tests/production-deploy.test.ts` covering `BECOME_PUBLIC_DEMO=1` zero-password multi-guest isolation + locked Settings, OpenRouter Chat Completions structured parsing, and `zhihuHttpRunner` URL/header mapping.
   - Run live smoke probe of `ZHIHU_TRANSPORT=http` against real `https://developer.zhihu.com` (zero CLI binary!).
   - Run `npm run typecheck && npm test && npm run build`, scan outgoing files for zero secrets, commit & push non-force to `origin/v3/zhihu-lever`.

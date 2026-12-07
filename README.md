# 进山 · Become

> **看山无数次，不如亲自进山一次。**
>
> An active-reading and cognitive-practice layer built on top of Zhihu Q&A — turning passive scrolling into personal judgment, focused verification, and real-world answering.

---

## Why Become?

Reading high-upvote answers feels productive, yet bookmarking is not understanding and reading is not mastery. Instead of building another isolated course platform, **进山 · Become** acts as a lightweight cognitive lever embedded directly on top of Zhihu's living Q&A ecosystem:

1. **看山 (Explore)** — Browse live **知乎热榜** (Hot List), dynamically refreshed **知乎发现** (Discover), keyword search, or paste any Zhihu question URL / mobile share link.
2. **进山 (Active Reading & Mountain Trail)** — Write one evolving personal thought (`我的想法`) alongside real community answers. Become highlights 1–2 genuine cognitive discrepancies along an interactive **Shanshui Mountain Trail** (`刘看山进山步道`), letting you test hidden premises and boundary conditions in 15-second predict-before-reveal micro-practices (`进山试一下`) without locking away free reading.
3. **出山 (Transfer to New Questions)** — Bring your refined thinking to a fresh, spoiler-free real Zhihu question (`不看答案，自己试答`) where other answers and hints stay hidden until you write in your own words. Receive verbatim-quoted feedback and optionally jump directly to Zhihu to join the discussion.
4. **我的足迹 (Mountain Footprint)** — Track your real explorations, thought revisions (`最初的想法 → 修订后的想法`), and independent attempts along a personal blue-white mountain trajectory.

---

## Architecture & Highlights

- **100% Unified Live Zhihu Flow**: Powered by the official Zhihu Open Platform API (pure HTTPS transport `https://developer.zhihu.com/api/v1/*` for cloud servers, with optional local `zhihu-cli` support), combining `hot_list`, `question_recommendations`, `zhihu_search`, and paginated `question_answers` with quota-resilient fallback.
- **Pluggable Model Layer**: Supports **OpenRouter** (`minimax/minimax-m3.1-flash` default via Chat Completions + strict Zod schema validation, latency-sorted routing) as well as official **OpenAI** Responses API.
- **Strict Honesty & Anti-Ghostwriting**:
  - AI never ghostwrites Zhihu answers or injects text into your thought editor.
  - Predict-before-reveal outcomes stay server-side until you commit your judgment.
  - Hint exposure in Chushan (`查看推荐缘由`) is persisted server-side in SQLite.
  - Zero automatic posting to Zhihu; all local/visitor records stay isolated in SQLite.
- **Multi-Visitor Public Demo Isolation**: Enabling `BECOME_PUBLIC_DEMO=1` provides zero-password entry while automatically minting signed `HttpOnly` per-browser guest cookies (`guest-*`) so every visitor's thoughts and footprints remain strictly isolated, with Settings locked server-side.

---

## Quick Start (Local)

Requires **Node.js 22+** (`node:sqlite` built-in, no native compilation required).

```bash
git clone -b v3/zhihu-lever https://github.com/moonriver0922/become.git
cd become
npm ci
```

Create `.env.local` (ignored by Git):

```env
# Primary model via OpenRouter (MiniMax M3.1 Flash)
OPENROUTER_API_KEY=sk-or-v1-your-key
OPENROUTER_MODEL=minimax/minimax-m3.1-flash

# Official Zhihu Open Platform read-only Access Secret
ZHIHU_TRANSPORT=http
ZHIHU_ACCESS_SECRET=your-zhihu-access-secret
```

Start the app:

```bash
npm run dev
# Or production build:
npm run build && npm start
```

Open http://127.0.0.1:3000.

---

## Self-Hosting (Docker + Automatic HTTPS)

Includes a production [Dockerfile](Dockerfile), [docker-compose.prod.yml](docker-compose.prod.yml) (Next.js + Caddy 2 automatic TLS + persistent SQLite `/data` volume), and one-click bootstrap/update scripts:

```bash
# First-time interactive setup on Ubuntu/Debian cloud server:
bash scripts/setup-digitalocean.sh

# Subsequent zero-URL-change updates (preserves SQLite data):
./scripts/deploy-do.sh
```

See [.env.production.example](.env.production.example) for all supported deployment variables (`BECOME_PUBLIC_DEMO`, `BECOME_ALLOWED_HOSTS`, `OPENROUTER_API_KEY`, `ZHIHU_ACCESS_SECRET`, `MODEL_DAILY_CALL_LIMIT`).

---

## Verification

```bash
npm run typecheck
npm test
npm run build
```

All `174` automated domain, persistence, concurrency, honesty, and deployment isolation tests pass on Node 22 with real in-memory SQLite and zero external network dependencies.

---

## Repository Structure

| Path | Description |
| --- | --- |
| `app/` | Next.js App Router UI (`JinshanWorkspace`, `MountainTrailStage`, `QuestionStreamPage`, `ChushanChallenge`, `FootprintView`), styles, and API routes |
| `src/domain/` | Core data contracts, honesty evaluators, quote verification, and URL normalization |
| `src/server/` | OpenRouter / OpenAI structured model adapters, official Zhihu HTTPS & CLI transport, atomic SQLite store, and per-visitor signed cookie isolation |
| `tests/` | Automated unit, concurrency, honesty, and deployment isolation test suites |
| `scripts/` | Build privacy gate and DigitalOcean bootstrap / update scripts |
| `docs/` | Architecture, product evolution, decisions, and engineering task logs |

# Execution Log: End-to-End Inference & Pipeline Latency Optimization (`D-052`)

- **Task ID**: `2026-12-07-002-latency-speedup`
- [Spec](spec.md) · [Plan](plan.md) · Current status: [Task Index](../README.md)

## R001 — Fast MiniMax Default, Prompt Payload Compression, Non-Blocking Answer Fetch & Summit Pre-Warm

### Start and Context
- Time started: `2026-12-07 14:04 HKT`
- Trigger: Owner requested immediate latency speedup (`"必须提速啊"`) after live probe on `https://168-144-33-6.sslip.io/` recorded `27.88s` (`save_thought`), `17.33s` (`prepare_inline_try`), and `13.33s` (`load_answerable`).
- Baseline: `e4a91ad` (`main` & `v3/zhihu-lever`), `181/181` passing tests.
- Spec baseline: `v1`.

### Changes Implemented
- `src/server/lever-model.ts`: Updated `DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m3.1-flash"` (honoring explicit `env.OPENROUTER_MODEL` overrides), added `getOpenRouterClient` connection reuse cache, added `compactJsonSchemaNode` to strip `$schema`/`additionalProperties` noise, added `provider: { sort: "latency", allow_fallbacks: true }`, defaulted `reasoning.effort` to `"minimal"` on non-M4 models (`"low"` on `minimax/minimax-m4`), and used native `json_schema` on non-M4 models with single HTTP 400/422 schema fallback.
- `src/server/lever-app.ts`: Exported `distillQuestionDetailFast` (`0ms` deterministic sentence truncation) and stopped blocking `fetch_answers` on LLM `summarizeQuestionDetail`; added `compactAnswersForCompare` (`<=6` answers initial / `<=4` loadMore, `<=520` char excerpt, `<=1` comment snippet) and `compactTextForModel` bounds for `compareThought`, `designInlineTry` (`answerSummary <=750`, `questionDetail <=320`), `matchAnswerable` (`<=8` candidates, `excerpt <=100`, `userAfter <=320`), and `answerDiscrepancyFollowup` (`answerSummary <=900`, last `2` turns) while preserving full Zhihu extracts in SQLite and UI.
- `app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`: Wired `onPrefetchChushan` when stepping onto a bright Summit (`answerableStatus === "idle"`) with `chushanPromiseRef` deduplication against explicit clicks.
- `scripts/deploy-do.sh`, `.env.production.example`, `scripts/setup-digitalocean.sh`, `README.md`: Updated defaults/docs to `minimax/minimax-m3.1-flash` and added idempotent `0600` `.env.production` migration (`minimax/minimax-m4` -> `minimax/minimax-m3.1-flash`, backup `.env.production.bak.<timestamp>`, `OPENROUTER_KEEP_MODEL=1` opt-out).
- `tests/jinshan-v4-elevation.test.ts`: Added 3 `D-052` tests covering OpenRouter `minimax/minimax-m3.1-flash` request shape + 400 fallback, `0ms` `distillQuestionDetailFast` + non-blocking `fetch_answers`, and payload trimming vs full 7-answer SQLite persistence.

### Verification Evidence (`2026-12-07 14:09 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0` (`tsc --noEmit`, zero errors).
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, `184/184` passing (`4` suites, `0` failed, `0` skipped, `0` cancelled).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) — exited `0`; production Next.js 16.4.6 build succeeded and privacy/exclusion check (`check-build.mjs`) passed.
- `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — exited `0`.
- `awk` migration filter pipe dry run on synthetic `.env.production` — verified `OPENROUTER_MODEL=minimax/minimax-m4` upgrades to `minimax/minimax-m3.1-flash` while leaving other keys/models unchanged.

### Limitations & Handoff
- **Limitations**: Local `.env.local` holds `OPENAI_API_KEY` rather than `OPENROUTER_API_KEY`, so OpenRouter payloads were verified with mocked `fetcher` tests (`tests/jinshan-v4-elevation.test.ts` + `tests/production-deploy.test.ts`). Live DigitalOcean end-to-end timings with `minimax/minimax-m3.1-flash` await running `./scripts/deploy-do.sh` on the droplet.
- **Status**: `awaiting_acceptance` (`2026-12-07-002-latency-speedup`), synchronized non-force on `v3/zhihu-lever` & `main`. Next step: owner runs `./scripts/deploy-do.sh` on DigitalOcean and confirms live speed improvement.

## R002 — Owner Mandate: Strict `minimax/minimax-m4` Retention + Eager Spotlight Pre-Warm

### Start and Context
- Time started: `2026-12-07 14:11 HKT`
- Trigger: Owner explicitly rejected switching away from MiniMax M4 (`"不行，必须 m4"`).
- Baseline: `12849dd` (`v3/zhihu-lever` & `main`), spec updated to `v2`.

### Changes Implemented
- `src/server/lever-model.ts`, `.env.production.example`, `scripts/setup-digitalocean.sh`, `README.md`: Reverted default OpenRouter model back to `minimax/minimax-m4` while keeping `provider: { sort: "latency", allow_fallbacks: true }`, `getOpenRouterClient` connection caching, `reasoning: { effort: "low" }`, and `compactJsonSchemaNode`.
- `scripts/deploy-do.sh`: Removed the `.env.production` model-switch migration block completely so `OPENROUTER_MODEL=minimax/minimax-m4` is never altered on deploy.
- `app/components/MountainTrailStage.tsx`, `app/components/JinshanWorkspace.tsx`: Upgraded `onPrefetchTry` to eagerly pre-warm the primary spotlight stop as soon as trail comparisons render (hiding M4's `prepare_inline_try` wait behind initial reading time) and added `tryPromiseMapRef` deduplication so explicit `"进山试一下"` clicks share any in-flight pre-warm promise without duplicate M4 calls.
- `tests/jinshan-v4-elevation.test.ts`: Updated the `D-052` OpenRouter unit test to assert `DEFAULT_OPENROUTER_MODEL === "minimax/minimax-m4"`, `provider: { sort: "latency", allow_fallbacks: true }`, `reasoning: { effort: "low" }`, `json_object`, and compacted schema hint without `$schema`/`additionalProperties`.

### Verification Evidence (`2026-12-07 14:13 HKT`)
- `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` — exited `0`.
- `PATH="/opt/homebrew/bin:$PATH" npm test` — exited `0`, `184/184` passing (`4` suites, `0` failed, `0` skipped).
- `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build && node scripts/check-build.mjs`) and `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` — verified in R002 task-545.

### Handoff
- `minimax/minimax-m4` strictly preserved; all M4-compatible pipeline, routing, payload, and eager pre-warm speedups retained. Status remains `awaiting_acceptance` pending `./scripts/deploy-do.sh` on DigitalOcean.

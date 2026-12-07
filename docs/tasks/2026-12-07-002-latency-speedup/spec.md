# Spec: End-to-End Inference & Pipeline Latency Optimization (`D-052`)

- **Task ID**: `2026-12-07-002-latency-speedup`
- **Spec Version**: `v2` (updated `2026-12-07 14:12 HKT` per owner's explicit constraint: `"不行，必须 m4"` — reverted default model from `minimax/minimax-m3.1-flash` back to `minimax/minimax-m4` and removed `deploy-do.sh` model migration; retained all M4-compatible routing/caching/payload/non-blocking speedups and added eager first-spotlight `prepare_inline_try` pre-warming with in-flight deduplication)
- **Created**: `2026-12-07 14:04 HKT`
- **Authorization**: Explicit owner instructions on `2026-12-07 14:00 HKT` (`"必须提速啊"`) and `2026-12-07 14:11 HKT` (`"不行，必须 m4"`).

## 1. Problem Statement & Baseline Measurements

Measured on live DigitalOcean deployment (`minimax/minimax-m4` via OpenRouter, `reasoning.effort="low"`, `json_object` mode):
- `fetch_hot` / `fetch_answers`: `2.61s` / `2.65s` (fast, except when `questionDetail > 260` chars triggers a blocking synchronous `summarizeQuestionDetail` LLM call inside `fetch_answers`).
- `save_thought` (`compareThought`): **`27.88s`** — sends up to 8 full answers (up to 4,000 chars each) plus a ~2.5 KB raw JSON schema string into `minimax/minimax-m4`.
- `prepare_inline_try` (`designInlineTry`): **`17.33s`** — sends up to 4,000-char answer text + full schema JSON, and only pre-warms after the user steps onto the spotlight node.
- `load_answerable`: **`13.33s`** — executes 2 sequential LLM calls (`distillChushanInsight` + `matchAnswerable`) plus Zhihu search, with no background pre-warm when arriving at Summit.

## 2. Scope & Optimization Targets (Strict `minimax/minimax-m4` Constraint)

1. **Preserve `minimax/minimax-m4` Default + Low-Latency OpenRouter Routing**:
   - Keep **`minimax/minimax-m4`** as the default OpenRouter model across `src/server/lever-model.ts`, `.env.production.example`, `scripts/setup-digitalocean.sh`, and `README.md`; do NOT auto-migrate `.env.production` away from `minimax/minimax-m4` in `scripts/deploy-do.sh`.
   - Keep OpenRouter `provider: { sort: "latency", allow_fallbacks: true }`, `reasoning.effort: "low"` for `minimax/minimax-m4`, `OpenAI` HTTP client connection reuse (`getOpenRouterClient`), and compacted JSON schema hints (`compactJsonSchemaNode`, stripping `$schema` and `additionalProperties`).
2. **Non-Blocking `fetch_answers`**:
   - Keep instant `0ms` deterministic sentence-boundary distillation (`distillQuestionDetailFast`) inside `fetch_answers` when `questionDetail.length > 260` instead of an extra `minimax/minimax-m4` round-trip.
3. **~75% Prompt Payload Compression (Zero UI Data Loss)**:
   - Compact `compareThought` model inputs to `<= 6` answers (`<= 4` on `loadMore`), `<= 520` chars per excerpt, `<= 1` comment snippet, and `<= 400` chars `questionDetail` — preserving full 4,000-char Zhihu excerpts untouched in SQLite and UI.
   - Compact `designInlineTry` (`<= 750` chars `answerSummary`, `<= 320` chars `questionDetail`), `answerDiscrepancyFollowup` (`<= 900` chars `answerSummary`, last `2` turns), and `matchAnswerable` (`<= 8` candidates, `<= 100` chars `excerpt`, `<= 320` chars `userAfter`).
4. **Proactive Background Pre-Warming with In-Flight Deduplication**:
   - Eagerly pre-warm the primary spotlight stop (`spotlights[0]`) as soon as trail comparisons render (while the user reads `"我的起点"` and early stops) AND deduplicate `onPrefetchTry` / `onPrepareTry` via an in-flight promise map so clicking `"进山试一下"` never fires a duplicate M4 call.
   - Silently pre-warm `load_answerable` (`onPrefetchChushan`) when the user arrives at a bright Summit (`answerableStatus === "idle"`) with `chushanPromiseRef` deduplication.

## 3. Acceptance Criteria

- **AC-1**: `npm run typecheck`, full `npm test` suite, `npm run build` + privacy gate (`check-build.mjs`), and `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` all pass with zero errors.
- **AC-2**: Unit tests verify OpenRouter default stays `minimax/minimax-m4` with `provider: { sort: "latency", allow_fallbacks: true }`, `reasoning: { effort: "low" }`, `json_object` + compacted schema hint (no `$schema`/`additionalProperties`), `0ms` non-blocking `distillQuestionDetailFast` inside `fetch_answers`, and prompt truncation without mutating stored full Zhihu answers.
- **AC-3**: Non-force push to private `origin` (`v3/zhihu-lever` & `main`) with zero secret/excluded-file leaks.

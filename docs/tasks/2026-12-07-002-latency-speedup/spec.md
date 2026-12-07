# Spec: End-to-End Inference & Pipeline Latency Optimization (`D-052`)

- **Task ID**: `2026-12-07-002-latency-speedup`
- **Spec Version**: `v1`
- **Created**: `2026-12-07 14:04 HKT`
- **Authorization**: Explicit owner instruction on `2026-12-07 14:00 HKT` (`"必须提速啊"`) following live production latency measurements on `https://168-144-33-6.sslip.io/` (`save_thought` `27.88s`, `prepare_inline_try` `17.33s`, `load_answerable` `13.33s`).

## 1. Problem Statement & Baseline Measurements

Measured on live DigitalOcean deployment (`minimax/minimax-m4` via OpenRouter, `reasoning.effort="low"`, `json_object` mode):
- `fetch_hot` / `fetch_answers`: `2.61s` / `2.65s` (fast, except when `questionDetail > 260` chars triggers a blocking synchronous `summarizeQuestionDetail` LLM call inside `fetch_answers`).
- `save_thought` (`compareThought`): **`27.88s`** — sends up to 8 full answers (up to 4,000 chars each) plus a ~2.5 KB raw JSON schema string into an always-on reasoning model (`minimax/minimax-m4`).
- `prepare_inline_try` (`designInlineTry`): **`17.33s`** — sends up to 4,000-char answer text + full schema JSON.
- `load_answerable`: **`13.33s`** — executes 2 sequential LLM calls (`distillChushanInsight` + `matchAnswerable`) plus Zhihu search, with no background pre-warm when arriving at Summit.

## 2. Scope & Optimization Targets

1. **Fast MiniMax Default & Low-Latency OpenRouter Routing**:
   - Switch default OpenRouter model from `minimax/minimax-m4` (always-on heavy thinking) to **`minimax/minimax-m3.1-flash`** (`200+ TPS`, sub-400ms TTFT, native `structured_outputs`, `5×` lower token cost) while strictly honoring explicit `env.OPENROUTER_MODEL`.
   - Upgrade `scripts/deploy-do.sh` to automatically migrate existing `.env.production` entries from the prior default `OPENROUTER_MODEL=minimax/minimax-m4` -> `OPENROUTER_MODEL=minimax/minimax-m3.1-flash` (with `0600` backup and `OPENROUTER_KEEP_MODEL=1` opt-out) so `./scripts/deploy-do.sh` delivers the speedup without manual server edits.
   - Add OpenRouter `provider: { sort: "latency", allow_fallbacks: true }`, default `reasoning.effort` to `"minimal"` on non-M4 OpenRouter models (`"low"` on `minimax/minimax-m4`), cache `OpenAI` HTTP clients across calls, compact fallback JSON schema hints (`compactSchemaHint`), and fall back gracefully once on HTTP 400/422 param incompatibilities (zero retries on network/5xx/timeouts).
2. **Non-Blocking `fetch_answers`**:
   - Replace the blocking `summarizeQuestionDetail` LLM call inside `fetch_answers` with instant `0ms` deterministic sentence-boundary distillation (`distillQuestionDetailFast`) when `questionDetail.length > 260`.
3. **75% Prompt Payload Compression (Zero UI Data Loss)**:
   - Compact `compareThought` model inputs to `<= 6` answers (matching `MAX_TRAIL_ANSWERS = 6`; `<= 4` on `loadMore`), `<= 520` chars per excerpt, `<= 1` comment snippet, and `<= 400` chars `questionDetail` — preserving full 4,000-char Zhihu excerpts untouched in SQLite and UI.
   - Compact `designInlineTry` (`<= 750` chars `answerSummary`), `answerDiscrepancyFollowup` (`<= 900` chars `answerSummary`, last `2` turns), and `matchAnswerable` (`<= 8` candidates, `<= 100` chars `excerpt`).
4. **Proactive Summit Chushan Pre-Warm**:
   - Silently trigger `load_answerable` in the background when the user arrives at a bright Summit (`isBrightSummit && exploration.answerableStatus === "idle"`) so candidates are ready while they read their Thought Diff summary.

## 3. Acceptance Criteria

- **AC-1**: `npm run typecheck`, full `npm test` suite (including new latency-optimization assertions), `npm run build` + privacy gate (`check-build.mjs`), and `bash -n scripts/deploy-do.sh scripts/setup-digitalocean.sh` all pass with zero errors.
- **AC-2**: Unit tests verify OpenRouter default `minimax/minimax-m3.1-flash`, explicit `OPENROUTER_MODEL=minimax/minimax-m4` override preservation, `provider: { sort: "latency" }` + `"minimal"` effort + client reuse, `0ms` non-blocking `distillQuestionDetailFast` inside `fetch_answers`, and prompt truncation without mutating stored full Zhihu answers.
- **AC-3**: Non-force push to private `origin` (`v3/zhihu-lever` & `main`) with zero secret/excluded-file leaks.

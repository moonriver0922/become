# Plan: End-to-End Inference & Pipeline Latency Optimization (`D-052`)

- **Task ID**: `2026-12-07-002-latency-speedup`
- **Spec Baseline**: `v1`

## Execution Steps

1. **[Completed] OpenRouter Adapter & Connection Pooling (`src/server/lever-model.ts`)**:
   - Switch default fallback OpenRouter model to `minimax/minimax-m3.1-flash`.
   - Cache `OpenAI` clients by `(apiKey, baseURL, timeoutMs, siteUrl)` when no custom `fetcher` is provided.
   - Send `provider: { sort: "latency", allow_fallbacks: true }`, use `"minimal"` default `reasoning.effort` for non-M4 models (`"low"` for `minimax/minimax-m4`), strip redundant JSON schema noise (`$schema`, `additionalProperties`) in `compactJsonSchemaNode`, and recover cleanly once on 400/422 parameter/schema fallback.
2. **[Completed] Non-Blocking `fetch_answers` & Compact LLM Payloads (`src/server/lever-app.ts`)**:
   - Add pure `distillQuestionDetailFast` (`0ms` clean Chinese sentence truncation <= 240 chars) and stop blocking `fetch_answers` on `summarizeQuestionDetail`.
   - Add `compactAnswersForCompare` (`<= 6` answers, `<= 520` char excerpt, `<= 1` comment snippet) while keeping full `zhihuAnswers` untouched in SQLite/UI; trim inputs for `designInlineTry`, `answerDiscrepancyFollowup`, and `matchAnswerable`.
3. **[Completed] Deployment Config & Summit Pre-Warm (`app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`, `.env.production.example`, `scripts/setup-digitalocean.sh`, `scripts/deploy-do.sh`, `README.md`)**:
   - Add `onPrefetchChushan` when user arrives at a bright Summit with `answerableStatus === "idle"` and deduplicate concurrent Chushan calls via `chushanPromiseRef`.
   - Update deployment templates/docs to `minimax/minimax-m3.1-flash` and add safe `0600` `.env.production` auto-migration inside `scripts/deploy-do.sh`.
4. **[Completed] Tests, Verification & Non-Force Sync**:
   - Added 3 `D-052` tests to `tests/jinshan-v4-elevation.test.ts`, ran `npm run typecheck`, `npm test` (`184/184`), `npm run build` + `check-build.mjs`, and `bash -n`, updated `docs/decisions.md` + `docs/tasks/README.md`, and prepared verified non-force sync to `v3/zhihu-lever` & `main`.

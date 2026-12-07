# Plan: End-to-End Inference & Pipeline Latency Optimization (`D-052`)

- **Task ID**: `2026-12-07-002-latency-speedup`
- **Spec Baseline**: `v2` (strict `minimax/minimax-m4` constraint)

## Execution Steps

1. **[R002] Restore `minimax/minimax-m4` Default Everywhere**:
   - Revert `DEFAULT_OPENROUTER_MODEL` in `src/server/lever-model.ts` back to `"minimax/minimax-m4"` while keeping `provider: { sort: "latency", allow_fallbacks: true }`, `getOpenRouterClient` reuse, and `compactJsonSchemaNode`.
   - Revert `.env.production.example`, `scripts/setup-digitalocean.sh`, and `README.md` to `minimax/minimax-m4`, and remove the `.env.production` model-switch migration from `scripts/deploy-do.sh`.
2. **[R002] Eager Primary-Spotlight Pre-Warm + In-Flight Deduplication**:
   - Update `app/components/MountainTrailStage.tsx` so `onPrefetchTry` pre-warms the primary spotlight stop as soon as trail stops load (and continues pre-warming any secondary spotlight when stepped onto).
   - Deduplicate `onPrepareTry` & `onPrefetchTry` in `app/components/JinshanWorkspace.tsx` via `tryPromiseMapRef` so clicking `"进山试一下"` during background pre-warm shares the in-flight promise.
3. **[R002] Update Tests, Records & Non-Force Sync**:
   - Update `D-052` OpenRouter test in `tests/jinshan-v4-elevation.test.ts` to assert `minimax/minimax-m4` default + latency routing + compacted schema hint.
   - Re-run `npm run typecheck`, `npm test`, `npm run build`, and `bash -n`; update `docs/decisions.md`, `log.md` (`R002`), and `docs/tasks/README.md`; commit on `v3/zhihu-lever`, fast-forward `main` & `v4/jinshan-100x`, and push non-force to `origin`.

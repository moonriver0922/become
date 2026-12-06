# Execution Log: Final Freeze Patch (`D-049`)

- Task ID: `2026-12-06-010-jinshan-final-freeze-patch`
- [Spec](spec.md) · [Plan](plan.md) · Current status: `docs/tasks/README.md`

## R001 — Question Background, Calibrated Chushan Recall, Quota Resilience, Stale-State Race Guards & Official Code Freeze

### Start and context
- Time: `2026-12-06 21:29 HKT` – `2026-12-06 21:55 HKT`
- Executor: Antigravity (AI)
- Authorization: Owner explicitly approved (`"对的，然后就是再确保一遍 UI 协调，没有问题，系统正常运转"`) on `2026-12-06 21:27 HKT`; standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`.
- Spec baseline: `v1`
- Initial state: Branch `v3/zhihu-lever` clean at `dd793d9` (synced with `origin/v3/zhihu-lever`).

### Material changes
1. **Optional Official Question Background (`questionDetail`)**:
   - [src/domain/lever.ts](../../../src/domain/lever.ts), [src/server/lever-zhihu.ts](../../../src/server/lever-zhihu.ts), [src/server/lever-app.ts](../../../src/server/lever-app.ts), [src/server/lever-model.ts](../../../src/server/lever-model.ts): raised Hot List `Summary` capture to `600` chars, persisted `questionDetail` on `LeverExploration`, and forwarded `questionDetail` into `compareThought` & `designInlineTry`.
   - [app/components/JinshanWorkspace.tsx](../../../app/components/JinshanWorkspace.tsx), [app/components/QuestionStreamPage.tsx](../../../app/components/QuestionStreamPage.tsx), [app/jinshan.css](../../../app/jinshan.css): displayed `questionDetail` cleanly under the Question title (3-line clamp + `展开全部背景 ▾` toggle when >130 chars; zero placeholder when absent).
2. **Calibrated 3-Query Invitational Chushan Recall**:
   - Raised `chushanInsightSchema.answerableQueries` and `discoverAnswerablePool` from 2 → 3 queries; calibrated `MATCH_ANSWERABLE_INSTRUCTION` toward invitational cross-scenario transfer while continuing to reject spam, gossip, product-shopping ads, and near-duplicates; softened empty copy.
3. **Production Zhihu Quota Resilience (`question_discovery` 100/day → `zhihu_search` 5000/day)**:
   - Live `zhihu-cli quota` probe revealed `question_discovery` has only `100/day` quota (exhausted at `100/100`), whereas `zhihu_search` has `5000/day` (`4929` remaining) and `hot_list` has `100/day`.
   - Added automatic fallback from `question recommend` to `searchZhihuContent` inside `fetchZhihuDiscoverList` when `question_discovery` is exhausted or returns <4 items, and increased `HOT_CACHE_TTL_MS` to 30 minutes so tomorrow's judge traffic remains resilient all day.
4. **Reviewer Section 6 Technical Edge-Case Closure**:
   - Tagged `InlineTryRecord` with `thoughtVersion` (`(exp.thoughtRevisions || []).length`) so revising a thought regenerates fresh micro-practices instead of returning stale pre-edit cached tries ([lever-app.ts](../../../src/server/lever-app.ts), [QuestionStreamPage.tsx](../../../app/components/QuestionStreamPage.tsx), [MountainTrailStage.tsx](../../../app/components/MountainTrailStage.tsx)).
   - Guarded every `store.update` inside `load_answerable` with `latestThoughtText(latest) !== thoughtSnapshot` so in-flight Chushan searches cannot overwrite a newer thought.
   - Added `markZhihuLiveFailed()` in [lever-zhihu.ts](../../../src/server/lever-zhihu.ts) so `zhihuStatus` honestly reverts from `"live_verified"` to `"configured"` when live calls fail.
5. **Regression Tests**:
   - Added `D-049` test suite in [tests/jinshan-active-reading.test.ts](../../../tests/jinshan-active-reading.test.ts) (`171/171` total tests passing).

### Verification & Evidence

| Check | Command / Scope | Result |
| --- | --- | --- |
| TypeScript | `PATH="/opt/homebrew/bin:$PATH" npm run typecheck` | **Pass** (`0` errors) |
| Unit & integration suite | `PATH="/opt/homebrew/bin:$PATH" npm test` | **Pass** (`171/171` passed, `0` failed, `0` skipped) |
| Production build & privacy gate | `PATH="/opt/homebrew/bin:$PATH" npm run build` (`next build` + `scripts/check-build.mjs`) | **Pass** (`1.72s`; zero private traces) |
| Live Headless Chrome QA | Production `next start` + real OpenAI + live Zhihu (even with `question_discovery = 0/100`!) + isolated `/tmp/become-d049-freeze.sqlite` ([browser-report.json](evidence/browser-report.json)) | **Pass** (`0` console errors, `0` overflow, `hasDetailBlock: true`, `discoverNoEmptyDetail: true`, live Chushan matched `"快递丢了,快递公司应该赔偿优惠券么?"` with direct `原问题 ↗`) |

#### Live Screenshot Audit (`evidence/*`)
- [01-hotlist-question-detail-desktop.png](evidence/01-hotlist-question-detail-desktop.png): Real Hot List `美航` question showing clean 210-char official background block (`展开全部背景 ▾`) + real answer (`阿汪 ▲ 482 赞同`).
- [02-summit-calibrated-chushan-desktop.png](evidence/02-summit-calibrated-chushan-desktop.png): Concrete actionable Before→After progression + calibrated cross-domain Chushan transfer (`快递丢了,快递公司应该赔偿优惠券么?`) with direct `原问题 ↗` link.

### Handoff & Official Feature Freeze
- Status updated to `awaiting_acceptance` in [docs/tasks/README.md](../README.md).
- **Feature development is now frozen.** Remaining pre-deadline S3 deliverables: (1) authorized public Demo deployment, (2) final S3 product plan (and optional demo video).

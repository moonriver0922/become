# Task Spec: 「进山 · Become」Final Freeze Patch — Question Background, Calibrated Chushan Recall & Stale-State Race Guards (`D-049`)

- Task ID: `2026-12-06-010-jinshan-final-freeze-patch`
- Spec version: `v1`
- Branch: `v3/zhihu-lever`
- Authorization: Owner explicitly approved (`"对的，然后就是再确保一遍 UI 协调，没有问题，系统正常运转"`) on `2026-12-06 21:27 HKT` following the reviewer's 90/100 freeze recommendation (`dd793d9`). Standing non-force auto-push authorized on `v3/zhihu-lever` per `D-044`. Public deployment starts after owner acceptance of this frozen build.

## 1. Purpose and background

This is the strictly bounded final freeze patch before shifting 100% to public deployment and S3 submission materials:
1. **Optional Question Background (`questionDetail`)**: Carry official Zhihu Hot List background prose (`Summary`, 200+ chars) into the Question view directly below the title (3-line clean clamp + expand toggle; render NOTHING when empty) and pass it into `compareThought` & `designInlineTry`.
2. **Calibrated Chushan Recall & Invitational Threshold**: Expand `answerableQueries` from 2 → 3 queries in `distillChushanInsight` + `discoverAnswerablePool` to widen the live Zhihu candidate pool; calibrate `MATCH_ANSWERABLE_INSTRUCTION` toward invitational cross-scenario transfer (still strictly rejecting spam, gossip, product-shopping, and near-duplicates).
3. **Close Reviewer Section 6 Technical Edge Cases**:
   - Regenerate `inlineTries` cleanly when a user edits their thought (keyed by `thoughtRevisionCount`, preventing stale pre-edit micro-practices from resurfacing after a thought revision).
   - Guard `load_answerable` writes against stale `thoughtSnapshot` races so an older in-flight Chushan call can never clobber a newer thought state.
   - Invalidate `lastZhihuLiveVerifiedAt` on live Zhihu API failures so `zhihuStatus` never stays permanently stuck on `"live_verified"`.
4. **Full UI & Runtime Coherence Check**: Verify `typecheck`, unit tests, `build` + privacy gate, and live Headless Chrome QA (showing real Hot List background prose, concrete domain-specific Before→After shift, live Chushan match, and zero overflow/console errors), then formally freeze feature development.

## 2. Observable acceptance criteria

1. **AC-1 (Question Background)**: Opening a Hot List question renders its official `questionDetail` cleanly under the title (with expand toggle if long) and forwards it to AI; questions without `questionDetail` render zero extra spacing or placeholders.
2. **AC-2 (Calibrated Chushan Recall)**: `distillChushanInsight` supports up to 3 queries; `discoverAnswerablePool` retrieves across all 3 queries; `MATCH_ANSWERABLE_INSTRUCTION` accepts genuine invitational transfer angles while rejecting spam/gossip/duplicates.
3. **AC-3 (Stale-Cache & Race Closure)**: Editing a thought causes `prepare_inline_try` to generate a fresh micro-practice aligned with the updated thought rather than returning a stale pre-edit try; stale `load_answerable` responses cannot overwrite a newer thought; live Zhihu errors reset `zhihuStatus` back to `"configured"`.
4. **AC-4 (Verification & Freeze Push)**: `npm run typecheck`, `npm test`, `npm run build` (privacy check), and live Headless Chrome verification pass with `0` console errors and `0` overflow; verified commit auto-pushed non-force to `origin/v3/zhihu-lever`.

# R002 final read-only review and fix ledger

One fresh gpt-6.2-astra read-only reviewer inspected this revision. No parallel implementation, paid requests, credentials, or participant database reads were delegated. No second review was dispatched. Final unit suite84/84, standalone typecheck and production/private-artifact build all passed after the fix pass.

## Important findings fixed

1. Final: fixed first-unanswered coaching mismatch — explicit latest unanswered turnId through client/request/lease/envelope/commit; exact-turn stale/duplicate regression RED→GREEN.
2. Final: fixed label-guessing draft corruption — explicit structured draft state; legacy and dictated text remain literal; literal reasoning/cache regression RED→GREEN.
3. Final: fixed old autosave crossing practice rounds — afterTurnId guard with latest round; stale-round regression RED→GREEN.
4. Final: fixed recorder reuse across task changes — session/stage/task/practice/round Answer keys and busy cancellation; disposal/late callback regression RED→GREEN.
5. Final: fixed complete private reference exposure in public tables/fields — validation veto, DTO filtering and separate noAnswerLeak semantic review; multiline/private DTO regression RED→GREEN.
6. Final: fixed non-user recorder stop uploading automatically — recorded-unsent state with explicit Send/Discard; time/device stop regressions RED→GREEN.

The reviewer labeled three additional findings Minor. Executor regraded them Important because they directly break the requested paths: table-only quantitative tasks lacked the calculator; Explore voice/typed draft was lost on reload; quota rejection encouraged generic retry. All three have focused RED→GREEN regressions and fixes, rather than deferred polish. All fixes are covered by the final84/84 suite.

## Review boundaries and executor rulings

- Final: Ruling: live provider/build/browser quality was outside reviewer execution — executor ran actual suite/type/build, real guide/coaching/transfer/audit/evaluation, synthetic transcription and native browser checks; a passing review alone proves none of these — cost if wrong: broken real integration despite static review.
- Final: Ruling: hardware microphone/permission behavior was not exercised — fake-port lifecycle tests and synthetic real-provider audio were used to avoid ambient capture; first real device/permission use remains owner verification — cost if wrong: browser/device-specific recording failure.
- Final: Ruling: arbitrary-topic teaching quality, usefulness, user acceptance and real24h retention are not established by AI QA — owner experience and actual delayed human recall remain necessary — cost if wrong: technically passing software may still teach poorly.
- Final: Ruling: upstream provider retention behavior was not audited — the app stores no raw recording in learning data/logs, uses transient requests and Responses store:false; this does not make a provider-side retention promise — cost if wrong: incorrect privacy expectations.
- Final: Ruling: no Git repository exists — preserve authorized workspace/task records instead of inventing commits, merge/PR choices or deleting plan/data folders — cost if wrong: future version recovery is weaker until Git is deliberately established.

No R002 finding remains deferred. Earlier R001 minor findings remain documented in review.md (saved-key model list, partial legacy read-only fields, broad non-evaluation diagnostic category); they were not newly introduced by this revision.

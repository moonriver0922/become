# V2 Phase01 Capability Report

Verified2026-11-30. Phase01 resource validation is complete with a conditional grounding result: real question APIs and document-linked knowledge recall work; retrieval of a verbatim primary-source passage is not demonstrated. The approved canonical-local-source fallback remains necessary before production teaching/evaluation. This is not a completed V2 learning feature.

## Local engineering baseline

- Branch v2/finance-alpha; V1 runtime source remains unchanged from4da614e. Local checkpoint7891453 includes the reuse-first rule and approved planning/reference records; no remote push.
- Existing official CLI0.6.3/Skill0.7.5 reused. No custom HTTP/signature client, dependency or model framework was introduced. See [reuse assessment](v2-reuse-assessment.md).
- Built-in SQLite online backup and independent restore pass integrity, foreign-key and whole-table content checks; files0600/directory0700 under ignored .data/backups. No live migration/source writes.
-84/84 tests, production/private-artifact build and fresh post-build typecheck pass. Initial typecheck failure in duplicate generated LayoutProps was preserved, then corrected by regenerating .next through the build; no runtime source workaround.

## Live API results

| Capability | Actual result | Boundary |
| --- | --- | --- |
| Authentication | Local environment credential accepted by intended quota and business endpoints, Code0 | Browser login is distinct; no key in code/client/tracked evidence and no own-profile sweep |
| Quota | Before: question_discovery100, knowledge500, zhihu_search5000 remaining. After:97/491/4999 | Account-reported deltas3/9/1, not an invoice; do not infer a one-to-one billing rule from CLI invocation count |
| Topic question discovery |3 real title/URL pairs for 市盈率 | Topic relevance, not learner-capability matching; no mastery/risk suitability claim |
| Zhihu search | Real query returned3 community records and HasMore/SearchHashId/Items fields | Search excerpts are not authoritative/full source material |
| Answer summaries | First page2 items; actual NextOffset2 used for a second page1 item with no overlap | Summary only; IsEnd still false/NextOffset3, not all answers fetched |
| Knowledge bases/items | Existing created default base is private; initially empty, then exactly1 approved source file | No unrelated personal/subscription corpus sweep |
| File upload | One explicitly approved1119-byte source excerpt, Code0 in3087ms; upload/list RecallContentID agree | No automatic retry/duplicate upload; approval applies only to the recorded file/base |
| RAG document recall | Base-scoped Chinese query 市盈率 returns1 item with matching KnowledgeBaseID/DocName/RecallContentID | The returned Content equals the provider's item Abstract and is not the verbatim English source passage |
| Negative retrieval | 债券久期的计算公式 returns Code0/zero items | One negative case, not a complete retrieval-quality benchmark |
| Canonical local fallback | Approved local file/hash/public publisher URL are available and map to the exact uploaded document | No production local retriever/source resolver has been implemented yet; belongs to the next slice |

Real example: [PE（市盈率）是什么意思？](https://www.zhihu.com/question/20245733). It was obtained from topic recommendation and used for actual answer-summary paging. Existing answers were never displayed in the learner app; no API result is counted as user-independent evidence or contribution.

## Current contract and provenance findings

The current [official knowledge-search page](https://developer.zhihu.com/docs?key=knowledge_search), inspected through the authenticated browser, requires Content/KnowledgeBaseID/DocName and optionally supplies RecallContentID/OriginUrl. It explicitly states first-use Zhida knowledge initialization is required. This supplements the installed local API reference, which described Content but omitted complete per-document attribution fields.

The live successful response included a matching RecallContentID but no OriginUrl. Local canonical source metadata therefore supplies the public publisher URL; do not pretend the service returned that URL. File OriginUrl, when supplied, may be a download address rather than the original publisher. Preserve that distinction.

The one approved source is [the captured Investor.gov excerpt](../references/finance/pe-source-probe.txt), source ID FIN-SOURCE-INVESTORGOV-PE-PROBE-v1. Upload, item listing and successful RAG agree on the file identity. The content returned by RAG is a Chinese summary identical to item Abstract; it is not an exact quote from the English canonical file. It may be useful for candidate recall, but does not provide the complete formula/conditions or justify an invented exact citation.

Early Chinese long-query and English queries returned empty. A later personal-scope short Chinese query succeeded before the browser initialization visit, and a later same-query designated-base request succeeded too. Timing, language and query changes were not fully isolated; indexing delay or first-use initialization is not an established historical root cause. Do not generalize this one TXT result to every file type or every future request.

## Decision for the first slice

Reuse Zhihu for real questions and optional source-document recall. Resolve document IDs to the verified canonical local source, enforce objective coverage and freeze original text/version/locator before teaching or grading. If no valid local mapping/coverage exists, return insufficient/unavailable rather than treating a provider summary as authoritative primary text. A new retrieval implementation still requires the planned representative-corpus benchmark and minimal adapter; no self-built vector platform is warranted.

Strict remote verbatim grounding remains unmet. The approved local fallback/hybrid strategy permits subsequent work conditionally; this report does not claim local retrieval, node learning or grounded generation is already connected to the product.

## Errors, cost and evidence

All performed calls returned Code0; empty retrieval is a successful transport with insufficient content. No deliberate bad-key/permission/quota-exhaustion test, no automatic request retry, no bulk upload or model request. The official CLI made15 business-command invocations in this run plus two quota reads; reported group usage delta totals13. These observations do not establish the provider's billing/counting implementation. The separate OpenAI500/day setting/model/key were not changed.

Documented error types remain authentication/permission, invalid request, rate/quota, file-processing/parsing and retrieval failure. Error-injection fixtures belong to the real adapter implementation; none is represented as a live error test here.

Sanitized proof: task004 evidence/live-api-verification.json, rag-verification.json, quota-before.json, quota-after.json and quota-delta.json. Full scrubbed CLI responses remain ignored0600 under .data/zhihu-phase01; no secrets or participant originals are copied into tracked evidence.

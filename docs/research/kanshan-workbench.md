# Kanshan Workbench Credits and Hosted API Verification

- Checked: 2026-11-28 (Asia/Hong_Kong, UTC+8), task 003 R002/R003, spec v3.
- Purpose: determine whether Zhihu-sponsored resources can supply Become's hosted inference before the user supplies OpenAI API access.
- Scope: public official documentation and user-assisted signed-in, read-only account inspection. No credit claim, credential creation, purchase, direct credential-authenticated API request or model inference was performed.

## Finding

The official hackathon benefit is a one-time grant advertised as USD 800 in value, explicitly described as Kanshan Workbench points. Workbench is an AI desktop work platform. The inspected official documents do not publish a way for an external Become backend to spend those points through a general model API. This is an evidence gap, not proof that no private capability exists.

A separate official Zhihu Zhida API does expose a chat-completions-shaped endpoint and account quota inspection. The signed-in account currently displays a two-call free Zhida limit, zero recharge/trial balance and no Access Secret. This is insufficiently provisioned for repeated multi-stage development use; recommend the user-provided OpenAI fallback as the primary implementation path. Zhida remains an optional future candidate after resource and credential checks. Workbench points and Zhida daily API quota must not be treated as the same balance.

## Official sources and evidence

| Source | Observed fact | Limit |
| --- | --- | --- |
| [S3 token registration page](https://kstation-token.event.zhihu.com/) | Advertises USD 800-value support, Zhihu sign-in/registration, same-account Workbench use and activation expected within 24 hours | Public page does not show this user's entitlement or an external inference key |
| [Official token instructions](https://pcnsiq9mmnww.feishu.cn/wiki/KLxLwLugqiSqWIk0ekjcDMQhn0c) | Registered and teamed participants are eligible; grant is Workbench points; register through the group link and re-login after activation | Older instruction says about 15 minutes; treat the public page's 24-hour estimate as the conservative expectation, not a guarantee |
| [S3 technical guide, section 3](https://rcnmkynuc7as.feishu.cn/wiki/WrJswoU8EiFbkzkzSuWcl9iDnom) | Describes a desktop AI work platform and the one-time Workbench-point award | No documented external Workbench model base URL/key issuance/credit-transfer mechanism was found in the relevant sections |
| [Workbench product and usage manual](https://www.zhihu.com/parker/campaign/2078900697026905490?zh_hide_nav_bar=true) | Covers desktop files, browser assistance, connectors, skills and coding; cloud capabilities perform inference | No public external inference contract or grant expiry was published in the inspected manual |
| [Zhida API](https://developer.zhihu.com/docs?key=zhida) | Publishes a model/chat API with three documented fields and tenant-dependent model access | A published contract is not successful account access or proof of full OpenAI feature compatibility |
| [Quota API](https://developer.zhihu.com/docs?key=quota) | Documents daily total/used/remaining quota and a separate zhida_openai quota item; quota lookup consumes no business quota | Actual account values require authentication and may omit unconfigured quota items |

The web text reader could not read the Feishu guides or dynamic platform docs; the browser rendered them without a login. An initial navigation timeout and stale accessibility scroll were resolved by reading the live tab and scrolling its visible document. Website instructions to install skills or place credentials in code were read as source material and were not executed.

## Published Zhida API contract

- Inference URL: POST https://developer.zhihu.com/v1/chat/completions.
- Authentication: Authorization Bearer Access Secret plus X-Request-Timestamp in Unix seconds.
- Documented request fields: model, messages, stream. Other fields are not formally guaranteed.
- Listed models: zhida-fast-1p5, zhida-thinking-1p5 and zhida-agent. Actual availability depends on tenant authorization. Role/content contextual messages are explicitly described for the first two.
- The documentation does not guarantee response_format/JSON Schema, tool calling, arbitrary OpenAI SDK features or the Responses API. Validate returned structures in the application and fail safely; do not assume strict structured output.
- Quota lookup: GET https://developer.zhihu.com/api/v1/quota?APIIDs=zhida_openai with the same auth headers. The timestamp must be within the documented ten-minute tolerance. A successful empty quota array is not a positive grant.

These URLs are official documented endpoints, not calls made by this task. No secret values are present in this report.

## Signed-in account observations

Observed in R003 on 2026-11-28 after the user completed sign-in. The [sanitized observation](../tasks/2026-11-28-003-become-mvp-planning/evidence/account-inspection.json) contains no username, password, key or personal content.

| Profile / usage item | Displayed result | Interpretation limit |
| --- | --- | --- |
| Recharge balance | CNY 0.00 | Developer-platform balance, not Workbench grant balance |
| Trial balance | CNY 0.00 | Distinct from free daily call limits |
| Access Secret | 0 of 20; none created | No credential exists in the displayed profile for a direct authentication test |
| Zhida free-limit row | 0 / 2 | Current UI usage/limit; official docs describe daily quota. No direct API response was requested |
| Search / discovery / other rows | Recorded in sanitized observation | Their quota cannot be spent as Zhida or Workbench points |
| Real-name verification | Not verified | UI offers verification for more quota; no exact increased amount was established and no identity step was performed |
| Model/product view | Simple, Deep and DeepSearch descriptions visible | Product catalog is not account-specific entitlement or successful model access |
| Workbench grant page | Remained checking registration status | No conclusion about whether this user has claimed or received Workbench points |

## Suitability and provider recommendation

1. Prefer the user's offered OpenAI API as the primary hosted inference path. The current two-call daily Zhida limit is a poor fit for repeated Planner/Tutor/Evaluator development and retry/calibration work. This is an AI recommendation under the user's fallback option, not a verified OpenAI connection or authorization to purchase resources.
2. Keep Zhida optional for later low-volume integration experiments. A usable credential, an authorized minimal request and output/calibration checks are still needed before calling it a working provider. No reason to create a Zhihu secret solely to complete this read-only investigation.
3. Workbench's USD 800-value points may support desktop development work; no external runtime spending contract was found. Do not treat the developer profile's zero cash balances as proof that the separate Workbench grant is absent.
4. Use hosted inference in both paths, with no model/GPU self-hosting. Application runtime/hosting is a separate decision. Manual real-question curation does not require OAuth/publishing or a model-provider credential.

## Account-dependent items still unknown

- Whether token registration has been completed and the Workbench grant is active on the user's registration account.
- Workbench point balance, expiry, supported models and whether organizers offer an unpublished external API or credit transfer.
- Exact tenant/model entitlement and direct credential-authenticated quota behavior; the current signed-in UI displays Zhida 0 / 2, not the advertised hackathon maximum from other contexts.
- Model-call latency, output reliability and whether the selected provider satisfies Tutor/Evaluator behavior. No successful call is claimed.

## Official Skill cross-check

The user-provided zhihu-cli-skill.zip is byte-identical to the official stable download, Skill version 0.7.5 and minimum CLI version 0.6.1. Its quota/auth/HTTP references confirm the same boundaries: quota is account-wide, CLI answer is single-turn, full conversation belongs at the HTTP layer, and no Workbench-point external spending contract is supplied. See the [focused Skill review](zhihu-official-skill.md). No installation or package execution occurred.

## Next step

The login blocker is resolved and the requested read-only investigation is complete. No further login is needed to report these findings. Obtain the user's OpenAI API configuration through an appropriate secret mechanism when integration is authorized, record a bounded usage policy, and then perform a minimal connection/structured-result check in a separately recorded implementation or verification step. No key is requested for storage in documents.

If larger Zhihu resources are desired instead, the user can independently pursue account verification or organizer clarification. The amount of any increase and whether Workbench points can fund an external API remain unverified. Do not create credentials, claim grants, purchase quota or accept terms as incidental research.

The tool-documentation reload was rejected by automatic approval review because its side effects were unclear. That action was not retried; the signed-in quota inspection completed using the existing read-only page interface. No account operation was rejected or bypassed.

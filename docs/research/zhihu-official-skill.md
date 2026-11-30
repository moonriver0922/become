# Official Zhihu Skill Inspection

- Date: 2026-11-28 (Asia/Hong_Kong, UTC+8), task 003 R003.
- User-provided materials directory: /Users/wangguosheng/Downloads/zhihuhackthon. The user confirmed this is a materials directory, not a request to migrate the project.
- Reviewed archive: zhihu-cli-skill.zip, 107,317 bytes. Skill version 0.7.5; minimum CLI version 0.6.1. The package version is not the installed CLI version.
- Official source: [stable Skill ZIP](https://developer-cdn.zhihu.com/zhihu-cli/releases/stable/skill/zhihu-cli-skill.zip).
- Local and freshly downloaded official archives match exactly: SHA256 33c3925c0c3eb17a6365ca2a97365196a5078848e7e536eb89ae70916ec495f2.
- [Machine-readable inspection](../tasks/2026-11-28-003-become-mvp-planning/evidence/official-skill-inspection.json) · [Account/resource findings](kanshan-workbench.md).

## What it provides

The Skill is a Markdown guide, references and wrapper/setup helpers for the official Zhihu CLI. It does not contain the CLI binary or independently grant model credits. The root guide routes contest/OAuth reading directly to references without requiring CLI installation. Business calls require the appropriate account credential and quota.

| Capability | Relevance to Become | Boundary |
| --- | --- | --- |
| Zhihu and web search | Find economics sources and original community links | Search excerpts are not complete originals; verify material before using it |
| Topic-based question discovery | Obtain real candidate question titles/URLs for the curated pool | Account-interest recommendation is not a learner-capability assessment |
| Question-answer summaries | Inspect available summary text and source links | Summaries are neither complete answers nor independently generated assessment references |
| Zhida answer | Optional low-volume synthesis | CLI answer is single-turn; application multi-turn messages belong at the HTTP boundary |
| Quota lookup | Read actual daily totals, usage and remaining limits | Does not increase or transfer quota |
| Own content/follows/favorites and knowledge services | Available for explicitly requested future tasks | Not needed by default for the accepted P0; no personal-data collection or uploads performed |
| Hackathon/OAuth references | Clarify submission and optional login integration | OAuth is not mandatory for all works; a private single-user pilot need not add it |

## Findings that affect the provider decision

### Quota is shared, not supplied by the Skill

SKILL.md, references/open-platform.md and references/cli.md explicitly state that the current account's live results determine quota. All Access Secrets for an account share quota, and browser effect tests share the direct-API quota pool. Creating extra keys does not multiply the allowance. The HTTP quota table includes a separate zhida_openai item.

The signed-in browser displayed Zhida 0 / 2. Installing this package cannot by itself turn that into the Workbench grant or an event maximum from another context. Workbench is only mentioned as a contest benefit whose claim/use details require official confirmation; the inspected archive does not add an external Workbench inference contract.

### CLI answer is narrower than application conversation

references/cli.md lines 252-269 define answer with one query and a model/stream option. For multiple messages or full request parameters, that reference directs developers to the raw HTTP API. references/http-api.md lines 520-638 document the same endpoint and model/messages/stream-only guarantees already found in the live docs. Do not equate transport similarity with full OpenAI schema/tool/Responses support.

### Access Secret and OAuth are different

CLI use concerns the Access Secret owner's account. The hackathon OAuth reference separates application App ID/App Key, user OAuth tokens and Access Secret. Basic OAuth login/profile does not require Access Secret; authorized content-list access may require both credentials. Being signed in to the website is not CLI authentication, and no Access Secret has been created in this task.

The Skill recommends protected credential storage and stdin-based input rather than writing secrets into code. Its initialization documentation also describes own-content requests for validation, so initialization is more than unzipping files and may consume a business allowance. This task only inspected sources and did not initialize anything.

## Recommended use in this project

Use the official Skill as a developer/agent-side source-discovery aid when installation and credential setup are requested. Search and question discovery can help assemble a small pool that is then manually verified, preserving the accepted manual-source MVP. This does not add live retrieval, account profiling or publication to the product.

Keep the learner-facing Tutor/Evaluator behind the planned server-side model gateway. Given the inspected current quota, OpenAI API remains the recommended primary inference path, using the user's offered fallback. The package does not remove the need for an actual configured provider and later authorized connectivity/calibration checks.

If direct Zhihu calls are added to a deployed application later, follow the relevant official HTTP contract on the server. Do not ship the developer's Skill, secret store or Access Secret to the browser. Separate source retrieval, hosted inference and application login in both design and verification.

## Coverage and limits

Read the full manifest, root SKILL.md, open-platform.md, hackathon.md, hackathon-oauth.md and run.sh. Read CLI auth/quota/answer/error sections and HTTP Zhida/question/quota sections; searched all archive text entries for Workbench/credit/API/publishing references. Source names and hashes are in the inspection record.

This is a focused static documentation/wrapper inspection, not a complete security audit of the installer, renderer, all references or CLI binary. No script was run, binary installed, key created, personal content read through the CLI, file uploaded, quota spent or model called. The separate IP material ZIP was not modified.

## Installation follow-up (task 004)

The user subsequently authorized installation/configuration. Skill 0.7.5 and compatible CLI 0.6.3 are installed on this Mac; see [setup evidence](../tasks/2026-11-28-004-zhihu-skill-setup/evidence/installation.json). The official installer verified the release binary. Post-install status reports authentication false, and its optional update check was unavailable due to a network error; this does not undo successful installation. A local masked setup field now supports secure stdin/Keychain initialization when the user supplies Access Secret. No authenticated CLI request has yet been performed. Earlier static-review statements describe that historical research run, not the current installation state.

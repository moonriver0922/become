# GitHub Update Synchronization Specification

- Task ID:2026-12-01-001-github-update
- Version:v1 /2026-12-01 UTC+8
- Authorization: owner explicitly requested “先同步 github 更新” on2026-12-01. This authorizes publishing current reviewed project updates to the existing private repository.
- [Plan](plan.md) · [Log](log.md) · [Prior repository setup](../2026-11-30-001-private-github-sync/spec.md)

## Goal and scope

Synchronize the current local V2 development branch and maintenance records to moonriver0922/become, preserving Git history and private visibility. The working tree starts clean at47db7c9 on v2/finance-alpha; main is the earlier source baseline. Reuse Git/SSH for exact local-object transfer and the connected GitHub tool for repository metadata. Do not synthesize replacement commits via remote content APIs.

No code/product change, main merge/default-branch switch, force push, public deployment, release, collaborator change or upload of excluded local data. Existing product experience acceptance remains pending.

## Acceptance

| ID | Observable result |
| --- | --- |
| S-01 | Origin/account/repository and current remote refs are checked; target remains private and current branch history is preserved. |
| S-02 | Outgoing commit objects contain no tracked local credentials, learner database/audio or other excluded paths; actual configured credential values are checked locally without printing them. |
| S-03 | Current branch is pushed without force; final GitHub remote ref equals local HEAD and the working tree is clean. |
| S-04 | Spec/plan/log and task index identify actual checks, synced scope and limitations; no product acceptance is inferred from Git synchronization. |

## Discipline impact and verification

Product/Design: not applicable, no flow/scope/UI change. Engineering: Git history and branch synchronization only. Testing: outgoing object/path/secret checks, proportionate offline suite/typecheck/artifact checks and exact remote-ref equality. Maintenance: current authorization, preserved private visibility and resumable synchronization receipt. No paid model calls or repeat live learning/retention tests are needed.

Main remains unchanged unless separately requested. Non-fast-forward errors trigger inspection rather than force-push. Authentication/privacy failures block publication until resolved through existing authorized access.

# Private GitHub Repository Specification

- Task ID: 2026-11-30-001-private-github-sync
- Spec version: v1 /2026-11-30 UTC+8
- Authorization: owner explicitly requested organizing the current project, creating a GitHub repository and setting it private, then synchronizing it. Creation, local Git initialization, commits and push are authorized for this task.
- [Plan](plan.md) · [Log](log.md)

## Goal and scope

Create a reproducible, organized source snapshot of Become in a new private repository under the verified owner account. Preserve current product behavior, credentials and participant data locally. Include source, dependency lockfile, safe configuration template, English collaboration/product/design/engineering/testing/operations/task records, and the supplied product design artifact. Review retained evidence before upload; exclude machine state, credentials, recordings, learner data, generated build output and redundant third-party bundles.

## Acceptance

| ID | Check | Expected result |
| --- | --- | --- |
| AC-01 | Inspect staged snapshot/ignore rules | Source/docs/config template/lockfile included; secrets, databases, recordings, caches and node_modules excluded. No real learner data in uploaded evidence. |
| AC-02 | Inspect project overview/setup/status | README links current workflow and actual implementation/limits; new checkout setup documents local API key configuration and500/day limit. |
| AC-03 | Run unit/type/build checks | All necessary checks pass or actual failures are recorded and addressed before synchronization. No paid API calls needed. |
| AC-04 | Create and inspect GitHub repository | Repository belongs to verified moonriver0922 account, is private from creation, and main matches local committed source. Existing unrelated repositories are never overwritten. |
| AC-05 | Verify synchronization and records | Remote main commit matches local HEAD; clean tracked worktree; task evidence and repository link recorded; user acceptance remains pending. |

## Discipline impact

Product: record actual MVP scope and pending experience acceptance. Design: documentation navigation only; no UI change. Engineering: Git/remote/ignore boundaries, reproducible installation. Testing: source snapshot safety and existing full checks. Maintenance: private remote backup/versioning and local-only secret/data guidance.

## Decisions and risks

Use become as the repository name, consistent with package/product; if an unrelated repository already exists, use a clear unique become-zhihu-hackathon name rather than overwrite it. Prefer connector for supported GitHub operations; repository creation requires CLI or signed-in browser fallback. Local Git identity already matches the verified owner and uses their GitHub noreply email. Do not add CI, releases, public deployment, licenses, new features or external collaborators. Scan staged content without printing secret values. Raw historical evidence may contain participant outputs despite an ignored database, so file-level review is required.

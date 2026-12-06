# Repository and Local Data Boundaries

## Ownership and synchronization

The owner authorized a new private GitHub repository on2026-11-30. [moonriver0922/become](https://github.com/moonriver0922/become) was created private through the authenticated official UI and synchronized on branch main using the existing verified SSH identity. Origin is git@github.com:moonriver0922/become.git. The synchronization task records actual visibility and remote commit equality; do not infer a successful future push from a local commit alone. The local project remains in its original directory. Git stores source, the lockfile, safe environment template, original product design DOCX and reviewed English development records.

Use Node22 from .nvmrc, copy .env.example to .env.local, run npm ci, then npm run dev. Paste/validate a personal official API key in local Settings. No saved key or learning history is available from GitHub. See README for normal verification commands.

## Local-only material

- .env.local and any other .env files except .env.example.
- .data, SQLite databases/sidecars, real learner outputs and recordings.
- node_modules, .next, coverage, logs, incremental compiler state and machine/agent configuration.
- Derived product-document QA renders/font probes. The original editable DOCX remains versioned.
- Account-inspection evidence and raw historical V1 application-state snapshots. These remain on disk; ignoring is not deletion or redaction of local originals.

Historical task logs are preserved. Their local-only evidence links may not resolve in a fresh checkout; they are historical observations, not newly executed tests. Reviewed test outputs, synthetic QA summaries and design/review records can be versioned after inspection. Private visibility does not justify uploading credentials or participant data.

## Future changes

Continue using task specs/plans/logs and keep the task index authoritative. Make focused local commits; push only within explicit authorization for the current task. This task authorizes the initial private sync, not all future publication, deployment, repository visibility changes or uploads of excluded data. Never force-push or overwrite unrelated remote history during routine sync. Verify git status and the staged file list before committing.

## Owner-authorized V2 update /2026-12-01

The owner explicitly requested synchronizing the current GitHub updates. Publish the existing v2/finance-alpha commit history plus reviewed synchronization records to the same private origin, with normal non-force Git/SSH push. Keep main/default-branch/visibility/collaborators unchanged. The branch includes the technical reference, Phase01 verification and the source-backed Finance starter/final integrity fixes. README points users to the V2 branch so a default-main clone is not mistaken for this update.

Actual outgoing-data checks, offline verification and remote-ref equality are recorded in [the update task](tasks/2026-12-01-001-github-update/log.md). This dated instruction authorizes this update; future unrelated pushes still need current authorization. Product acceptance remains independent of source synchronization.

## Owner-authorized V2 self-complete UX sync / 2026-12-03

On 2026-12-03 14:44 HKT, the owner explicitly requested a milestone consolidation including pushing the repository, converging documentation, and recording a durable retrospective (`2026-12-03-002-milestone-consolidation-retrospective-and-push`, `D-029`). Publish the `v2/self-complete-ux` commit history plus consolidation/retrospective records to the same private origin (`git@github.com:moonriver0922/become.git`) using a normal non-force Git/SSH push (`git push --set-upstream origin v2/self-complete-ux`). Keep `main` (`4da614e`), `v2/finance-alpha` (`2fc184c`), private repository visibility, and collaborators completely unchanged.

Actual outgoing-blob secret/path scan results, offline verification (`119/119` tests, `typecheck`, `check:artifacts`), and remote-ref equality are recorded in [the consolidation task log](tasks/2026-12-03-002-milestone-consolidation-retrospective-and-push/log.md). This dated instruction authorizes this milestone sync only; future unrelated pushes, branch merges, or visibility changes still require explicit owner authorization. Product acceptance of pending UX tasks remains independent of source synchronization.

## Standing auto-sync authorization for `v2/self-complete-ux` / 2026-12-03 (`D-031`)

On 2026-12-03 15:59 HKT, the owner explicitly instructed: `"以后改完自动同步到 github"`. Going forward, after verified local changes are committed on `v2/self-complete-ux`, automatically run a normal non-force push (`git push origin v2/self-complete-ux`) to private `origin` (`git@github.com:moonriver0922/become.git`) after verifying clean status, passing checks, and zero excluded paths or secret leaks. Hard boundaries remain strictly unchanged: never force-push, never touch `main` or `v2/finance-alpha`, never change private visibility or collaborators, never upload local `.env*`/`.data`/SQLite/audio files, and never deploy publicly without separate explicit authorization. Product acceptance remains independent of GitHub synchronization.

## Standing auto-sync authorization for `v3/zhihu-lever` / 2026-12-06 (`D-044`)

On 2026-12-06 18:44 HKT, the owner explicitly instructed: `"推送 github，以后完成后自动推送"`. Going forward, after verified local changes are committed on `v3/zhihu-lever`, automatically run a normal non-force push (`git push origin v3/zhihu-lever`) to private `origin` (`git@github.com:moonriver0922/become.git`) after verifying clean status, passing checks, and zero excluded paths or secret leaks. All hard boundaries remain strictly unchanged: never force-push, never touch `main`, `v2/finance-alpha`, or `v2/self-complete-ux`, never change private visibility or collaborators, never upload local `.env*`/`.data`/SQLite/audio files, and never deploy publicly without separate explicit authorization. Product acceptance remains independent of GitHub synchronization.

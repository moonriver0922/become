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

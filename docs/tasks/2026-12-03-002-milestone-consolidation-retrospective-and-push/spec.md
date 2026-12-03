# Milestone Consolidation, Owner Feedback Retrospective & Authorized Repository Push Spec

- Task ID: `2026-12-03-002-milestone-consolidation-retrospective-and-push`
- Spec version: `v1`
- Date: `2026-12-03` (Asia/Hong_Kong, UTC+8)
- Status: tracked in [Task Index](../README.md)
- Authorization: Owner explicitly requested on 2026-12-03 14:44 HKT: `"做一次阶段性的整理吧，包括：1. 推送仓库；2. 文档的落实与收敛；3. 复盘与记录。我跟你反馈这些问题，你是一定要有一个记录的，这样我们才知道自己是一个成长型团队。"`

## 1. Purpose

Consolidate the 2026-12-01 through 2026-12-03 `v2/self-complete-ux` evolution (`D-024` through `D-028`) into a single aligned documentation baseline, establish a durable team-learning retrospective and owner feedback register so recurring product/engineering blind spots compound into lasting standards, audit all outgoing Git objects for privacy/secret safety, and push `v2/self-complete-ux` cleanly to the private GitHub remote without altering `main`, `v2/finance-alpha`, repository visibility, or local data boundaries.

## 2. Scope

### In Scope
1. **Retrospective & Owner Feedback Register (`MC-01`)**: Create `docs/reviews/v2-self-complete-retrospective.md` recording every major owner feedback cycle, engineering root-cause incident, architectural/content paradigm shift, permanent guard/test added, honest unresolved gaps, and next-stage growth rules (preserving key verbatim Chinese owner quotes alongside English analysis per `AGENTS.md` Section 2).
2. **Documentation Convergence (`MC-02`)**: Align `README.md`, `AGENTS.md`, `docs/specs/knowledge-aesthetics-standard.md` (v1.1 absorbing `D-028` rigor/real-case/glossary/recap rules), `docs/architecture.md`, `docs/operations.md`, `docs/repository.md`, `docs/project-status.md`, `docs/decisions.md` (`D-029`), and `docs/tasks/README.md` so there is zero drift across entry points and discipline records. Preserve honest `awaiting_acceptance` states on unaccepted product tasks.
3. **Outgoing History Privacy Scan & Offline Verification (`MC-03`)**: Inspect every outgoing commit and blob in `origin/v2/finance-alpha..HEAD` (`2fc184c..HEAD`) for excluded paths (`.env*`, `.data/`, backups, audio, caches), actual configured secret values (loaded read-only in memory without printing), credential-like patterns, and oversize files; run fresh `npm test`, `npm run typecheck`, and `npm run check:artifacts`.
4. **Authorized Non-Force Private Push (`MC-04`)**: Fetch remote refs, push `v2/self-complete-ux` non-force (`git push --set-upstream origin v2/self-complete-ux`) to `git@github.com:moonriver0922/become.git`, confirm exact remote/local ref equality via `git ls-remote origin`, and verify `origin/main` (`4da614e`) and `origin/v2/finance-alpha` (`2fc184c`) remain untouched.

### Out of Scope
- Merging `v2/self-complete-ux` into `v2/finance-alpha` or `main` (not requested).
- Changing repository visibility, collaborators, branch protection, or deploying publicly.
- Modifying runtime product code, tests, `.env.local`, or `.data/become.sqlite`.
- Spending live paid OpenAI API calls.
- Granting future blanket push authorization beyond this dated consolidation push.

## 3. Acceptance Criteria

- **MC-01 (Retrospective & Growth Ledger)**: `docs/reviews/v2-self-complete-retrospective.md` accurately traces all feedback & incident loops from Dec 1 to Dec 3 with real dates, commit hashes, verbatim owner critique anchors, root causes, permanent guards, and honest open limitations, and is linked from `README.md` and `AGENTS.md`.
- **MC-02 (Documentation Convergence)**: `README.md`, `AGENTS.md`, `docs/specs/knowledge-aesthetics-standard.md` (v1.1), `docs/architecture.md`, `docs/operations.md`, `docs/repository.md`, `docs/project-status.md`, `docs/decisions.md` (`D-029`), and `docs/tasks/README.md` are internally consistent, reflect the actual `119/119` test baseline and `v2/self-complete-ux` capabilities, and honestly distinguish `accepted` vs `awaiting_acceptance` tasks.
- **MC-03 (Pre-Push Privacy & Offline Integrity)**: Outgoing-history scan over all commits/blobs after `2fc184c` reports `0` excluded paths, `0` actual secret matches, `0` credential-like leaks, and `0` unexpected binaries; fresh `npm test` (`119/119`), `npm run typecheck`, and `npm run check:artifacts` pass.
- **MC-04 (Verified Non-Force Push)**: `git push --set-upstream origin v2/self-complete-ux` succeeds without force; `git ls-remote origin` proves `refs/heads/v2/self-complete-ux` equals local `HEAD`, while `refs/heads/main` (`4da614e...`) and `refs/heads/v2/finance-alpha` (`2fc184c...`) remain untouched.

## 4. Five-Discipline Impact

- **Product**: Crystallizes owner product taste, depth, rigor, and anti-"plastic" feedback into permanent standards and retrospective lessons.
- **Design**: Updates `knowledge-aesthetics-standard.md` to v1.1 with on-demand glossary popovers, real-case framing, micro-missions, and Before→After mastery contrast.
- **Engineering**: Reconciles `architecture.md` with actual `v2/self-complete-ux` modules (`network-tuning.ts`, `glossary.ts`, `instant-guides.ts`, 12-node pack, `zhihu/questions.ts`, `ConceptExplorer.tsx`) without changing code.
- **Testing**: Re-verifies the full `119/119` test suite, typecheck, and artifact privacy boundary alongside outgoing Git blob scanning.
- **Maintenance**: Documents the 2026-12-03 authorized private branch sync in `repository.md` and `operations.md`, preserving multi-agent branch isolation and local-only secret/DB boundaries.

## 5. Risks & Open Decisions

- **Risk**: Accidentally pushing local secrets, `.data` snapshots, or overwriting `v2/finance-alpha`/`main`. **Mitigation**: Programmatic scan of every outgoing Git blob before pushing + explicit single-branch non-force push (`origin v2/self-complete-ux`).
- **Open Decision (Owner)**: Whether/when to merge `v2/self-complete-ux` into `v2/finance-alpha` or `main`, and final product acceptance of `2026-12-02-003` and `2026-12-03-001` after local restart trial.

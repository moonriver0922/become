# V2 Phase01 Execution Plan

**Goal:** Reuse existing infrastructure, create a recoverable V2 baseline and prove real platform capability.
**Architecture:** Existing Next/Node/SQLite/OpenAI stack; official Zhihu CLI for validation; built-in SQLite online backup; no new product component/dependency until compatibility is demonstrated.
**Spec:** [Phase01](spec.md), [approved V2 baseline](../../specs/become-v2-candidate.md).

Execute sequentially using writing-plans/executing-plans discipline and the task log as ledger. This phase has no runtime feature implementation; use concrete restore/probe checks rather than artificial unit tests mirroring documentation. If product code becomes necessary, update scope and use TDD. No worktree/branch deletion or main merge; no remote push.

- [x] 1. Record scope approval and reuse-first rule; update AGENTS.md and affected V2/status documents. Inventory local modules/installed CLI and public OSS before choosing new components.
- [x] 2. Create v2/finance-alpha in the existing checkout, preserving pending authorized reference/planning work; checkpoint reviewed docs/config. Use sqlite3.Connection.backup on a consistent read snapshot;0600 ignored backup and restored copy; compare deterministic whole-table fingerprints and integrity.
- [x] 3. Run baseline npm test, npm run typecheck and npm run build sequentially as needed; reuse existing locked dependencies. Review only sanitized metadata, not participant answer text.
- [x] 4. Configure local Zhihu credentials with owner help if absent, then use the official absolute CLI path for a bounded auth/quota/discovery/search/answer-summary probe. Inspect actual fields/pagination and stop on auth/permission/rate limits. No default profile/creator reads.
- [x] 5. Inspect only needed knowledge bases/items. Reuse accessible known material if attributable; otherwise prepare one exact source-file/base upload for owner approval. Verify actual passage/source mapping; do not upload the event guide as Finance knowledge.
- [x] 6. Record capability/reuse/error matrix and live results; preserve unmet gates explicitly. One sequential fresh final review if deliverables are complete, with no delegated implementation or secret/participant reads. Verify docs/links/ignored paths, commit focused local records and hand off for phase acceptance.

## Review focus

- Live SQLite/WAL backup must produce a valid independent restore; copying only a live main file is insufficient.
- Missing Access Secret cannot be substituted by browser login or the saved OpenAI key.
- Public source snippets are not guaranteed per-passage provenance; no invented attribution.
- Upload is a distinct side effect requiring exact file/base approval; timeout is not proof of failure or permission to repeat.
- Public OSS reuse must account for Node/TypeScript/Chinese text/license/maintenance and actual need; avoid adding a stack just to satisfy a module name.

# V2 Phase01 Specification

- Task ID: 2026-11-30-004-v2-phase01
- Version: v1 /2026-11-30 UTC+8
- Authorization: owner approved Finance-first with general fallback, Phase01 followed by a three-core-node alpha slice; eight-node expansion follows a usage gate. Owner additionally requires explicit inspection/reuse of local implementations and public/open-source/GitHub solutions, with minimal modifications and replacement only for demonstrated incompatibility.
- [Plan](plan.md) · [Log](log.md) · [Approved V2 baseline](../../specs/become-v2-candidate.md)

## Goal and boundaries

Record reuse-first execution rules in AGENTS.md, establish a safe V2 branch/backup baseline and verify actual Zhihu auth/discovery/search/answer-summary/knowledge/quota capabilities before choosing adapters. Reuse the installed official CLI for probes and Python/SQLite's built-in online backup API rather than new clients or backup infrastructure. Preserve all V1 originals, credentials, current model,500/day model budget and existing feedback/voice behavior. No beta expansion, full frontend rewrite, public deployment or GitHub push.

## Acceptance

| ID | Observable result |
| --- | --- |
| P1-01 | AGENTS.md explicitly requires checking local implementations plus online public/open-source/GitHub components first, compatibility review, maximal reuse and minimal changes; incompatible replacements need a recorded rationale. |
| P1-02 | Dedicated V2 branch and focused baseline commit; ignored0600 SQLite backup restored to an isolated file, integrity/content fingerprint checks pass without modifying live originals. |
| P1-03 | Existing baseline tests/typecheck/build pass; reuse assessment names actual project modules, public candidates and why they are reused/adapted/deferred. |
| P1-04 | With valid credentials, real bounded topic discovery/search/answer-summary/quota calls produce sanitized contract samples and an actual question URL. Missing auth/permission is a failed/pending gate, not fabricated success. |
| P1-05 | A designated knowledge base returns a passage attributable to a known professional source. Any upload requires an exact approved file/base; no automatic upload/retry. Missing remote provenance triggers an explicit conditional/local-fallback decision, not a claim remote RAG passed. |
| P1-06 | Capability/limit/error report, actual evidence and task handoff distinguish live versus documented/fixture/not-run checks; no key/raw participant data in tracked evidence. |

## Discipline impact

Product: validate resources for the approved first slice; no claim V2 is built. Design: no UI changes. Engineering: branch/backup/config and official CLI probes only. Testing: existing checks, restore rehearsal, actual contract samples and fail-closed gates. Maintenance: durable task ledger, source/version/permission/budget boundaries and reuse policy.

## Dependencies and decisions

CLI0.6.3 and Skill0.7.5 are installed/compatible; current local auth is not configured. Browser sign-in is not Access Secret authentication. Optional update check was unavailable; do not auto-upgrade. Owner must provide a local secret through an ignored protected file/keychain, not Git/chat. Keep the established project directory and use its dedicated branch; no extra worktree relocation is needed for this resource-validation phase. Complete independent work while authentication is pending.

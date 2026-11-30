# Official Zhihu Skill Setup Specification

- Spec version: v1
- Created: 2026-11-28 (UTC+8)
- [Plan](plan.md) · [Log](log.md)

Install the inspected vendor Skill and compatible CLI in the current user's Codex environment. Configure authentication when a secret is available; do not misreport installation as authenticated initialization. User explicitly authorized installation/configuration and MVP development on 2026-11-28.

## Scope and acceptance
- AC-01: Vendor ZIP hash and archive paths verified; install exactly one zhihu Skill in the Codex skills directory without overwriting an existing installation.
- AC-02: Official setup verifies the binary; status reports compatible CLI and actual authentication state.
- AC-03: Provide secure local credential instructions. Once supplied, initialize using stdin/Keychain and minimal authorized verification; no secrets or personal content in evidence.
- AC-04: Record versions, paths, commands, limitations and next steps in English.

## Discipline impact
Product: developer-side curation only; no expanded runtime scope. Design: not applicable. Engineering: host Skill/CLI and credential boundary. Testing: hash, status and authenticated verification if possible. Maintenance: repeatable setup and safe secret storage.

## Risks and dependencies
Access Secret has not been supplied. Website login is separate from CLI authentication. Installation is authorized; no purchases, publication, personal knowledge uploads or automatic credential generation are included.

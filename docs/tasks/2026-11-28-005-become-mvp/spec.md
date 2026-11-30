# Become MVP Implementation Specification

- Spec version: v2
- Created: 2026-11-28 (UTC+8)
- [Plan](plan.md) · [Log](log.md)

Implement the accepted three-page private desktop Web MVP under the product specification. The user explicitly said to follow the plan, install/configure the official Skill and start MVP development on 2026-11-28. OpenAI will be supplied by the user. This authorization supersedes the earlier no-code boundary for future work; historical research records remain unchanged.

## Scope and acceptance
- AC-01 (M-01/02/10): Chinese Explore and Studio support bounded stock-price/market-cap diagnosis, guided practice and genuinely fresh independent checks; requesting help invalidates independent eligibility.
- AC-02 (M-03/06/07): Immutable submissions, validated rubric results, atomic/idempotent evidence and real-time recall preserve historical achievements and current consolidation status.
- AC-03 (M-04/05): Explicit source provenance, honest matching gaps, voluntary saved/copy/open-link contribution; never imply publication.
- AC-04 (M-08/09): Persistent private records, draft/checkpoint recovery, cancellation/retry, loopback-only access and cascading deletion/reset.
- AC-05 (M-10/12): Server-only OpenAI configuration, strict validated outputs, bounded calls, explicit unconfigured/error states and model-data notice. A live smoke test remains dependent on the user's key/model and is not replaced by mocked evidence.
- AC-06 (M-11/12): Operated Chinese desktop flow, meaningful automated checks, production build, reproducible commands, English documentation and durable execution evidence.

## Discipline impact
Product: implement accepted bounded unit and expose validation limits. Design: three pages, responsive readable Chinese UI, all feedback/save/error states. Engineering: TypeScript/Next.js, SQLite, hosted OpenAI gateway, curated content. Testing: domain/storage/provider contract tests, browser flow and build. Maintenance: local startup, limits, credentials, data backup/deletion and known limitations.

## Dependencies and choices
Node 22.23.2/npm 10.9.8 are available. AI selects Next.js/React/TypeScript and node:sqlite for a single local process. The fresh project has no Git repository or existing application to isolate; keep work in the user's designated workspace, with no push/deployment. Local API credentials are the user's responsibility; all independent implementation proceeds before handoff. Real delayed retention requires a later actual-time pilot. Source candidates must be verified or excluded from real matching.

## Version history
v1 / 2026-11-28: initial implementation scope, authorized by the user's latest instruction.

## v2 / 2026-11-28

User requested paste-only setup instead of editing environment files, explicitly selected official OpenAI, GPT-6.1 Sol and high reasoning. Add an inline local settings dialog with a password field, server-only ignored mode-0600 storage, and explicit bounded connection test. Official docs verify model ID gpt-6.1-sol and reasoning.effort=high. Output ceiling is adjusted to 8192 and timeout to 120s for the selected reasoning model; no automatic retries. No change to learning evidence criteria.

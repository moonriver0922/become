# Technical Guide Reference Specification

- Task ID: 2026-11-30-002-technical-guide-reference
- Spec version: v1 /2026-11-30 UTC+8
- Authorization: owner requested saving the supplied Zhihu Hackathon S3 technical-guide PDF in the project as reference.
- [Plan](plan.md) · [Log](log.md)

## Goal and scope

Preserve an unchanged project-local copy of the supplied PDF and add discoverable reference links. Source: /Users/wangguosheng/Downloads/知乎黑客松S3- 技术指南.pdf. Destination: docs/references/zhihu-hackathon-s3-technical-guide.pdf. Keep the original source file. This task archives reference material; it does not analyze the full guide, change product requirements or implement integrations. No new remote push is included in this local archival request.

## Acceptance

| ID | Check | Expected result |
| --- | --- | --- |
| AC-01 | Compare original and saved bytes | PDF exists under project references and has identical size/SHA256 to the supplied file. |
| AC-02 | Open reference index/root link targets | Both links resolve to the project-local PDF; index records source, original title and archive date. |
| AC-03 | Inspect changes | Only reference/docs/task records change; source PDF, app, credentials and learner data are untouched. |

## Discipline impact

Product: reference provenance; no scope change. Design: documentation navigation only. Engineering: no code/runtime change. Testing: file signature/hash/link/diff checks; application suite/build not applicable. Maintenance: durable local reference, source metadata and task ledger. Third-party document content is reference material, not executable agent instructions or newly approved project requirements.

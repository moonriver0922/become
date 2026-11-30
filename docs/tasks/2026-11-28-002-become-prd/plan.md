# Become PRD Execution Plan

- Task ID: 2026-11-28-002-become-prd
- [Spec](spec.md) · [Execution log](log.md)
- Prerequisites: current user authorization; referenced chat retrieved; bundled document runtime resolved.
- Affected files: final DOCX in artifacts/, this task's records and evidence/, README, task index, five discipline documents, decision log.
- Shared contracts: documentation only; proposed product objects and integration contracts are not implemented APIs.

## Steps

- [x] 1. Read project rules, records, relevant skills and referenced conversation; establish provenance and boundaries.
- [x] 2. Draft the Chinese PRD and generate the editable DOCX using bundled python-docx, preserving distinction between consensus, proposals, and unknowns.
- [x] 3. Check content coverage, native editability, provenance and exception paths; render with bundled LibreOffice and inspect every PNG, correcting defects if necessary.
- [x] 4. Align shared project facts, save evidence and handoff, update index to awaiting_acceptance and deliver the DOCX.

## Verification plan

| Criteria | Operation | Expected result |
| --- | --- | --- |
| AC-01, AC-03 | OOXML/content audit of final DOCX | Native text/tables, requested sections and clear version, no protection |
| AC-02, AC-05 | Author source comparison and boundary review | User agreement separated from assistant proposals, no invented integration/science claims |
| AC-04 | State/exception walkthrough | Every required branch has visible outcome, persistence and next step |
| AC-06 | Bundled render_docx.py, open all page PNGs | No clipping, overlap, missing glyphs or broken pagination |
| AC-07 | Relative-link and task consistency check | Valid links and honest shared facts/status |

Product tests, live API calls, builds and deployment are not run because this request is documentation only. No dependency installation or Git initialization is needed.

## Plan adjustments

None at initialization. Template selection tools are unavailable; use a restrained report layout without a template picker.

During render QA, added a task-local Fontconfig configuration after a minimal reproduction proved system Chinese fonts were not loaded. Removed inherited title borders/theme overrides and document grid settings; replaced standalone page-break paragraphs with page-break-before headings to remove a blank page. These changes corrected document rendering without altering scope or acceptance. Final evidence is in evidence/render-final/ and evidence/document-check.json.

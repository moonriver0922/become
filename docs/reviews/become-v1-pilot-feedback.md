# First Pilot Feedback and Implementation Audit

- Date: 2026-11-28 (UTC+8).
- Authority: the user's first actual trial and subsequent clarification. V1 has **not** been accepted.
- [Revision task](../tasks/2026-11-28-006-general-learning-design/spec.md) · [General prompt design](../specs/general-learning-workflow.md)

## User-confirmed corrections

The product is a reusable learning function. The learner's interest is a runtime variable, not a topic the product owner must select for development. The owner should not have to provide a sample question so AI can hard-code its answer. The user explicitly rejected that clarification request.

AI must perform the substantive work: infer/clarify the useful outcome, plan learning, select meaningful applications, adapt support/difficulty and evaluate a different form of independent application. The first pilot's arithmetic examples and renamed numerical exercises do not meet this intent. An arbitrary subject whitelist, an unmotivated toy scenario and a universal flow with only the lesson title swapped are unacceptable.

The main UI should give the next useful instruction concisely. Model names and engineering explanations belong in settings/details. The owner or learner should be able to configure supported models; the earlier Sol/high preference is a default, not a permanent product restriction. Ability-based live Zhihu question discovery remains a later milestone.

## Traceability audit

| Intended value | Current implementation | Finding and correction |
| --- | --- | --- |
| Curiosity -> useful action | Regex accepts a few economics keywords and opens one fixed goal | The specification was narrowed around a fixture instead of preserving general topic entry. Generate the goal from runtime interest and learning intent. |
| AI-guided learning | Fixed explanation plus optional bounded coach | AI is an accessory. Put contextual planning, explanation choice and adaptive feedback in the core workflow. |
| Adult relevance | Fictional companies with no purpose beyond multiplying two numbers | Computational ease displaced learning value. Ask what decision or real activity the concept helps with, then generate an appropriate application. |
| Independent transfer | Same price/share-count table with new names/numbers | Unseen IDs prove data novelty, not learning transfer. Change the reasoning operation, representation, constraints or decision context. |
| Inspectable, reliable evaluation | Structured provider output, numeric veto and immutable originals; generic external error | Record safe failure categories/metadata, preserve originals and verify recovery using the actual failed attempt. Do not infer reliability from selected successful fixtures. |
| Relevant real questions | Two curated Zhihu links; no authenticated runtime search | Skill installation is tooling setup. The app currently has curated matching only; live retrieval is not integrated. |
| Configurable AI | Hard-coded model, conspicuous model labels | Put provider/model/reasoning defaults and capability checks in settings. Use neutral product language during learning. |
| Clear guidance | Many persistence/privacy/implementation explanations appear together | Use a short primary instruction, visible progress and progressive disclosure; keep technical diagnostics out of the ordinary flow. |

## What prior verification actually proved

R002 exercised one narrow content pack, its fixed schemas, real model calls and persistence/recovery. It did not validate a general learning system, adult appeal, meaningful transfer or the user's experience. The prior “full flow passed” was a functional checkpoint, not product acceptance. The first user trial exposed both a real evaluation interruption and product-level shortcomings.

## Present failure investigation

The failed attempt remains saved and pending. The old failure record contains only a generic message, so its original HTTP status/network cause cannot be reconstructed. A read-only replay of the same original returned HTTP 200 with an undetermined judgment. This proves current connectivity and safe handling of insufficient evidence, not the historical cause or permanent provider reliability. R003 adds categorized failures and allowlisted local diagnostics without raw answers, credentials or response bodies.

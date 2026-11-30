# General Learning Development Plan

- Design proposal, not completed implementation: [workflow design](../specs/general-learning-workflow.md).
- Shared prompt: [general learning policy](../prompts/general-learning-system.md).
- Retain the existing single app and server-side hosted API; replace the content-specific contracts rather than adding services.

## 1. Restore reliable evaluation

Complete task 005 R003: categorize provider failures, store safe diagnostics, preserve the real original and verify recovery. Do not use the redesign to hide an unresolved failure.

## 2. Introduce a general learning artifact boundary

Define versioned LearningPlan/LearningTask/Attempt/Assessment contracts with free-form outputs and optional task-specific fields. Preserve immutable legacy records and their content/rubric versions. Test arbitrary topic input and a missing optional preference before implementing consumers.

## 3. Make planning and guidance substantive AI work

Invoke the shared policy with plan/guide stage prompts. Generate one useful goal and first action from runtime interest; adapt support from actual attempts. Cache/freeze generated artifacts. Remove the economics regex, single fixed goal and stock-specific fields from the new-session path. Verify held-out cross-topic inputs and meaningful preference changes.

## 4. Generate and validate transfer

Generate an independent task with private reference/criteria and an internal transfer rationale. Compare its operation/representation/purpose with practice exposure; reject numerical reskins. Test contamination, unsupported criteria, generation errors and exhausted retries before integrating evidence promotion.

## 5. Simplify the learner interface and configure models

Use one primary action at a time, a compact workspace and on-demand details. Move model/provider/reasoning settings and technical diagnostics to settings. Query the account's available model IDs server-side; verify selected-model request compatibility. Keep owner defaults and explicit overrides, without exposing credentials or silently switching providers. Build and operate the actual flow, including a deliberately unsupported model setting.

## 6. Verify the revised product, not only the plumbing

Run the same workflow across unseen fields, compare different goals and levels, and inspect whether independent tasks require transfer. Perform real interruption/retry and persistence checks. Let the owner judge adult relevance, usefulness, clarity and agency. Keep human acceptance separate from HTTP success and fixture scores.

## 7. Add live Zhihu matching later

After authenticated source access and the general capability contract exist, retrieve original real questions and rank by demonstrated ability, prerequisites and suitability. Preserve source provenance, empty results and voluntary manual contribution. Installing a Skill is not acceptance evidence for this runtime integration.

## Completion evidence

Each implementation task records spec version, prompt/task/model versions, concrete runs, failure details without sensitive content, tests/build/browser observations and remaining limits. Keep original user attempts; do not silently migrate old evidence to a new rubric or claim real retention from test clocks.

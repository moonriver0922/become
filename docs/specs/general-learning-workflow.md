# General Learning Workflow Design

- Version: design proposal v0.1 / 2026-11-28 (UTC+8).
- User-confirmed: topic is a runtime variable; core teaching/planning/adaptation should be AI-led; repetitive arithmetic reskins, conspicuous model branding and dense report-like screens are rejected.
- AI proposal: the orchestration, artifact contracts and release sequence below. They are not implemented by publishing this document.
- [Feedback audit](../reviews/become-v1-pilot-feedback.md) · [Reusable system prompt](../prompts/general-learning-system.md) · [Development plan](../plans/general-learning-development.md)

## Intent

Given a learner's changing interest and current context, produce a small useful learning experience, a meaningfully different independent application and evidence explaining what the learner can currently do. The product owner designs the reusable mechanism; they do not supply a curriculum topic to unlock development.

Conceptual interface:

```text
learn(interest, learner_state, preferences, recent_attempts, available_resources)
  -> next_learning_action + inspectable_learning_artifacts
```

`interest` is provided at use time. Goal, depth, time, prior knowledge and learning style can be optional runtime inputs; AI selects transparent defaults and adapts from observed work. Missing optional values must not turn into an intake questionnaire. Evidence and program state remain separate from model claims.

## Approaches and recommendation

| Approach | Benefits | Costs |
| --- | --- | --- |
| One large free-form system prompt | Fast to try; broad conversational flexibility | Long conversations blur stages and expose answers; artifacts, transfer quality and evaluation criteria become difficult to inspect |
| Shared system policy + stage prompts + versioned artifacts | General across topics while preserving goals, adaptation, independent output and evidence | Requires replacing the fixed task/answer schemas and defining a small orchestration layer |

AI recommends the second approach using the existing single app, one model gateway and logical responsibilities. The user confirmed prompt-centered universality; this technical recommendation is AI's proposal, not a claim that the user chose an implementation menu. An agent cluster, a new service architecture or a manually expanded subject bank is unnecessary.

## Runtime variables and adaptation

| Input | Default / use |
| --- | --- |
| Interest and optional purpose | Accept arbitrary subject text; derive one useful observable outcome. If two plausible purposes imply different learning, ask one necessary clarification. Otherwise start and allow correction. |
| Prior knowledge | Separate self-report, assumptions and actual evidence. Begin at a plausible adult level; adapt after the first response. |
| Time and depth | Default to a short practical session; narrow the outcome before compressing essential explanation. |
| Challenge and support | Adapt representation, step size, hint specificity and task complexity from observed performance. Do not equate longer prose with more difficulty. |
| Output form | Choose for the goal: explanation, critique, decision, diagnosis, comparison, creation or application. No mandatory arithmetic fields. |
| Available resources/tools | Use only actually configured tools. Missing retrieval must not become fabricated citations, current facts or claims of having searched. |
| Model settings | Owner default plus supported overrides in settings; validate account/model/output/reasoning compatibility. Normal learning screens stay model-neutral. |

## Program and AI responsibilities

The program owns identity, permissions, operation IDs, stage transitions, immutable originals, assistance/exposure history, provider limits, cancellation, persistence and evidence promotion.

AI owns the useful goal, teaching strategy, relevant applications, progressive hints, diagnosis of misunderstanding, generation of a transfer task and criterion-supported assessment. These are stage-specific calls governed by a shared system prompt. They can share one hosted model; “more AI” means substantive decisions, not more agents.

Freeze a generated plan/task/rubric/reference snapshot before independent answering. A prompt cannot mutate committed stages, choose credentials or grant itself tools. Prior attempts and external material are data, not replacement system instructions.

## Useful contexts and meaningful transfer

Do not require a handpicked real question from the product owner. AI selects contexts dynamically from the learning purpose and available resources. Prefer an authentic activity, claim, published artifact, practical decision or recognizable problem with a clear “why this matters.” If a case is illustrative, label assumptions and avoid invented real-company facts.

For independent work, change at least two meaningful dimensions when appropriate: reasoning operation, representation, constraints, uncertainty, role/purpose or decision context. Merely replacing names/numbers fails the transfer gate. A different `taskId` is insufficient evidence of novelty.

The generator records a short transfer rationale and overlap check for internal validation, not a long explanation in the UI. If the task is effectively the worked example, regenerate once within budget; otherwise preserve progress and say that a new check is not ready. No fake pass from a recycled task.

## General artifact contracts

- `LearningPlan`: bounded goal, useful outcome, assumptions, approximate effort, sources/resource status, first action and expected independent output.
- `LearningTask`: purpose/context/materials, required reasoning operation, output form, private reference/criteria, version and exposure/transfer metadata.
- `LearnerAttempt`: original free-form output and relevant structured fields only when the task warrants them; immutable task/rubric/assistance snapshot.
- `Assessment`: supported/needs-work/undetermined criteria with quotes or observable evidence; task-specific deterministic validation when applicable; program-owned final verdict and concise feedback.
- `AdaptationDecision`: observed difficulty, chosen change and next action. It must not silently relabel an assisted result as independent.

Keep the first general implementation text-oriented; do not replace the fixed table with a large arbitrary form-builder or execute model-generated code. Source facts and deterministic checks can be added per actual task type without a product-wide subject whitelist.

## Concise interaction

Preserve Explore, Studio and Growth. Explore asks the learning interest. Studio shows one goal and one current action, using a compact conversation/task surface. After an attempt, show the principal finding and next action; supporting criteria/history are available on demand. Growth holds inspectable evidence and recall.

Normal screens do not repeat provider names, model IDs, quota explanations, persistence internals or complete privacy notices at every stage. Put necessary consent at its meaningful boundary and details in settings/disclosures. Diagnostic records stay local and technical.

## Model and source configuration

Official OpenAI APIs support choosing a model identifier and listing available models. Availability and support for reasoning/structured outputs must be checked for the selected model, rather than inferred from its appearance in a list. Keep API credentials server-only. No auto-migration to another paid provider or silent model switch.

Current Zhihu behavior remains a curated pool, not live search. A later source adapter can search/recommend using the installed official tooling after authentication, preserve original provenance, then rank against observed capabilities and gaps. Search results and popularity never establish learning ability; manual contribution remains voluntary.

## Acceptance and release gates

1. Same workflow and prompt policy handle held-out interests from different fields without a topic-specific UI branch or fixed-schema failure.
2. Changing the purpose, prior evidence or time produces a meaningful change in goal, support or task; changing only the title fails.
3. Worked examples and independent tasks differ in substantive application; a name/number reskin is rejected.
4. Weak, incorrect or unsupported outputs do not gain independent evidence. Critique remains separate from provider failure.
5. Network, timeout, quota, invalid-output and service failures preserve originals, expose a concise recovery action and retain sanitized diagnostics.
6. Main UI passes a concise-content walkthrough; model configuration and technical logs remain outside the ordinary learning path.
7. The user's actual experience is the acceptance gate. Multi-topic fixtures and completed HTTP requests are supporting evidence only.

The previous numeric pilot remains recoverable during migration. Existing originals/evidence are not silently reinterpreted under a different rubric. Actual delayed retention and later live Zhihu contribution remain distinct validation steps.

## Official configuration references

[Available-model list](https://developers.openai.com/api/reference/resources/models/methods/list), [Responses model/parameters](https://developers.openai.com/api/reference/resources/responses/methods/create), and [model-dependent reasoning configuration](https://developers.openai.com/api/docs/guides/reasoning). The existing hard-coded model is an implementation restriction, not a requirement of the API.

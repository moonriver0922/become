# Decision Log

Record lasting choices that affect multiple tasks or collaboration. Include context, decision, rationale, source, and impact. Distinguish explicit user decisions from AI implementation choices. Keep superseded decisions and link their replacements.

Ordinary implementation details belong in task logs; this is not a tool-call transcript. Entries below were translated to English during R002 without changing their historical meaning.

## D-001: Human-AI responsibilities

- Date: 2026-11-28 (UTC+8).
- Source: the user's explicit project-setup request.
- Decision: the user owns direction and acceptance; AI owns execution across Product, Design, Engineering, Testing, and Maintenance.
- Rationale: a personal demo needs complete responsibilities without five separate teams or heavy process.
- Impact: AI owns execution and records, but cannot invent product direction or user acceptance.

## D-002: Collaboration foundations before product selection

- Date: 2026-11-28 (UTC+8).
- Source: the user's explicit project-setup request.
- Decision: establish AGENTS.md, workflow, task specs, and execution tracking first; choose the product later.
- Impact: do not create an application or preselect the stack in this task. An undecided product does not block documentation delivery.

## D-003: Task directories and append-only run history

- Date: 2026-11-28 (UTC+8).
- Source: AI's document-organization choice within authorized scope; final user acceptance remains pending.
- Decision: each task has spec.md, plan.md, and log.md. docs/tasks/README.md owns current status. Continuations append runs.
- Rationale: support discovery, recovery, and traceability without recreating requirements every session or losing failures.
- Impact: small tasks may be concise; explain non-applicable disciplines. Future tooling migrations preserve task IDs and evidence.

## D-004: English project files, Chinese conversation

- Date: 2026-11-28 (UTC+8).
- Source: the user's explicit follow-up preference.
- Decision: translate existing project documents into English and use English for future project files; continue conversations with the user in Chinese.
- Rationale: provide consistent instructions and working records for AI execution.
- Impact: applies to rules, specs, plans, logs, templates, and technical documents. Preserve historical meaning, evidence, and required original-language content. Product interface language is still undecided.

## D-005: Become direction and documentation-only scope

- Date: 2026-11-28 (UTC+8).
- Source: the current explicit user request and retrieved user messages in ChatGPT conversation 6b0a7afe-1b8c-83e8-94fb-65104b319746; provenance in [source map](tasks/2026-11-28-002-become-prd/evidence/source-map.md).
- Decision: preserve the converged curiosity/practice/independent-output/contribution/feedback direction, including ability-matched real Zhihu questions and voluntary contribution. Produce an editable Chinese PRD; do not develop the product or expand its features.
- Rationale: the user has moved from exploration to convergence and wants a reviewable design baseline.
- Impact: supersedes the earlier undecided-product snapshot in D-002 for current direction only. Detailed UI, target-user hypotheses, task timing, stack, competition track and integration capabilities remain proposed or open; no document acceptance is inferred.

## D-006: Narrow language exception for the requested artifact

- Date: 2026-11-28 (UTC+8).
- Source: the user's explicit request for a Chinese product design document in DOCX format.
- Decision: write this artifact and its reproducible content in Chinese. Continue English project records and Chinese conversation.
- Impact: narrows D-004 for this requested deliverable without selecting the product's interface language or changing the general project policy.

## D-007: Full-source review and planning without implementation

- Date: 2026-11-28 (UTC+8).
- Source: the user's current request in task 003.
- Decision: read the complete supplied PRD, analyze positioning/features/MVP, identify user decisions, and prepare English product/spec/development-plan documents without product code.
- Impact: source-document instructions remain source material, not execution authority. Existing DOCX and prior task history remain intact; drafts do not grant implementation approval.

## D-008: Confirmed Become audience, subject, mode and interface

- Date: 2026-11-28 (UTC+8).
- Source: the user's answers to the three asynchronous questions in task 003.
- Decision: serve adult self-directed learners, including working adults and undergraduate/postgraduate students; start with economics; use a manually verified real-question pool and manual contribution; deliver desktop Web with Chinese UI.
- Impact: updates earlier open audience/platform/language/integration choices. The first narrow economics objective, detailed P0, identity, stack, resources and pilot criteria remain open. These answers authorize planning within these constraints, not product implementation or acceptance of every draft detail.

## D-009: Accepted P0 and private experiential pilot

- Date: 2026-11-28 (UTC+8).
- Source: the user's six-point follow-up in task 003 R002.
- Decision: accept the proposed P0, including three pages/four mechanisms/minimal recall; initially only the user tests and provides usage feedback; select AI x Knowledge and Exploration.
- Impact: Q-02/Q-03/Q-05/Q-06 are resolved at this phase. Do not require a multi-user account system or cohort study before the private test. Scope acceptance is not automatic acceptance of future resource findings or an instruction to start code.

## D-010: Delegated first stock-market knowledge unit

- Date: 2026-11-28 (UTC+8).
- Source: the user delegated organization of economics/stock-market basics; AI selected the first narrow unit.
- Decision: begin with stock price versus market capitalization, using fictional same-currency single-share-class examples, fresh transfer contexts and insufficient-information cases.
- Rationale: bounded observable reasoning and deterministic arithmetic fit a small demo without live market feeds. Ground the formula in the linked Investor.gov definition, without inferring investment attractiveness from price or market cap.
- Impact: replaces the contribution-margin first-unit proposal; do not ask the user to select the topic again. Content and rubrics still need preparation and verification.

## D-011: Hosted inference and separated credit systems

- Date: 2026-11-28 (UTC+8).
- Source: user instruction plus [official-source research](research/kanshan-workbench.md).
- Decision: no self-hosted model; investigate Zhihu resources first, with user-provided OpenAI API as fallback. Workbench points and separate Zhida API quota are not treated as interchangeable.
- Impact: published API shape is verified as documentation, but actual account quota/model access, successful inference and suitability remain unverified. Application hosting is a separate future choice. Account assistance is authorized; do not store secrets or silently create new access.

## D-012: Primary inference recommendation after account inspection

- Date: 2026-11-28 (UTC+8).
- Source: user-assisted read-only developer profile/usage inspection in task 003 R003; sanitized observations are linked from the research report.
- Observation: the signed-in account shows Zhida 0 / 2 in its free-limit table, CNY 0.00 recharge/trial balances, and no Access Secret. Workbench grant status did not return a result. Product model descriptions are not proof of usable model entitlement.
- AI recommendation: use the user's offered OpenAI API as the primary inference path for repeated multi-stage development; keep Zhida optional. This uses the user's fallback option but does not claim a supplied OpenAI credential or successful call.
- Impact: the login blocker is resolved and no further account change is necessary for this research. No key, claim, purchase, verification change, model inference or application code was performed. Provider configuration and a later authorized connectivity/calibration check remain necessary.

## D-013: Official Skill as a source-discovery aid

- Date: 2026-11-28 (UTC+8).
- Source: user-requested inspection of the official archive in the provided materials directory, confirmed to match the stable official download.
- Finding: Skill 0.7.5 requires CLI >= 0.6.1, shares existing account quotas, and documents single-turn CLI answers versus multi-message HTTP application access. It does not add a Workbench-point inference wallet.
- Recommendation: use its search/question-discovery capabilities as a developer-side aid to the accepted manually verified question pool when setup is explicitly requested. Keep learner-facing teaching/evaluation behind the planned model API gateway. No live-retrieval feature, installation or credential change is added to P0 by reading it.
- Impact: preserve OpenAI as the recommended primary inference path; archive provenance and static-review coverage are recorded in the focused Skill review. The supplied Downloads directory is an event-materials source, not a project migration.

[Workflow](workflow.md) · [Foundation task](tasks/2026-11-28-001-collaboration-foundation/spec.md) · [PRD task](tasks/2026-11-28-002-become-prd/spec.md) · [Planning task](tasks/2026-11-28-003-become-mvp-planning/spec.md)

## D-014: Authorized local implementation and provider setup

- Date: 2026-11-28 (UTC+8).
- User explicitly authorized official Skill installation/configuration and MVP development; user supplies OpenAI API.
- AI selects Next.js/React/TypeScript, Node 22.23.2/npm, local node:sqlite and loopback-only startup. Runtime provider calls use a required configurable model ID, server-only keys, 30 calls/day, 1600 maximum output tokens, 30s timeout and no automatic retries by default. These are configurable ceilings, not a monetary budget guarantee.
- Recall default is 24 actual hours, disclosed in UI, with finite fresh contexts. No public release, purchases or stock recommendations. Missing credentials block live acceptance only.
- Fresh workspace has no Git repository or existing application; keep the designated project in place. Project task logs are the durable execution ledger; no redundant scratch workflow or parallel implementation.

## D-015: User-selected model and paste-only onboarding

- Date: 2026-11-28 (UTC+8).
- User rejected manual environment editing and explicitly chose official OpenAI, Sol 6.1, high reasoning. Official model documentation confirms gpt-6.1-sol and reasoning.effort=high.
- Implement a local masked settings field, server-only mode-0600 ignored storage and explicit connection test. Optional Zhihu Access Secret setup uses CLI stdin and macOS Keychain, with minimal official verification and no personal-content output.
- Supersede D-014's initial 1600-token/30s ceilings with 8192 maximum output tokens including reasoning and 120s timeout. Keep 30 calls/day and zero automatic retries. Actual live calibration is pending credentials.

## D-016: Final feedback follows program verdict

- Date: 2026-11-28 (UTC+8).
- Live testing reproduced a concept-positive model summary alongside a program-vetoed arithmetic result. Final summaries now derive from the committed verdict; failed arithmetic gives the correct calculation/comparison after submission. Legacy display normalizes the summary without rewriting originals or historical evaluations.
- R002 used real gpt-6.1-sol/high calls and isolated QA persistence. Nine AI-issued request attempts remained within existing local ceilings; no inference-credit purchase, publication or model change occurred.

## D-017: Universal prompt-centered learning after rejected pilot

- Date: 2026-11-28 (UTC+8); source: the user's first pilot feedback and explicit correction to the sample-topic question.
- Topic is a runtime variable. Do not require the owner to choose a development theme, manually curate a sample question or expand a fixed topic bank as the generalization strategy.
- The user requests substantive AI planning/teaching/adaptation, useful adult contexts, meaningful transfer beyond changed names/numbers, concise product copy and configurable model settings outside the normal flow. Later live Zhihu matching remains separate from the current curated pool.
- The proposed shared system policy/stage prompts/general artifacts and staged plan are documented in task 006; they are not yet a running general implementation. V1 is not accepted.

## D-018: Safe failure diagnosis without invented historical cause

- R003's exact original replay and browser retry completed; the old provider failure remains unclassified because V1 stored only a generic message. Do not infer a specific network or server cause from that generic string.
- Add concise categorized error messages and local allowlisted metadata, excluding raw messages/headers/answers/credentials. Preserve originals and prevent evidence on failed/uncertain assessment; keep zero automatic retries and the existing limits.

## D-016: Universal runtime learning and conservative transfer validation

- Date: 2026-11-28. Source: the owner's explicit approval to implement the general prompt/workflow in task007.
- Decision: arbitrary topic/time/depth and actual diagnosis/practice drive the same model-backed pipeline. No subject whitelist or fixed numeric answer fields. Hosted model/effort settings are validated before saving; original selected defaults and credentials persist.
- AI implementation choice: additive generic snapshot tables and read-only V1 archive preserve real records; leases/operation hashes protect asynchronous calls; final structured streamed results commit only after validation. Separate semantic review can veto transfer but cannot grant evidence.
- Live evidence: a model approved an equivalent email exercise despite novelty instructions. For this MVP the program additionally requires a different output form, substantive operation/representation dimensions and non-overlapping exposure checks, including at submission. This is conservative: potentially valid same-form transfer may be rejected. Relax only with stronger calibration.
- Resources: daily30 request ceiling and per-call120s timeout remain. Any temporary additional QA budget requires explicit owner approval; no hidden retries or automatic model fallback.

## D-017: Owner-authorized200-call ceiling

On2026-11-28 the owner explicitly set the request upper limit to200, superseding D-016's30-call resource limit and the temporary10-call proposal. The saved key/model remain unchanged; per-request120s timeout and zero automatic retries remain. This is a local request-count ceiling, not a currency or account-wide budget.

## D-018: Owner-approved verified model default

On2026-11-28 the owner explicitly approved gpt-6.2-sol/medium for personal trial after its real transfer and quote-supported final assessment passed. This supersedes the initial6.1-sol/high default; it does not reinterpret old model-stamped artifacts. The existing key remains unchanged. Runtime settings still validate proposed alternatives before persistence.

## D-019: Practice feedback, structured work and deliberate voice send

On2026-11-28 the owner requested strong correct/on-track feedback, meaningful advancement, readable numerical work, microphone input and a500-call/day limit. R002 verified readiness was already true but ignored in the UI. Canonical feedback now drives the primary next action; private reference wording is not an exact-match key. A new numeric method need not mimic the worked reference if it demonstrates the required understanding.

AI implementation choices: optional structured field entry alongside free reasoning; literal structured drafts and exact turn/task identities; a non-eval arithmetic scratchpad; MediaRecorder with API transcription and editable text. Device/limit stop does not itself consent to upload; explicit Send/Discard is provided. Real ambient audio is not used for AI QA. These are pilot scope choices; sophisticated timing/intonation analysis, real-time streaming speech and automated mastery claims are not implemented.

## D-020: Owner-authorized private source repository

On2026-11-30 the owner explicitly requested organizing the project, creating a GitHub repository with private visibility and synchronizing the source. Use the verified moonriver0922 account and product name become unless an unrelated collision requires a unique name. Preserve the existing working directory. Include source/lockfile/safe configuration template/design and development records; exclude credentials, learner databases/audio, account observations, raw historical state snapshots and derived caches/renders. Initial Git commits and private push are authorized for this task; public publication, new collaborators, deployment and future unrelated pushes require their own authorization.

## D-021: Approved V2 slice and reuse-first execution

On2026-11-30 the owner approved the reviewed incremental V2 baseline: Finance-first with general exploration retained, Phase01 platform validation followed by the profit/EPS/P-E core slice with honest prerequisite handling, and eight-node expansion only after using that slice. The owner explicitly clarified that reuse includes public/open-source/GitHub solutions and local prior implementations. Before new work inspect compatible existing modules/tools/components, prefer minimal adaptation, and document demonstrated incompatibility before building anew. No public deployment, future GitHub push or arbitrary knowledge-file upload is included.

## D-022: Phase01 actual RAG result and canonical grounding

On2026-11-30 actual Zhihu discovery/search/answer paging and one approved private knowledge upload succeeded. A designated-base query returns the uploaded document ID, but its Content is identical to the provider Abstract, not the canonical primary-source passage; OriginUrl is absent. Executor decision within the approved fallback policy: reuse remote source-document recall, resolve its identity to a verified canonical local source and freeze that text/version before teaching/evaluation. Missing mapping/coverage fails closed. Do not label remote summaries as verbatim authority, or claim the local retriever is already implemented. Earlier empty retrievals remain evidence, without an unproven indexing/initialization root-cause claim.

## D-023: Source-backed starter before learner-node scheduling

On2026-11-30 the approved first Finance slice reuses existing general stages/SQLite JSON snapshots, Zod and hosted gateway. MiniSearch7.2.0 with native Chinese segmentation supplies verified local quote/editorial passages; this is the explicit local fallback, not native verbatim Zhihu RAG. Explicit node selection freezes source/node/rubric versions; generic topic input remains unconstrained. Canonical criteria are program-controlled and generated guide/transfer declarations must reference sufficient supplied passages. Independent evaluation reads its immutable task snapshot; source updates cannot retrospectively change that standard. The first slice does not certify prerequisites or convert legacy/session evidence into learner-node mastery. No SQL engine migration, vector service or additional source upload is introduced.

## D-024: Self-complete low-friction story-card learning, real-question bookends, and isolated Judge Tour

- Date: 2026-12-01 (UTC+8).
- Source: owner's explicit product/design review and confirmations (`1A`, `2A`, `3A`, interactive story-card teaching, self-complete long-term loop, and dedicated Judge Tour).
- User-confirmed direction:
  1. Replace repetitive free-text test-taking in early stages with low-friction binary intuition hooks (`A/B`, `Yes/No`) embedded inside progressive interactive explanation cards (everyday analogy -> dual-column underlying mechanism -> discriminating binary check -> collectible Mental Lens card) so learners absorb real principles without blank-page fatigue.
  2. Keep the final independent transfer meaningful yet lightweight (`1A`): structured stance/checkpoint selection plus 2-3 sentences of spoken or typed reasoning in the learner's own words, preserving exact-substring quote verification and producing a genuine personal Zhihu answer draft.
  3. Frame primary entry points around relatable, high-curiosity real Zhihu business/wealth pitfalls (`2A`, e.g., profit-vs-cash-flow blowups, equity/option dilution, low-P/E value traps) backed by verified Zhihu URLs and canonical sources, while retaining arbitrary free-topic/question exploration under the same low-friction card workflow.
  4. Make the product self-complete across all six long-term claims: curiosity entry (adapted for both new and returning learners), principle-first teaching, deterministic capability growth/Mental Lens deck/24h retention, quote-backed feedback, start-to-finish Zhihu question bookends with voluntary manual contribution, and immutable evidence records.
  5. Prioritize competition completeness (`3A`) and provide an isolated **Judge Tour** (`评委导览通道`) so hackathon reviewers can experience and inspect the full 5-act loop, architectural X-Ray (source hashes, anti-reskin transfer gate, exact-quote evaluator), and multi-profile/24h-due state transitions within 3 minutes without polluting real learner data or fabricating human retention claims.
- Impact: refines the V2 roadmap (`D-021`/`D-023`) into a unified, self-complete experience and sprint specification (`docs/specs/become-v2-self-complete-design.md`) tracked in task `2026-12-01-002-self-complete-design`. Preserves existing OpenAI model/key/500-day ceiling, SQLite transaction safety, canonical source hashes, and manual-only external sharing.

## D-025: Editorial Knowledge Aesthetics, Explorable Micro-Simulators & Cognitive Revision Trails

- Date: 2026-12-02 (UTC+8).
- Source: owner's explicit acceptance of research task `2026-12-02-001-knowledge-aesthetics-research` and selection (`整体更偏向 A 吧，后面第二个都推进，第三个沉淀`).
- User-confirmed direction:
  1. **Editorial Tone (Option A)**: Adopt *The Economist* / 《晚点》 / *Matt Levine* calm, peer-level, concrete editorial voice across all copy, prompts, and feedback — eliminating both dry textbook exam framing and cheap tabloid finance-course vocabulary (`照妖镜`, `排雷`, `暴雷`, `躺赢`, `热门实战`, juvenile pizza/bun-shop analogies, cheerleading praise, and noisy keyword-pill confetti).
  2. **Explorable Micro-Simulators (Phase 2)**: Embed lightweight, zero-dependency React + SVG interactive mechanisms directly inside flagship micro-lessons (`FIN-LEVERAGE` 2x daily-reset volatility path simulator; `FIN-PROFIT` accrual-profit vs. cash-collection timing explorer; also showcased in Judge Tour) so learners manipulate real parameters and witness counterintuitive mechanics directly before formal terms are named.
  3. **Cognitive Revision Trail (Phase 3)**: Project deterministic 3-layer personal cognitive records (`origin/source facts -> initial intuition -> calibrated understanding -> independent verification`) in `learner-model.ts` and render a calm **Cognitive Evolution Archive (`认知演变档案`)** in `Growth.tsx`, preserving *how* and *why* understanding shifted across sessions.
- Impact: governs `docs/specs/knowledge-aesthetics-standard.md` (elevated to accepted baseline) and authorizes execution in `2026-12-02-002-knowledge-aesthetics-elevation` on branch `v2/self-complete-ux`. Preserves all 106 original baseline tests, canonical source SHA-256 hashes, OpenAI settings/caps, `.data/become.sqlite` records, and zero unauthorized pushes.

## D-026: Acceptance of Knowledge Aesthetics Elevation & Next Direction — Progressive Level Ladder, Topic Expansion & Zhihu Platform Leverage

- Date: 2026-12-02 22:30 (UTC+8).
- Source: owner's explicit acceptance of `2026-12-02-002-knowledge-aesthetics-elevation` (`"不错，这次体验好多了"` / `"先对这次的工作做一个验收"`) and next-phase product direction.
- User-confirmed direction:
  1. **Progressive Learner Level & Adaptive Friction (`Level 1` -> `Level 4`)**: Track the learner's real growth history into explicit progressive levels (structurally clear like Duolingo, while preserving Option A editorial restraint — derived honestly from demonstrated evidence, never fake XP streaks). Each level adapts (a) which questions/curiosity hooks are surfaced first to minimize entry friction and spark desire to respond, and (b) terminology depth — Level 1 avoids unexplained academic jargon and relies on concrete everyday/market contrasts, while higher levels progressively unlock formal financial/academic vocabulary and multi-variable reasoning.
  2. **Topic Diversity, Knowledge Base Expansion & Official Zhihu Integration**: Substantially widen topic breadth beyond the initial 5 Finance nodes by curating additional verified primary-source articles/knowledge entries and leveraging the existing official `zhihu-cli` APIs (`question recommend`, `search`, `answer summary`, optional private knowledge recall with canonical local grounding) to bring diverse, lively real-world questions and community viewpoints into the learning loop.
- Impact: marks `2026-12-02-002-knowledge-aesthetics-elevation` as `accepted`; authorizes scoping and design of the next task (`2026-12-02-003-tiered-growth-and-topic-expansion`) while preserving all 106 original baseline tests, `FIN-PROFIT`/`FIN-EPS`/`FIN-PE` core chain, Option A voice discipline, and local-only commits until push is explicitly authorized.

## D-027: Soft Mastery Ladder (Lv.1–Lv.4), 12-Node Pan-Finance Knowledge Library & Read-Only Zhihu Platform Synergy

- Date: 2026-12-02 22:35 (UTC+8).
- Source: owner's explicit answers (`A1`, `A2`, `A3`) in task-scoping alignment.
- User-confirmed scope:
  1. **Soft Mastery Ladder (`A1`)**: Compute honest learner level (`Lv.1` -> `Lv.4`) deterministically from verified progress (`learner-model.ts`). Use `learnerLevel` to adapt homepage recommendation order, growth progress header, and LLM prompt terminology depth (`Lv.1` avoids unexplained textbook jargon; `Lv.3–Lv.4` progressively engages institutional vocabulary) while never hard-locking curious learners out of higher-level topics.
  2. **12-Node Pan-Finance Knowledge Library (`A2`)**: Expand canonical `pack.json` from 5 to 12 verified real-world nodes across `Lv.1–Lv.4` (adding `FIN-INFLATION`, `FIN-BOND-RATE`, `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-DIVIDEND-TRAP`, `FIN-INDEX-FEE`, `FIN-DIVERSIFY` alongside existing 5 nodes while keeping `FIN-PROFIT`, `FIN-EPS`, `FIN-PE` as the 3 `core` nodes and `FIN-OWNERSHIP` at `nodes[0]`), backed by authoritative public primary sources with SHA-256 passage hashes, verified Zhihu URLs, 0ms instant A/B Option A editorial guides, expanded zero-dependency interactive SVG micro-simulators in `ConceptExplorer.tsx`, and a readable in-app canonical brief/article viewer.
  3. **Full Read-Only Official Zhihu Synergy (`A3`)**: Leverage configured `zhihu-cli` across all three read-only endpoints (`question recommend`, `search zhihu`, `question answers`): level-matched topic radar + live Zhihu search for high-vote Q&A/columns on Explore, plus lazy, bounded retrieval of 2–3 real Zhihu answer summaries (`communityDebate`) when exploring a Zhihu question to spark genuine urge to respond — strictly isolated from canonical grading sources and `learnerProse` exact-quote verification, and strictly manual-copy only (zero auto-posting).
- Impact: governs `2026-12-02-003-tiered-growth-and-topic-expansion` on branch `v2/self-complete-ux`. Preserves Option A editorial taste (`D-025`), all 106 original baseline tests, OpenAI config/500-day cap, `.data/become.sqlite` records, and local-only Git hygiene.

## D-028: Real-World Case-First Depth, Formula Rigor, Clickable Glossary Popovers & Before-After Mastery Recap

- Date: 2026-12-03 14:15 (UTC+8).
- Source: owner's live review of `2026-12-02-003` (pointing out unexplained formula variables `r`/`i`, proposing clickable term popover cards with Wikipedia links, diagnosing "plastic / low-satisfaction / repetitive" feel, and confirming `"最好是那种真实的例子或者案例。但是，后面解释原理可以让读者学到一些东西，我觉得这样接受度会高一点"`).
- User-confirmed direction:
  1. **Formula & Quantitative Rigor**: Audit and explicitly define every mathematical variable inline next to every formula (e.g., `(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1`), zero undefined symbols.
  2. **Interactive Term Glossary Popovers (`点击术语悬浮解释卡 + 维基百科外链`)**: Upgrade static `【关键词】` spans into interactive clickable terms powered by a verified glossary (`src/domain/glossary.ts`), popping up a calm floating card above/below the term with English name, plain-language explanation, 1-line numerical anchor, and direct verified Wikipedia (`zh.wikipedia.org` / `en.wikipedia.org`) or SEC link.
  3. **Real-World Historical/Market Cases First + Substantive Non-Repetitive Principle Depth**: Replace synthetic placeholder cases ("某公司 / 一个家庭") across all 12 Finance nodes with verified real-world events (e.g., 2023 Silicon Valley Bank $21B bond sale collapse, 2022 QQQ -33% vs TQQQ -79%, 2021–2023 COSCO Shipping cyclical P/E reversal, 2008–2017 Buffett 10-year S&P 500 +125.8% vs hedge funds ~36% bet, 2022 AT&T 47% dividend cut, BRK.A vs Apple 2020 4-for-1 split, Amazon negative working capital vs receivables crunches, JPY carry unwind). Structure each 5-step lesson with escalating non-repetitive depth: hands-on SVG micro-mission -> deeper mechanism + "Second Aha" counter-twist -> real-world case anatomy -> discriminating checks -> Concept Card, plus update dynamic LLM `guide` prompts to enforce the same standard.
  4. **Earned Mastery Recap (`Before → After 认知升级对照`)**: Render a calm post-assessment transformation card in `Studio.tsx` contrasting the learner's initial Card-0 intuition against the verified 3-layer takeaway and newly unlocked glossary terms.
- Impact: tracked in linked task `2026-12-03-001-depth-real-cases-and-glossary-popover` on branch `v2/self-complete-ux`. Preserves all 106 original baseline tests, canonical SHA-256 hashes, OpenAI settings/caps, `.data/become.sqlite` records, and zero unauthorized remote pushes.

## D-029: Milestone Consolidation, Permanent Owner Feedback Retrospective & Authorized `v2/self-complete-ux` Private Push

- Date: 2026-12-03 14:44 (UTC+8).
- Source: owner's explicit milestone consolidation request (`"做一次阶段性的整理吧，包括：1. 推送仓库；2. 文档的落实与收敛；3. 复盘与记录。我跟你反馈这些问题，你是一定要有一个记录的，这样我们才知道自己是一个成长型团队。"`).
- User-confirmed direction:
  1. **Permanent Feedback & Growth Retrospective**: Maintain `docs/reviews/v2-self-complete-retrospective.md` as a durable team ledger tracing every owner critique, failure root cause, permanent architectural/test/prompt guard, and unresolved limitation from `2026-12-01` through `2026-12-03`, and absorb `D-028` rigor/depth rules into `docs/specs/knowledge-aesthetics-standard.md` v1.1.
  2. **Documentation Convergence**: Align `README.md`, `AGENTS.md`, `docs/architecture.md`, `docs/operations.md`, `docs/repository.md`, `docs/project-status.md`, and `docs/tasks/README.md` to match the verified `v2/self-complete-ux` baseline (`119/119` tests) without fabricating product acceptance on pending tasks.
  3. **Authorized Non-Force Private Push**: After verifying zero excluded files/secrets/credentials across the entire outgoing commit history (`2fc184c..HEAD`), push `v2/self-complete-ux` non-force to private `origin` (`git@github.com:moonriver0922/become.git`) while keeping `main` (`4da614e`), `v2/finance-alpha` (`2fc184c`), private visibility, and collaborators unchanged.
- Impact: tracked in `2026-12-03-002-milestone-consolidation-retrospective-and-push`. Authorizes this dated milestone push only; future unrelated pushes, branch merges, or deployment remain subject to explicit owner authorization.

## D-030: V3 "Living Debate & Compounding Mind" 3-Slice Direction & Immediate Authorization of Slice 1

- Date: 2026-12-03 15:30 (UTC+8).
- Source: owner's strategic alignment following the non-engineering product critique (`"你说的太对了"` -> dual positioning for both 3-minute Zhihu differentiation and long-term daily depth; selecting all 4 structural pillars -> `"很棒，开工"` approving the 3-Slice plan and immediate start of Slice 1).
- User-confirmed direction:
  1. **Dual Positioning**: Balance an unmistakable 3-minute **Become × Zhihu** identity (for both cold first-time users and hackathon review) with real, durable weekly learning depth.
  2. **3-Slice Execution Sequence**:
     - **Slice 1 (Authorized immediately — `2026-12-03-003`)**: Focused Explore subtraction (single sharp top command bar, compact level bar, 1+3 first-fold curated spotlight with expandable full 12-node library, elevated Zhihu debate intake), explicit **Zhihu high-upvote hidden-premise dissection** across Card 0 / story / Echo draft / Judge Tour, **custom user-number calculators** (`换成我的真实数字算一下`) across flagship SVG explorers, and **mid-lesson Socratic counter-questions** (`等等，我有个反问` via bounded `side_question` action strictly isolated from independent tests and evidence).
     - **Slice 2 (Next after Slice 1 trial)**: Eliminate curated-vs-free asymmetry via dynamic `inlineGlossary` popovers, universal data-driven SVG visualizers (`visualSpec`), and automatic read-only `question answers` enrichment for pasted Zhihu URLs.
     - **Slice 3 (Next after Slice 2)**: Cross-concept mechanism graph (`concept-links.ts`), live old-lens echoes in Studio, SVG Cognitive Network in Growth, and fresh-scenario 24h recall framing.
- Impact: governs `2026-12-03-003-v3-slice1-focused-debate-and-active-inquiry` on branch `v2/self-complete-ux`. Preserves all 119 baseline tests, canonical SHA-256 hashes, Option A editorial standard v1.1, OpenAI config/500-day cap, `.data/become.sqlite` records, and local-only Git commits until push is authorized.

## D-031: Standing Non-Force Auto-Sync Authorization for `v2/self-complete-ux` on Private GitHub

- Date: 2026-12-03 15:59 (UTC+8).
- Source: owner's explicit standing instruction (`"以后改完自动同步到 github"`).
- User-confirmed rule:
  1. After completing verified local edits and commits on the active development branch `v2/self-complete-ux`, automatically synchronize them via normal non-force Git/SSH push (`git push origin v2/self-complete-ux`) to the existing private remote `origin` (`git@github.com:moonriver0922/become.git`) without waiting for a separate push confirmation on each task.
  2. **Unchanged hard boundaries**: never force-push, never merge or push to `main` (`4da614e`) or Codex's `v2/finance-alpha` (`2fc184c`), never change repository visibility or collaborators, never deploy publicly, and always verify clean `git status`, passing tests/typecheck/build checks, and zero leaked secrets or excluded local files (`.env*`, `.data/`, SQLite, audio, caches) before pushing.
- Impact: updates `AGENTS.md`, `docs/repository.md`, `docs/operations.md`, and `docs/project-status.md`; supersedes the per-task push gate specifically for routine non-force sync of `v2/self-complete-ux` to private `origin`. Product acceptance remains independent of source synchronization.

## D-032: Unified Product Glossary, Self-Consistent 4-Stage Flow, Option A Evidence Discipline & Universal Transfer Reliability

- Date: 2026-12-03 21:10 (UTC+8).
- Source: owner's live-use dead-end screenshot (`"这道题的迁移不足…"` with no exit on Step 5), critique of cross-era terminology/logic incoherence (`"术语和整个逻辑链应该统一一下… 确保基本自洽"`), and explicit selection (`"A 是"`) plus challenge to fix universal free-topic transfer reliability rather than relying only on curated backups.
- User-confirmed direction:
  1. **Unified 4-Stage Flow & Product Glossary (`docs/specs/product-glossary-and-flow.md`)**: Standardize every learner-facing stage, button, badge, and error across Explore, Studio, Growth, and Judge Tour onto one coherent vocabulary: `1. 直觉起步` -> `2. 机制推演` (incl. `小测辨析` & `本课结论卡`) -> `3. 新题检验` -> `4. 收官复盘`, `延伸短文`, `Lv.1–Lv.4`, and 5 honest node statuses (`未开始` / `已学机制` / `已辨识` / `已通过检验` / `隔日已稳固`, plus `需巩固`).
  2. **Option A Evidence Discipline (Recognition vs. Independent Production)**: Passing a 0-typing structured choice check honestly records **`已辨识` (`recognized`, `verdict: "pass"`, `eligible: false`)** — finishable and visible on the node, without creating `Independent` mastery evidence, advancing `Lv.1–Lv.4`, or scheduling 24h recall. Providing 1–2 sentences of learner-authored text/voice (`learnerProse`) that passes exact-quote evaluation earns **`已通过检验` (`independent`, `eligible: true`)** and schedules 24h recall.
  3. **Universal First-Shot Transfer Reliability & Zero Dead-Ends**:
     - Fix the structural self-sabotage affecting BOTH free topics and curated nodes: keep hidden legacy `guide.practice` lightweight (`explain`) on StoryCard sessions so it stops colliding with `transfer`; pass actual `story` case/check titles into `transfer` and `review_transfer` so freshness avoids what the learner *actually read*; align `review_transfer` to veto true cosmetic reskins rather than legitimate cross-product applications; and pass `lastTransferError` feedback on explicit retry (preserving zero automatic retries).
     - Always offer a clean **`收下结论卡，先结束本轮`** exit on Step 5 and on any transfer failure so no learner is ever trapped.
     - Add an explicit 0ms **`换用内置新题检验`** fallback bank (`src/domains/finance/backup-transfers.ts`) for all 12 curated Finance nodes when live generation fails or times out (strictly secondary to live generation).
- Impact: tracked in `2026-12-03-005-unified-glossary-coherence-and-transfer-reliability` on `v2/self-complete-ux`; auto-synced to `origin/v2/self-complete-ux` after verification per `D-031`. Preserves all 106 original baseline tests, `0` automatic retries, `500/day` quota, canonical passage hashes, and `.data/become.sqlite` records.

## D-033: Radical Minimalist Subtraction ("Skeleton First") & Real-World Phenomenon Authenticity (`b68a3ec` Audit Closure)

- Date: 2026-12-03 23:18 (UTC+8).
- Source: owner's explicit mandate for minimalist structural subtraction (`"对的，一定是做减法，只保留能够保障这个网页或者产品运行的内容就可以，然后我们再慢慢加。这就跟你盖房子一样，地基、房梁、柱子搭好，才考虑怎么做家具、怎么做门框。"`) and lived-in real-world phenomenon texture (`"我说的这个案例不够真实，具体是指现象… 还是跟课本上的一样，没有真实的感觉，缺乏临场感和生活气息"`), plus the line-by-line reviewer audit of `b68a3ec` (11 concrete credibility/UX findings).
- User-confirmed direction:
  1. **Radical Subtraction (Eliminate AI-ese, Chrome Stacking & Report Feel)**:
     - **Explore**: Remove homepage `level-strip-compact`, `stage-filter-bar`, `今日焦点与分阶探索` taxonomy eyebrow, duplicate `3 分钟评委导览` CTA, and card badge soup (`Lv.X` / `编辑归纳` / `拆解这条流行说法的隐含前提`). Keep only the structural skeleton: crisp headline + unified input box, compact returning-user banner (only when applicable), 4 clean lived-in scenario cards + quiet `查看全部 12 个主题` toggle, and a minimal `搜一条知乎讨论` box. Move `评委导览` to a quiet non-competing corner/footer link in `workspace.tsx`.
     - **Studio**: Strip the 7–9 stacked headers above the question into 1 minimal top row (title + 4-step strip + single quiet `参考资料` drawer holding sources, verified Zhihu thread/answers, and `延伸短文`). Remove ALL defensive rule-preaching / tutorial footnotes (`提示：点击下方带虚线下划线…`, `编辑归纳`, `不计入新题检验`, `教材对照，不代表自动掌握`, `换一套 AI…`, and the 3x-repeated Stage-3 rule lecture on `ScaffoldedIndependent` -> clean `提交` button). Collapse Stage 4 into a calm minimalist finish view (honest criteria ratio `met / total` + clear status badge instead of artificial `85%` vs `92%` precision theater; honest `起点的直觉选择` vs `起点原话`; collapsible draft & details).
  2. **100% Question-to-Lesson Alignment, Zero Spoilers & Mathematical Consistency**:
     - Remove mismatched Zhihu `hook` anchors (`FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-EPS`, `FIN-FX-CARRY` — never claim a lesson answers a different Zhihu thread; keep the 8 exact-match verified Zhihu hooks intact).
     - Remove title spoilers (`FIN-LEVERAGE` headline no longer leaks `"净值只剩 96"` before the diagnostic question).
     - Deterministically shuffle `stanceOptions` (`interleaveStanceOptions`) and diversify all 12 `backup-transfers.ts` stances so the correct answer NEVER systematically sits at index 0 or starts with `"站不住："`.
     - Align `FIN-APR-IRR` installment math identically across `ConceptExplorer.tsx` and `instant-guides.ts` (`PBOC/CFPB` legal annual rate `APR = monthlyIRR × 12 = 10.9%` on `0.5%/mo × 12期`, noting monthly-compounded `EAR 11.5%` transparently as secondary).
  3. **Lived-In Phenomenon Texture, Personal-Number Carry-Through & Honest Draft Copy**:
     - Rewrite `starterHook` / `instant-guides.ts` / `backup-transfers.ts` phenomena and checks to replace textbook stems (`某上市公司`, `在这组数据下哪条成立`, `一位职场人`) with lived-in everyday/trading/billing scenes and judgment under uncertainty (fixing `FIN-PE` spoiler-before-check).
     - Carry user-entered personal calculator numbers from `ConceptExplorer` into `Studio` and `buildZhihuDraft`.
     - Rewrite `buildZhihuDraft` into natural human reply prose using `questionTitle` and personal numbers (no robotic `"先补一个原帖讨论里容易省略的前提"` headers), and fix `SavedText` so clicking `复制` ALWAYS copies the live edited textarea text.
- Impact: tracked in `2026-12-03-006-minimalist-subtraction-and-real-world-authenticity` on `v2/self-complete-ux`; auto-synced to `origin/v2/self-complete-ux` after full verification per `D-031`. Preserves all 106 original baseline tests, `0` automatic retries, `500/day` quota, canonical passage SHA-256 hashes, and `.data/become.sqlite` records.

## D-034: Studio Practice Space Paradigm Convergence & Vertical-Slice Planning Gate (`FIN-PROFIT`)

- Date: 2026-12-04 17:15 (UTC+8).
- Source: Three-round strategic product critique and convergence on `6535b66` (owner + external reviewer + AI), followed by owner's explicit instruction `"先整理我们的讨论，存档，然后出一版修改方案"`.
- Confirmed strategic convergence (archived in `docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md`):
  1. **Product Identity & 6-Layer Separation**: Re-anchor Become as **an AI active-learning and practice space driven by real curiosity** (`让好奇心转化为人的真实成长`), distinct from both passive micro-courses ("为了学习而学习") and Deep Research / Zhihu answer generators ("查到答案 ≠ 获得能力"). Zhihu is the highest-signal real-world entry point and practice arena (not the sole boundary); Finance is the MVP slice.
  2. **Practice Space Over Chat Window (Action-First)**: Redesign Studio around a **central interactive Practice Object + the learner's evolving working judgment**, with AI acting as a quiet, restrained catalyst ("有意识地不替代人") that adapts invisibly across Mentor / Sparring Partner / Challenger / Supporter postures without exposing mode-selection buttons.
  3. **Three Binding Tightenings**:
     - Record the learner's raw initial intuition *before* revealing Zhihu high-upvote viewpoints;
     - During Independent Challenge, withdraw AI reasoning hints and revealed clues while **retaining neutral tools** (arithmetic scratchpad and neutral term glossary);
     - Replace gamified proxy scores and AI-flattered summaries in the slice with a **radically honest 4-line Personal Cognitive Diary** (`最初的我` / `我发现了什么` / `我现在能做到` / `后来再次用到`) that explicitly allows recording "尚未证成" and "待 24 小时验证".
  4. **Vertical-Slice Discipline & Experiential Acceptance**: Validate one exemplary Studio vertical slice on `FIN-PROFIT` (*"为什么一家公司赚了钱，却可能发不出工资？"*) against 5 experiential criteria (immediate action, path divergence, cognitive restraint, independent artifact, organic next curiosity) before refactoring Explore, Growth, or the remaining 11 nodes.
- Authorization boundary: Archival (`docs/reviews/studio-paradigm-reset-discussion-2026-12-04.md`) and modification planning (`docs/tasks/2026-12-04-001-studio-practice-space-slice/`) are complete and recorded; **runtime code execution remains gated (`status: draft`) pending explicit owner sign-off on the modification plan**.

## D-035: `FIN-PROFIT` Studio Practice Space v2 — Living Artifact Spine, Real Path Divergence, Path-B-First Verification & Inline "Why?" Re-Exploration

- Date: 2026-12-05 11:24 (UTC+8).
- Source: Owner hands-on trial of `b5cb9c3` (flagging opaque `3/6` denominator, vanished original options, and desire to click wrong items to interrogate *why*), external reviewer code audit (`01–05` + Living Artifact / non-coercive verification philosophy), and owner's explicit sign-off (`"没问题，更新存档，然后开工"`).
- User-confirmed direction (strictly scoped to the `FIN-PROFIT` vertical slice before generalizing to other nodes):
  1. **Unified Data Spine (P0 #1)**: Persist append-only `judgmentHistory` and `exploredModes` on `Session` (never cleared by `s.draft = ""`), pass them to `coach` / `transfer` / `review_transfer` instead of unread `storyContext`, link child recall `Retained` evidence into `buildCognitiveDiary`, and stop elevating untouched Practice Space sessions to `"已学机制"` purely on hidden `s.guide` creation.
  2. **Purposeful Task, True Path Divergence & Zhihu Application (P0 #2 & #3)**: Frame `FIN-PROFIT` around a concrete Friday-payroll operating decision; branch Beat 2's opening state based on Beat 1 intuition (beginners enter the `0 万` cash-crunch slider; learners who already spot the profit-vs-cash lag skip basic slider intro into bad-debt/prepayment counter-examples and real Zhihu high-upvote claim dissection); allow non-coercive saving/exit without forcing an exam.
  3. **Path-B-First Challenge, In-Place Green/Red Review & Inline `"我不理解，为什么？"` Inquiry**: Lead Independent Challenge with direct 2–3 sentence/voice judgment (Path B) plus neutral calculator/glossary, keeping controversial viewpoints as an optional on-demand scaffold (Path A, honestly separated as `已辨识`). Render post-submission feedback **in-place** over the exact original options/claims (green ✓ / red ✕ / dashed missed, removing the jumping denominator confusion) and attach an inline **`我不理解，为什么？`** inquiry button to every red/unmet item (calling bounded read-only `side_question` without altering the frozen attempt verdict).
- Impact: continues task `2026-12-04-001-studio-practice-space-slice` (`spec v2`, `R003`) on `v2/self-complete-ux`, auto-synced non-force to private `origin` per `D-031` after verification; preserves all 106 original baseline tests, other 11 nodes, free exploration, and `.data/become.sqlite` records.

## D-036: Three-System Architecture & Finance Top-Down Knowledge Taxonomy Blueprint Gate

- Date: 2026-12-05 13:23 (UTC+8).
- Source: Reviewer audit of `79b7589` (`86/100` + 4 technical/UX findings), owner's first-hand experiential diagnosis (*"不学教材，但体验缺少体系感，背后缺少规范化的东西"*), and owner's explicit sign-off (`"好，可以"`) to anchor the Finance exemplar domain first and complete a vetted Top-Down Knowledge Taxonomy & Reference Blueprint before modifying runtime code.
- User-confirmed direction:
  1. **Three-System Separation**: **Knowledge System** (Top-Down, structured, academically rigorous) × **Practice System** (Bottom-Up, non-linear, curiosity/action-first) × **Growth System** (evolving Living Artifact & honest evidence). Philosophy: *体系化地组织知识，非线性地探索知识，实践性地掌握知识。*
  2. **Scope Discipline**: Build Finance (incorporating essential financial-accounting foundations and core macro intuitions: inflation, interest rates, exchange rates) as the first complete Top-Down exemplar domain; keep standalone Economics deferred until Finance is validated.
  3. **Authoritative & Legally Clean Reference Architecture**: Audit and preserve all 13 existing public regulatory sources (`SEC / Investor.gov`, `IFRS`, `FINRA`, `CFPB`, `BIS`); establish **OpenStax *Principles of Finance*** (`CC BY-NC-SA 4.0`, chapter coordinates & structure only — original Become Chinese explanations for future commercial safety) + **OpenStax *Principles of Economics 3e*** (`CC BY 4.0`) + **CORE Econ** + **CFA Level I** public topic benchmarks + **PRC MOF《企业会计准则——基本准则》** (e.g., Article 9 on Accrual Basis) as the vetted reference hierarchy. Zero pirated textbook PDFs or verbatim copyrighted textbook prose.
  4. **Two-Phase Gate**: Deliver and review the complete blueprint ([docs/specs/finance-knowledge-taxonomy.md](specs/finance-knowledge-taxonomy.md)) — including the 4-pillar / 16-module skeleton (12 active nodes + 4 honest `planned_hub` bridges) and the `FIN-PROFIT` Canonical Knowledge Grounding Card exemplar — **before** executing Phase 2 UI/backend implementation (dual-perspective Explore, post-exploration Grounding Card, and the 4 `79b7589` code-audit fixes).
- Impact: tracked in `2026-12-05-001-finance-knowledge-taxonomy-and-grounding` on `v2/self-complete-ux`. Phase 1 modifies documentation and specifications only; zero runtime code, database, or test files are altered pending owner sign-off on the blueprint.

- **v1.1 Addendum (2026-12-05 14:35 UTC+8)**: Following independent verification of `d68528c` and the owner's guardrail against drifting away from Zhihu, `docs/specs/finance-knowledge-taxonomy.md` was revised to **`v1.1`** prior to Phase 2 coding:
  - Fixed OpenStax *Principles of Finance* chapters (`Ch.11/12/15/16/17/18/19`) and recorded OpenStax's `CC BY-NC-SA 4.0` + explicit **no-LLM/GenAI ingestion** notice (strictly human bibliography pointers only; zero OpenStax prose/diagrams ever ingested into RAG or prompts).
  - Upgraded `FIN-PROFIT` grounding with PRC MOF《企业会计准则第 31 号——现金流量表》, 5 accounting-precision corrections, a live **3-Statement Incremental Delta** model, and on-demand `现象 / 机制 / 理论` access strictly post-Beat-1 (cleanly separated from personal Cognitive Diary).
  - Introduced 3 typed knowledge relations (`prerequisite` / `extension` / `application`), focused near-term depth on Pillar 01 (`企业与财务`) continuous problem network while honestly scoping the 12 existing nodes as v1 coverage, and elevated the **4-layer Zhihu × Knowledge bidirectional loop** (Explore stays Zhihu-question-first with toggleable 4-pillar orientation map).
  - Phase 2 prioritizes P0 (all 4 `79b7589` code-audit fixes + typed taxonomy graph) and P1 (Zhihu-first Explore + `FIN-PROFIT` 3-Statement/on-demand Theory/typed Zhihu migration), keeping full 16-module expansion and textbook RAG deferred.

## D-037: Opt-In Remote Friend-Preview Isolated Mode & Temporary HTTPS Tunnel (Option A)

- Date: 2026-12-05 15:52 (UTC+8).
- Source: Owner request to let trusted friends remotely experience Become and explicit selection of Option A (`"好，方案A"`) after verifying official Zhihu AI Works limits (`docs/references/zhihu-hackathon-s3-technical-guide.pdf` pp. 12–15: no persistent DB writes, Node 20 CloudBase runtime, domestic OpenAI reachability).
- User-confirmed direction:
  1. Preserve default localhost behavior (`127.0.0.1` loopback-only, `owner="local"`, `.data/become.sqlite`) 100% unchanged when preview env vars are absent.
  2. Add an opt-in **Remote Friend-Preview Mode** controlled via env vars (`BECOME_INVITE_CODE`, `BECOME_ALLOW_TUNNEL=1` / `BECOME_ALLOWED_HOSTS`, `BECOME_LOCK_SETTINGS=1`, `BECOME_DB_PATH=.data/friend-preview/become.sqlite`): strict host allowlist + same-origin CSRF protection, timing-safe HMAC-SHA256 signed `HttpOnly` cookies assigning each friend an isolated `guest-*` owner namespace (never exposing the owner's records or other guests' sessions), shared global daily call ceiling, hard-locked Settings (`settings`/`models` refused server-side and hidden in UI), and a turnkey `scripts/start-friend-preview.sh` wrapper for `cloudflared` temporary HTTPS tunnels.
  3. Keep the exact same auth/isolation layer 100% reusable for future Option B 24/7 container deployment. Do not launch a live public tunnel automatically during AI implementation.
- Impact: tracked in `2026-12-05-002-friend-preview-remote-mode` on `v2/self-complete-ux`; auto-synced non-force to private `origin` per `D-031` after verification.

## D-038. Two-node continuous exploration pilot

On December 5, 2026 the owner approved the proposed private pilot with “可以，开工”. Scope covers one existing profit/cash workbench, one sourced working-capital investigation, their personally traversed relationship and general exploration for unsupported interests. Explicit follow-ups take precedence over suggested questions. A first visit or a guided judgment establishes no independent evidence. Use the proposed three-learner wayfinding gate and record actual next-day evidence separately before deciding on broader coverage. [Approved proposal](plans/zhihu-continuous-exploration-pilot.md)

## D-039. Finance foundation and unified learning roadmap

The owner approved the [seven-domain foundation and unified learning roadmap](plans/finance-foundation-and-unified-learning.md) in chat. Use the two stated paths for the first release, preserve general exploration, and require exact evidence per objective. Trial outcomes and runtime acceptance remain distinct from this decision.

## D-040. Two linked Finance chains, explicit close and session-aware map

On 5 December 2026 the owner approved the task 008 roadmap and requested implementation in task 009. Finance depth comes first. A deeper question is an exit from the closing view. The next case must consume the previous judgment and the map must identify the exact historical lesson. The first chains cover operating cash and supplier terms, and bank lending and settlement. A guided visit, a saved card and an independently evidenced objective retain distinct meanings. [Implementation and evidence](tasks/2026-12-05-009-continuous-finance-lessons/log.md).

## D-041. Learning Delta Continuation Architecture, P0 Duplicate-Render Fix & Single-Canvas Knowledge Constellation

- Date: 2026-12-06 11:26 (UTC+8).
- Source: Dec 5–6 reviewer audit of `6174570`, owner firsthand finding that continuous follow-up questioning still repeated identical pre-authored lessons/cards, and owner's explicit `"开工"` approval of the 4-item convergence plan without expanding node count.
- User-confirmed direction:
  1. **True Content-Level Continuation (`LearningDelta`)**: Remove all pre-authored hijacks on continuation rounds (`diagnose` `instantGuideForNode`, hardcoded `FIN-PROFIT` continuation workbench, unseen-unaware `selectChainCase` reuse, and old-node `ConceptExplorer` bleed); introduce explicit owner-history aggregation (`priorLessons`, `seenCaseTitles`, `sameNodeDepth`), structured `learningDelta` (`skipSummary`, `newObjective`, `deltaAngle`, `pace`, `knowledgeBoundary`), and deterministic anti-repetition validation (`assertContinuationDelta`) on continuation guides.
  2. **P0 Duplicate-Render Closure**: Fix React sibling `key={s.id}` collision between `WorkingCapitalPractice` and `LessonClose` in `Studio.tsx` and keep `LessonClose` cleanly ordered after recap/assessment on `complete`.
  3. **Single-Canvas Organic Knowledge Constellation (`我的知识世界`)**: Reconstruct `ConceptGraph` as one unified 7-domain constellation with distinct low-saturation domain palettes, circular nodes whose size/fill/arc reflect real `finance-progress.ts` objective-level mastery & `needsReview`, zero self-loops, merged cross-concept edges, compact contextual popover opening exact saved sessions, and responsive `390px` mobile layout.
  4. **Natural Zhihu Surfacing**: Surface matched real Zhihu threads visibly in Studio (outside hidden `<details>`, suppressed during independent assessment) with expandable reply drafting and improved relevance matching.
- Impact: tracked in `2026-12-06-001-learning-delta-and-knowledge-constellation` on `v2/self-complete-ux`; auto-synced non-force to private `origin` per `D-031` after verification. Preserves all 153 existing baseline tests, `.data/become.sqlite`, `main`, and `v2/finance-alpha`.

## D-042. Zhihu-Centric "Small Lever" Pivot (`v3/zhihu-lever`) — From Asking to Answering

- Date: 2026-12-06 14:02 (UTC+8).
- Source: Owner and reviewer strategic convergence (`ChatGPT-评审知乎黑客松作品-20261206-1356.md`), followed by owner's explicit authorization (`"第一点，可以开工了，新分支开工。第二点，暂时先不考虑，还是按照我们目前的 OpenAI 来。"`).
- Strategic rationale:
  - Previous iterations drifted toward building a self-contained AI Finance education platform (7 domains, 19 units, 49 objectives, multi-stage courses), causing two core misalignments: (1) routing user questions onto approximate pre-authored knowledge nodes silently replaced the user's original curiosity, and (2) Zhihu was relegated to an external reference link rather than the product's fundamental substrate.
  - Re-anchor Become as **a small cognitive-transformation lever acting directly on Zhihu's existing knowledge ecosystem** (*"A small lever for a world of knowledge · From Asking to Answering · Less consuming. More becoming."*), targeting the exact gap between Zhihu's existing knowledge supply and genuine personal capability.
- User-confirmed direction and non-negotiable acceptance criteria:
  1. **New isolated branch (`v3/zhihu-lever`)**: Preserve `v2/self-complete-ux` (`45035eb`), `v2/finance-alpha` (`2fc184c`), and `main` (`4da614e`) untouched. Reuse clean infrastructure (`src/server/zhihu/questions.ts`, `src/server/learning-model.ts`, `src/server/preview-auth.ts`, `node:sqlite`) without inheriting the legacy course engine, node routing, fixed 5-stage classroom, or level/XP system. Keep the existing configured OpenAI provider for this build (deferring domestic model/deployment migration per owner instruction).
  2. **Question-centric & Zhihu-centric unity**: The user's real Zhihu question or inquiry is always the center and is never replaced by an approximate curriculum node. Featured cross-domain homepage entries (verified via real `zhihu-cli`) and free searched/pasted/typed inputs run through the exact same unified engine. Simple factual lookups are answered directly without forced artificial practice.
  3. **Dynamic content, standardized interaction (`Practice Canvas`)**: Fix only the three-part spine (**Before / Action / After**). Weave actual retrieved Zhihu answer summaries (with clickable original links and honest summary-only boundaries) directly into one unified Practice Canvas supporting standardized low-friction interactions (condition/premise comparison, short text rewrite, or boundary scenario judgment — zero arbitrary LLM executable code or unverified formulas). Never assume the learner's initial understanding is wrong; recognize revision, deepening, and verified application equally.
  4. **Signature highlight — "现在，轮到你回答了" (Capability-based Recommendation)**: Based strictly on what the learner actually demonstrated in `After`, retrieve and filter 1–2 genuine Zhihu questions the learner may now be able to try answering (returning none honestly if no genuine match exists). Clicking opens a pure, answer-hidden, hint-free independent attempt space (never a new lesson), followed by verbatim-quoted feedback and voluntary manual copy/jump to Zhihu (zero AI ghostwriting or auto-posting).
  5. **Honest minimal record**: Replace curriculum trees and levels with an honest personal timeline of `Before / Action / After` and independent attempts; keep knowledge graphs optional/deferred.
- Impact: governs task `2026-12-06-004-zhihu-centric-lever-mvp` on new branch `v3/zhihu-lever`. Keeps `.data/become.sqlite` legacy tables intact via additive storage and preserves all 158 prior baseline tests. No remote push of `v3/zhihu-lever` without explicit authorization (`D-031` applies only to `v2/self-complete-ux`).

## D-043. 「进山 · Become」— Zhihu-Native Active Reading Layer (`看山 → 进山 → 出山`) & Interaction Craft Upgrade

- Date: 2026-12-06 16:48 (UTC+8).
- Source: Owner hands-on trial of `cc42a24` (`"用下来感觉没啥用诶… 填三遍字太多、AI 味重、指引不清"`) and follow-up review alignment (`ChatGPT-评审知乎黑客松作品-20261206-1625.md`), followed by explicit owner approval (`"没问题，可以开工"`) and UI interaction/visual craft guidelines plus official `kanshan_material.zip` & `zhihu` skill folder provision.
- Strategic convergence:
  1. **Brand & Imagery — 「进山 · become」 (`看山 → 进山 → 出山`)**: Frame the product as a thin cognitive interaction layer directly on top of Zhihu's Q&A browsing flow (*"看山无数，不如亲自进山一次"*), rather than a separate 3-step form or school. Adopt Zhihu-native blue-white Q&A stream aesthetics (`#0066FF` / `#F6F6F6` / `#FFFFFF`, `16px` readable body, zero English stage labels, minimal prose) with lightweight Liu Kanshan transparent GIFs from official hackathon `kanshan_material.zip` (hackathon-scoped IP notice preserved).
  2. **One Evolving Personal Thought Instead of Three Mandatory Forms**: Opening a question immediately lets the user browse real Zhihu answer summaries (with official `zhihu-cli hot`, `search zhihu`, and paginated `question answers`). At the top lives ONE continuously editable **`我的想法`** card (optional to fill first or skip; edits preserve revision history cleanly without forcing separate Before/Action/After homework fields).
  3. **AI Steps Behind the Scenes (Mixed-Initiative, High Signal-to-Noise)**:
     - Once the user records a thought, each real Zhihu answer card gains a single crisp 1-line **`与你的对照`** tag/sentence showing *how* that answer complements, contrasts, or extends the user's own thinking.
     - Clicking **`进山试一下`** beneath any answer expands an inline 15-second verification directly below that answer (no page jump, no new form) enforcing **P0-1 predict/act-before-reveal**: users commit a prediction or 1-sentence rewrite BEFORE seeing the revealed outcome/feedback, then optionally click **`顺手更新我的想法`** to fold the insight back into their single top thought.
  4. **Closure of All Three `cc42a24` Code-Audit P0s**:
     - **P0-1**: Inline micro-practice hides outcome/explanation until the user commits a prediction or edit.
     - **P0-2**: Free user questions keep exact user wording and label retrieved Zhihu threads honestly as **`相关知乎讨论`** (never masquerading as the same question); strict exact-URL matching with zero cross-answer URL remapping.
     - **P0-3**: **`出山 · 现在，轮到你回答了`** surfaces naturally at the bottom once the user has written/revised their thought or tried a viewpoint; excludes all previously visited/attempted Zhihu URLs across the user's full history; opens a truly spoiler-free independent attempt space with reasoning/recommendation hints collapsed by default.
  5. **Interaction & Visual Craft Discipline**: Apply optimistic updates, request race-condition cancellation, local draft persistence, scroll anchoring & Home scroll restoration, Fitts-compliant touch targets, spring-eased interruptible transitions, optical alignment, tabular numerals, and WCAG AA contrast.
- Impact: tracked in `2026-12-06-005-jinshan-active-reading-pivot` on branch `v3/zhihu-lever`. Keeps existing OpenAI provider (`gpt-6.2-sol`), additive SQLite schema, all 158 legacy tests, and protected branches (`main`, `v2/finance-alpha`, `v2/self-complete-ux`) untouched.

## D-044. Standing Non-Force Auto-Push Authorization for `v3/zhihu-lever`

- Date: 2026-12-06 18:44 (UTC+8).
- Source: Explicit owner instruction in chat: `"推送 github，以后完成后自动推送"`.
- Decision:
  - Extend the `D-031` standing non-force auto-sync rule to the active `v3/zhihu-lever` branch on the existing private GitHub remote `origin` (`git@github.com:moonriver0922/become.git`).
  - Going forward, once work on `v3/zhihu-lever` is completed, verified, and scanned to confirm zero secrets and zero excluded local-only files (`.env*`, `.data/`, SQLite databases/sidecars, audio/recordings, caches), automatically run a normal non-force push (`git push origin v3/zhihu-lever`) and report the exact pushed commit hash and remote ref verification.
- Hard boundaries preserved unchanged:
  - Never force-push or rewrite shared history.
  - Never modify, merge into, or push to `main`, `v2/finance-alpha`, or `v2/self-complete-ux` without separate explicit owner authorization.
  - Never change repository visibility, collaborators, or publish/deploy publicly without separate explicit owner authorization.
  - Product acceptance remains independent of GitHub synchronization.
- Impact: updates `AGENTS.md` Section 8 and `docs/repository.md`; authorizes immediate push of `bf2be01` and subsequent verified commits on `v3/zhihu-lever`.

## D-045. Dual-Track Animated 「刘看山进山步道」 & Reviewer 83→90+ Convergence

- Date: 2026-12-06 19:03 (UTC+8).
- Source: Reviewer 83/100 audit of `b1741ca` + owner's hands-on Hot List trial ("南京陵园面馆") and interactive mountain-trail vision, followed by explicit owner approval (`"好，先制定行动方案，然后开工，现在还不考虑公网部署"`).
- Converged decisions:
  1. **Dual-Source Official Zhihu Enrichment**: Combine `zhihu-cli question answers` (exact pagination) with same-question `zhihu-cli search zhihu` matches in parallel to surface 600–1200 char substantive answer excerpts, real author names, vote counts, and selected comments without violating official API boundaries; set live `知乎热榜` as default Home tab with graceful fallback to `经典好题`.
  2. **P0 Causal Diff→Try Coupling & Spotlight Restraint**: Pass the matched `AnswerComparison` (`relation`, `line`, `angleTag`, `tensionQuestion`) directly into `designInlineTry` so inline verification strictly tests the exact discovered cognitive discrepancy; cap `spotlight` answers deterministically at `<= 2` and remove repetitive practice buttons from ordinary answers.
  3. **Dual-Track Interactive Animated Mountain Trail (`看山 → 进山 → 出山`)**: Preserve freely scrollable real Zhihu answers underneath (zero forced classroom gating), while opening an interactive SVG mountain trail stage (`<= 6` stops + bright sunrise `出山 · 一片光明` clearing) driven by official 4-state Liu Kanshan GIFs (`idle`, `walk`, `laptop`, `wave`) — gliding effortlessly past ordinary viewpoints, pausing only at the 1–2 spotlight blind-spot forks to invite a visualized condition-shift micro-practice (`你的原前提 × 新变量` + tactile stance cards + 1-click idea fold-in), and culminating in a sunrise thought-evolution summary.
  4. **P1 Evidence Honesty & Consistency Hardening**: Permit `distillChushanInsight` to return `evidenceSufficient: false`; tighten `matchAnswerable` for core-mechanism isomorphism; distinguish `独立试答` vs `查看提示后试答` via `assistedByHint`; fix `loadMore` auto-compare, thought-edit stale-comparison clearing, and concurrent save overwrites via atomic `LeverStore.update` + field-scoped patching with concurrency regression tests.
  5. **Public Deployment Deferred**: Keep local OpenAI provider (`gpt-6.2-sol`) and defer public hosting until owner accepts this converged build.
- Impact: tracked in `2026-12-06-006-jinshan-mountain-trail-and-convergence` on `v3/zhihu-lever`; auto-pushed non-force per `D-044` after verification and hygiene scan. Protected branches untouched.

## D-046. Causal Trail Honesty, Complete AI Digest, Zero-Ghostwriting & High-Craft UI Elevation

- Date: 2026-12-06 19:35 (UTC+8).
- Source: Reviewer 86/100 (+3) audit of `aad3104` ("不是因为走到了山顶才成长，而是因为确实理解了新东西才出山"), owner observation on mid-sentence truncated trail previews ("让 AI summarize 一下给出摘要，同时可选看下方完整回答"), and explicit owner authorization (`"好，开工"`) with full UI/UX interaction and visual craft checklist.
- Converged decisions:
  1. **Honest Trail Causality**: Track only genuinely visited stops (`visitedIds`), render solid path only across contiguously explored segments, and unlock the golden sunrise summit celebration ONLY after a genuine cognitive shift (`completedSpotlights > 0 || thoughtRevisions.length >= 2`); jumping directly to `出山` displays an honest misty state with exact visited counts.
  2. **Zero AI Ghostwriting & Strict Evidence Boundary**: Remove AI-appended `suggestedAddition` injection into the user's thought editor; replace with a concise reflective question (`reflectionPrompt`) inviting the user to edit in their own words. In `distillChushanInsight`, explicitly separate user-authored text (`thoughtRevisions`, `userRewrites`) from read-only multiple-choice explanations so reading an AI reveal never counts as self-demonstrated understanding.
  3. **Complete AI `answerDigest` + Auto-Expanding Stream Handoff**: Generate a clean, complete 1-sentence `answerDigest` (labeled `要点摘要`) inside `compareThought`, replacing raw `slice(0, 118) + "……"` truncation; clicking `查看下方完整回答 ↓` scrolls to, highlights, and automatically expands the full enriched Zhihu answer below.
  4. **High-Craft UI/UX Polish**: Upgrade SVG mountain scenery to layered *shanshui* ink-wash ridges, add pointer-captured horizontal trail swiping with vertical-scroll gesture disambiguation, rubber-band drag resistance, `pointercancel` safety, `sessionStorage` trail state recovery, optical typography, fine-pointer elevation hover, and subtle haptics.
  5. **Live Free-Choice Hot List Verification**: Verify the full closed loop end-to-end on a dynamically chosen real Zhihu Hot List question (API + Headless Chrome desktop & `390px` mobile). Public deployment remains deferred per owner.
- Impact: tracked in `2026-12-06-007-jinshan-honest-trail-and-craft-polish` on `v3/zhihu-lever`; auto-pushed non-force per `D-044` after verification. Protected branches untouched.

## D-047. Full Logic-Chain Bug Closure, Copy Unification, Evidence-Gap Practice & Full-Site High-Craft Polish

- Date: 2026-12-06 20:03 (UTC+8).
- Source: Owner hands-on audit requests (search/pasted Zhihu URL verification, removing exam-like `"经典好题"` copy, full-site UI elevation across Home/Question/Chushan/Footprint/Settings, single-line Liu Kanshan sidebar tagline, full logic-chain bug audit) + reviewer 88/100 (+2, Design 9/10) audit of `2f07d15`, followed by owner `"好，开工"` authorization.
- Converged decisions:
  1. **Search & Arbitrary Zhihu URL/Share-Text Support**: Upgrade `extractZhihuQuestionUrl` to normalize `www.zhihu.com`, `m.zhihu.com`, `zhihu.com`, `/answer/...`, and long App copy-share strings (`<=800` chars); resolve arbitrary unseen pasted Zhihu URLs directly via parallel `question answers` + QID search instead of raw-URL keyword lookup.
  2. **In-Place Summit Chushan & Calibrated Evidence Honesty**: Display Chushan loading, matched candidates (direct launch), and honest `empty`/`insufficient` feedback directly inside the Mountain Summit card; calibrate `distillChushanInsight` to block empty filler while honoring concise engaged thoughts + verifications; respect saved `reasoning.effort` in `lever-model.ts`; add per-item delete locking & error handling in Footprint.
  3. **Factual Copy & Evidence-Gap Micro-Practice**: Replace `"经典好题"` with `"经典问题"` everywhere; rename trail button to `"展开原回答片段 ↓"`; use strictly factual summit titles (`已完成 X 处分歧推演` / `已留下新的判断`); instruct `designInlineTry` to surface missing evidence gaps honestly when supplied excerpts lack objective statistics.
  4. **Full-Site Cohesive Blue-White Craft**: Widen container (`1060px`) & sidebar (`336px`) so `"看山无数，不如亲自进山一次。"` sits cleanly on 1 line; elevate visual craft uniformly across Home, Question/Trail (lighter mobile spacing), Chushan Challenge (focus sheet + live count), Footprint (personal evolution timeline), and Settings (quota meter + Zhihu status card).
  5. **End-to-End Proof**: Verify pasted URL, search, single-line tagline, live Hot List question carried all the way through **Chushan independent attempt submission**, Footprint, and Settings in Headless Chrome (desktop + `390px` mobile). Public deployment remains deferred per owner.
- Impact: tracked in `2026-12-06-008-jinshan-e2e-audit-and-full-site-craft` on `v3/zhihu-lever`; auto-pushed non-force per `D-044` after verification. Protected branches untouched.

## D-048. Pre-Freeze Release Candidate — Unified Live `知乎发现` Feed, Summit Edit Instant Sync, Mountain-Trajectory Footprint, Micro-Copy Subtraction & Honesty Closure

- Date: 2026-12-06 20:57 (UTC+8).
- Source: Owner hands-on trial feedback (stale summit box when editing thought before Chushan, exact tagline `"看山无数次，不如亲自进山一次。"`, excessive explanatory micro-text, mountain-silhouette `我的足迹` matching the `看山/进山/出山` visual theme, and eliminating hardcoded `经典问题` in favor of dynamically refreshed live non-hot-list Zhihu questions under one unified flow) + reviewer 89/100 final pre-freeze audit (`ecd8194`).
- Converged decisions:
  1. **Summit Edit Instant Sync & Semantic Waypoint Pinning**: Track Mountain Trail position via semantic `activeStopId` (`"start"` | answerUrl | `"summit"`) instead of raw index; pass `displayedThought` (0ms optimistic) and `savingThought` into `MountainTrailStage` so editing from Summit updates immediately with zero stale pre-edit content.
  2. **Unified Live Feed (Zero Hardcoded `经典问题`)**: Replace hardcoded `经典问题` with live **`知乎发现`** (`zhihu-cli question recommend`, personalized + rotating thematic **`换一批`** dynamic refresh) and remove `starterHints` special-casing so every question across the product runs through one strictly identical pipeline.
  3. **Exact Tagline & Aggressive Micro-Text Subtraction**: Update homepage tagline to exact **`看山无数次，不如亲自进山一次。`** (strict single-line desktop) and strip unnecessary explanatory/tutorial micro-captions across all views.
  4. **Mountain-Trajectory `我的足迹` & Cohesive Shanshui Identity**: Upgrade `FootprintView` with an interactive layered *shanshui* SVG Mountain Trajectory (`我的登山轨迹`) plotting real explorations as clickable ridge waypoints, harmonizing Home, Trail, Footprint, and Settings.
  5. **Reviewer 89→90+ Honesty Closure**: Distinguish live-verified Zhihu connection (`已实时连接`) from key-configured (`已配置`) in Settings; label unverified arbitrary pasted Zhihu URLs honestly (`已识别链接，尚未核验`); persist Chushan hint exposure (`openedHintUrls`) server-side in SQLite so exiting/re-entering cannot reset `assistedByHint`.
- Impact: tracked in `2026-12-06-009-jinshan-freeze-polish-and-unified-feed` on `v3/zhihu-lever`; marks product feature freeze prior to owner trial, public deployment, and final S3 submission plan. Auto-pushed non-force per `D-044`. Protected branches untouched.

## D-049. Final Freeze Patch — Optional Question Background, Calibrated Invitational Chushan Recall & Stale-State Race Closure

- Date: 2026-12-06 21:29 (UTC+8).
- Source: Owner's explicit approval (`"对的，然后就是再确保一遍 UI 协调，没有问题，系统正常运转"`) + reviewer's 90/100 freeze audit (`dd793d9`, Section 6 edge cases).
- Converged decisions:
  1. **Optional Question Background (`questionDetail`)**: Preserve official Hot List background prose (`Summary`, up to 600 chars) on `LeverExploration`, display cleanly under the Question title (collapsible when long; zero placeholder when absent), and forward to AI comparison/try generation.
  2. **Calibrated Invitational Chushan Recall**: Expand `answerableQueries` to 3 queries (`discoverAnswerablePool` widens live candidate coverage) and align `MATCH_ANSWERABLE_INSTRUCTION` with invitational cross-scenario transfer while continuing to block spam, gossip, generic product-shopping, and duplicates.
  3. **Technical Race & Cache Hygiene**: Tag `InlineTryRecord` with `thoughtVersion` so revising a thought never reuses a stale pre-edit micro-practice; guard `load_answerable` persistence with `thoughtSnapshot` so in-flight calls cannot overwrite newer thoughts; reset `zhihuStatus` back to `"configured"` when live Zhihu probes fail.
  4. **Official Code Freeze**: Upon verification and push of `D-049`, freeze feature work and shift exclusively to public deployment, human walkthrough, and S3 final submission materials.
- Impact: tracked in `2026-12-06-010-jinshan-final-freeze-patch` on `v3/zhihu-lever`; auto-pushed non-force per `D-044`. Protected branches untouched.

## D-050. Public Demo Deployment Architecture — DigitalOcean + OpenRouter (`minimax/minimax-m4`) + Pure HTTPS Zhihu API + Zero-Password Per-Visitor Isolation

- Date: 2026-12-06 22:08 (UTC+8).
- Source: Owner's explicit deployment confirmation (`"我还有 openrouter 的 api，可以接 minimax m4 作为上线版的底层模型"` + `"我有 digital ocean 的云服务器，不用口令，但是不能和别人混吧，然后就是链接我希望是固定的，但是提交之后我依然可以更新项目"`).
- Converged architecture:
  1. **Zero-Password Public Demo Mode (`BECOME_PUBLIC_DEMO=1`)**: Visitors open the fixed public URL directly without an invite code; the server automatically mints a signed `HttpOnly` `guest-<16hex>` cookie per browser (strictly isolating each visitor's SQLite explorations/footprints), locks Settings server-side, and enforces the shared daily call ceiling.
  2. **OpenRouter Structured Adapter**: When `OPENROUTER_API_KEY` is configured, `lever-model.ts` calls `https://openrouter.ai/api/v1/chat/completions` (`OPENROUTER_MODEL`, default `minimax/minimax-m4`) with `zodResponseFormat` + strict Zod validation; local OpenAI Responses API remains untouched when `OPENROUTER_API_KEY` is absent.
  3. **Official Pure HTTPS Zhihu Transport**: Automatically calls `https://developer.zhihu.com/api/v1/*` with `Authorization: Bearer` + `X-Request-Timestamp` whenever `ZHIHU_TRANSPORT=http` or `zhihu-cli` is absent on the cloud host.
  4. **DigitalOcean Fixed-URL Updatable Packaging**: `Dockerfile` + `docker-compose.prod.yml` (Next.js + Caddy automatic HTTPS) + persistent `/data` volume + `scripts/deploy-do.sh` (`git pull --ff-only && docker compose up -d --build`) allowing zero-URL-change updates after submission.
- Impact: tracked in `2026-12-06-011-openrouter-and-digitalocean-public-demo` on `v3/zhihu-lever`; zero product-feature changes to the frozen `88eab53` experience; auto-pushed non-force per `D-044`. Protected branches untouched.

## D-051. 「进山 · Become」v4 100x Quality Elevation on Isolated Branch `v4/jinshan-100x`

- Date: 2026-12-07 00:13 (UTC+8).
- Source: Owner's explicit overnight elevation mandate (`"现在交给你一个任务，在一个新分支上，不影响当前已提交内容的情况下，把这个项目质量提升 100 倍，目前是一个基本环打通的状态，但是仍然有很多提升空间，这个任务交给你，跑一晚上"`).
- Architectural & product convergence (strictly isolated to `v4/jinshan-100x`; `main` and `v3/zhihu-lever` preserved untouched at `71de6ca`, zero remote push or production deployment):
  1. **Reliability, Bug Closure & Quota Intelligence**: Fixed OpenRouter `loadMore` auto-compare (`hasLeverModelConfigured`), forwarded `questionDetail` on all `fetch_answers` comparison paths, resolved `知乎问题 #` placeholder titles in both `save_thought` and `loadQuestionContextUncached`, preserved completed `InlineTryRecord` history across `thoughtVersion` revisions, optimized `discoverAnswerablePool` to prefer high-quota `zhihu_search` (5,000/day) before scarce `question_discovery` (100/day), preserved rich official Zhihu author metadata (`AuthorBadgeText`, `CommentCount`, `EditTime`, `AuthorityLevel`), wired official zero-cost `GET /api/v1/quota` telemetry into Settings, surfaced explicit Zhihu `Code: 30001` rate-limit notices, and hardened `extractJsonPayload` + deterministic AI-prose exclamation sanitization (`sanitizeAiProse`).
  2. **Cognitive Depth & Honesty**: Added bounded Socratic discrepancy follow-ups (`ask_discrepancy_followup`, <= 3 turns per answer, grounded excerpts verified against real answer text, zero thought mutation or ghostwriting), deterministic Chinese word/clause diff (`src/domain/thought-diff.ts` with smooth boundary cleanup) plus inline verbatim quote highlights inside Chushan answers, and spoiler-gated post-submission community reveal (`reveal_chushan_answers`, strictly failing closed before independent submission!) paired with user-owned polish-and-copy and 1-click linked mountain chaining (`parentId`).
  3. **Navigation, Dual-Track Craft & Personal Archive**: Added reload-safe hash routing (`src/client/hash-router.ts` supporting Back/Forward across `#/`, `#/q/<id>`, `#/c/<id>?u=...`, `#/footprint`, `#/settings`), global keyboard shortcuts (`/` & `Esc`), toast feedback, crisp vector SVG icon set (`Icons.tsx`), stepped `ThinkingSteps` progress, `知乎发现` direct topic pills, explored-stage badges on feed cards, silent spotlight pre-warming on waypoint visit, bidirectional Trail ↔ Answer Stream sync, answer perspective filter bar, optional reused voice transcription (`voiceAvailable`), and anti-collision 12-peak Footprint range with hover preview, stage/keyword filters, and 1-click Markdown export.
- Impact: tracked in `2026-12-07-001-jinshan-100x-elevation` on branch `v4/jinshan-100x`. Preserves all 175 baseline tests (`181/181` total passing) and backward-compatible SQLite payloads.

## D-052. End-to-End Inference & Pipeline Latency Optimization (`minimax/minimax-m3.1-flash` + Non-Blocking Fetch + Prompt Payload Compression + Summit Pre-Warm)

- Date: 2026-12-07 14:09 (UTC+8).
- Source: Owner's direct latency mandate (`"必须提速啊"`) after live probe on `https://168-144-33-6.sslip.io/` (`e4a91ad`, `minimax/minimax-m4`) measured `27.88s` (`save_thought`), `17.33s` (`prepare_inline_try`), and `13.33s` (`load_answerable`).
- Architectural convergence (preserving strict Zod validation, `0` automatic network/timeout retries, and untouched 4,000-char Zhihu UI/SQLite storage):
  1. **Fast MiniMax Default & Latency Routing (`src/server/lever-model.ts`, `scripts/deploy-do.sh`)**: Switch default fallback OpenRouter model to `minimax/minimax-m3.1-flash` (native `structured_outputs` `json_schema` + `reasoning.effort: "minimal"`, vs always-on thinking + `json_object` on `minimax/minimax-m4`) while continuing to honor explicit `env.OPENROUTER_MODEL`. Send `provider: { sort: "latency", allow_fallbacks: true }`, cache `OpenAI` clients per `(apiKey, baseURL, timeoutMs, siteUrl)`, compact schema text hints on HTTP 400/422 fallback (`compactJsonSchemaNode`), and auto-migrate existing `.env.production` entries from `OPENROUTER_MODEL=minimax/minimax-m4` to `minimax/minimax-m3.1-flash` in `scripts/deploy-do.sh` (creating a `0600` backup and honoring `OPENROUTER_KEEP_MODEL=1` opt-out).
  2. **Non-Blocking `fetch_answers` (`src/server/lever-app.ts`)**: Replace the synchronous `summarizeQuestionDetail` LLM round-trip inside `fetch_answers` with deterministic `0ms` sentence-boundary distillation (`distillQuestionDetailFast`, trimming `>260`-char details to `<=240` chars cleanly).
  3. **~75% Prompt Payload Compression Without UI/Storage Loss (`src/server/lever-app.ts`)**: Add `compactAnswersForCompare` (`<=6` answers on initial compare / `<=4` on `loadMore`, `<=520` chars per excerpt, `<=1` comment snippet) and `compactTextForModel` bounds across `compareThought` (`questionDetail <= 400`), `designInlineTry` (`answerSummary <= 750`, `questionDetail <= 320`), `matchAnswerable` (`<=8` candidates, `excerpt <= 100`, `userAfter <= 320`), and `answerDiscrepancyFollowup` (`answerSummary <= 900`, last `2` turns) while preserving full 4,000-char Zhihu excerpts in SQLite and browser views.
  4. **Proactive Bright-Summit Chushan Pre-Warm (`app/components/MountainTrailStage.tsx`, `app/components/QuestionStreamPage.tsx`, `app/components/JinshanWorkspace.tsx`)**: Silently trigger `onPrefetchChushan` once upon landing on a bright Summit with `answerableStatus === "idle"` and deduplicate against explicit `onLoadChushan` clicks via an in-flight promise ref.
- **Amendment (`2026-12-07 14:11 UTC+8`, spec `v2`, R002)**: Owner explicitly required staying on `minimax/minimax-m4` (`"不行，必须 m4"`). Reverted `DEFAULT_OPENROUTER_MODEL`, `.env.production.example`, `scripts/setup-digitalocean.sh`, and `README.md` back to `minimax/minimax-m4` and removed the `.env.production` model-switch migration from `scripts/deploy-do.sh`. Retained all M4-compatible speedups (`provider: { sort: "latency", allow_fallbacks: true }`, client reuse, `compactJsonSchemaNode`, `0ms` `distillQuestionDetailFast`, ~75% prompt compression, and Summit `onPrefetchChushan`) and upgraded `MountainTrailStage` + `JinshanWorkspace` to eagerly pre-warm the primary spotlight `prepare_inline_try` on trail mount with `tryPromiseMapRef` in-flight deduplication.
- Impact: tracked in `2026-12-07-002-latency-speedup` on `v3/zhihu-lever` and merged fast-forward into `main`. Live DigitalOcean latency numbers on `minimax/minimax-m4` await running `./scripts/deploy-do.sh` on the droplet.

## D-053. 「进山 · Become」Zero-Trade-Off 100x Quality Elevation on Isolated Branch `v5/jinshan-zero-tradeoff-100x`

- Date: 2026-12-07 20:46 (UTC+8).
- Source: Owner's explicit zero-trade-off elevation mandate (`"交给你一个任务：同样在一个新的分支上，在不影响正常功能的情况下，我不希望有任何 trade-off，只希望你把它的质量提升 100 倍。对，只有提升没有下降，交给你的就是这个任务"`), strictly retaining `minimax/minimax-m4` (`"不行，必须 m4"`).
- Architectural & craft convergence (strictly isolated on `v5/jinshan-zero-tradeoff-100x`; `main`, `v3/zhihu-lever`, `v4/jinshan-100x`, `v2/finance-alpha`, and `v2/self-complete-ux` preserved untouched; zero remote push or production deploy):
  1. **Zero-Trade-Off Head+Tail Context & Full Initial Coverage (`src/server/lever-app.ts`, `src/server/lever-model.ts`)**: Strictly kept `DEFAULT_OPENROUTER_MODEL = "minimax/minimax-m4"`; replaced head-only truncation with `smartHeadTailExcerpt` (preserving full text when `<= maxLen`, and retaining both opening ~64% and closing conclusion/reversal ~36% at sentence boundaries when longer); compared ALL up to `7` initial fetched answers (eliminating the orphan 7th answer) with `1,100`-char excerpts + `2` comments (`designInlineTry` `1,800`, `followup` `2,000` + `questionDetail` + all `3` prior turns, `matchAnswerable` `10` candidates / `220`-char excerpts / `600`-char `userAfter`); upgraded `distillQuestionDetailFast` to keep both opening setup and closing core question (`0ms`) and wired it into `save_thought`.
  2. **M4 `json_object` Structural Hardening & 100% Prose Hygiene (`src/server/lever-model.ts`, `app/api/lever/action/route.ts`)**: Hardened `extractJsonPayload` (unclosed `<think>`, control chars in strings), added stage-aware `normalizeOpenRouterPayload` prior to strict `schema.parse` (omitted nullable keys -> `null`, stray meta-key stripping, bare `inline_try` unwrapping, clean display clamping while still failing closed on missing semantic fields), applied `sanitizeAiProse` across 100% of gateway stages without mutating verbatim quotes, separated `ActionInputError` (`400`) from model `ZodError` (`502` `friendlyProviderFailure`), surfaced actionable `save_thought` comparison errors, and refined prompts against tautological options and generic tension questions.
  3. **Zero-Loss Coalescing, Fast Fresh Chushan `"换一批"` & Quota-Smart Zhihu Resilience (`src/server/lever-app.ts`, `src/server/lever-zhihu.ts`)**: Persisted `activeAnswerableQueries` on `LeverExploration` (cleared on thought revision alongside stale `answerableCandidates`/`answerableNote`), added `load_answerable({ refresh: true })` skipping redundant M4 `distillChushanInsight` round-trips and excluding shown candidates first for genuine freshness, added WeakMap server-side in-flight coalescing (`coalesceByStore`) for `prepare_inline_try` and `load_answerable`, added `inFlightHot`/`inFlightDiscover` coalescing + stale-cache fallback on `Code: 30001`/network blips, and prioritized high-quota `zhihu_search` (5,000/day) before scarce `question_discovery` (100/day) in `searchZhihuForLever`.
  4. **Zero-Defect Frontend Polish & Personal-Archive Craft (`src/domain/lever.ts`, `src/domain/thought-diff.ts`, `app/components/*.tsx`, `app/jinshan.css`)**: Closed 8 real frontend defects (`ChushanChallenge` essay draft loss on submit failure + 360-char hard cutoff on revealed answers, `DiscrepancyFollowupBox` input wipe on error, `scrollToAnswer` blocked by active filter, empty `answerFilter` dead-end, off-trail `步道定位` via shared `selectTrailAnswers`, `handleSearch` missing hash sync, `.js-toast` horizontal jump keyframe), added anti-collision staggered trail labels (`.is-label-above:not(.is-active)` keeping Liu Kanshan unobstructed), spotlight `← 上一步`, live elapsed-seconds `ThinkingSteps`, normalized verbatim quote highlighting, multi-revision `ThoughtDiffView` timeline, richer Markdown note + 1-click all-footprint `.md` export, inline 2-step safe delete, bottom/summit Chushan lens chip + `"换一批"`, and mobile search URL-badge/clear parity.
- **R002 Addendum (`2026-12-07 21:12 UTC+8`, spec `v2`, Five Generational 100x Leaps)**: Following owner's challenge (`"确定有 100 倍吗，我要的是 100 倍"`), added five flagship zero-trade-off capabilities on `v5/jinshan-zero-tradeoff-100x`:
  5. **Real-Time Progressive SSE Streaming & Cancel**: Added `extractStreamedArrayObjects` + `compareThoughtStream` (OpenRouter `stream: true` on `minimax/minimax-m4` + OpenAI `responses.stream`), `leverCompareThoughtStream`, `POST /api/lever/stream` (`X-Accel-Buffering: no`, `request.signal` abort propagation), and live progressive comparison badges + `"停止等待"` cancel in UI (persisting thought in `<50ms` and leaving it intact on cancel).
  6. **Zero-Cost Post-Commit Counterfactual Explorer**: Exposed `postCommitReveals` in `publicExploration` strictly AFTER `completedAt` is set (100% P0-1 spoiler-free before commit; 3× cognitive depth after commit at `0` extra M4 tokens) + `1`/`2`/`3` & `Enter` shortcuts in `InlineTryBox`.
  7. **Active Editorial Reading**: Exported exact-character-preserving `formatReadableZhihuParagraphs`, enabled universal bounded Socratic follow-up on EVERY answer card in the stream, and added inline text-selection inquiry (`"追问这句"` · `"设为思考参考"`, zero draft injection per `D-046`).
  8. **Living Trail Craft, 2× Retina PNG Thinking Card Studio & Cross-Mountain Lineage Arcs**: Added zero-dependency `src/client/share-card.ts` (`1080px` 2× Retina *shanshui* PNG cards on Summit & Footprint), directional Liu Kanshan `.is-facing-left`, waypoint hover preview bar, interactive `观点分布` filter chips, bright-Summit golden dust motes, and Footprint SVG parent→child lineage arcs.
  9. **`⌘K` Command Palette, 1-Click Pasted-URL Entry & Home Resume Strip**: Added `CommandPalette.tsx` (`⌘K`/`Ctrl+K` + auto-close on `hashchange`), 1-click direct entry on pasted Zhihu URLs, single-line `"接着爬刚才那座山"` Home resume strip, and fixed a pre-existing React hooks ordering bug in `JinshanWorkspace.tsx`.
- **R003 Addendum (`2026-12-07 21:58 UTC+8`, spec `v3`, Leap 6 — Desktop Split-Screen Sync & Mobile Sticky Ridge Bar)**: Following owner's local trial choice (`"好，第一种，质量提升 100 倍，不能有 bug 或者影响手感"`), upgraded the Question reading workbench on `v5/jinshan-zero-tradeoff-100x`:
  10. **Desktop Split-Screen Synchronized Reading (`>= 1120px`) + Mobile Sticky Mini Ridge Bar (`< 1120px`)**: Once a thought has comparisons, desktop transitions cleanly from `740px` single-column into a `1280px` split workbench (sticky left 「我的想法」 + 「刘看山进山步道」, right Zhihu answer stream with `.is-trail-synced` halo & `"当前对照"` pill). Implemented pure `resolveReadingFocalAnswerUrl` & `computeStickyScrollTop` (`src/client/trail-sync.ts`) with a `900ms` programmatic-scroll lock (zero scroll fighting!) and automatic scroll-spy pause whenever `InlineTryBox` is open or user is reviewing `"summit"`. Added a slim glassmorphic Mobile Sticky Mini Ridge Bar (`< 1120px`) with clickable dots, active label, and `‹`/`›` controls, plus immediate `: connected` SSE header flush (`<5ms`) and `"想法已保存"` error copy + sanitized provider failure logging.
- **R004 Addendum (`2026-12-07 22:31 UTC+8`, spec `v4`, Judge-Grade Consistency & Full Logic-Chain Audit)**: Following owner's live local trial audit on `v5/jinshan-zero-tradeoff-100x`:
  11. **Zero Mid-Word Truncation, In-Place Summit Editor, Zero Split-Bounce & Seamless Chushan Continuation**: Added `stripZhihuMediaPlaceholders`, `cleanQuestionDetailDisplay`, and `foldAtSentenceBoundary` (`src/domain/thought-diff.ts`), hardened `cleanSummaryText` (`src/server/lever-zhihu.ts`), and removed CSS `-webkit-line-clamp` mid-word chopping across Home feeds, Question details (with honest Zhihu full-background links when source-truncated), Answer cards, and Chushan community answers; locked `isSplitQuestion` and `hasSplitLayout` to `(Boolean(displayedThought) || isStreamingComparisons) && zhihuAnswers.length > 0` for zero layout bounce during re-comparison; added in-place Summit thought editing inside `MountainTrailStage` (Bright & Misty); preserved Chushan essays (`initialThought` + server `independentAttempts` fallback + `4000`-char parity), reused `chushanRevealedAnswers`, deduplicated `(questionUrl, parentId)` children, and wired `skipAutoCompare` → live SSE auto-streaming on `"顺着这题继续进山"`; closed post-cancel dead-end (`.js-retry-banner.is-calm`), stale `fetch_answers` abort race, and duplicate `InlineTryBox` `1`/`2`/`3` listeners.
- **R005 Addendum (`2026-12-07 22:58 UTC+8`, spec `v5`, Exhaustive Live Real-API Click-Strategy Audit)**: Following owner's full click-strategy verification request (`"全部从头试一遍，所有可能的点击策略，流程走向，确保不会出现问题"`), closed 6 remaining edge cases caught by code + live real-API browser testing (`InlineTryBox` failed-preparation recovery & retry, Frame-0 instant `ThinkingSteps` transition & `autoStartingTrailId` handoff, `"追问这句"` while `InlineTryBox` open + per-card `followupError` scoping, `onLoadMoreAnswers` error handling + free-question search clear + Frame-0 pasted App-share title, Bright/Misty Summit `"已试答"` parity + split-consistent 3-turn copy, Footprint chronological `createdAt ASC` causal skyline + `已进山` stage accuracy + double-rAF filter scroll, and crisp `0.985` mobile Sticky Ridge Bar opacity) and passed **`36 / 36` live real-API Headless Chrome click-strategy checks with `0` bugs, `0` console/page errors, `0` HTTP `>=400` failures, and `0` overflow**.
- Impact: tracked in `2026-12-07-003-zero-tradeoff-100x-quality` (`196/196` tests, `typecheck`, `next build && check-build.mjs`, `bash -n`, offline browser QA, and 15-stage live real-API Headless Chrome audit across desktop `1440×900` + mobile `390×844` with `0` errors & `0` overflow). Accepted by owner on `2026-12-07 23:02 HKT` (`"ok，合并推送吧"`), merged fast-forward into `v3/zhihu-lever` and `main`, and pushed non-force to private `origin`.

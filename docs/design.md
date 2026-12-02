# Design

A calm Chinese adult learning interface with one useful next action. Green/ivory palette, generous spacing, compact text and optional details replace V1's report-like presentation. Desktop is primary; narrow layouts stack controls without forcing horizontal scrolling.

Explore asks for arbitrary interest and optional time/depth. It does not require an owner-selected sample question or a learner biography. Studio displays the current goal and four coarse steps: starting point, practice, independent application, feedback. Each stage uses free text appropriate to the generated task.

Guide text responds to the actual diagnosis. An optional example and material provenance use disclosure controls. Practice feedback is specific to the learner's turn. Independent work hides the prior coach and all private references/criteria. Asking for help abandons that exposure, returns to guidance and requires a new task for independent evidence.

Assessment initially shows a concise result and one next action; criterion feedback, exact evidence, original response, revisions and contribution drafts are optional. Earlier original attempts are retained. Growth shows evidence and real due dates, supports resumption and per-session deletion, and keeps early V1 records read-only.

Pending calls expose progress and Stop; retry preserves stage/original. Refresh reconstructs committed records through Growth. Expired leases expose retry instead of endless waiting. No fake progress percentages or automatic model fallback. Settings alone displays model/effort, key status, account model list, compatibility validation and usage limits. Key values never return to the client.

Implementation: focused components in app/components with workspace state coordination. Browser verification is required after production build changes. See task007 evidence for actual checks; screenshots are observations, not proof of learning effectiveness.

## Practice feedback and voice / task007 R002

Practice feedback leads with a clear ready/developing/rethink signal and an observed strength, not a long critique. Ready makes independent application the primary action and hides compulsory retry. Further practice and detailed feedback remain optional. Prior turns collapse; a failed next-task generation does not downgrade demonstrated practice readiness. Correct alternative reasoning is accepted without matching reference wording. Guided success is distinct from independent evidence.

Quantitative facts use validated tables with units and optional labeled answer fields. Learners may instead dictate or type their whole reasoning. A safe arithmetic scratchpad is available when numeric facts occur in text or tables. Legacy numeric prose is segmented without recomputing or rewriting frozen tasks.

Voice begins only on explicit click and requests microphone permission then. Explicit Stop/send uploads for transcription; unexpected stop/time limit leaves an unsent recording with Send/Discard. Cancel, busy navigation, scope changes and unmount release tracks and invalidate late callbacks. Returned text is editable and never auto-submitted. Transcription uses the official API; the app does not persist raw audio. Real microphone/browser permission acceptance is a human device check, separate from synthetic API and lifecycle verification.

## Finance starter / task005

Explore adds three compact study entries below the arbitrary interest form; prerequisites are suggestions rather than locked mastery labels. Studio keeps its current stages and ready feedback. Optional Knowledge Sources discloses publisher links and an honest local verified-source label; canonical passage text, private rubric and reference never enter the public DTO. General sessions have no source claim. No new dashboard or fake progress percentages.

## Self-complete story cards, Growth armory & Judge Tour / `v2/self-complete-ux`

Explore adapts for returning learners (`NextBestAction` top banner), replaces textbook labels and promotional badges (`热门实战`) with a calm 5-card editorial grid tiered `01 · 直觉反差` -> `04 · 估值与周期` (`FIN-LEVERAGE` featured full-width at the top, stage filters `全部问题` / `01 直觉反差` / `02–04 进阶机制`), and provides a compact live Zhihu discussion strip (`知乎真实讨论`) above the free-topic input. Studio steps through a 2-second binary intuition hook (Card 0, with optional text/voice), a 5-step card deck (`1. 现象` -> `2. 机制` -> `3. 案例解剖` -> `4. 辨析` -> `5. 概念卡`) with restrained underline-tinted `【关键词】` emphasis and embedded zero-dependency SVG micro-simulators (`ConceptExplorer.tsx`) in Step 1 of `FIN-LEVERAGE` (`±5%/±10%/±20%`, 1–6 rounds, exact-par toggle) and `FIN-PROFIT` (cash vs 90-day credit vs 20% overdue collection), a calm Independent Task Card (`material` quote card BEFORE supporting `tables`, collapsed concept card, contrasting stances + mixed truth/trap `diagnosticOptions` labeled `内含混淆项 · 勿全选`, collapsible optional text/voice box), deterministic 4-tier quantized feedback (`逻辑完整` / `主干成立` / `部分抓准` / `前提有偏`), and a visible Zhihu Echo draft panel. Growth displays a 5-node Capability Map, a 3-layer **Cognitive Revision Archive (`认知演变档案`)** tracing problem/source -> initial intuition -> calibrated understanding & verification, a Concept Card Deck, and due 24h recall/draft records. The header provides an isolated `评委导览` sandbox with 5 calm interactive acts including `LeveragePathExplorer` in Act 2 and a toggleable Architecture X-Ray panel. Legacy sessions without `story`/`diagnosticChoice`/`diagnosticOptions` remain fully renderable.

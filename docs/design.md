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

## Self-complete story cards, Lv.1–Lv.4 ladder, Growth armory & Judge Tour / `v2/self-complete-ux`

Explore adapts for returning learners (`NextBestAction` top banner) and displays a calm **Lv.1–Lv.4 认知阶梯** status strip explaining the learner's active terminology policy and next honest verification milestone. Its editorial 12-node grid spans `01 · 直觉反差` -> `04 · 估值与周期` with 4-level filters (`全部主题` / `01 直觉反差` / `02 账本与回报` / `03 结构与成本` / `04 估值与周期`), subtle `domainTag` chips, and soft current-level prioritization (never hard-locking higher levels). Below the curated library sits an upgraded **知乎真实讨论** plaza featuring level-matched topic chips plus a live `搜知乎` search box pulling filtered, vote-sorted real Zhihu Q&A and columns. Studio steps through a 2-second binary intuition hook (Card 0), a 5-step card deck (`1. 现象` -> `2. 机制` -> `3. 案例解剖` -> `4. 辨析` -> `5. 概念卡`) with restrained underline-tinted `【关键词】` emphasis and **10 zero-dependency interactive SVG micro-simulators** (`ConceptExplorer.tsx`), a collapsible `延伸阅读` canonical short article drawer (`readingBrief`, hidden during active independent testing), a lazy collapsible `知乎原帖正在讨论什么` community perspectives drawer (`question answers`, clearly isolated from authoritative grading sources), a calm Independent Task Card (`material` before `tables`, collapsed concept card, contrasting stances + mixed truth/trap `diagnosticOptions`, optional text/voice), deterministic 4-tier quantized feedback (`逻辑完整` / `主干成立` / `部分抓准` / `前提有偏`), and a visible Zhihu Echo draft panel. Growth displays the **Lv.1 → Lv.4 认知能力脉络图** grouped by level with brief previews, the 3-layer **Cognitive Revision Archive (`认知演变档案`)**, the Concept Card Deck, and due 24h recall/draft records. The header displays `成长 · Lv.X` alongside the isolated 5-act `评委导览` sandbox and toggleable Architecture X-Ray panel. Legacy sessions remain fully renderable.

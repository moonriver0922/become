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

## Minimalist Skeleton & Lived-In Editorial Focus (`D-033`, `v2/self-complete-ux`)

Per `D-033` (2026-12-03), the interface strips defensive meta-copy and system-reporting chrome down to core load-bearing structure: `workspace.tsx` shows a minimal 3-tab header (`探索` / `成长` / `设置`) and tucks `评委导览` quietly into the footer. `Explore.tsx` drops homepage level bars, filter tabs, taxonomy eyebrows, card badge soup, and duplicate judge banners in favor of a single crisp title (`先弄清眼前这件事`), clean input/paste bar, 4 lived-in scenario cards (+ quiet all-12 drawer), and a clean `搜知乎` search bar. `Studio.tsx` collapses all secondary context (`知乎原帖` + real community answers, `延伸短文`, `SourceDisclosure`) into one quiet top-right `参考与原帖` drawer so the learner meets the scenario immediately; Stage 2 keeps 5 clean progressive cards with a collapsed `对这一步有疑问？提个反问` toggle and carries user-entered personal calculator values forward; Stage 3 (`ScaffoldedIndependent`) uses a clean 3-part form (`你的判断` / `支撑依据` / `用自己的话写一两句理由 · 选填`) with a single `提交` button; Stage 4 pairs an honest `met / total` criteria count (`AssessmentResult.tsx`, no artificial percentage precision theater) and honest `起点的直觉选择` vs `起点的初始直觉` contrast with a calm Finish card (`完成本次学习，返回首页` / `查看我的成长档案 →` / `换一道新题`) and quiet collapsible drawers for `整理为回复草稿` (live-text Copy inside `SavedText`) and `查看原题与作答记录`. `Growth` holds the full Lv.1–Lv.4 capability map, 3-layer Cognitive Revision Archive, `本课结论卡` deck, and 24h recall records. Legacy non-story sessions remain fully renderable.

## Two-node private pilot, 5 December

Explore leads with the original question and uses the same intake for text, a pasted URL and live question results. The learner can confirm a missing title, choose a supported angle or continue freely. Studio keeps the source question available during practice and recap, and offers one editable follow-up. The quarterly working-capital table shows the assumptions, asks for a prediction in CNY 10,000 units, then lets the learner vary two balances and record an explanation.

The compact map in Studio and Growth uses labeled, keyboard-operable buttons. Selecting the connection reopens its original judgment and follow-up. Visiting, saving, demonstrating the relationship independently and returning the next day have distinct evidence requirements. The independent task hides the practice reasoning and community links. In-place glossary definitions remain available, and the server records opening the scaffold before displaying its options.

## Question-led Finance practice

Explore offers free text, a question URL, verified cards and two editorial paths. Cash maturity, single-payment pricing and duration each have a prediction, a reversible condition and an original decision. Related threads load separately. Practice and recap support continuing or stopping. Independent checks hide related discussions. Growth puts personal connections, prior reasoning, domain coverage and individual proof within keyboard reach. Its disclosure retains the older archive.

## Closing and finding a lesson

New story lessons place the mini-check before the case application. Historical editions preserve their original order. A workbench closes after a decision and a changed-condition comparison. A general lesson closes after an attempted task and feedback. Course questions for clarification remain inside the activity. The deeper follow-up form opens from the closing card. The seven-domain map shows a local concept neighborhood and a list alternative. Selecting a concept shows dated original questions and learner quotes. Selecting a row opens the saved lesson. At 390 px the history appears in a bottom sheet. Browser Back and the reader's return action restore the selected concept.

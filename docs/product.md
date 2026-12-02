# Product

Become helps adult autonomous learners—working adults, university and graduate students—turn changing interests into useful, demonstrable understanding. Economics remains a confirmed interest, not a subject boundary. The user owns direction and final acceptance; AI implements and records all five disciplines.

## Current scope

Chinese desktop Web, private personal pilot, hosted model APIs. The learner supplies an interest and optional time/depth. AI scopes one useful goal, diagnoses a starting point, explains and coaches actual practice, then generates a meaningfully different independent application. A separate semantic audit and program guards can veto a cosmetic reskin. Free-form outputs can explain, critique, decide, diagnose, compare or create.

Assessment freezes the task, criteria, original answer, assistance state and model/prompt versions. It quotes actual original evidence, separates expression from understanding and fails closed when support is missing. Only a supported independent pass creates capability evidence. Post-feedback revision is separate. A fresh, unassisted check after an actual24h interval may support retention; simulation is not human retention evidence.

## User experience

Explore → starting diagnostic → short adaptive guide/practice/feedback → fresh independent application → feedback. Growth holds session history, evidence and due recalls. Settings contains provider/model configuration; ordinary learning does not advertise model names. Details and contribution are optional. Save/copy sharing drafts does not publish externally or affect capability eligibility.

Live Zhihu matching based on observed ability is deferred until official authentication/retrieval is connected. No fabricated sources, current facts or claims of retrieval. Self-contained illustrative scenarios are labeled. No topic-specific content pack or arithmetic answer form is required to support another interest.

## History and acceptance

The original [DOCX](../artifacts/Become_Product_Design_v1.0_zh-CN.docx), [V1 spec](specs/become-mvp.md), [task005](tasks/2026-11-28-005-become-mvp/log.md) and [feedback audit](reviews/become-v1-pilot-feedback.md) remain historical context. V1 was rejected as shallow and dense. The [general design](specs/general-learning-workflow.md) was approved for implementation; task007 implements it. Technical checks do not establish product value; the owner's new experience remains the acceptance gate.

## R002 owner feedback corrections

Guided practice should feel responsive and acknowledge demonstrated understanding. Correct answers/equivalent reasoning lead visibly to the next activity; optional critique must not force endless retries. Developing reasoning and critical errors are distinguished with one useful next focus. Structured numerical material, optional values/units, an arithmetic scratchpad and editable spoken reasoning reduce mechanical entry cost. Owner-authorized ceiling is now500/day. Live voice uses the existing provider API and does not establish hidden mental states or independent mastery merely from fluent speech.

## Approved V2 direction /2026-11-30

The owner approved incremental Finance-first development with general exploration retained. Begin with Phase01 platform validation, then a three-core-node learning slice with verified prerequisites; eight-node expansion follows actual use. Existing runtime remains the generic task007 pilot until these features are implemented. Reuse local prior work and compatible public/open-source/GitHub components with minimal changes. See the approved V2 candidate specification and task004 capability checkpoint; no live Zhihu/RAG success is inferred from approval.

## Finance starter / task005

An explicit curriculum choice now supplies enterprise profit/cash, EPS and P/E learning nodes with frozen objectives, source bindings and canonical criteria. Free-topic exploration retains its generic behavior; topic words do not silently select Finance. Entries show prerequisite suggestions, not certified completion. Guided practice/independent evidence remains session-level. Long-term learner-node state, scheduling and live Zhihu matching are later phases, not completed by this source-grounding slice.

## Self-complete low-friction experience & Judge Tour / branch `v2/self-complete-ux`

Task `2026-12-01-003-self-complete-implementation` (`D-024`, executed by Antigravity on branch `v2/self-complete-ux`, R001–R004) upgrades the learner experience across all six long-term pillars:
- **Jargon-free L1->L4 curiosity entry & live Zhihu intake**: replaces textbook jargon titles with everyday/real-market hooks tiered from `L1 · 新手破冰` (`FIN-LEVERAGE` 2x leveraged ETF volatility drag backed by SEC Investor.gov + `FIN-OWNERSHIP` share-price illusion) through `L2 · 看穿假象` (`FIN-PROFIT`), `L3 · 进阶拆解` (`FIN-EPS`), and `L4 · 老手排雷` (`FIN-PE`), each opening at `0ms` Card 0 with verified `zhihu.com/question/...` provenance; adds a returning-user deterministic `NextBestAction` banner, a one-click live Zhihu hot-topic intake strip (`知乎现场热议`), and retained universal free-topic / pasted-Zhihu-URL exploration.
- **Principle-first 5-step micro-lesson**: 0ms instant A/B-tailored canonical Finance guides (plus optional dynamic AI refresh) stepping through `analogy` + visual metrics -> `mechanism` contrast -> 3-step real-market `caseWalkthrough` -> 2 progressive `binaryCheck` rounds -> collectible `MentalLens` card, with tinted `【关键词】` highlights and minimal small-text clutter.
- **Scaffolded independent transfer, quantized diff feedback & Zhihu echo**: stance selection + optional lens checkpoints + 2–3 sentences of learner reasoning anchored on real Zhihu controversies (banning dull fictional textbook names), strict exact-quote grading over learner prose only, deterministic 4-tier quantized scoring with side-by-side strengths/gaps diff, and a prominent post-assessment **Echo & Respond on Zhihu** draft builder with voluntary manual sharing.
- **Long-term growth & isolated Judge Tour**: deterministic 5-node Capability Map (`unseen` -> `guided` -> `independent` -> `retained` / `needsConsolidation`), unified Concept Card Deck, cascade-safe deletion recomputation, and an isolated 5-act **Judge Tour (`评委导览`)** sandbox leading with the 2x leveraged ETF flagship walkthrough, SEC X-Ray drawer, and multi-profile/24h switcher.
- **Knowledge aesthetics elevation (`D-025`, task `2026-12-02-002`, accepted 2026-12-02)**: aligns all Finance nodes, instant 5-step guides, UI copy, assessment feedback tiers, Judge Tour, and LLM stage prompts to Option A (*The Economist / 晚点 / Matt Levine* calm peer tone — zero exclamation marks, zero tabloid hype buzzwords, zero juvenile analogies); embeds zero-dependency interactive SVG micro-simulators and a deterministic 3-layer **Cognitive Revision Archive (`认知演变档案`)** in Growth.
- **Lv.1–Lv.4 soft mastery ladder, 12-node pan-Finance library & read-only Zhihu synergy (`D-027`, task `2026-12-02-003`)**: deterministically derives learner level (`Lv.1` -> `Lv.4`) from verified evidence to guide entry friction, homepage ordering, and LLM terminology density (never hard-locking curious adults); expands the canonical verified knowledge library from 5 to **12 real-world nodes** (`13` official SEC/CFPB/BIS/FINRA/IFRS sources, `22` SHA-256 verified passages, readable `readingBrief` short articles, 0ms A/B Option-A guides, and **10 interactive SVG micro-simulators**); integrates official read-only `zhihu-cli` across level-matched topic search (`search zhihu` with promo filtering and vote sorting) and lazy community answer summaries (`question answers` strictly isolated from authoritative grading sources and manual-only sharing). Owner experience acceptance and real 24h human retention remain pending.

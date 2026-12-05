# Become Top-Down Finance Knowledge Taxonomy, Zhihu Bidirectional Mapping & Reference Blueprint (`v1.1`)

- Status: `revised_v1.1_for_owner_signoff` (`D-036`, tracked in [2026-12-05-001-finance-knowledge-taxonomy-and-grounding](../tasks/2026-12-05-001-finance-knowledge-taxonomy-and-grounding/spec.md))
- Created: 2026-12-05 · Revised to `v1.1`: 2026-12-05 14:35 (UTC+8)
- Revision summary (`v1` -> `v1.1`): Incorporates independent primary-source corrections on OpenStax chapters (`Ch.11/12/15/16/17/18/19`), OpenStax `CC BY-NC-SA 4.0` + explicit LLM-ingestion prohibition, PRC《企业会计准则第31号——现金流量表》and 5 accounting-precision corrections, interactive 3-Statement Incremental Delta model, 3 typed knowledge relations (`prerequisite` / `extension` / `application`), on-demand `Phenomenon · Mechanism · Theory` layering, Pillar 01 (`企业与财务`) continuous problem-network focus, and **4-layer Zhihu × Knowledge bidirectional integration** as a core product mechanism.
- Related records: [Studio Paradigm Reset Archive](../reviews/studio-paradigm-reset-discussion-2026-12-04.md) · [Finance Starter Sources](../references/finance/README.md) · [Decisions](../decisions.md) (`D-034`, `D-035`, `D-036`)

---

## 1. Product Positioning, Three-System Architecture & Zhihu Irreplaceability

### Core Product Thesis
> **Become：从知乎的一个问题出发，建立属于自己的知识体系。**
> **用教材的严谨性组织知识，用知乎的鲜活性激发探索，用 AI 的适应性帮助人成长。**

Become deliberately rejects three traps:
1. **Textbook-first AI courseware** (*Textbook -> Lecture -> Quiz*, where Zhihu is just decorative case filler);
2. **Zhihu-only research/writing assistant** (*Zhihu -> AI Summary -> Answer*, which leaves fragmented understanding);
3. **Taxonomy-first curriculum clone** (*Discipline chapters disguised as questions*, pulling learners back into chapter lockstep).

Instead, **Knowledge System**, **Practice System**, and **Growth System** work together with **Zhihu as the flesh and blood** and **formal disciplinary structure as the invisible skeleton**:

| System | Role | Organizing Principle |
| --- | --- | --- |
| **Knowledge System（知识体系 · 骨架）** | Answers *"how do these principles logically connect, and what is the rigorous boundary?"* | Top-Down, structured, typed logical edges (`prerequisite`, `extension`, `application`), strictly verified against public standards & bibliography |
| **Zhihu & Practice System（知乎与实践体系 · 血肉）** | Answers *"why does this principle matter right now, and how do competing real-world arguments hold up?"* | Bottom-Up, non-linear, curiosity-driven, anchored in real Zhihu questions, live debates, and hands-on decisions |
| **Growth System（成长体系 · 证据）** | Answers *"how has my own judgment actually changed, and has it survived independent testing?"* | Evolving Living Artifact (`judgmentHistory`) + honest separation of scaffolded vs. unassisted `Independent` & 24h `Retained` evidence |

### Four-Layer Zhihu × Knowledge Bidirectional Loop (Core Mechanism)
**Hackathon Irreplaceability Standard**: *If Zhihu were replaced with generic web search, Become's core experience must materially break.* Zhihu therefore participates across all four stages of the learning loop (while formal standards/textbook structure — never community opinions — remain the theoretical authority):

1. **发现问题（Discovery）**: Enter from real Zhihu questions & cognitive paradoxes (curated verified Zhihu anchors, live read-only `zhihu_search`, or pasting a Zhihu question/URL directly in Explore).
2. **定位知识（Knowledge Coordinate Mapping）**: Map each Zhihu question onto its exact disciplinary coordinate, prerequisites (`前置知识`), principle extensions (`原理延伸`), and cross-scenario transfers (`跨场景应用`).
3. **实践与辨析（Practice & Critique）**: Inside Studio, learners test hypotheses in an interactive sandbox, consult formal theory on demand, and dissect real competing Zhihu answers to judge *which premise holds and what is omitted*.
4. **能力迁移（Knowledge-Driven Next Zhihu Problem）**: Once a learner explores or verifies a principle, Become recommends the next **real Zhihu question** based on *what the learner understands vs. what they still need to connect* (cognitive-relation recommendation rather than engagement-click feeds), plus optional self-authored reply drafting from `judgmentHistory`.

### On-Demand Three-Layer Studio Access (NOT Three Forced Sequential Chapters)
Inside Studio, **Phenomenon（现象）**, **Mechanism（机制）**, and **Theory（理论）** are three mutually reachable layers — NOT three locked linear stages:
- **Hard Guardrail**: Before recording Beat 1 raw initial intuition, **do not leak** formal conclusions or Zhihu high-upvote answers.
- **After Beat 1**: Learners may jump freely between the live business dilemma (**现象**), the interactive sandbox / counter-examples / Zhihu debate (**机制**), and formal concept definitions / 3-statement mechanics / statutory citations (**理论**) whenever curiosity strikes — without being forced to finish an exam first.
- **Asset Separation**: **Canonical Knowledge（规范知识参考）** is objective disciplinary knowledge; **Cognitive Diary / Living Artifact（我的判断演变与认知日记）** is the learner's personal, observed cognitive trajectory. Never conflate them and never gamify "collecting knowledge cards."

---

## 2. Honest Inventory of Current Repository Sources (`pack.json` v2)

All existing runtime sources in [src/domains/finance/pack.json](../../src/domains/finance/pack.json) (`version: finance-alpha-2026-11-30-v2`) and [src/domain/glossary.ts](../../src/domain/glossary.ts) were audited directly:
- **13 curated public regulatory / institutional web sources** → **22 SHA-256 hashed passages** across **12 runtime Finance nodes** (`SEC / Investor.gov` × 9, `IFRS Foundation` × 1 [23 quoted words], `FINRA` × 1 [23 quoted words], `CFPB` × 1, `BIS` × 1).
- **8/12** nodes carry verified Zhihu question anchors; **4/12** (`FIN-EPS`, `FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-FX-CARRY`) currently have `0` Zhihu bindings after mismatched hooks were removed in `D-033`.
- **Diagnosis**: Existing sources are high-integrity investor-education bulletins/FAQs (clean copyright, great for misconception busting), but were assembled bottom-up with 12 isolated `domainTag`s, no textbook structural backbone, and no PRC statutory accounting anchors.

---

## 3. Vetted Authoritative Reference Architecture & Strict Legal Boundaries (`v1.1` Verified)

> **CRITICAL LEGAL CORRECTION (`v1.1`)**: Independent verification of `openstax.org` confirms that **BOTH** OpenStax *Principles of Finance* and OpenStax *Principles of Economics 3e* currently carry a **`CC BY-NC-SA 4.0`** license **AND** an explicit AI restriction notice:
> *"This book may not be used in the training of large language models or otherwise be ingested into large language models or generative AI offerings without OpenStax's prior written permission."*
>
> **Binding Engineering Rule**: Become **MUST NEVER** ingest OpenStax text, excerpts, tables, or diagrams into RAG, system prompts, or LLM context without prior written permission. OpenStax is used **strictly by humans as an external bibliography and syllabus coordinate reference** (chapter numbers & official links). All runtime text and LLM grounding passages in Become remain **100% original Become Chinese explanations + public statutory law + already-vetted public regulatory documents**.

### Layer A — Human-Consulted External Syllabus & Bibliography Coordinates (Zero LLM/RAG Ingestion)

| Reference | Verified Chapters / Scope (`v1.1` Checked) | Verified License & AI Notice | Permitted Role in Become |
| --- | --- | --- | --- |
| **OpenStax *Principles of Finance*** (Rice University) | Ch.1–2 Intro & Corporate Governance; Ch.3 Money & Rates; **Ch.4 Accrual Accounting Process**; **Ch.5 Financial Statements**; Ch.6 Measures of Financial Health; Ch.7–9 Time Value of Money; Ch.10 Bond Valuation; **Ch.11 Stock Valuation, Dividends & Market Efficiency**; **Ch.12 U.S. Financial Markets, Interest Rates & Historical Returns**; **Ch.15 How to Think about Investing (Risk, Return, Diversification, CAPM)**; **Ch.16 How Companies Think about Investing (Capital Budgeting: NPV/IRR)**; **Ch.17 How Firms Raise Capital (Capital Structure & Cost of Capital)**; **Ch.18 Financial Forecasting**; **Ch.19 Trade Credit & Working Capital**; Ch.20 Risk Management | `CC BY-NC-SA 4.0` + **No LLM/GenAI ingestion without prior written permission** | **Human-only syllabus coordinate & bibliography pointer.** Zero text or diagrams entered into RAG/prompts. |
| **OpenStax *Principles of Economics 3e*** | Micro & Macro 34 chapters (Scarcity Ch.1–2, Supply/Demand Ch.3, Financial Markets Ch.4 & Ch.17, Information & Risk Ch.16, Inflation Ch.22, Money & Banking Ch.27, Monetary Policy Ch.28, Exchange Rates Ch.29) | `CC BY-NC-SA 4.0` (current official preface) + **No LLM/GenAI ingestion without prior written permission** | **Human-only macro coordinate & bibliography pointer.** Zero text entered into RAG/prompts. |
| **CORE Econ *The Economy 2.0*** | Problem-first Micro & Macro (e.g., Macro Unit 6 Debt, money & financial markets; Unit 8 Financial crises) | Free online open-access digital text (`core-econ.org`, non-commercial terms) | Pedagogical benchmark for connecting real-world paradoxes to formal models; zero verbatim ingestion. |
| **CFA Level I (10 Official Topics)** & Classic University Syllabi (Ross / Bodie / Mishkin / 黄达《金融学》) | Public topic taxonomy & standard bilingual financial terminology | Proprietary curricula (copyright retained by publishers/CFA Institute) | **Public taxonomy & terminology sanity-check only**; zero prose copied. |

### Layer B — Legally Permitted Runtime Grounding & Statutory Citations (Allowed in Become Runtime)

| Source Family | Specific Verified Anchors | Usage & Provenance Boundary |
| --- | --- | --- |
| **PRC Ministry of Finance Public Statutory Accounting Standards（公开会计准则）** | 1. 《企业会计准则——基本准则》（财政部令第 33 号，2006）第一章第九条：「企业应当以权责发生制为基础进行会计确认、计量和报告。」<br/>2. 《企业会计准则第 31 号——现金流量表》：界定现金（库存现金及可随时用于支付的存款）、现金等价物（期限短[一般三个月内到期]、流动性强、易于转换为已知金额现金、价值变动风险很小的投资，不含权益性投资）及现金流量（现金和现金等价物的流入和流出）。 | Public Chinese statutory regulations; ideal for rigorous Chinese definitions and domestic boundaries. |
| **Existing 13 Public Regulatory / Institutional Sources (`pack.json`)** | U.S. SEC / Investor.gov (9), CFPB (1), BIS (1), IFRS Foundation `IAS 33` overview (23-word attributed quote), FINRA Value Investing (23-word attributed quote) | Preserved with SHA-256 passage verification and explicit jurisdiction disclaimers (`docs/references/finance/README.md`). |
| **Become Original Chinese Editorial Explanations** | Independently authored Chinese explanations, illustrative numeric sandboxes, and boundary notes | Always explicitly distinguished from statutory/regulatory quotations. |

---

## 4. Knowledge Graph Design: Typed Relations, Honest v1 Scope & Pillar 01 Deep Network

### 4.1 Explicit Scope Disclaimer (Avoiding Legacy-Code-Driven Taxonomy)
The **4 Pillars** below serve as Become's calm **orientation framework** for adult learners:
- **01 企业与财务** — 企业如何经营、盈利和维持运转？
- **02 资产与价值** — 一个资产为什么值这个价格？
- **03 市场与工具** — 金融工具如何运作，价格如何形成？
- **04 风险与决策** — 如何在不确定性下进行金融判断？

**Honest boundary**: The **12 currently implemented runtime nodes** represent **v1 MVP content coverage** (partially shaped by prior exploration slices), **NOT a claimed complete Finance curriculum**. Rather than prematurely building 16 shallow nodes, Become focuses first on making **Pillar 01（企业与财务）** a deep, logically continuous **problem-driven exploration network**, while cleanly placing the other existing nodes on the map with honest relation links.

### 4.2 Three Typed Knowledge Relations (Replacing Generic "Next Lesson")
Every link between knowledge modules and Zhihu questions carries an explicit semantic relation type:

| Relation Type | Meaning | Concrete Example |
| --- | --- | --- |
| **`prerequisite`（前置知识）** | Concept A supplies a foundational definition/mechanism needed to understand Concept B rigorously | `货币时间价值与折现 (TVM)` → `利率与债券价格 (FIN-BOND-RATE)`；`股票所有权份额 (FIN-OWNERSHIP)` → `企业盈利归属与现金 (FIN-PROFIT)` |
| **`extension`（原理延伸）** | Understanding Concept A naturally raises the deeper structural question answered by Concept B | `权责发生制与现金流 (FIN-PROFIT)` → `营运资本与现金转换周期 (FIN-BALANCE-WC)` → `流动性与短期偿付综合判断` |
| **`application`（跨场景应用）** | Applying the mechanism mastered in Concept A to evaluate a different real-world financial product or debate | `企业盈利与现金流 (FIN-PROFIT)` → `高股息派息可持续性 (FIN-DIVIDEND-TRAP)`；`企业盈利 (FIN-PROFIT)` → `每股收益口径 (FIN-EPS)` |

### 4.3 Deep Continuous Target Network: Pillar 01 · 企业与财务（如何真正看懂一家企业？）
Instead of *"Chapter 1 / Chapter 2 / Chapter 3"*, Pillar 01 is structured as a **connected network of real-world questions** building toward one real capability (**初步阅读企业三张财务报表，判断盈利质量、资金周转与短期偿付能力**):

```mermaid
flowchart TD
  P0["基础前置 · 股权与权益边界 (FIN-OWNERSHIP · Active)<br/>知乎：为什么市值高的公司反而股价低？"]
  P1["核心枢纽 · 权责发生制与现金流 (FIN-PROFIT · Flagship Practice Space)<br/>知乎：净利润较高，为何现金流却表现不佳？"]
  P2["原理延伸 · 营运资本与现金转换周期 (FIN-BALANCE-WC · Planned Next)<br/>衔接知乎：如何从净利润调节为经营活动现金流？<br/>核心疑问：为什么发展迅速的企业反而越来越缺钱？"]
  P3["原理延伸 · 盈利质量与三表偿付综合判断 (FIN-SOLVENCY-QUALITY · Planned)<br/>核心疑问：为什么不能只看现金流判断一家公司的好坏？"]
  APP1["跨场景应用 · 高股息可持续性 (FIN-DIVIDEND-TRAP · Active)<br/>知乎：普通人靠高股息股票吃分红养老，现实可行吗？"]
  APP2["跨场景应用 · 每股收益与估值 (FIN-EPS / FIN-PE · Active)<br/>知乎：哪些行业根本不适合用 PE 估值？"]

  P0 -->|"前置知识"| P1
  P1 -->|"原理延伸：利润没变成现金，钱去了哪？"| P2
  P2 -->|"原理延伸：只看现金流会漏掉什么？"| P3
  P1 -.->|"跨场景应用"| APP1
  P1 -.->|"跨场景应用"| APP2
```

### 4.4 Full v1 Coverage Registry (12 Active Runtime Nodes + Key Structural Bridges)

| Pillar | Module ID | Status | Formal Concept (ZH / EN) | External Textbook Coordinate (Human Ref Only) | Runtime Grounding Sources | Verified Zhihu Anchor (`v1`) |
| --- | --- | --- | --- | --- | --- | --- |
| **01 企业与财务** | `FIN-OWNERSHIP` | Active (Lv.1) | 股权所有权与总市值（Equity Ownership & Market Cap） | OpenStax Finance Ch.2 & Ch.11; CFA Equity | `SEC-STOCK`, `IFRS-EPS` | [为什么市值高的公司反而股价低？](https://www.zhihu.com/question/412200071) |
| **01 企业与财务** | `FIN-PROFIT` | **Active Flagship (Lv.2)** | 权责发生制、盈利与现金流（Accrual Basis & Cash Flows） | OpenStax Finance **Ch.4 & Ch.5**; CFA FSA | `SEC-FS`, PRC《基本准则》第 9 条, PRC《第 31 号——现金流量表》 | [净利润较高，为何现金流却表现不佳？](https://www.zhihu.com/question/1920461239680739034) · [如何从净利润调节为经营活动现金流？](https://www.zhihu.com/question/1905940826376372372) |
| **01 企业与财务** | `FIN-BALANCE-WC` | `planned_next` | 营运资本与现金转换周期（Working Capital & Cash Conversion Cycle） | OpenStax Finance **Ch.5, Ch.6 & Ch.19**; CFA FSA / Corp. Issuers | `SEC-FS`, PRC《第 31 号》 | Anchored via `1905940826376372372` (growth-vs-cash thread TBD) |
| **01 企业与财务** | `FIN-SOLVENCY-QUALITY` | `planned_next` | 盈利质量与三表短期偿付综合判断（Earnings Quality, CapEx & Liquidity） | OpenStax Finance **Ch.5, Ch.6 & Ch.18**; CFA FSA | Planned (`SEC-FS` + real annual report case) | Planned (to be verified) |
| **02 资产与价值** | `FIN-TVM` | `planned_hub` | 货币时间价值与折现（Time Value of Money & Discounting） | OpenStax Finance **Ch.7–9**; CFA Quant | Planned | Planned |
| **02 资产与价值** | `FIN-EPS` | Active (Lv.3) | 每股收益与股本摊薄（Earnings Per Share & Dilution） | OpenStax Finance Ch.5 & **Ch.11**; CFA FSA (`IAS 33`) | `IFRS-EPS` | *Pending verified Zhihu anchor* |
| **02 资产与价值** | `FIN-PE` | Active (Lv.4) | 市盈率、周期盈利与估值陷阱（P/E Multiple & Cyclical Traps） | OpenStax Finance Ch.6 & **Ch.11**; CFA Equity | `SEC-PE`, `IFRS-EPS`, `FINRA-VALUE` | [哪些行业根本不适合用 PE 估值？](https://www.zhihu.com/question/1948394179483886989) |
| **02 资产与价值** | `FIN-DIVIDEND-TRAP` | Active (Lv.3) | 股利、除权除息与派息可持续性（Dividends, Ex-Dividend & Payout Coverage） | OpenStax Finance **Ch.11**; CFA Equity | `SEC-DIVIDENDS` | [普通人靠高股息股票吃分红养老，现实可行吗？](https://www.zhihu.com/question/2089280469854581151) |
| **03 市场与工具** | `FIN-BOND-RATE` | Active (Lv.1) | 利率风险与债券定价（Interest Rate Risk & Bond Valuation） | OpenStax Finance **Ch.10 & Ch.12**; CFA Fixed Income | `SEC-BONDS` | [低风险的债券基金有可能损失本金么？](https://www.zhihu.com/question/429046614) |
| **03 市场与工具** | `FIN-LEVERAGE` | Active (Lv.1) | 杠杆 ETP 单日复位与波动损耗（Daily Reset & Volatility Drag） | OpenStax Finance Ch.12 & **Ch.15** (path compounding); CFA Portfolio | `SEC-LEV-ETF` | *Pending verified Zhihu anchor* |
| **03 市场与工具** | `FIN-INDEX-FEE` | Active (Lv.3) | 基金费率与长期复利拖累（Expense Ratios & Fee Drag） | OpenStax Finance Ch.12 & **Ch.15**; CFA Portfolio | `SEC-FEES` | [主动型基金和指数基金有什么区别？](https://www.zhihu.com/question/1909843112479659814) |
| **04 风险与决策** | `FIN-INFLATION` | Active (Lv.1) | 通胀、实际利率与购买力（Inflation & Fisher Real Rate） | OpenStax Finance **Ch.3** & Econ 3e **Ch.22**; CFA Econ | `SEC-INFLATION` | [为什么很多人拼命存钱，却越存越穷？](https://www.zhihu.com/question/2041616947498963589) |
| **04 风险与决策** | `FIN-APR-IRR` | Active (Lv.2) | 名义费率与真实年化融资成本（Flat Fee vs. Effective APR / IRR） | OpenStax Finance **Ch.8–9 & Ch.16** (IRR); CFA Quant | `CFPB-APR` | *Pending verified Zhihu anchor* |
| **04 风险与决策** | `FIN-FX-CARRY` | Active (Lv.2) | 跨境利差与汇率逆转风险（FX Carry & Currency Risk） | OpenStax Econ 3e **Ch.29** & Finance Ch.20; CFA Econ | `BIS-FX-CARRY` | *Pending verified Zhihu anchor* |
| **04 风险与决策** | `FIN-RISK-RETURN` | `planned_hub` | 风险收益权衡、系统性风险与 CAPM（Risk, Return & CAPM） | OpenStax Finance **Ch.15**; CFA Portfolio | Planned | Planned |
| **04 风险与决策** | `FIN-DIVERSIFY` | Active (Lv.4) | 资产相关性与组合分散边界（Correlation & Diversification Limits） | OpenStax Finance **Ch.15 & Ch.20**; CFA Portfolio | `SEC-DIVERSIFY` | [在股市中，集中投资，还是分散投资哪个更可靠？](https://www.zhihu.com/question/2091545901735076277) |

---

## 5. Academically Audited `FIN-PROFIT` Canonical Grounding Spec (`v1.1`)

All 5 accounting-precision audits from the review are incorporated below. In Phase 2, this card is accessible **on demand anytime after Beat 1 raw intuition** (as the `理论 · Theory` layer inside Practice Space AND as a calm objective reference card in Beat 4, cleanly separated from the learner's personal `我的认知演变` diary).

### 5.1 Live 3-Statement Incremental Delta Model (Synchronized With Sandbox Slider)
*Interactive teaching bridge: instead of only comparing "+400 万 profit vs. -600 万 cash", learners watch how ONE single transaction simultaneously moves all three financial statements while keeping Assets = Liabilities + Equity balanced at every slider position (`collected = 0 .. 1,000 万`).*

- **简化前提声明**：企业完成 1,000 万元订单交付，对应 600 万元成本已发生并支付现金；以下为**单笔业务的简化增量模型**，假设相关成本已全部费用化，暂不考虑税费、期初余额及其他交易与分配事项。
- **当客户累计回款 = $C$ 万元（$0 \le C \le 1000$，如初始 $C = 0$）**：
  - **利润表（简化业务利润）**：`+400 万`（`1,000 万确认收入 − 600 万对应成本`，不随回款进度变化）
  - **现金流量表（该业务累计净现金流）**：$(C - 600)$ 万（$C = 0$ 时为 `-600 万`；$C = 350$ 时为 `-250 万`；$C = 1000$ 时为 `+400 万`）
  - **资产负债表增量变化（恒等平衡）**：
    - 资产侧：`应收账款` $+(1000 - C)$ 万，`现金` $+(C - 600)$ 万 → **资产净变化恒为 `+400 万`**
    - 权益侧：`所有者权益（未分配利润增量）` **`+400 万`** → **资产增量 = 负债与权益增量**
- **反例 1（客户违约仅回款 200 万，确认 800 万坏账减值）**：
  - 坏账损失计入**确认减值当期的损益**（而非自动改写历史期间已披露的利润）：该笔交易全周期累计净损益降至 `-400 万`，累计净现金流为 `-400 万`，应收账款清零、现金净变 `-400 万`、权益累计净变 `-400 万`。
- **反例 2（签约先收 500 万预付款、已付备料 200 万、尚未发货）**：
  - 利润表：`0 万`（尚未履约交付，不确认收入）；现金流量表：`+300 万`；资产负债表增量：资产侧 `现金 +300 万`、`预付/存货备料 +200 万`（资产 `+500 万`），负债侧 **`合同负债（预收款项） +500 万`**，所有者权益 `0 万`。

### 5.2 Audited Formal Chinese Grounding Copy (`FIN-PROFIT`)
- **知识坐标**：`金融学 · 01 企业与财务 / 权责发生制与现金流`
- **权威准则与学科坐标**：
  - **法定中文依据 1**：中华人民共和国财政部《企业会计准则——基本准则》（财政部令第 33 号）第九条：「企业应当以权责发生制为基础进行会计确认、计量和报告。」
  - **法定中文依据 2**：财政部《企业会计准则第 31 号——现金流量表》：现金流量表反映企业在一定会计期间**现金和现金等价物的流入和流出**（现金指库存现金及可随时用于支付的存款；现金等价物指期限短[一般购买日起三个月内到期]、流动性强、易于转换为已知金额现金、价值变动风险很小的投资，权益性投资不属于现金等价物）。
  - **国际监管参考**：U.S. SEC *Beginners’ Guide to Financial Statements*（`SEC-FS`）。
  - **外部教材参考坐标（仅作延伸阅读索引）**：OpenStax *Principles of Finance* Ch.4（Accrual Accounting Process）& Ch.5（Financial Statements）· CFA Level I Financial Statement Analysis。
- **关键概念辨析（纠偏常见误解）**：
  1. **编制现金流量表 ≠ 企业改用收付实现制核算**：现代企业日常会计核算仍统一以权责发生制为基础；现金流量表是从「现金及现金等价物流入流出」视角独立编制的补充报表，用于揭示流动性与造血能力。
  2. **简化情境公式 vs. 完整会计口径**：在上面「单笔订单、忽略税费与其他往来」的特定简化经营情境中，本笔净现金流等于「本笔实际收现 − 本笔实际付现」；在真实企业报表里，经营活动现金流量净额还包含职工薪酬、税费、其他应收应付及营运资本整体变动。
  3. **坏账影响的是减值确认当期损益**：应收账款发生违约减值时，损失通常计入**确认减值的当期损益**，并不会自动改写此前会计期间的历史利润表。
  4. **利润与现金的关系边界**：仅在**封闭的单一交易周期且无新增赊销、资本性支出或非现金项目干扰的假设下**，累计净利润才会与累计净现金流趋同；对于持续经营、不断扩张或持续投入资本开支的企业，两者可能长期背离，不能泛化为企业层面的普遍必然规律。
  5. **发薪偿付边界**：单笔业务净现金流出不足以证明企业发不出工资，完整判断必须结合**期初可用现金及现金等价物余额、应收账款账龄与信用、近期刚性付款义务及融资授信通道**。
- **带关系类型的知乎延伸网络**：
  - `前置知识`：[为什么市值高的公司反而股价低？](https://www.zhihu.com/question/412200071)（`FIN-OWNERSHIP`）
  - `原理延伸`：[如何从净利润调节为经营活动现金流？](https://www.zhihu.com/question/1905940826376372372)（通向 `FIN-BALANCE-WC` 营运资本与现金转换周期）
  - `跨场景应用`：[普通人靠高股息股票吃分红养老，现实可行吗？](https://www.zhihu.com/question/2089280469854581151)（`FIN-DIVIDEND-TRAP`）

---

## 6. Revised Phase 2 Execution Priorities (Gated on Owner Sign-Off)

Aligned directly to the reviewer's P0 / P1 prioritization and Zhihu-first center of gravity:

| Priority | Work Item | Exact Scope |
| --- | --- | --- |
| **P0 (Done in `v1.1`)** | Textbook chapters, OpenStax license/LLM prohibition & PRC accounting standards verification | Completed and locked in Sections 3 & 5 above. |
| **P0 (Code — All 4 Audit Items)** | Close all 4 `79b7589` code-audit findings | 1. Track `scaffoldOpened` on submit so opened-Path-A prose gets full feedback while keeping unassisted `Independent` evidence honest (+ 1-click fresh unseen scenario);<br/>2. Fix `"不够发"` regex negation bug in `detectProfitIntuitionPosture` & document as lightweight entry heuristic;<br/>3. Upgrade `"我不理解，为什么？"` with optional 1-line learner rebuttal input (+ 1-click default counter-example breakdown);<br/>4. Align `transferOrigin()` & structured exploration events on `FIN-PROFIT`. |
| **P0 (Architecture)** | Typed Knowledge Graph & Zhihu Mapping Registry (`src/domains/finance/taxonomy.ts`) | Encode 4 pillars, typed edges (`prerequisite` / `extension` / `application`), Pillar 01 continuous problem-network metadata, audited `FIN-PROFIT` 3-Statement & statutory grounding data, and verified Zhihu bindings. |
| **P1 (Explore UX)** | Zhihu-First Dual-Perspective Home (`Explore.tsx`) | Keep real Zhihu questions & unified curiosity/Zhihu-question input as hero center of gravity; show formal knowledge coordinate + `查看原帖` + related next Zhihu question on cards; add a calm toggleable **4-Pillar Knowledge Map (`查看知识脉络`)** without any textbook chapter progress bars. |
| **P1 (Studio Flagship)** | `FIN-PROFIT` 3-Layer On-Demand Theory + 3-Statement Live Delta + Typed Zhihu Migration | Add live **3-Statement Incremental Delta** synchronized to the `0..1,000 万` slider; add on-demand **`现象 / 机制 / 理论`** access strictly *after* Beat 1 raw intuition (separate from personal Cognitive Diary); upgrade Beat 4 extensions to **typed-relation Zhihu problem transfers** (`原理延伸` / `跨场景应用` / `前置回溯`). |
| **Deferred** | Full 16-module buildout, textbook RAG, standalone Economics domain | Explicitly deferred until `FIN-PROFIT` + Pillar 01 pass real human multi-day validation. |

# Become Top-Down Finance Knowledge Taxonomy & Authoritative Source Blueprint (`v1`)

- Status: `draft_for_owner_review` (`D-036`, tracked in [2026-12-05-001-finance-knowledge-taxonomy-and-grounding](../tasks/2026-12-05-001-finance-knowledge-taxonomy-and-grounding/spec.md))
- Created: 2026-12-05 (UTC+8)
- Scope: Finance MVP exemplar domain (incorporating required financial-accounting foundations and core macroeconomic intuitions: inflation, interest rates, exchange rates). Economics as a standalone parallel top-level domain is deferred until this Finance skeleton is validated.
- Related records: [Studio Paradigm Reset Archive](../reviews/studio-paradigm-reset-discussion-2026-12-04.md) · [Finance Starter Sources](../references/finance/README.md) · [Decisions](../decisions.md) (`D-034`, `D-035`, `D-036`)

---

## 1. Learning Philosophy & Three-System Architecture

Owner trial of `79b7589` (`FIN-PROFIT` Practice Space v2) surfaced a structural gap: rejecting textbook chapter lockstep improved active engagement, yet weakened disciplinary coherence and formal academic grounding (*"不学教材，但体验缺少体系感"*). Become therefore adopts a **Three-System Architecture**:

| System | Core Question | Organizing Principle |
| --- | --- | --- |
| **Knowledge System**（知识体系） | What disciplinary principles are worth mastering, and how do they connect? | **Top-Down**, structured, rigorous, formally grounded in vetted textbooks & standards |
| **Practice System**（实践体系） | How does curiosity over a real problem trigger genuine cognitive work? | **Bottom-Up**, non-linear, action-first, centered on real decisions and counter-examples |
| **Growth System**（成长体系） | How has the learner's own judgment actually evolved and been verified? | **Evidence-honest**, centered on the evolving Living Artifact (`judgmentHistory`), unassisted checks, and 24h retention |

> **Guiding Principle**: *体系化地组织知识，非线性地探索知识，实践性地掌握知识。*
> Learning may start from a fragmented real-world curiosity; the underlying knowledge architecture and resulting cognitive growth must never be fragmented.

### Three-Layer Cognitive Progression Inside Studio

Lowering entry friction must not mean lowering intellectual depth or abandoning formal terminology:

| Layer | Role in Learner Flow | When Revealed in Practice Space |
| --- | --- | --- |
| **1. Phenomenon（现象）** | Triggers curiosity through a concrete real-world dilemma or Zhihu question | Beat 1 (immediately, zero textbook spoilers) |
| **2. Mechanism（机制）** | Lets the learner discover causal mechanics by manipulating numbers, counter-examples, and real debates | Beat 2 (interactive sandbox + Living Artifact + Zhihu critique) |
| **3. Canonical Theory（规范理论）** | Elevates a single story into a formal, transferable concept with exact definition, formula, boundary conditions, cross-concept map, and authoritative citations | Post-exploration / Beat 4 (**Canonical Knowledge Grounding Card**, strictly *after* initial intuition & active exploration) |

---

## 2. Honest Inventory of Current Repository Sources (`pack.json` v2)

Before designing the Top-Down skeleton, all existing runtime sources in [src/domains/finance/pack.json](../../src/domains/finance/pack.json) (`version: finance-alpha-2026-11-30-v2`) and [src/domain/glossary.ts](../../src/domain/glossary.ts) were audited directly.

### Current Corpus Facts
- **Total curated sources**: `13` public regulatory / institutional web pages → `22` curated passages (`SHA-256` hashed) across `12` runtime Finance nodes.
- **No complete textbook spine is currently referenced.** Every existing source is a standalone investor-education FAQ, bulletin, or glossary overview:

| Source ID | Issuer | Title | Passages | Copyright / Usage Scope | Bound Runtime Node(s) |
| --- | --- | --- | --- | --- | --- |
| `SEC-FS` | U.S. SEC | Beginners’ Guide to Financial Statements | 2 | Short attributed excerpts + original editorial summary | `FIN-PROFIT` |
| `SEC-STOCK` | U.S. SEC / Investor.gov | Stocks — FAQs | 1 | Short attributed excerpt + original editorial summary | `FIN-OWNERSHIP` |
| `SEC-PE` | U.S. SEC / Investor.gov | Price-earnings (P/E) Ratio | 1 | Short quote resolved from `pe-source-probe.txt` | `FIN-PE` |
| `IFRS-EPS` | IFRS Foundation | IAS 33 — Earnings per Share (public overview) | 1 | 2 short phrases (23 words total) + original editorial explanation; copyright retained by IFRS | `FIN-OWNERSHIP`, `FIN-EPS`, `FIN-PE` |
| `FINRA-VALUE` | FINRA | Value Investing | 1 | 2 short phrases (23 words total) + original editorial explanation; copyright retained by FINRA | `FIN-PE` |
| `SEC-LEV-ETF` | U.S. SEC / Investor.gov | Leveraged and Inverse ETFs Bulletin | 2 | Original editorial summaries based on official guidance | `FIN-LEVERAGE` |
| `SEC-INFLATION` | U.S. SEC / Investor.gov | Inflation Risk & Purchasing Power | 2 | Original editorial summaries based on official definitions | `FIN-INFLATION` |
| `SEC-BONDS` | U.S. SEC / Investor.gov | Bonds & Interest Rate Risk | 2 | Original editorial summaries based on official guidance | `FIN-BOND-RATE` |
| `CFPB-APR` | U.S. CFPB | Loan Interest Rate vs. APR | 2 | Original editorial summaries based on CFPB education | `FIN-APR-IRR` |
| `BIS-FX-CARRY` | Bank for International Settlements | Carry Trades and Currency Risk | 2 | Original editorial summaries based on public BIS research | `FIN-FX-CARRY` |
| `SEC-DIVIDENDS` | U.S. SEC / Investor.gov | Dividends & Ex-Dividend Dates | 2 | Original editorial summaries based on Investor.gov | `FIN-DIVIDEND-TRAP` |
| `SEC-FEES` | U.S. SEC / Investor.gov | How Fees and Expenses Affect Your Portfolio | 2 | Original editorial summaries based on Investor.gov | `FIN-INDEX-FEE` |
| `SEC-DIVERSIFY` | U.S. SEC / Investor.gov | Asset Allocation, Diversification, and Rebalancing | 2 | Original editorial summaries based on Investor.gov | `FIN-DIVERSIFY` |

### Diagnosed Structural Gaps in Current Corpus
1. **Bottom-up topic patchwork**: Originally built around 4 linear equity nodes (`FIN-OWNERSHIP -> FIN-PROFIT -> FIN-EPS -> FIN-PE`), then expanded laterally with 8 high-interest consumer/investing pitfalls. Each node carries an isolated `domainTag` (`12` distinct micro-tags with no shared parent hierarchy).
2. **Missing disciplinary bridge hubs**: Key textbook bridges (Balance Sheet & Working Capital, Time Value of Money / Discounting, Capital Structure, Formal Risk-Return / CAPM) are missing from the visible map, making the 12 topics feel disconnected.
3. **English-only regulatory provenance**: All 13 primary sources are U.S./international English documents; none anchor Chinese formal accounting/financial terminology to public PRC statutory standards (e.g., MOF《企业会计准则》).
4. **Incomplete Zhihu real-world mapping**: `8/12` nodes have curated Zhihu question URLs; `4/12` (`FIN-EPS`, `FIN-LEVERAGE`, `FIN-APR-IRR`, `FIN-FX-CARRY`) currently have `0` bound Zhihu threads after `D-033` removed mismatched hooks.

---

## 3. Vetted Authoritative Textbook & Regulatory Reference Architecture

To build a rigorous, legally clean Top-Down skeleton without copying pirated textbooks or dumping raw PDFs into RAG, Become separates references into **three distinct legal and architectural roles**:

### Layer A — Open-Access University Textbooks (Primary Top-Down Spine & Concept/Chapter Coordinates)

| Reference | Scope & Chapters | Verified License | Permitted Use in Become |
| --- | --- | --- | --- |
| **OpenStax *Principles of Finance*** (Rice University, 20 chapters) | Primary Finance spine: Ch.1–2 Corporate Governance; Ch.3 Money & Rates; **Ch.4 Accrual Accounting Process**; **Ch.5 Financial Statements**; Ch.6 Financial Health; Ch.7–9 Time Value of Money; Ch.10 Bond Valuation; Ch.11 Stock Valuation; Ch.12–15 Risk/Return, Cost of Capital & Capital Budgeting; Ch.16–18 Capital Structure & Dividends; **Ch.19 Trade Credit & Working Capital**; Ch.20 Risk Management | `CC BY-NC-SA 4.0` | Direct structural backbone and chapter coordinate map. For future commercial safety, **never copy textbook prose verbatim**: use chapter structure, public mathematical formulas, and formal concept names alongside **100% original Become Chinese explanations** (retaining clear attribution). |
| **OpenStax *Principles of Economics 3e*** (34 chapters) | Micro & Macro foundation: Scarcity & Choice (Ch.1–2), Supply/Demand (Ch.3), Financial Markets (Ch.4 & Ch.17), Information & Risk (Ch.16), Inflation (Ch.22), Money & Banking (Ch.27), Monetary Policy (Ch.28), Exchange Rates (Ch.29) | **`CC BY 4.0`** (commercial-friendly with attribution) | Authoritative macro/economic spine for inflation, interest rates, exchange rates, and future Economics domain expansion. |
| **CORE Econ *The Economy 2.0*** (Micro & Macro) | Problem-first modern economics curriculum (e.g., Macro Unit 6 *The financial sector: Debt, money, and financial markets*; Unit 8 *Financial crises*) | Free online open-access digital text (`core-econ.org`, non-commercial open terms) | Pedagogical benchmark for mapping real-world data & paradoxes cleanly back to formal economic models. |
| **MIT OpenCourseWare `15.401` (*Finance Theory I*)** | Public lecture syllabus: TVM, Fixed Income, Equities, Portfolio Theory/CAPM, Market Efficiency, Corporate Financing | `CC BY-NC-SA 4.0` | Analytical rigor check for formula derivation and boundary conditions. |

### Layer B — Industry & Academic Curriculum Benchmarks (Taxonomy & Terminology Calibration Only)
- **CFA Level I Official 10-Topic Curriculum Structure** (*Quantitative Methods, Economics, Financial Statement Analysis, Corporate Issuers, Equity Investments, Fixed Income, Derivatives, Alternative Investments, Portfolio Management, Ethics*): Used strictly as a public structural benchmark to validate pillar boundaries and standard bilingual financial terminology. Zero proprietary CFA prose ingested.
- **Classic University Syllabi (Structural Comparison Only)**: Ross *Corporate Finance*, Bodie/Kane/Marcus *Investments*, Mishkin *Economics of Money, Banking, and Financial Markets*, Huang Da（黄达）*《金融学》* — consulted only to verify logical continuity familiar to Chinese adult learners; zero copyrighted content copied.

### Layer C — Public Statutory & Regulatory Primary Sources (Canonical Grounding & Jurisdiction Boundaries)
- **PRC Ministry of Finance (财政部) Public Accounting Standards**: e.g., 《企业会计准则——基本准则》（财政部令第 33 号，2006 年公布、2007 年施行）第一章总则第九条：*「企业应当以权责发生制为基础进行会计确认、计量和报告。」* (Public statutory law — provides formal Chinese terminology and domestic accounting anchors alongside U.S. SEC/IFRS explanations).
- **CSRC / SSE / SZSE Public Investor Education Materials** (planned incremental additions for A-share institutional mechanics such as ex-dividend adjustments, daily price limits, and fund fee disclosures).
- **Existing 13 Public Regulatory Sources** (`SEC / Investor.gov`, `IFRS Foundation`, `FINRA`, `CFPB`, `BIS`): Retained intact with SHA-256 passage verification and explicit jurisdiction disclaimers.

> **Hard Copyright & Provenance Boundary**: Never upload or ingest pirated textbook PDFs. Every runtime grounding record must distinguish (1) public statutory/attributed short excerpts (with canonical URL & version) from (2) Become's original Chinese pedagogical synthesis, and cite textbook chapter coordinates purely as structured bibliography/navigation metadata.

---

## 4. Become Top-Down Finance Knowledge Skeleton (`v1`)

The Finance MVP domain is organized into **4 Core Pillars → 16 Canonical Knowledge Modules**. All **12 existing runtime nodes** map cleanly into this architecture without breaking existing node IDs or baseline tests; **4 critical bridge hubs** are explicitly surfaced as `planned_hub` so the discipline structure remains honest and non-deceptive.

```mermaid
flowchart LR
  P1["01 企业与财务<br/>理解一家企业如何运转"] --> P2["02 资产与价值<br/>理解价格背后的价值"]
  P2 --> P3["03 市场与工具<br/>理解金融工具与定价机制"]
  P3 --> P4["04 风险与决策<br/>理解不确定性与个人决策"]
  P1 -.-> P4
```

### Pillar 01 — 企业与财务（Corporate & Financial Accounting · 理解一家企业）
*How a business operates, records economic activity, turns accounting profit into cash, and maintains solvency.*

| Module ID | Status | Formal Concept (ZH / EN) | Textbook / Curriculum Coordinate | Authoritative Sources | Related Nodes / Concepts | Zhihu Real-World Anchor |
| --- | --- | --- | --- | --- | --- | --- |
| `FIN-OWNERSHIP` | **Active (Lv.1)** | 股权所有权与总市值（Equity Ownership & Market Cap） | OpenStax Finance Ch.2 & Ch.11; CFA Corporate Issuers / Equity | `SEC-STOCK`, `IFRS-EPS` | → `FIN-PROFIT`, `FIN-EPS` | [为什么市值高的公司反而股价低？](https://www.zhihu.com/question/412200071) |
| `FIN-PROFIT` | **Active (Lv.2, Practice Space Flagship)** | 权责发生制、利润与现金流（Accrual Accounting vs. Cash Flow） | OpenStax Finance **Ch.4 & Ch.5**; CFA FSA | `SEC-FS`, PRC 《企业会计准则——基本准则》第 9 条 | `FIN-OWNERSHIP` → `FIN-BALANCE-WC`, `FIN-EPS`, `FIN-DIVIDEND-TRAP` | [净利润较高，为何现金流却表现不佳？](https://www.zhihu.com/question/1920461239680739034) |
| `FIN-BALANCE-WC` | `planned_hub` | 资产负债表、营运资本与偿付能力（Balance Sheet, Working Capital & Liquidity） | OpenStax Finance **Ch.5, Ch.6 & Ch.19**; CFA FSA / Corporate Issuers | `SEC-FS` + planned OpenStax Ch.19 grounding | Bridges `FIN-PROFIT` ↔ short-term solvency & receivables/inventory cycle | Planned (e.g., 应收账款/存货与现金转换周期真问题) |
| `FIN-CAP-STRUCT` | `planned_hub` | 资本结构与债务杠杆（Capital Structure & Financial Leverage） | OpenStax Finance **Ch.16 & Ch.17**; CFA Corporate Issuers | Planned SEC / OpenStax Ch.17 grounding | Connects `FIN-BALANCE-WC` ↔ `FIN-LEVERAGE` (corporate debt vs. daily-reset ETP) | Planned |

### Pillar 02 — 资产与价值（Valuation & Asset Pricing · 理解资产的价值）
*How cash flows over time determine intrinsic value, and where shorthand valuation multiples mislead.*

| Module ID | Status | Formal Concept (ZH / EN) | Textbook / Curriculum Coordinate | Authoritative Sources | Related Nodes / Concepts | Zhihu Real-World Anchor |
| --- | --- | --- | --- | --- | --- | --- |
| `FIN-TVM` | `planned_hub` | 货币时间价值与折现（Time Value of Money & Discounting） | OpenStax Finance **Ch.7–9**; CFA Quantitative Methods | Planned OpenStax Ch.7–9 + SEC compound interest | Foundation for `FIN-BOND-RATE`, `FIN-APR-IRR`, `FIN-PE` | Planned |
| `FIN-EPS` | **Active (Lv.3)** | 每股收益、口径与股本摊薄（Earnings Per Share & Dilution） | OpenStax Finance Ch.5 & Ch.11; CFA FSA (`IAS 33`) | `IFRS-EPS` | `FIN-PROFIT` → `FIN-PE` | **Needs verified Zhihu anchor** (removed mismatch in `D-033`) |
| `FIN-PE` | **Active (Lv.4)** | 市盈率、周期盈利与估值陷阱（P/E Multiple & Cyclical Traps） | OpenStax Finance Ch.6 & Ch.11; CFA Equity | `SEC-PE`, `IFRS-EPS`, `FINRA-VALUE` | `FIN-EPS` → `FIN-DIVERSIFY` | [PE 几乎是最常见的估值手段，但哪些行业根本不适合用 PE 估值？](https://www.zhihu.com/question/1948394179483886989) |
| `FIN-DIVIDEND-TRAP` | **Active (Lv.3)** | 股利政策、除权除息与派息可持续性（Dividend Policy, Ex-Dividend & Payout Sustainability） | OpenStax Finance **Ch.18**; CFA Corporate Issuers / Equity | `SEC-DIVIDENDS` | `FIN-PROFIT` → Free Cash Flow coverage | [普通人靠高股息股票吃分红养老，现实可行吗？](https://www.zhihu.com/question/2089280469854581151) |

### Pillar 03 — 市场与工具（Financial Markets & Instruments · 理解金融市场）
*How bonds, funds, and leveraged instruments price rate changes, compounding paths, and ongoing fees.*

| Module ID | Status | Formal Concept (ZH / EN) | Textbook / Curriculum Coordinate | Authoritative Sources | Related Nodes / Concepts | Zhihu Real-World Anchor |
| --- | --- | --- | --- | --- | --- | --- |
| `FIN-BOND-RATE` | **Active (Lv.1)** | 利率期限与债券价格反向机制（Interest Rate Risk & Bond Pricing） | OpenStax Finance **Ch.10**; CFA Fixed Income | `SEC-BONDS` | `FIN-TVM` → `FIN-DIVERSIFY` | [债券基金的涨跌和什么有关系么？低风险债基有可能亏本金吗？](https://www.zhihu.com/question/429046614) |
| `FIN-LEVERAGE` | **Active (Lv.1)** | 杠杆 ETP 单日复位与波动率损耗（Daily Reset Leverage & Volatility Drag） | OpenStax Finance Ch.12 (path compounding); CFA Derivatives / Portfolio | `SEC-LEV-ETF` | Contrasts with `FIN-CAP-STRUCT` & `FIN-INDEX-FEE` | **Needs verified Zhihu anchor** (removed mismatch in `D-033`) |
| `FIN-INDEX-FEE` | **Active (Lv.3)** | 基金费率结构与复利净值拖累（Expense Ratios & Compounding Fee Drag） | OpenStax Finance Ch.11 & Ch.12; CFA Portfolio Management | `SEC-FEES` | `FIN-INFLATION` → long-horizon real return | [主动型基金和指数基金有什么区别？](https://www.zhihu.com/question/1909843112479659814) |

### Pillar 04 — 风险与决策（Risk, Macro & Personal Finance · 理解风险与决策）
*How inflation, financing costs, currency swings, and correlation govern real-world household and portfolio decisions.*

| Module ID | Status | Formal Concept (ZH / EN) | Textbook / Curriculum Coordinate | Authoritative Sources | Related Nodes / Concepts | Zhihu Real-World Anchor |
| --- | --- | --- | --- | --- | --- | --- |
| `FIN-INFLATION` | **Active (Lv.1)** | 通货膨胀与费雪实际利率（Inflation, Purchasing Power & Fisher Equation） | OpenStax Finance **Ch.3** & OpenStax Economics 3e **Ch.22**; CFA Economics | `SEC-INFLATION` | → `FIN-APR-IRR`, `FIN-FX-CARRY`, `FIN-INDEX-FEE` | [为什么很多人拼命存钱，却越存越穷？](https://www.zhihu.com/question/2041616947498963589) |
| `FIN-APR-IRR` | **Active (Lv.2)** | 名义费率与真实年化融资成本（Flat Fee vs. Effective APR / IRR） | OpenStax Finance **Ch.8–9**; CFA Quantitative Methods | `CFPB-APR` (+ PBOC IRR disclosure context) | `FIN-TVM`, `FIN-INFLATION` | **Needs verified Zhihu anchor** (removed mismatch in `D-033`) |
| `FIN-FX-CARRY` | **Active (Lv.2)** | 跨境利差与汇率逆转风险（Interest Rate Differential & FX Carry Risk） | OpenStax Economics 3e **Ch.29**; OpenStax Finance Ch.20; CFA Economics | `BIS-FX-CARRY` | `FIN-INFLATION`, `FIN-BOND-RATE` | **Needs verified Zhihu anchor** (removed mismatch in `D-033`) |
| `FIN-RISK-RETURN` | `planned_hub` | 风险溢价、系统性风险与预期收益（Risk-Return Tradeoff & Systematic Risk） | OpenStax Finance **Ch.12**; CFA Portfolio Management | Planned OpenStax Ch.12 / SEC risk basics | Bridges `FIN-PE` & `FIN-BOND-RATE` → `FIN-DIVERSIFY` | Planned |
| `FIN-DIVERSIFY` | **Active (Lv.4)** | 资产相关性与组合分散边界（Asset Correlation & Diversification Limits） | OpenStax Finance **Ch.12 & Ch.20**; CFA Portfolio Management | `SEC-DIVERSIFY` | `FIN-BOND-RATE`, `FIN-PE`, `FIN-RISK-RETURN` | [在股市中，集中投资，还是分散投资哪个更可靠？](https://www.zhihu.com/question/2091545901735076277) |

---

## 5. Canonical Academic Grounding Card Exemplar (`FIN-PROFIT`)

Below is the localized Chinese product specification for the **Canonical Knowledge Grounding Card（规范知识沉淀卡）** to be surfaced *only after* the learner has formed their initial intuition and explored the Practice Space (Beat 2 post-exploration disclosure + Beat 4 recap), ensuring the Friday-payroll story permanently consolidates into formal, transferable financial knowledge.

### Structured Chinese Product Content Exemplar (`FIN-PROFIT`)

- **知识坐标**：`金融学 → 01 企业与财务 → 权责发生制与现金流`
- **对应学科坐标**：OpenStax *Principles of Finance* Ch.4（Accrual Accounting Process）& Ch.5（Financial Statements）· CFA Level I Financial Statement Analysis
- **正式概念**：**权责发生制（Accrual Basis）与收付实现制（Cash Basis）**
  - **规范定义**：中华人民共和国财政部《企业会计准则——基本准则》第九条规定：「企业应当以权责发生制为基础进行会计确认、计量和报告。」在权责发生制下，收入与费用按经济实质和履约归属期间确认，而不以当期是否实际收到或付出现金为准；现金流量表则按实际现金收付口径反映当期货币资金的净增减（参见 U.S. SEC *Beginners’ Guide to Financial Statements*）。
- **核心机制与简化公式**：
  - **利润表口径（盈利性）**：$\text{账面净利润（简化）} = \text{已确认收入} - \text{对应已发生成本费用}$
  - **现金流口径（流动性）**：$\text{经营活动净现金流（简化）} = \text{实际收到货款} - \text{实际支付成本费用}$
  - **两者之间的核心差额**：赊销产生的**应收账款（Accounts Receivable）**、尚未交付履约的**预收款 / 合同负债（Contract Liabilities）**、以及存货占用与坏账计提。
- **适用边界（防止以偏概全）**：
  1. 单笔订单产生账面盈利，**不能推出**企业当期手头现金充裕；
  2. 单笔订单当期净现金流出（如 `-600 万`），也**不足以单独证明**公司必然发不出工资——完整偿付能力判断必须联合核查：**期初可用现金余额、应收账款账龄与回款信用、近期刚性付款义务（工资/税费/到期债务）及授信融资通道**；
  3. 当客户违约导致应收账款不可收回时，计提坏账损失会让前期确认的账面利润随之转亏，利润与现金最终在长期趋于收敛。
- **在知识网络中的位置（三张报表与相邻节点）**：
  - **利润表（Income Statement）**：回答「这期生意有没有赚到账面利润？」
  - **现金流量表（Cash Flow Statement）**：回答「真金白银到底流进来了多少？」
  - **资产负债表与营运资本（Balance Sheet & Working Capital）**：回答「没收回来的钱挂在应收账款还是压在存货里，账上还剩多少可动用现金？」（对应规划枢纽 `FIN-BALANCE-WC`）
  - **站内自然延伸**：向上关联 `FIN-OWNERSHIP`（股东享有的是长期真实盈利权），向下直接通往 `FIN-EPS`（盈利口径与摊薄）和 `FIN-DIVIDEND-TRAP`（账面派息高不等于自由现金流撑得住）。
- **现实世界（知乎讨论）↔ 规范理论的映射**：
  - 对应知乎真实问题：[净利润较高，为何现金流却表现不佳？](https://www.zhihu.com/question/1920461239680739034) · [如何从净利润调节为经营活动现金流？](https://www.zhihu.com/question/1905940826376372372)
  - 知乎高赞回答往往用「利润被库存吃掉」「赊销扩张」「账上看着赚、兜里没钱」描述**现象**；Become 的规范沉淀将其还原为**权责发生制时间差 + 营运资本占用 + 坏账风险**三项正式概念，让用户下次看任何一份真实财报或讨论时都能直接调用。

---

## 6. Proposed Phase 2 Implementation Scope (Gated Pending Owner Sign-Off)

Once the owner approves this Taxonomy Blueprint, Phase 2 runtime implementation will execute two tightly scoped modules (preserving all 106 original baseline tests and `.data/become.sqlite` compatibility):

- **Module A — Top-Down Knowledge Skeleton & Academic Grounding in UI**:
  1. Add typed taxonomy registry (`src/domains/finance/taxonomy.ts`) encoding the 4 pillars, 16 modules (12 active + 4 explicitly labeled `planned_hub`), textbook/regulatory coordinates, and structured grounding card data for `FIN-PROFIT` (extensible to all nodes).
  2. Upgrade `Explore.tsx` to a **Dual-Perspective Entry**: a calm 4-pillar Finance Knowledge Map strip (click to filter/inspect pillar structure & progress without imposing linear chapter lockstep) + real-world problem cards carrying quiet knowledge coordinates (`01 企业与财务 · 权责发生制与现金流`) + Zhihu real-world mapping cue.
  3. Render the **Canonical Knowledge Grounding Card（规范知识沉淀卡）** inside `FIN-PROFIT` (`ProfitPracticeWorkbench.tsx`) strictly *post-intuition* (collapsible drawer after Beat 2 sandbox/judgment + structured consolidation card in Beat 4) and display the knowledge coordinate breadcrumb at the top of Studio.
- **Module B — Closing All 4 `79b7589` Reviewer Code-Audit Findings**:
  1. **Evidence Integrity (`scaffoldOpened`)**: Track whether the learner opened `details.path-a-scaffold` before writing `learnerProse` in `Studio.tsx` / `learning-store.ts` / `learning-app.ts`; keep full AI prose feedback while honestly marking opened-scaffold prose as assisted/scaffolded (offering a 1-click fresh unseen scenario to earn unassisted `Independent` evidence).
  2. **Negation Guard in `detectProfitIntuitionPosture`**: Fix the `"不够发"` false match on `/够发/` in `src/domain/profit-sandbox.ts` with negation-aware matching and document it honestly as a lightweight entry heuristic.
  3. **Active Rebuttal in `"我不理解，为什么？"`**: Clicking `"我不理解，为什么？"` opens a compact 1-line inline input where learners can either type/speak their own objection (*"我觉得这条有道理，因为……"*) or press 1-click `"直接用数字反例拆解"`, still strictly read-only on frozen verdicts.
  4. **Practice Data Spine Alignment**: Align `transferOrigin()` for `FIN-PROFIT` to the Friday-payroll practice task & structured exploration events (sandbox modes, key slider points, inspected Zhihu thread) rather than legacy `guide.practice`.

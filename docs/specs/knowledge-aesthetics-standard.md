# Become Knowledge Aesthetics & Editorial Standard

- Status: Accepted editorial baseline v1.1 (`D-025` Option A + Phases 1–3 accepted on 2026-12-02 21:44 HKT; extended with `D-028` formula rigor, real-case depth, interactive glossary popovers & earned mastery recap on 2026-12-03; see [Milestone Retrospective](../reviews/v2-self-complete-retrospective.md))
- Applies to: All curated curriculum packs (`src/domains/**`), instant micro-lessons (`instant-guides.ts`), verified term glossary (`src/domain/glossary.ts`), LLM stage prompts (`src/server/learning-app.ts`, `src/server/learning-policy.ts`), UI chrome/copy (`app/components/**`), and Judge Tour materials.

## 1. The 2x2 Map of Knowledge Aesthetics

Adult knowledge products fail in two opposite directions. Escaping one trap often throws a product straight into the other:

| | Low Engagement / High Friction | High Hook / Immediate Pull |
| --- | --- | --- |
| **Low Taste** | **Dry Textbook / Exam Paper** (`市盈率及其局限`, `甲公司/乙公司`, `教学情境`, essay rubrics). Alienates tired adults; triggers school-exam aversion. | **Tabloid "Knowledge-Pay" / AI Slop** (`照妖镜`, `排雷`, `暴雷`, `躺赢`, `老手劝别抄底`, `底层逻辑`, breathless exclamation marks, juvenile analogies, cheerleading praise). Feels cheap, manipulative, and untrustworthy within 3 seconds. |
| **High Taste** | **Dense Academic Monograph / Primary Filing** (SEC bulletins, IAS 33 text, graduate papers). Respectable and rigorous, but too heavy for a 5–10 minute evening session. | **Editorial Interactive Understanding (Target Zone)** — *Matt Levine*, *3Blue1Brown*, *Bartosz Ciechanowski*, *The Pudding*, *The Economist*, *晚点 / 远川*. Treats the reader as an intelligent peer; leads with a sharp, specific real-world puzzle; builds intuition before naming formal terms; uses restraint, concrete numbers, and tactile discovery. |

## 2. Theoretical & Market Pillars

1. **Coherence over "Seductive Details" (Harp & Mayer, 1997/1998)**
   - Adding flashy, dramatic, or gimmicky flourishes (`热门实战`, exaggerated boss stories, decorative metaphors) creates *extraneous cognitive load* that actively harms transfer and signals cheapness.
   - Real allure comes from **intrinsic structural tension** inside the subject itself (e.g., "a 2x leveraged ETF drops 10% and rebounds 10%, yet your 100 becomes 96").
2. **Productive Failure & Information-Gap Curiosity (Manu Kapur; George Loewenstein)**
   - Genuine curiosity opens when a learner encounters a crisp, concrete discrepancy between their intuition and reality—*before* hearing the formal term or rule.
   - Let learners bump into the puzzle and feel the cognitive itch; introduce formal vocabulary (`每日复位`, `波动率损耗`, `权责发生制`, `市盈率`) *only* as the exact name for the mechanism they just discovered (*Grant Sanderson / 3Blue1Brown*: "inventing before naming").
3. **Active Reading over Static Slides (Bret Victor; Nicky Case; Bartosz Ciechanowski; *The Pudding*)**
   - Static text narrating "100 -> 80 -> 96" still falls into transmissionism (Andy Matuschak, *Why Books Don't Work*).
   - When a mechanism is quantitative or path-dependent (leverage reset, cash-vs-profit timing, share dilution, P/E cycle trap), letting the reader nudge one concrete lever or step through a 3-day shock turns passive reading into visceral realization—without turning the UI into a noisy Duolingo cartoon game.
4. **Restraint, Precision & Peer-Level Wit (*Matt Levine / Money Stuff*; *The Economist*; *FT*; *晚点 / 远川*)**
   - **Zero moralizing, zero shouting**: let concrete facts, numbers, and incentive conflicts carry the weight. Delete exclamation marks and emotional adjectives.
   - **Micro-granularity over grand abstractions**: prefer one real mechanism or real-world product behavior (e.g., HK 7709-style single-day 2x ETF, semiconductor cyclical peak) over vague lectures about "risk" or "underlying logic".
   - **Intellectual equality**: never patronize the reader with childish analogies (pizza slices, steamed-bun shops) or unearned cheerleading (`你一眼识破了…`, `直觉非常老道！`). Speak like a sharp, calm colleague across a coffee table.
5. **Anti-AI-Slop Discipline (Wikipedia *Signs of AI Writing* & Chinese *AI 味* / *得到·混沌* critiques)**
   - Ban inflated buzzwords, mechanical 3-part symmetry, hollow transitions, fake objectivity, and instant-mastery promises. Leave honest room for uncertainty and real boundary conditions.

## 3. Six Hard Anti-Slop Bans (Zero Tolerance in Become)

1. **Tabloid "Finance-Course" Buzzwords**: Ban `照妖镜`, `排雷`, `暴雷`, `躺赢`, `割韭菜`, `避坑指南`, `血亏`, `老手劝别抄底`, `稳赚不赔`, `底层逻辑`, `降维打击`, `认知升级`, `赋能`, `闭环`, `抓手`, `一文看懂`.
2. **AI Proctor & Meta-Boilerplate**: Ban `教学情境`, `模拟评论`, `说明性案例` in main reading flow (keep factual disclaimers quietly inside collapsible `材料说明`), plus `值得注意的是`, `综上所述`, `毋庸置疑`, `审的是这条理由，不是替别人决定买卖`.
3. **Unearned Cheerleading & Infantilizing Tone**: Ban `太棒了`, `直觉非常老道`, `你一眼识破了散户最容易踩的坑`, `一眼看穿了本质`, `非常稳健`. Replace with calm, specific confirmation of *what* the reasoning caught.
4. **Juvenile or Stale Cliché Analogies**: Replace `披萨店切几块`, `包子铺打白条`, `甲公司/乙公司`, `云帆制造` with concrete, adult-respecting real-market or everyday commercial realities (real company/product mechanics, realistic business cash-timing cases, real Zhihu questions).
5. **Visual Confetti & Badge Overload**: Limit `【关键词】` pill highlights to **at most 1–2 pivotal terms per card** (not 3 per sentence); remove noisy hype tags (`热门实战`, emoji-heavy section headers, redundant repeated lens banners).
6. **Gamified / Fake-Mastery Chrome**: Avoid cartoon badges, XP/rank clichés, or "5 minutes to master X" hype. Keep progression honest, calm, and museum/editorial-grade.

## 4. Six Signatures of High-Taste Become Content

1. **The Paradox Headline**: Specific, calm, genuinely puzzling, zero clickbait.
   - *Cheap*: `买 2 倍杠杆产品，昨天跌 10% 今天涨 10%，怎么我还亏钱了？` + `热门实战`
   - *High-taste*: `标的先跌 10% 再涨 10%，两倍做多 ETF 为什么只剩 96 块？`
2. **Adult-Respecting Reality**: Ground every concept in real market/commercial structures (HK 7709-style daily 2x ETPs, SaaS/hardware receivables vs cash collections, share issuance dilution in M&A, cyclical peak earnings in shipping/memory chips).
3. **Restrained, Rhythmic Prose**: Short-and-long sentence cadence, concrete verbs and numbers, zero exclamation marks, generous whitespace, calm editorial typography.
4. **Earned Formalism**: Show the numeric or structural surprise first; introduce the canonical term (`每日复位`, `权责发生制`, `加权平均股数`, `周期高点静态市盈率`) *after* the reader already feels why it matters.
5. **Purposeful Interactivity**: At least one tactile micro-interaction per core lesson where changing a parameter (e.g., daily volatility swing, receivable delay, share dilution) makes the counterintuitive result visually undeniable.
6. **Honest Boundaries & Peer Feedback**: Explicitly state what the available data *cannot* prove; treat wrong choices as sensible intuitions worth unpacking rather than failures to scold.

## 5. Depth, Rigor & Anti-"Plastic" Rules (v1.1 · `D-028`)

Added after the 2026-12-03 live trial diagnosed why clean copy can still feel thin, repetitive, or unconvincing (`"公式严谨性不够… 没有觉得 learn a lot… 感觉还是很塑料"`):

7. **Inline Formula & Symbol Rigor (Zero Undefined Variables)**: Never write bare algebraic shorthand such as `(1 + r) ÷ (1 + i) - 1`. Every formula must name and define every variable inline (e.g., `(1 + 名义利率 r) ÷ (1 + 通胀率 π) - 1，其中 r 为名义年利率，π 为同期年通胀率`) and supply concrete numbers so readers can verify the arithmetic mentally (`DR-01`).
8. **Real-World Products & Landmark Cases First, Zero Step-to-Step Repetition**: Replace synthetic `"某公司 / 一个家庭"` placeholders with real-world financial instruments, commercial structures, or verified landmark market events (e.g., 2023 Silicon Valley Bank $21B bond loss, 2022 QQQ vs TQQQ, 2021–2023 COSCO Shipping cyclical P/E reversal, Buffett's 2008–2017 S&P 500 bet). Structure lessons with non-repetitive escalating depth—Step 2 must uncover a genuine second-order twist or boundary condition rather than paraphrasing Step 1 (`DR-03`).
9. **On-Demand Clickable Glossary Popovers**: Key highlighted `【术语】` terms must never be decorative dead pills. Match canonical terms in `src/domain/glossary.ts` to interactive dotted-underline triggers opening calm floating explanation cards (English name, plain explanation, 1-line numerical anchor, and verified `zh.wikipedia.org` link) (`DR-02`).
10. **Active Discovery Micro-Missions & Earned Before→After Contrast**: Pair every interactive SVG explorer with one concrete `动手试一下` micro-mission that rewards hands-on discovery, and close completed independent rounds with a calm **5 分钟前 vs 现在** cognitive contrast showing how the learner's model actually shifted (`DR-04`).

# Become V2 Self-Complete Experience & Judge Tour Specification

- Version: v1 / 2026-12-01 (Asia/Hong_Kong, UTC+8)
- Status: proposed design baseline prepared per owner instruction (`D-024`), awaiting owner review before runtime implementation.
- Related records: [V2 candidate spec](become-v2-candidate.md) · [Phase 01 report](../research/v2-phase01-capabilities.md) · [Decision log](../decisions.md) · [Design task](../tasks/2026-12-01-002-self-complete-design/spec.md)

## 1. Core diagnosis and product thesis

Earlier iterations proved strong backend integrity (immutable originals, anti-reskin transfer audits, canonical Finance source hashes, exact-quote grading), yet suffered from four experiential fractures:

1. **Assessment-heavy fatigue ("all testing, no learning")**: learners faced three consecutive blank textboxes (`diagnostic` -> `practice` -> `independent`), while actual instruction was compressed into one dense prose block. Users felt interrogated rather than enlightened.
2. **Textbook framing**: curriculum labels such as *Earnings Per Share* or *P/E Ratio* read like accounting syllabi after work rather than compelling adult questions.
3. **Disconnected Zhihu bookends**: Zhihu appeared only as an optional draft box buried at the end of a synthetic exercise rather than serving as both the curiosity spark and the real-world target.
4. **Invisible depth during short evaluation**:Become's strongest differentiators (source-hash grounding, transfer novelty gates, cross-session node scheduling, 24h retention) operate beneath the UI across multiple days, risking a false "prompt wrapper" impression during a 3-minute hackathon review.

**Thesis**: Become must feel lightweight and illuminating in a 5-minute session while remaining architecturally self-complete across its six long-term pillars: **Curiosity -> Principle Teaching -> Grounded Feedback -> Capability Growth -> Community Contribution -> Immutable Records**, paired with an honest, isolated **3-Minute Judge Tour**.

---

## 2. Six-pillar self-complete product architecture

### Pillar A — Curiosity entry for new and returning learners (`Explore`)

- **Returning-learner primary card (`NextBestAction`)**:
  Deterministically derived at load time when sessions or node states exist:
  1. Resume an unfinished active session at its exact card/stage;
  2. Complete an actually due (`now >= dueAt`) 24-hour retention check;
  3. Advance to the next reachable Finance node hooked by a fresh verified Zhihu question, stating why it connects to what the learner just unlocked.
- **New-learner real-question hooks (`CuriosityQuestionCard[]`)**:
  Replace dry textbook buttons on the primary surface with relatable, high-curiosity real Zhihu business and wealth-pitfall questions anchored to the 4 domain nodes (`FIN-OWNERSHIP`, `FIN-PROFIT`, `FIN-EPS`, `FIN-PE`), for example:
  - *Profit vs. Cash Flow (`FIN-PROFIT`)*: why profitable companies still run out of cash or miss bonuses;
  - *Ownership & Per-Share Value (`FIN-OWNERSHIP`)*: why low share price or startup option count means nothing without share denominator and enterprise context;
  - *EPS & Dilution (`FIN-EPS`)*: why rising total net income still leaves ordinary shareholders diluted;
  - *Low-P/E Value Traps (`FIN-PE`)*: e.g., verified Zhihu question `https://www.zhihu.com/question/2076955063067620627` (*"If you buy stocks with low enough P/E and high dividend yield and hold long-term, is profit guaranteed?"*).
  Every hook stores a real `zhihu.com/question/...` URL verified via the official Zhihu CLI (`verified_seed` or `live_api`), never an invented URL.
- **Live discovery & universal free input**:
  - When `ZHIHU_ACCESS_SECRET` is configured, a bounded server-side Zhihu CLI adapter (`question_discovery` / `zhihu_search` with local TTL cache) can refresh live candidate questions; when absent or rate-limited, the app uses verified seeds with honest provenance labels.
  - Learners may still enter any custom topic or paste a Zhihu question URL/title; custom topics run through the same low-friction card workflow without fabricating Finance certification.

### Pillar B — Low-friction "peeling-the-onion" micro-lesson (`Studio` stages 1–2)

Eliminate mandatory multi-paragraph typing during onboarding and concept acquisition:

1. **Card 0 · 2-Second Intuition Hook (`DiagnosticChoice`)**:
   - Presents a concrete, everyday or counter-intuitive scenario with two crisp binary options (`optionA` vs `optionB`, e.g., `Yes / No` or two competing intuitions) plus an optional collapsed note input.
   - For curated node hooks, Card 0 can open immediately from reviewed pack metadata (`0ms` model wait) before generating tailored cards, or via `plan` for arbitrary free topics.
2. **Cards 1–3 · Progressive Story-Card Breakdown (`StoryCard[]`)**:
   Generated in `guide` (strictly source-bound in curriculum mode) and stepped one card at a time (~80–150 Chinese characters per card):
   - **Card 1 (`analogy`)**: validates why the learner's chosen intuition (`A` or `B`) feels natural, then introduces a vivid everyday mental anchor (e.g., a neighborhood shop's credit IOUs vs. cash drawer).
   - **Card 2 (`mechanism`)**: reveals the underlying principle through a clean two-column contrast table (*Surface Appearance / Common Trap* vs. *Underlying Mechanism*) and a one-sentence structural rule, linked to canonical source metadata when grounded.
   - **Card 3 (`binaryCheck`)**: applies the mechanism to a realistic business/community claim with 1–2 binary discrimination checks (`optionA` / `optionB`). Selecting an option immediately reveals targeted explanation (`optionAExplanation` / `optionBExplanation`) with zero network wait. Selecting the distractor explains the blind spot and unlocks a quick confirmation check; optional free-text Q&A (`coach`) remains available on demand rather than forced.
3. **Card 4 · Collectible Mental Lens (`MentalLens`)**:
   Distills the lesson into a durable card saved to the learner's Growth library:
   - `title`: concise lens name;
   - `corePrinciple`: one-sentence underlying law;
   - `trapVsTruth`: `{ trap: string; truth: string }`;
   - `checkpoints`: 2–3 actionable questions to ask when facing real cases.

### Pillar C — Scaffolded independent transfer & quote-backed feedback (`Studio` stage 3)

Keep independent competence authentic without imposing essay-exam dread (`1A` confirmed):

- **Real-world transfer target**:
  Presents either a fresh matched real Zhihu question (unexposed in teaching) or a cross-context case audited by the existing dual-layer anti-reskin gate (`transfer` + `review_transfer` + program overlap guards). The newly earned `MentalLens` stays pinned alongside the prompt as a thinking scaffold.
- **Three-part lightweight composer (`ScaffoldedAttempt`)**:
  1. **Stance tap**: 2–3 clear judgment stances (1 click);
  2. **Checkpoint tags**: optional multi-select of which lens checkpoints apply;
  3. **2–3 sentences in the learner's own words** (typed or spoken via existing `VoiceInput` -> editable `gpt-transcribe` text): identify the decisive evidence and one boundary/verification step.
- **Strict evaluation integrity**:
  - Stance selection and learner-authored prose are stored distinctly inside the immutable attempt snapshot.
  - `evaluate` verifies exact original substrings (`quote`) strictly against the **learner-authored prose**, never counting pre-written UI stance labels as quoted user evidence.
  - Passing grants `Independent` session and node evidence; incomplete reasoning yields one specific, encouraging next focus without overwriting the original attempt.

### Pillar D — Start-to-finish Zhihu contribution loop (`Studio` stage 4)

- Immediately after assessment on the result screen (not hidden inside collapsed details), **Echo & Respond on Zhihu** connects the learner back to:
  1. The entry Zhihu question that sparked the session (if still unanswered independently), and/or
  2. The matched real Zhihu target question just analyzed.
- **Personal Answer Draft builder**:
  Assembles the learner's verified stance and own reasoning into an editable, well-structured Chinese Zhihu draft (no fabricated facts, no stock tips, no unstated claims).
- **Voluntary manual sharing**:
  One-click `Copy Draft & Open Zhihu Question` records local draft/copy timestamps honestly without auto-posting or claiming external publication.

### Pillar E — Long-term growth, capability graph, and 24h retention (`Growth`)

- **Deterministic node mastery model (`LearnerNodeSummary`)**:
  Computed deterministically from committed non-deleted sessions, frozen rubric-bound attempts, and settled recalls (preserving zero-drift deletion semantics):
  - `unseen` -> `guided` (completed story cards & Mental Lens) -> `independent` (passed unassisted rubric-bound transfer; prerequisite status checked honestly) -> `retained` (passed fresh unassisted check after real `>= 24h` interval).
  - A failed delayed recall preserves historical achievement while flagging `needsConsolidation: true` so `NextBestAction` prioritizes consolidation.
- **Upgraded `Growth` workspace**:
  1. **Capability Map**: visual node chain (`股权与每股价值` -> `利润与现金流` -> `每股收益口径` -> `市盈率与估值陷阱`) showing current tier, prerequisite links, and next recommended action;
  2. **Mental Lens Deck**: browsable cards from both Finance nodes and free-exploration sessions;
  3. **Due 24h Recalls, Immutable Evidence & Zhihu Drafts**: clear recall actions, inspectable original attempts with exact quotes, saved Zhihu drafts, and cascade-safe session deletion.

### Pillar F — Isolated 3-Minute Judge Tour (`评委导览通道`)

- **Purpose**: let hackathon judges experience the full multi-day, multi-mechanism system in 3 minutes and inspect proof that Become is a state-and-evidence engine rather than prompt engineering.
- **Strict isolation & honesty**:
  - Accessible from a header pill (`评委导览`).
  - Runs entirely in an isolated read-only/ephemeral sandbox namespace (`judge-sandbox`), bannered clearly as a demonstration sandbox. It never writes to `owner = "local"` SQLite records, never fabricates human retention claims, and works reliably even before an API key is configured (using verified canonical snapshots with optional live API tryout when configured).
- **Five interactive acts + Architecture X-Ray**:
  1. **Act 1 · Real Zhihu Curiosity -> Node Mapping**: inspect real Zhihu CLI discovery output, URL provenance, and node/prerequisite resolution;
  2. **Act 2 · Peeling-the-Onion Micro-Lesson**: click through the 4 story cards and earn the Mental Lens while inspecting canonical SEC/IFRS/FINRA passage SHA-256 hashes in the X-Ray drawer;
  3. **Act 3 · Anti-Reskin Gate & Quote-Backed Grading**: compare a vetoed numeric-reskin candidate vs. an approved cross-context transfer task, and test both a superficial answer (rejected for missing evidence quote) and a grounded answer (accepted with exact substring highlights);
  4. **Act 4 · Time & Profile Switcher**: toggle `Novice Profile`, `Intermediate Profile (Profit + EPS Independent)`, and `24h Due Recall State` to observe deterministic next-step scheduling and profile-differentiated real Zhihu question matches side by side;
  5. **Act 5 · Zhihu Contribution Echo**: inspect the generated personal draft and real canonical Zhihu question link.

---

## 3. Reuse, compatibility, and operational boundaries

- **Reuse-first**:
  - Reuse `LearningStore` (`node:sqlite`), `sealGrounding`/`verifyGrounding` (`src/domain/curriculum.ts`), `MiniSearch 7.2.0` + `Intl.Segmenter` (`src/server/retrieval/local.ts`), OpenAI `Responses` strict schemas (`src/server/learning-model.ts`), `VoiceInput` (`gpt-transcribe`), safe arithmetic parser, and official `zhihu-cli 0.6.3`.
  - No new database engine, frontend framework, vector store, or background daemon.
- **Backward compatibility**:
  - Additive optional Zod fields on `Plan`, `Guide`, `Task`, `Attempt`, and `PublicSession` keep all existing V1 archive rows and Task 005/007 sessions readable and evaluable without destructive schema rewrites.
- **Resource & safety invariants**:
  - Keep `gpt-6.2-sol` (`medium`), `500` shared OpenAI calls/UTC day, `120s` timeout, `0` automatic retries, loopback/same-origin API enforcement, and `.env.local` `0600` server-only credentials.

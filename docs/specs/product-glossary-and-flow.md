# Become Unified Product Glossary & 4-Stage Learning Chain

- Status: Accepted canonical product terminology & state-machine specification (`D-032`, 2026-12-03)
- Applies to: `Explore`, `Studio`, `Growth`, `JudgeTour`, error messages, and LLM prompt outputs.

## 1. Canonical 4-Stage Learning Chain

Every session progresses through the same four named stages across progress bars, buttons, cards, and recaps:

| Stage | Canonical Chinese Name | Learner Action | Allowed Exits |
| --- | --- | --- | --- |
| 1 | **直觉起步** | Face a concrete real-world paradox and commit an initial intuition (A/B choice or 1 sentence). | Save intuition -> enters Stage 2. |
| 2 | **机制推演** | Work through progressive cards (`1. 现象` -> `2. 机制` -> `3. 案例解剖` -> `4. 小测辨析` -> `5. 本课结论卡`), including interactive SVG explorers, custom personal numbers, clickable Wikipedia glossary terms, and optional mid-lesson counter-questions. | **Dual exit on Step 5 (zero trapping)**: (a) `进入新题检验 →` (Stage 3), or (b) `收下结论卡，先结束本轮` (returns to Explore/Growth, records `已学机制`). |
| 3 | **新题检验** | Apply the underlying principle to a **genuinely different real-world scenario** (contrasting stances + mixed truth/trap reasons, plus optional 1–2 sentences of spoken or typed `learnerProse`). | (a) Submit choices only (0 typing) -> `已辨识` (`recognized`, `eligible: false`); (b) Submit with own 1–2 sentences (`learnerProse`) -> exact-quote verified -> `已通过检验` (`independent`, `eligible: true`, schedules 24h recall). |
| 4 | **收官复盘** | Inspect **起点直觉 vs 本次实际作答** (honest pass / recognized / unmet gaps), optionally edit/copy a discussion draft, and view the **本轮收官 · 四阶路线图位置** ending card. | `完成本次学习，返回首页` · `查看我的成长档案 →` · optional `再换一道新题巩固` / `补写原话冲击通过`. |

## 2. Canonical Term Dictionary (Eliminating Cross-Era Synonyms)

| Concept | Canonical Term (Use Everywhere) | Retired Synonyms (Do Not Mix in UI) |
| --- | --- | --- |
| Cross-scenario post-lesson test | **新题检验** | 迁移、迁移任务、应用任务、独立应用（story mode）、实战拆解 |
| In-lesson 2 binary checks | **小测辨析** | 快问辨析、现实辨析 |
| Lesson synthesis card | **本课结论卡** | 思维透镜、概念卡、参考框架 |
| Authoritative background brief | **延伸短文** | 延伸阅读、知识短文 |
| 4-stage mastery ladder | **Lv.1 → Lv.4** | L1–L4 mixed with 01–04 |

## 3. Five Honest Node Statuses (`NodeTier`)

| Code | Canonical Badge | Earned How | Counts Toward `Lv.1–Lv.4` & 24h Recall? |
| --- | --- | --- | --- |
| `unseen` | **未开始** | No session yet. | No |
| `guided` | **已学机制** | Completed Stage 2 (`本课结论卡` collected) or practiced without passing Stage 3. | No |
| `recognized` | **已辨识** | Passed Stage 3 via 0-typing structured options only (`verdict: "pass"`, `eligible: false`, unassisted). Proves option recognition, not free recall. | **No** (transparently distinguishes recognition from production per `D-032` Option A) |
| `independent` | **已通过检验** | Passed Stage 3 unassisted with learner's own written/spoken `learnerProse` verified by exact quotes (`eligible: true`, creates `Independent` evidence). | **Yes** (advances `Lv.1–Lv.4` + schedules 24h recall) |
| `retained` | **隔日已稳固** | Passed a fresh, unassisted Stage 3 recall >= 24 hours later (`Retained` evidence). | **Yes** |
| *(flag)* `needsConsolidation` | **需巩固** | Failed/slipped on a subsequent recall or later check while preserving prior history. | Pauses advancement until re-verified |

## 4. Universal Transfer Reliability Contract (Curated + Arbitrary Free Topics)

1. **No Hidden Legacy Practice Sabotage**: StoryCard dynamic guides keep hidden legacy `practice` strictly to a brief `explain` check so it never crowds out `transfer`'s real-world critique/decision space.
2. **Audit Against What the Learner Actually Saw**: `transfer` and `review_transfer` receive `storyContext` (actual `caseWalkthrough.title` + `checks`) alongside `practicedTask`, explicitly distinguishing true cosmetic reskins (vetoed!) from legitimate new real-world product/context applications of the same concept (approved!).
3. **Zero Automatic Retries, Zero Dead-Ends**: Preserve `0` hidden automatic retries (`operations.md`). When an audit or timeout fails, store the exact plain-Chinese cause (`lastTransferHint`) to guide an explicit user retry, ALWAYS provide `收下结论卡，先结束本轮`, and for the 12 curated Finance nodes additionally offer an explicit 0ms `换用内置新题检验` fallback (`src/domains/finance/backup-transfers.ts`).

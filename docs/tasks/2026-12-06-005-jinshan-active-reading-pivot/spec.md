# Specification: 「进山 · Become」Zhihu-Native Active Reading Layer (`D-043`)

- Task ID: `2026-12-06-005-jinshan-active-reading-pivot`
- Spec version: `v1`
- Decision reference: `D-043`
- Branch: `v3/zhihu-lever`
- Provider baseline: existing OpenAI config + official `zhihu-cli` 0.6.3 (`hot`, `search zhihu`, `question recommend`, paginated `question answers`) + official hackathon `kanshan_material.zip` GIFs (hackathon-use only).

## 1. Purpose

Transform `v3/zhihu-lever` from a 3-form learning workflow (`Before / Action / After`) into **「进山 · become」** — a lightweight Zhihu-native active reading layer (*看山无数，不如亲自进山一次*):
- Default state is natural, fast Zhihu Q&A browsing (Zhihu blue-white stream, `16px` readable prose, real Zhihu Hot List + Search + verified starters, real paginated answer summaries).
- The core lever is **ONE continuously evolving personal thought (`我的想法`)** alongside real Zhihu answers — turning passive reading into active comparison (`一句话与你的对照`), optional inline 15-second verification (`进山试一下`, predict/edit before reveal), and natural graduation to answering another real Zhihu question (`出山试试`).

## 2. Scope & Key Acceptance Criteria

- **AC-1 (Natural Zhihu Browsing + Official Assets)**:
  - Zhihu blue-white UI (`#0066FF` / `#F6F6F6` / `#FFFFFF`), `16px` body text, zero English stage jargon (`Before`/`Action`/`After`), minimal micro-text, and subtle official Liu Kanshan GIFs (`/kanshan/idle.gif`, `/kanshan/laptop.gif`, `/kanshan/wave.gif`).
  - Homepage supports live Zhihu search/URL intake, 4 verified cross-domain Zhihu questions (`精选探索`), and live **知乎热榜** (`zhihu-cli hot`).
  - Opening any question renders immediately (`0ms` view switch) and progressively loads real Zhihu answer summaries (supporting `Load More` via `Paging.NextOffset` when available).
- **AC-2 (One Evolving Thought + Crisp Per-Answer Comparison, Zero Homework Forms)**:
  - Each question page has ONE editable `我的想法` card (users may write first OR skip straight to reading; edits append revision history and show a quiet collapsible evolution diff without extra forms).
  - Saving or revising `我的想法` triggers optimistic UI immediately and asynchronously annotates each real Zhihu answer card with ONE concise comparison line (`relation` badge + `≤ 40`-char contrast directly tied to that exact answer's URL — zero cross-answer URL remapping, fixing `cc42a24` P0-2).
  - Free user questions preserve the user's exact title and label retrieved Zhihu discussions explicitly as **`相关知乎讨论`** (never claiming the user's question IS a different Zhihu thread).
- **AC-3 (Inline Predict-Before-Reveal `进山试一下`, Fixing `cc42a24` P0-1)**:
  - Clicking **`进山试一下`** on any answer expands an inline card directly beneath that answer (scroll-anchored, zero page jump).
  - Supports two crisp modes chosen per answer:
    - `predict_verify`: poses a concrete condition shift derived from THAT specific Zhihu answer and hides the revealed outcome/explanation until the user clicks their own prediction (`options[]`, including an honest `"还不确定"` choice).
    - `quick_rewrite`: shows 1 short flawed/incomplete sentence from the reasoning context and lets the user rewrite it before revealing a 2-sentence comparison feedback.
  - After verification, offers one optional button **`顺手更新我的想法`** that smoothly focuses the single top thought card.
- **AC-4 (Spoiler-Free Cross-History-Deduped `出山试试`, Fixing `cc42a24` P0-3)**:
  - Surfaces calmly below the answer stream once the user has saved/revised their thought or completed an inline verification.
  - Excludes ALL Zhihu question URLs across the owner's entire exploration & attempt history.
  - Opening an independent challenge hides both other people's answers AND the recommendation reasoning/insight spoilers by default (expandable only if explicitly clicked), returns program-verified verbatim-quoted feedback, and offers voluntary manual copy + open-Zhihu link.
- **AC-5 (Interaction Craft, Reliability & Verification)**:
  - Implements optimistic UI, `AbortController` + request-sequence race protection, local draft persistence (`localStorage`), Home scroll-position restoration, Fitts-sized targets (`>=40px`), interruptible spring transitions honoring `prefers-reduced-motion`, tabular numerals, optical alignment, and zero horizontal overflow on desktop & `390px` mobile.
  - All prior tests + new `D-043` regression tests (`P0-1`, `P0-2`, `P0-3`, hot list, pagination, thought revision) + `typecheck` + `build` + live OpenAI & `zhihu-cli` walkthrough + Headless Chrome visual inspection pass with `0` console errors.

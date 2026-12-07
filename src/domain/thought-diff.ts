import { latestThoughtText, relationLabel, type LeverExploration } from "./lever";

export type DiffSegment = {
  kind: "same" | "added" | "removed";
  text: string;
};

export type ThoughtDiffResult = {
  beforeSegments: DiffSegment[];
  afterSegments: DiffSegment[];
  addedChars: number;
  removedChars: number;
  changed: boolean;
  summaryLine: string;
};

const MAX_LCS_TOKENS = 280;

function tokenizeForDiff(text: string): string[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];
  // Keep English words & numbers intact as single tokens; split CJK & punctuation individually
  return normalized.match(/[A-Za-z0-9_.%-]+|\s+|[\s\S]/g) || [];
}

function mergeSegments(raw: DiffSegment[]): DiffSegment[] {
  const out: DiffSegment[] = [];
  for (const seg of raw) {
    if (!seg.text) continue;
    const prev = out[out.length - 1];
    if (prev && prev.kind === seg.kind) {
      prev.text += seg.text;
    } else {
      out.push({ ...seg });
    }
  }
  return out;
}

/**
 * Eliminates choppy 1-char "same" islands sandwiched inside edits (e.g.
 * "我[直]觉[觉]得" -> "我[直觉]觉得") while preserving every exact character.
 */
function smoothSideSegments(
  segs: DiffSegment[],
  editKind: "added" | "removed",
): DiffSegment[] {
  const merged = mergeSegments(segs);
  // Shift duplicate boundary character rightwards when edit+same starts/ends with same char
  // e.g. [removed:"直", same:"觉", removed:"觉"] -> [removed:"直觉", same:"觉"]
  for (let i = 0; i < merged.length - 2; i++) {
    const a = merged[i];
    const mid = merged[i + 1];
    const b = merged[i + 2];
    if (
      a.kind === editKind &&
      mid.kind === "same" &&
      b.kind === editKind &&
      mid.text.length === 1 &&
      b.text.startsWith(mid.text)
    ) {
      a.text += mid.text;
      b.text = b.text.slice(1);
    } else if (
      a.kind === editKind &&
      mid.kind === "same" &&
      b.kind === editKind &&
      mid.text.length === 1 &&
      a.text.endsWith(mid.text)
    ) {
      a.text = a.text.slice(0, -1);
      b.text = mid.text + b.text;
    } else if (
      a.kind === editKind &&
      mid.kind === "same" &&
      b.kind === editKind &&
      mid.text.trim().length <= 1
    ) {
      mid.kind = editKind;
    }
  }
  return mergeSegments(merged);
}

/**
 * Pure deterministic Chinese/bilingual token-level LCS diff between a user's
 * initial thought and their revised thought. Never mutates user wording.
 */
export function diffChineseThoughts(
  beforeRaw: string,
  afterRaw: string,
): ThoughtDiffResult {
  const before = beforeRaw.trim();
  const after = afterRaw.trim();
  if (!before && !after) {
    return {
      beforeSegments: [],
      afterSegments: [],
      addedChars: 0,
      removedChars: 0,
      changed: false,
      summaryLine: "",
    };
  }
  if (before === after) {
    return {
      beforeSegments: [{ kind: "same", text: before }],
      afterSegments: [{ kind: "same", text: after }],
      addedChars: 0,
      removedChars: 0,
      changed: false,
      summaryLine: "表述未作调整",
    };
  }

  let a = tokenizeForDiff(before);
  let b = tokenizeForDiff(after);

  // For unusually long thoughts, fall back to clause-level tokens to stay <2ms
  if (a.length > MAX_LCS_TOKENS || b.length > MAX_LCS_TOKENS) {
    a = before.split(/([，。！？；、\n]+)/).filter(Boolean);
    b = after.split(/([，。！？；、\n]+)/).filter(Boolean);
  }

  const m = a.length;
  const n = b.length;
  const dp = new Uint16Array((m + 1) * (n + 1));
  const cols = n + 1;

  for (let i = m - 1; i >= 0; i--) {
    const rowOff = i * cols;
    const nextRowOff = (i + 1) * cols;
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[rowOff + j] = dp[nextRowOff + j + 1] + 1;
      } else {
        const down = dp[nextRowOff + j];
        const right = dp[rowOff + j + 1];
        dp[rowOff + j] = down >= right ? down : right;
      }
    }
  }

  const beforeRawSegs: DiffSegment[] = [];
  const afterRawSegs: DiffSegment[] = [];
  let i = 0;
  let j = 0;

  while (i < m && j < n) {
    if (a[i] === b[j]) {
      beforeRawSegs.push({ kind: "same", text: a[i] });
      afterRawSegs.push({ kind: "same", text: b[j] });
      i++;
      j++;
    } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
      beforeRawSegs.push({ kind: "removed", text: a[i] });
      i++;
    } else {
      afterRawSegs.push({ kind: "added", text: b[j] });
      j++;
    }
  }
  while (i < m) {
    beforeRawSegs.push({ kind: "removed", text: a[i++] });
  }
  while (j < n) {
    afterRawSegs.push({ kind: "added", text: b[j++] });
  }

  const beforeSegments = smoothSideSegments(beforeRawSegs, "removed");
  const afterSegments = smoothSideSegments(afterRawSegs, "added");

  const countMeaningful = (segs: DiffSegment[], kind: "added" | "removed") =>
    segs
      .filter((s) => s.kind === kind)
      .map((s) => s.text.replace(/[\s，。！？；、,.!?;:：""''「」()（）]/g, "").length)
      .reduce((sum, len) => sum + len, 0);

  const addedChars = countMeaningful(afterSegments, "added");
  const removedChars = countMeaningful(beforeSegments, "removed");
  const addedBlocks = afterSegments.filter(
    (s) => s.kind === "added" && s.text.replace(/\s+/g, "").length >= 2,
  ).length;

  let summaryLine = "已修订原表述";
  if (addedChars > 0 && removedChars === 0) {
    summaryLine = `在原想法上补充了 ${addedChars} 字新限定`;
  } else if (addedChars > 0 && removedChars > 0) {
    summaryLine =
      addedBlocks > 0
        ? `调整了原有说法，新增 ${addedBlocks} 处表述（+${addedChars} 字）`
        : `修订了原有判断（+${addedChars} 字）`;
  } else if (removedChars > 0) {
    summaryLine = `精简了 ${removedChars} 字原有表述`;
  }

  return {
    beforeSegments,
    afterSegments,
    addedChars,
    removedChars,
    changed: true,
    summaryLine,
  };
}

export type HighlightedSpan = {
  text: string;
  highlighted: boolean;
};

/**
 * Highlights exact verbatim quotes inside a user's own text without mutating
 * any characters. Overlapping quotes resolve longest-first cleanly, and falls
 * back to punctuation/whitespace-normalized span mapping matching
 * `verifyVerbatimQuotes` so verified quotes always highlight reliably.
 */
export function highlightVerbatimSpans(
  sourceText: string,
  quotes: string[],
): HighlightedSpan[] {
  if (!sourceText) return [];
  const cleanQuotes = [...new Set(quotes.map((q) => q.trim()).filter((q) => q.length >= 3))]
    .sort((a, b) => b.length - a.length);
  if (cleanQuotes.length === 0) {
    return [{ text: sourceText, highlighted: false }];
  }

  const marks = new Uint8Array(sourceText.length);
  const stripQuoteNoise = (ch: string) => /[“”"'「」『』《》\s]/.test(ch);
  let compactSource = "";
  let compactToOrig: number[] | null = null;

  const ensureCompactIndex = () => {
    if (compactToOrig) return;
    compactToOrig = [];
    const chars: string[] = [];
    for (let i = 0; i < sourceText.length; i++) {
      const ch = sourceText[i];
      if (stripQuoteNoise(ch)) continue;
      chars.push(ch);
      compactToOrig.push(i);
    }
    compactSource = chars.join("");
  };

  for (const quote of cleanQuotes) {
    let matchedDirect = false;
    let idx = sourceText.indexOf(quote);
    while (idx !== -1) {
      matchedDirect = true;
      for (let k = idx; k < idx + quote.length; k++) {
        marks[k] = 1;
      }
      idx = sourceText.indexOf(quote, idx + quote.length);
    }
    if (!matchedDirect) {
      const compactQuote = quote.replace(/[“”"'「」『』《》\s]/g, "");
      if (compactQuote.length >= 3) {
        ensureCompactIndex();
        let cIdx = compactSource.indexOf(compactQuote);
        while (cIdx !== -1 && compactToOrig) {
          const origStart = compactToOrig[cIdx];
          const origEnd = compactToOrig[cIdx + compactQuote.length - 1];
          if (origStart !== undefined && origEnd !== undefined) {
            for (let k = origStart; k <= origEnd; k++) {
              marks[k] = 1;
            }
          }
          cIdx = compactSource.indexOf(compactQuote, cIdx + compactQuote.length);
        }
      }
    }
  }

  const spans: HighlightedSpan[] = [];
  let start = 0;
  let current = marks[0] === 1;
  for (let i = 1; i < sourceText.length; i++) {
    const flag = marks[i] === 1;
    if (flag !== current) {
      spans.push({ text: sourceText.slice(start, i), highlighted: current });
      start = i;
      current = flag;
    }
  }
  spans.push({ text: sourceText.slice(start), highlighted: current });
  return spans;
}

/**
 * Exports a single exploration as a clean, human-readable Markdown thinking note
 * suitable for Obsidian, Notion, Flomo, or personal review.
 */
export function formatExplorationMarkdown(exp: LeverExploration): string {
  const lines: string[] = [];
  lines.push(`# ${exp.questionTitle}`);
  lines.push("");
  if (exp.questionUrl) {
    lines.push(`- 知乎原问题：${exp.questionUrl}`);
  } else if (exp.relatedQuestionUrl) {
    lines.push(`- 相关知乎讨论：${exp.relatedQuestionUrl}`);
  }
  const dateStr = new Date(exp.updatedAt).toISOString().slice(0, 10);
  lines.push(`- 记录日期：${dateStr}`);
  lines.push("");

  const revs = exp.thoughtRevisions || [];
  const latest = latestThoughtText(exp);
  if (revs.length >= 3) {
    lines.push("## 想法演进");
    revs.forEach((rev, idx) => {
      const label =
        idx === 0
          ? "最初的想法"
          : idx === revs.length - 1
            ? `修订后（第 ${idx + 1} 版）`
            : `第 ${idx + 1} 版`;
      lines.push(`- **${label}**：${rev.text}`);
    });
    lines.push("");
  } else if (revs.length === 2) {
    lines.push("## 想法演进");
    lines.push(`- **最初的想法**：${revs[0].text}`);
    lines.push(`- **修订后的想法**：${revs[1].text}`);
    lines.push("");
  } else if (latest) {
    lines.push("## 我的想法");
    lines.push(latest);
    lines.push("");
  }

  if (exp.thoughtSynthesis) {
    lines.push("## 社区观点对照概览");
    lines.push(exp.thoughtSynthesis.synthesisLine);
    if (exp.thoughtSynthesis.coveredAngles.length > 0) {
      lines.push(`- 你已想到：${exp.thoughtSynthesis.coveredAngles.join("、")}`);
    }
    if (exp.thoughtSynthesis.missingAngles.length > 0) {
      lines.push(`- 路上补上的视角：${exp.thoughtSynthesis.missingAngles.join("、")}`);
    }
    lines.push("");
  }

  const comparisons = exp.answerComparisons || [];
  const spotlights = comparisons.filter((c) => c.spotlight);
  const completedTries = (exp.inlineTries || []).filter((t) => Boolean(t.completedAt));
  const followupsMap = exp.discrepancyFollowups || {};

  if (spotlights.length > 0 || completedTries.length > 0) {
    lines.push("## 进山核对的分歧");
    for (const sp of spotlights) {
      const done = completedTries.find((t) => t.answerUrl === sp.answerUrl);
      const status = done ? "（已推演）" : "";
      lines.push(`- **${relationLabel(sp.relation)} · ${sp.angleTag}**${status}：${sp.line}`);
      if (done?.revealedOutcome) {
        lines.push(`  - 推演结论：${done.revealedOutcome}`);
      }
      const turns = followupsMap[sp.answerUrl] || [];
      for (const turn of turns) {
        lines.push(`  - 追问：${turn.userQuestion}`);
        lines.push(`    - 回应：${turn.aiReply}`);
        if (turn.groundedExcerpt) {
          lines.push(`    - 原回答依据：“${turn.groundedExcerpt}”`);
        }
      }
    }
    lines.push("");
  }

  // Also include any follow-ups made on non-spotlight answers
  const spotlightUrls = new Set(spotlights.map((s) => s.answerUrl));
  const extraFollowupEntries = Object.entries(followupsMap).filter(
    ([url, turns]) => !spotlightUrls.has(url) && turns.length > 0,
  );
  if (extraFollowupEntries.length > 0) {
    lines.push("## 分歧追问记录");
    for (const [url, turns] of extraFollowupEntries) {
      const cmp = comparisons.find((c) => c.answerUrl === url);
      lines.push(`- **${cmp?.angleTag || "回答追问"}**`);
      for (const turn of turns) {
        lines.push(`  - 追问：${turn.userQuestion}`);
        lines.push(`    - 回应：${turn.aiReply}`);
      }
    }
    lines.push("");
  }

  if (exp.independentAttempts.length > 0) {
    lines.push("## 出山试答");
    for (const att of exp.independentAttempts) {
      lines.push(`### ${att.questionTitle}`);
      lines.push(`- 原问题：${att.questionUrl}`);
      lines.push(`- 试答方式：${att.assistedByHint ? "查看提示后试答" : "独立试答"}`);
      lines.push("");
      lines.push(att.userAnswer);
      lines.push("");
      lines.push(`> 反馈：${att.feedbackHeadline}`);
      lines.push(`> - 站得住的地方：${att.whatWorked}`);
      lines.push(`> - 还可以再补一层：${att.nextRefinement}`);
      lines.push("");
    }
  }

  lines.push("---");
  lines.push("*由「进山 · Become」整理，保留个人原话。*");
  return lines.join("\n");
}

/**
 * Exports all explorations as a single clean Markdown archive for personal
 * knowledge tools (Obsidian / Notion / local backup).
 */
export function formatAllExplorationsMarkdown(
  explorations: LeverExploration[],
): string {
  const dateStr = new Date().toISOString().slice(0, 10);
  const header = [
    "# 进山 · 个人思考足迹合集",
    "",
    `- 导出日期：${dateStr}`,
    `- 共计探索：${explorations.length} 座山`,
    "",
    "---",
    "",
  ].join("\n");
  return header + explorations.map(formatExplorationMarkdown).join("\n\n");
}

/**
 * D-053 Leap 3: Gently breaks long unbroken Zhihu text walls (>240 chars without
 * newlines) into comfortable editorial paragraphs (~130-220 chars) strictly at
 * Chinese sentence boundaries while preserving 100% of every character verbatim.
 */
export function formatReadableZhihuParagraphs(raw: string): string[] {
  const normalized = String(raw || "").replace(/\r\n/g, "\n");
  if (!normalized.trim()) return [];

  const blocks = normalized
    .split(/\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const paragraphs: string[] = [];
  for (const block of blocks) {
    if (block.length <= 240) {
      paragraphs.push(block);
      continue;
    }
    const sentences = block.split(/(?<=[。！？；])/).filter(Boolean);
    if (sentences.length <= 1) {
      paragraphs.push(block);
      continue;
    }
    let current = "";
    for (const sentence of sentences) {
      if (
        current.length >= 115 &&
        current.length + sentence.length > 215
      ) {
        paragraphs.push(current);
        current = sentence;
      } else {
        current += sentence;
      }
    }
    if (current) {
      // Avoid tiny orphan trailing sentence (<45 chars) when previous paragraph can absorb it cleanly
      if (
        current.length < 45 &&
        paragraphs.length > 0 &&
        paragraphs[paragraphs.length - 1].length + current.length <= 260
      ) {
        paragraphs[paragraphs.length - 1] += current;
      } else {
        paragraphs.push(current);
      }
    }
  }
  return paragraphs;
}

/**
 * Strips raw Zhihu media placeholder tokens (`[图片]`, `[视频]`, `[音频]`, `[语音]`)
 * while preserving real user/author prose and explicit paragraph breaks.
 */
export function stripZhihuMediaPlaceholders(raw: string): string {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/\s*\[(?:图片|视频|音频|语音)\]\s*/g, " ")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .trim();
}

function findLastCompleteSentenceEnd(text: string): number {
  const re = /[。！？?!](?:[”"’'）】》])?/g;
  let lastEnd = -1;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    lastEnd = match.index + match[0].length;
  }
  return lastEnd;
}

function findFirstCompleteSentenceEnd(text: string): number {
  const re = /[。！？?!](?:[”"’'）】》])?/;
  const match = re.exec(text);
  return match ? match.index + match[0].length : -1;
}

/**
 * D-053 R004: Cleans Zhihu Hot List / question descriptions so raw `[图片]`
 * markers and mid-word API cutoffs (e.g. `……于12月4…`, `手术记录显…`) NEVER
 * render as broken fragments. Trims source-truncated excerpts cleanly back to
 * the last complete sentence (or complete clause if a single long sentence was
 * cut mid-word) and sets `truncatedBySource: true` so UI can link honestly to
 * the full Zhihu question.
 */
export function cleanQuestionDetailDisplay(
  raw: string | null | undefined,
): { text: string; truncatedBySource: boolean } {
  const cleaned = stripZhihuMediaPlaceholders(raw || "");
  if (!cleaned) return { text: "", truncatedBySource: false };

  const endsWithEllipsis = /(?:……|…|\.{3,})\s*$/.test(cleaned);
  const endsWithoutTerminal =
    cleaned.length > 90 && !/[。！？?!？”"’'）】》]$/.test(cleaned);

  if (!endsWithEllipsis && !endsWithoutTerminal) {
    return { text: cleaned, truncatedBySource: false };
  }

  const withoutDots = cleaned.replace(/(?:……|…|\.{3,})\s*$/, "").trimEnd();
  const lastEnd = findLastCompleteSentenceEnd(withoutDots);
  if (lastEnd >= 18) {
    return {
      text: withoutDots.slice(0, lastEnd).trim(),
      truncatedBySource: true,
    };
  }

  // Single long sentence cut mid-word by Zhihu API -> trim back to last complete clause
  const lastClause = Math.max(
    withoutDots.lastIndexOf("\n"),
    withoutDots.lastIndexOf("；"),
    withoutDots.lastIndexOf("，"),
  );
  if (lastClause >= 24) {
    const base = withoutDots
      .slice(0, lastClause)
      .replace(/[，、；：,:]+$/, "")
      .trim();
    if (base.length >= 18) {
      return {
        text: /[。！？?!]$/.test(base) ? base : `${base}。`,
        truncatedBySource: true,
      };
    }
  }

  return {
    text: withoutDots,
    truncatedBySource: true,
  };
}

/**
 * D-053 R004: Folds long Zhihu excerpts/answers cleanly at a complete Chinese
 * sentence boundary (never mid-word with an abrupt `……`) while keeping the full
 * cleaned text available on expand.
 */
export function foldAtSentenceBoundary(
  raw: string,
  maxChars: number,
): { preview: string; full: string; folded: boolean } {
  const full = stripZhihuMediaPlaceholders(raw);
  if (full.length <= maxChars) {
    return { preview: full, full, folded: false };
  }

  const head = full.slice(0, maxChars);
  const lastEnd = findLastCompleteSentenceEnd(head);
  if (lastEnd >= Math.floor(maxChars * 0.35)) {
    return {
      preview: head.slice(0, lastEnd).trim(),
      full,
      folded: true,
    };
  }

  // If the current sentence finishes slightly past maxChars, keep it whole instead of chopping mid-word
  const lookAheadWindow = full.slice(maxChars, maxChars + 48);
  const nextEnd = findFirstCompleteSentenceEnd(lookAheadWindow);
  if (nextEnd > 0) {
    const extendedEnd = maxChars + nextEnd;
    if (extendedEnd < full.length) {
      return {
        preview: full.slice(0, extendedEnd).trim(),
        full,
        folded: true,
      };
    }
    return { preview: full, full, folded: false };
  }

  const lastClause = Math.max(
    head.lastIndexOf("\n"),
    head.lastIndexOf("；"),
    head.lastIndexOf("，"),
  );
  if (lastClause >= Math.floor(maxChars * 0.45)) {
    const base = head
      .slice(0, lastClause)
      .replace(/[，、；：,:]+$/, "")
      .trim();
    return {
      preview: /[。！？?!]$/.test(base) ? base : `${base}。`,
      full,
      folded: true,
    };
  }

  return {
    preview: `${head.trimEnd()}…`,
    full,
    folded: true,
  };
}

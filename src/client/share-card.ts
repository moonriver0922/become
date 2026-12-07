import {
  latestThoughtText,
  type LeverExploration,
} from "../domain/lever";
import { diffChineseThoughts } from "../domain/thought-diff";

const LEADING_FORBIDDEN_PUNCT = /^[，。！？；、：）】」』,.!?;:)]/;

function charVisualUnits(ch: string): number {
  const code = ch.charCodeAt(0);
  if (code <= 0x7f) return 0.56;
  return 1;
}

/**
 * Pure deterministic CJK + ASCII line wrapper for Canvas editorial rendering.
 * Respects explicit newlines, weights ASCII at ~0.56 CJK units, and keeps
 * closing punctuation attached to the previous line cleanly.
 */
export function wrapCjkTextLines(
  rawText: string,
  maxUnitsPerLine: number,
  maxLines?: number,
): string[] {
  const text = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!text || maxUnitsPerLine <= 1) return [];

  const out: string[] = [];
  const paragraphs = text.split(/\n+/);

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    let line = "";
    let units = 0;

    // Tokenize keeping ASCII word runs intact while stepping CJK char-by-char
    const tokens = trimmed.match(/[A-Za-z0-9_.%-]+|[\s\S]/g) || [];
    for (const token of tokens) {
      let tokenUnits = 0;
      for (const ch of token) tokenUnits += charVisualUnits(ch);

      if (line && units + tokenUnits > maxUnitsPerLine) {
        if (LEADING_FORBIDDEN_PUNCT.test(token) && token.length === 1) {
          line += token;
          out.push(line.trimEnd());
          line = "";
          units = 0;
          continue;
        }
        out.push(line.trimEnd());
        line = token.trimStart();
        units = 0;
        for (const ch of line) units += charVisualUnits(ch);
      } else {
        line += token;
        units += tokenUnits;
      }
    }
    if (line.trim()) {
      out.push(line.trimEnd());
    }
  }

  if (maxLines && out.length > maxLines) {
    const sliced = out.slice(0, maxLines);
    const last = sliced[maxLines - 1];
    sliced[maxLines - 1] =
      last.length > 2 ? `${last.slice(0, -1)}…` : `${last}…`;
    return sliced;
  }

  return out;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

const FONT_SANS =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';

/**
 * D-053 Leap 4: Zero-dependency 2x Retina (1080px-wide) shanshui editorial PNG
 * thinking card studio for personal archives and WeChat sharing.
 */
export async function renderThinkingCardPng(
  exp: LeverExploration,
): Promise<Blob> {
  if (typeof document === "undefined") {
    throw new Error("Canvas rendering requires a browser environment.");
  }

  const W = 1080;
  const PAD = 68;
  const INNER_W = W - PAD * 2;
  const HEADER_H = 176;

  const revs = exp.thoughtRevisions || [];
  const latest = latestThoughtText(exp).trim();
  const hasEvolution = revs.length >= 2 && revs[0].text.trim() !== latest;
  const diff = hasEvolution ? diffChineseThoughts(revs[0].text, latest) : null;

  const titleLines = wrapCjkTextLines(exp.questionTitle, 21, 3);
  const beforeLines = hasEvolution
    ? wrapCjkTextLines(revs[0].text, 28, 6)
    : [];
  const afterLines = latest ? wrapCjkTextLines(latest, 27, 8) : [];

  const completedTry = (exp.inlineTries || []).find((t) => Boolean(t.completedAt));
  const latestAttempt =
    exp.independentAttempts.length > 0
      ? exp.independentAttempts[exp.independentAttempts.length - 1]
      : null;

  const synthesisLines = exp.thoughtSynthesis?.synthesisLine
    ? wrapCjkTextLines(exp.thoughtSynthesis.synthesisLine, 29, 3)
    : [];
  const tryLines = completedTry?.revealedOutcome
    ? wrapCjkTextLines(completedTry.revealedOutcome, 29, 3)
    : [];
  const chushanTitleLines = latestAttempt
    ? wrapCjkTextLines(latestAttempt.questionTitle, 28, 2)
    : [];
  const chushanFeedbackLines = latestAttempt
    ? wrapCjkTextLines(latestAttempt.feedbackHeadline, 29, 3)
    : [];

  // Pre-compute total height cleanly so zero text ever clips
  let H = HEADER_H + 56;
  // Title block
  H += titleLines.length * 54 + 42;
  // Thought card
  if (hasEvolution) {
    const beforeH = 44 + beforeLines.length * 38 + 26;
    const afterH = 48 + afterLines.length * 40 + 28;
    H += 64 + beforeH + 36 + afterH + 40;
  } else if (afterLines.length > 0) {
    H += 64 + afterLines.length * 40 + 52;
  }
  // Synthesis or tested discrepancy card
  if (synthesisLines.length > 0 || tryLines.length > 0) {
    H += 32;
    let cardH = 48;
    if (synthesisLines.length > 0) {
      cardH += 36 + synthesisLines.length * 38 + 18;
    }
    if (tryLines.length > 0) {
      cardH += 36 + tryLines.length * 38 + 18;
    }
    H += cardH + 24;
  }
  // Chushan card
  if (latestAttempt) {
    H += 28;
    const cardH =
      52 +
      chushanTitleLines.length * 38 +
      16 +
      chushanFeedbackLines.length * 36 +
      36;
    H += cardH + 20;
  }
  // Footer
  H += 116;
  H = Math.max(H, 660);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  // 1. Paper background
  ctx.fillStyle = "#F7F9FC";
  ctx.fillRect(0, 0, W, H);

  // 2. Top Shanshui Banner
  const grad = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  grad.addColorStop(0, "#E7F1FF");
  grad.addColorStop(1, "#F7F9FC");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HEADER_H);

  // Far mountain silhouette
  ctx.beginPath();
  ctx.moveTo(0, HEADER_H);
  ctx.bezierCurveTo(180, 96, 320, 82, 490, 128);
  ctx.bezierCurveTo(670, 174, 830, 74, W, 118);
  ctx.lineTo(W, HEADER_H);
  ctx.closePath();
  ctx.fillStyle = "rgba(23, 114, 246, 0.08)";
  ctx.fill();

  // Near mountain ridge line
  ctx.beginPath();
  ctx.moveTo(0, HEADER_H - 12);
  ctx.bezierCurveTo(220, 132, 390, 108, 600, 146);
  ctx.bezierCurveTo(790, 176, 940, 116, W, 138);
  ctx.strokeStyle = "rgba(23, 114, 246, 0.28)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand pill (dynamically measured so text never touches pill edge across OS fonts) & date
  ctx.font = `700 24px ${FONT_SANS}`;
  const brandLabel = "进山 · BECOME";
  const brandPillW = Math.ceil(ctx.measureText(brandLabel).width) + 52;
  drawRoundedRect(ctx, PAD, 44, brandPillW, 48, 24);
  ctx.fillStyle = "#1772F6";
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textBaseline = "middle";
  ctx.fillText(brandLabel, PAD + 26, 68);

  const dateStr = new Date(exp.updatedAt).toISOString().slice(0, 10);
  ctx.fillStyle = "#6B778C";
  ctx.font = `500 24px ${FONT_SANS}`;
  ctx.textAlign = "right";
  ctx.fillText(dateStr, W - PAD, 68);
  ctx.textAlign = "left";

  let y = HEADER_H + 34;

  // 3. Question Title
  ctx.fillStyle = "#121722";
  ctx.font = `700 42px ${FONT_SANS}`;
  ctx.textBaseline = "top";
  for (const line of titleLines) {
    ctx.fillText(line, PAD, y);
    y += 54;
  }

  // Subtle badge line under title
  const metaParts: string[] = [];
  if (exp.domainHint) metaParts.push(exp.domainHint);
  if (revs.length >= 2) metaParts.push(`想法经历 ${revs.length} 版演进`);
  if (latestAttempt) metaParts.push("已完成出山独立试答");
  else if (completedTry) metaParts.push("已亲手推演分歧");
  if (metaParts.length > 0) {
    y += 8;
    ctx.fillStyle = "#5C6B80";
    ctx.font = `500 24px ${FONT_SANS}`;
    ctx.fillText(metaParts.join("  ·  "), PAD, y);
    y += 38;
  } else {
    y += 20;
  }

  // 4. Thought Evolution Card
  if (hasEvolution || afterLines.length > 0) {
    y += 12;
    const cardPad = 36;
    const innerCardH = hasEvolution
      ? 36 +
        (44 + beforeLines.length * 38 + 22) +
        38 +
        (44 + afterLines.length * 40 + 26) +
        cardPad
      : 48 + afterLines.length * 40 + cardPad;

    drawRoundedRect(ctx, PAD, y, INNER_W, innerCardH, 24);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#E2EAF5";
    ctx.lineWidth = 2;
    ctx.stroke();

    let cy = y + 32;
    if (hasEvolution) {
      // Before block
      ctx.fillStyle = "#8590A6";
      ctx.font = `600 24px ${FONT_SANS}`;
      ctx.fillText("进山前 · 最初的想法", PAD + cardPad, cy);
      cy += 38;

      const beforeBoxH = beforeLines.length * 38 + 26;
      drawRoundedRect(
        ctx,
        PAD + cardPad,
        cy,
        INNER_W - cardPad * 2,
        beforeBoxH,
        14,
      );
      ctx.fillStyle = "#F6F8FB";
      ctx.fill();

      ctx.fillStyle = "#4A5568";
      ctx.font = `400 27px ${FONT_SANS}`;
      let by = cy + 14;
      for (const line of beforeLines) {
        ctx.fillText(line, PAD + cardPad + 20, by);
        by += 38;
      }
      cy += beforeBoxH + 14;

      // Evolution summary pill
      ctx.fillStyle = "#1772F6";
      ctx.font = `600 23px ${FONT_SANS}`;
      ctx.fillText(
        `↓ ${diff?.summaryLine || "走完这一程后的修订"}`,
        PAD + cardPad,
        cy,
      );
      cy += 36;

      // After block
      const afterBoxH = afterLines.length * 40 + 28;
      drawRoundedRect(
        ctx,
        PAD + cardPad,
        cy,
        INNER_W - cardPad * 2,
        afterBoxH,
        14,
      );
      ctx.fillStyle = "#EFF6FF";
      ctx.fill();
      ctx.strokeStyle = "#C6DDFD";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = "#111A2C";
      ctx.font = `600 29px ${FONT_SANS}`;
      let ay = cy + 15;
      for (const line of afterLines) {
        ctx.fillText(line, PAD + cardPad + 20, ay);
        ay += 40;
      }
    } else {
      ctx.fillStyle = "#1772F6";
      ctx.font = `600 24px ${FONT_SANS}`;
      ctx.fillText("我的想法", PAD + cardPad, cy);
      cy += 42;
      ctx.fillStyle = "#121722";
      ctx.font = `500 29px ${FONT_SANS}`;
      for (const line of afterLines) {
        ctx.fillText(line, PAD + cardPad, cy);
        cy += 40;
      }
    }
    y += innerCardH;
  }

  // 5. Synthesis & Discrepancy Card
  if (synthesisLines.length > 0 || tryLines.length > 0) {
    y += 28;
    const cardPad = 36;
    let cardH = 36;
    if (synthesisLines.length > 0) {
      cardH += 36 + synthesisLines.length * 38 + 20;
    }
    if (tryLines.length > 0) {
      cardH += 36 + tryLines.length * 38 + 20;
    }

    drawRoundedRect(ctx, PAD, y, INNER_W, cardH, 24);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#E2EAF5";
    ctx.lineWidth = 2;
    ctx.stroke();

    let cy = y + 30;
    if (synthesisLines.length > 0) {
      ctx.fillStyle = "#1772F6";
      ctx.font = `600 23px ${FONT_SANS}`;
      ctx.fillText("路上对照的社区视角", PAD + cardPad, cy);
      cy += 36;
      ctx.fillStyle = "#2D3748";
      ctx.font = `400 27px ${FONT_SANS}`;
      for (const line of synthesisLines) {
        ctx.fillText(line, PAD + cardPad, cy);
        cy += 38;
      }
      cy += 16;
    }
    if (tryLines.length > 0) {
      ctx.fillStyle = "#0F7B6C";
      ctx.font = `600 23px ${FONT_SANS}`;
      ctx.fillText(
        completedTry?.shiftCondition
          ? `推演分歧 · ${completedTry.shiftCondition.slice(0, 22)}`
          : "推演结论",
        PAD + cardPad,
        cy,
      );
      cy += 36;
      ctx.fillStyle = "#1F2937";
      ctx.font = `500 27px ${FONT_SANS}`;
      for (const line of tryLines) {
        ctx.fillText(line, PAD + cardPad, cy);
        cy += 38;
      }
    }
    y += cardH;
  }

  // 6. Chushan Card
  if (latestAttempt) {
    y += 26;
    const cardPad = 36;
    const cardH =
      48 +
      chushanTitleLines.length * 38 +
      16 +
      chushanFeedbackLines.length * 36 +
      32;

    drawRoundedRect(ctx, PAD, y, INNER_W, cardH, 24);
    ctx.fillStyle = "#F0F7FF";
    ctx.fill();
    ctx.strokeStyle = "#BDD7FC";
    ctx.lineWidth = 2;
    ctx.stroke();

    let cy = y + 30;
    ctx.fillStyle = "#1772F6";
    ctx.font = `700 23px ${FONT_SANS}`;
    ctx.fillText("出山独立试答 · 把想法带去新问题", PAD + cardPad, cy);
    cy += 38;

    ctx.fillStyle = "#121722";
    ctx.font = `600 27px ${FONT_SANS}`;
    for (const line of chushanTitleLines) {
      ctx.fillText(line, PAD + cardPad, cy);
      cy += 38;
    }
    cy += 8;

    ctx.fillStyle = "#3E4C5E";
    ctx.font = `400 25px ${FONT_SANS}`;
    for (const line of chushanFeedbackLines) {
      ctx.fillText(line, PAD + cardPad, cy);
      cy += 36;
    }
    y += cardH;
  }

  // 7. Editorial Footer
  const footerY = H - 82;
  ctx.beginPath();
  ctx.moveTo(PAD, footerY - 22);
  ctx.lineTo(W - PAD, footerY - 22);
  ctx.strokeStyle = "#DFE7F2";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = "#5C6B80";
  ctx.font = `500 24px ${FONT_SANS}`;
  ctx.fillText("看山无数次，不如亲自进山一次", PAD, footerY);

  ctx.fillStyle = "#8A97AB";
  ctx.textAlign = "right";
  ctx.fillText("进山 · 个人思考留痕", W - PAD, footerY);
  ctx.textAlign = "left";

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("生成思考长图失败，请重试。"));
    }, "image/png");
  });
}

export async function downloadThinkingCardPng(
  exp: LeverExploration,
): Promise<void> {
  const blob = await renderThinkingCardPng(exp);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeTitle = exp.questionTitle
    .replace(/[\\/:*?"<>|]/g, "")
    .slice(0, 24)
    .trim();
  a.href = url;
  a.download = `进山思考长图-${safeTitle || exp.id.slice(0, 8)}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export type MeasuredAnswerCard = {
  url: string;
  top: number;
  bottom: number;
};

/**
 * D-053 Leap 6: Pure deterministic reading focal-line resolver for bidirectional
 * Answer Stream -> Mountain Trail scroll-spy.
 *
 * Unlike IntersectionObserver thresholds (which break on tall answers >900px),
 * testing ordered card rects against a stable reading focal line (`focalY`)
 * produces zero-flicker, tall-card-safe tracking:
 * - Returns `null` when still near the very top of the page (preserves "start").
 * - Picks the card currently spanning `focalY` (`top <= focalY && bottom > focalY + 24`).
 * - When `focalY` falls inside the narrow gap between cards, picks the card
 *   immediately above/nearest `focalY` cleanly without oscillating.
 */
export function resolveReadingFocalAnswerUrl(
  cards: MeasuredAnswerCard[],
  focalY: number,
  scrollY: number,
): string | null {
  if (cards.length === 0) return null;

  // Still comfortably at top of question header/start view -> keep "我的起点"
  if (scrollY < 72 && cards[0].top > focalY + 96) {
    return null;
  }

  // 1) Card directly spanning the reading focal line
  for (const card of cards) {
    if (card.top <= focalY && card.bottom > focalY + 24) {
      return card.url;
    }
  }

  // 2) Focal line lies in a gap between cards -> pick the last card whose top passed focalY
  let lastPassed: MeasuredAnswerCard | null = null;
  for (const card of cards) {
    if (card.top <= focalY) {
      lastPassed = card;
    } else {
      break;
    }
  }
  if (lastPassed) {
    return lastPassed.url;
  }

  // 3) User scrolled slightly down toward first card (within viewport upper half)
  if (cards[0].top <= focalY + 140) {
    return cards[0].url;
  }

  return null;
}

/**
 * Computes the exact smooth-scroll Y target that lands an answer card cleanly
 * beneath sticky chrome (`topOffset`), returning `null` if the card is already
 * comfortably positioned in the reading zone (eliminates unnecessary scroll jitter).
 */
export function computeStickyScrollTop(params: {
  cardTop: number;
  cardBottom: number;
  scrollY: number;
  viewportHeight: number;
  topOffset: number;
}): number | null {
  const { cardTop, cardBottom, scrollY, viewportHeight, topOffset } = params;
  // Already comfortably aligned near the top reading band and visible -> no jitter
  const comfortablyVisible =
    cardTop >= topOffset - 18 &&
    cardTop <= topOffset + 110 &&
    cardBottom > topOffset + 80 &&
    cardTop < viewportHeight - 120;
  if (comfortablyVisible) {
    return null;
  }
  return Math.max(0, Math.round(cardTop + scrollY - topOffset));
}

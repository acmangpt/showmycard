export type PosterSize = "square" | "portrait" | "story";
export type PosterBackground = "dark" | "white" | "teal";

export type Rect = { x: number; y: number; w: number; h: number };

const CARD_RATIO = 5 / 7;

export function posterPixels(size: PosterSize): { width: number; height: number } {
  if (size === "portrait") return { width: 1080, height: 1350 };
  if (size === "story") return { width: 1080, height: 1920 };
  return { width: 1080, height: 1080 };
}

export function placeCards(size: PosterSize, count: 1 | 2, reserveBottom: boolean): Rect[] {
  const { width, height } = posterPixels(size);
  const pad = size === "story" ? 84 : 72;
  const gap = 40;
  const bottom = reserveBottom ? (size === "story" ? 280 : 200) : pad;
  const availableW = width - pad * 2 - (count === 2 ? gap : 0);
  const availableH = height - pad - bottom;
  let cardW = availableW / count;
  let cardH = cardW / CARD_RATIO;
  if (cardH > availableH) {
    cardH = availableH;
    cardW = cardH * CARD_RATIO;
  }
  const totalW = cardW * count + (count === 2 ? gap : 0);
  const x0 = (width - totalW) / 2;
  const y0 = pad + Math.max(0, (availableH - cardH) / 2);
  return Array.from({ length: count }, (_, index) => ({
    x: x0 + index * (cardW + gap),
    y: y0,
    w: cardW,
    h: cardH,
  }));
}

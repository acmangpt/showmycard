import { warpPixels, type Point } from "@/lib/studio/geometry";
import { placeCards, posterPixels, type PosterBackground, type PosterSize, type Rect } from "@/lib/studio/layout";

export type PosterPhoto = {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  corners: Point[];
  brightness: number;
  contrast: number;
};

export type PosterSpec = {
  size: PosterSize;
  background: PosterBackground;
  layout: "single" | "pair";
  front: PosterPhoto;
  back: PosterPhoto | null;
  price: string | null;
  name: string | null;
  grade: string | null;
  watermark: string | null;
  scale: number;
};

function token(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fitSize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, size: number, min: number): number {
  let next = size;
  ctx.font = `600 ${next}px "DM Sans", sans-serif`;
  while (next > min && ctx.measureText(text).width > maxWidth) {
    next -= 2;
    ctx.font = `600 ${next}px "DM Sans", sans-serif`;
  }
  return next;
}

function ellipsis(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let next = text;
  while (next.length > 1 && ctx.measureText(`${next}…`).width > maxWidth) next = next.slice(0, -1);
  return `${next}…`;
}

function paintBackground(ctx: CanvasRenderingContext2D, width: number, height: number, background: PosterBackground) {
  const bg = token("--color-bg", "#090c0b");
  const fg = token("--color-fg", "#f4f7f6");
  const primary = token("--color-primary", "#2dd4bf");
  const ink = token("--color-primary-fg", "#042421");
  if (background === "white") {
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  if (background === "teal") {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, primary);
    gradient.addColorStop(0.42, "#14685c");
    gradient.addColorStop(1, ink);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
}

function warpedCanvas(photo: PosterPhoto, width: number, height: number): HTMLCanvasElement | null {
  const corners = photo.corners.map((point) => ({
    x: point.x * photo.width,
    y: point.y * photo.height,
  }));
  const pixels = warpPixels(photo.pixels, photo.width, photo.height, corners, width, height, photo.brightness, photo.contrast);
  if (!pixels) return null;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const image = new ImageData(width, height);
  image.data.set(pixels);
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function drawCard(ctx: CanvasRenderingContext2D, photo: PosterPhoto, frame: Rect, scale: number, onLight: boolean) {
  const width = Math.max(2, Math.round(frame.w));
  const height = Math.max(2, Math.round(frame.h));
  const card = warpedCanvas(photo, width, height);
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.4)";
  ctx.shadowBlur = 28 * scale;
  ctx.shadowOffsetY = 10 * scale;
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 28 * scale);
  ctx.fillStyle = onLight ? "#d7ddda" : "#1c2422";
  ctx.fill();
  ctx.shadowColor = "transparent";
  ctx.clip();
  if (card) ctx.drawImage(card, frame.x, frame.y, frame.w, frame.h);
  ctx.restore();
  ctx.save();
  roundRect(ctx, frame.x, frame.y, frame.w, frame.h, 28 * scale);
  ctx.strokeStyle = onLight ? "rgba(4,36,33,0.12)" : "rgba(244,247,246,0.2)";
  ctx.lineWidth = Math.max(1, 2 * scale);
  ctx.stroke();
  ctx.restore();
}

export async function drawPoster(canvas: HTMLCanvasElement, spec: PosterSpec): Promise<void> {
  const full = posterPixels(spec.size);
  const scale = spec.scale;
  const width = Math.max(2, Math.round(full.width * scale));
  const height = Math.max(2, Math.round(full.height * scale));
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not draw the image.");
  if (document.fonts?.load) {
    await Promise.all([
      document.fonts.load(`600 ${Math.round(42 * scale)}px "DM Sans"`),
      document.fonts.load(`600 ${Math.round(48 * scale)}px "IBM Plex Mono"`),
    ]);
  }
  const onLight = spec.background === "white";
  const fg = onLight ? token("--color-primary-fg", "#042421") : token("--color-fg", "#f4f7f6");
  const primary = token("--color-primary", "#2dd4bf");
  const ink = token("--color-primary-fg", "#042421");
  paintBackground(ctx, width, height, spec.background);
  const count = spec.layout === "pair" && spec.back ? 2 : 1;
  const reserve = Boolean(spec.name || spec.grade || spec.watermark);
  const frames = placeCards(spec.size, count as 1 | 2, reserve).map((frame) => ({
    x: frame.x * scale,
    y: frame.y * scale,
    w: frame.w * scale,
    h: frame.h * scale,
  }));
  drawCard(ctx, spec.front, frames[0], scale, onLight);
  if (count === 2 && spec.back && frames[1]) drawCard(ctx, spec.back, frames[1], scale, onLight);

  if (spec.price) {
    const card = frames[0];
    ctx.font = `600 ${Math.round(16 * scale)}px "DM Sans", sans-serif`;
    const labelWidth = ctx.measureText("Ask").width;
    const priceSize = Math.round(46 * scale);
    ctx.font = `600 ${priceSize}px "IBM Plex Mono", monospace`;
    const priceWidth = ctx.measureText(spec.price).width;
    const padX = 18 * scale;
    const pillW = Math.max(priceWidth, labelWidth) + padX * 2;
    const pillH = 78 * scale;
    const x = card.x + 16 * scale;
    const y = card.y + card.h - pillH - 16 * scale;
    ctx.save();
    roundRect(ctx, x, y, pillW, pillH, 16 * scale);
    ctx.fillStyle = "rgba(9,12,11,0.9)";
    ctx.fill();
    ctx.fillStyle = primary;
    ctx.font = `600 ${Math.round(16 * scale)}px "DM Sans", sans-serif`;
    ctx.textBaseline = "top";
    ctx.fillText("Ask", x + padX, y + 12 * scale);
    ctx.font = `600 ${priceSize}px "IBM Plex Mono", monospace`;
    ctx.fillStyle = token("--color-fg", "#f4f7f6");
    ctx.fillText(spec.price, x + padX, y + 32 * scale);
    ctx.restore();
  }

  const bottom = frames[frames.length - 1];
  let cursor = bottom.y + bottom.h + 36 * scale;
  const maxText = width - 80 * scale;
  if (spec.name) {
    const size = fitSize(ctx, spec.name, maxText, Math.round(42 * scale), Math.round(22 * scale));
    ctx.font = `600 ${size}px "DM Sans", sans-serif`;
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(ellipsis(ctx, spec.name, maxText), width / 2, cursor);
    cursor += size + 8 * scale;
  }
  if (spec.grade) {
    const size = Math.round(26 * scale);
    ctx.font = `500 ${size}px "DM Sans", sans-serif`;
    ctx.fillStyle = onLight ? ink : primary;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(ellipsis(ctx, spec.grade, maxText), width / 2, cursor);
  }
  if (spec.watermark) {
    const size = Math.round(22 * scale);
    ctx.font = `600 ${size}px "DM Sans", sans-serif`;
    ctx.fillStyle = onLight ? "rgba(4,36,33,0.55)" : "rgba(244,247,246,0.72)";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(ellipsis(ctx, spec.watermark, maxText), width / 2, height - 28 * scale);
  }
}

export function renderCleanCard(photo: PosterPhoto, width = 1000, height = 1400): HTMLCanvasElement | null {
  return warpedCanvas(photo, width, height);
}

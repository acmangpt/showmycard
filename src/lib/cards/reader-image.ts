import jpeg from "jpeg-js";
import pngjs from "pngjs";

type RawImage = { width: number; height: number; data: Uint8Array };

const PNG = pngjs.PNG;

const MAX_EDGE = 1024;
const MIN_EDGE = 8;
const MIN_PIXELS = 512;
const MAX_DATA_URL = 480_000;

/** A small baseline JPEG data URL for the card reader. Odd phone files are re-encoded. */
export function compressReaderImage(dataUrl: string): string {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return dataUrl;
  try {
    const raw = decodeImage(parsed.bytes);
    if (!raw) return parsed.normalized;
    const sized = fit(raw);
    return encodeJpeg(sized);
  } catch (error) {
    console.error("[card-read] could not recompress photo", error instanceof Error ? error.message : error);
    return parsed.normalized;
  }
}

function parseDataUrl(dataUrl: string): { bytes: Buffer; normalized: string } | null {
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/.exec(dataUrl.trim());
  if (!match?.[1] || !match[2]) return null;
  const b64 = match[2].replace(/\s/g, "");
  const bytes = Buffer.from(b64, "base64");
  if (bytes.length < 8) return null;
  return { bytes, normalized: `data:${match[1].toLowerCase()};base64,${b64}` };
}

function decodeImage(bytes: Buffer): RawImage | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    return jpeg.decode(bytes, { useTArray: true, maxMemoryUsageInMB: 128 });
  }
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    const png = PNG.sync.read(bytes);
    return { width: png.width, height: png.height, data: png.data };
  }
  return null;
}

function fit(raw: RawImage): RawImage {
  if (raw.width < 1 || raw.height < 1) throw new Error("empty image");
  const pixels = raw.width * raw.height;
  if (raw.data.length < pixels * 4) throw new Error("short image buffer");
  let scale = 1;
  const edge = Math.max(raw.width, raw.height);
  if (edge > MAX_EDGE) scale = MAX_EDGE / edge;
  let width = Math.max(1, Math.round(raw.width * scale));
  let height = Math.max(1, Math.round(raw.height * scale));
  if (width < MIN_EDGE || height < MIN_EDGE || width * height < MIN_PIXELS) {
    const bump = Math.max(MIN_EDGE / width, MIN_EDGE / height, Math.sqrt(MIN_PIXELS / (width * height)));
    width = Math.max(MIN_EDGE, Math.round(width * bump));
    height = Math.max(MIN_EDGE, Math.round(height * bump));
  }
  if (width === raw.width && height === raw.height) return raw;
  return { width, height, data: resample(raw, width, height) };
}

function resample(raw: RawImage, width: number, height: number): Uint8Array {
  const dst = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const sy = Math.min(raw.height - 1, ((y + 0.5) * raw.height) / height - 0.5);
    const y0 = Math.max(0, Math.floor(sy));
    const y1 = Math.min(raw.height - 1, y0 + 1);
    const ty = sy - y0;
    for (let x = 0; x < width; x++) {
      const sx = Math.min(raw.width - 1, ((x + 0.5) * raw.width) / width - 0.5);
      const x0 = Math.max(0, Math.floor(sx));
      const x1 = Math.min(raw.width - 1, x0 + 1);
      const tx = sx - x0;
      const di = (y * width + x) * 4;
      for (let channel = 0; channel < 4; channel++) {
        const p00 = raw.data[(y0 * raw.width + x0) * 4 + channel] ?? 0;
        const p10 = raw.data[(y0 * raw.width + x1) * 4 + channel] ?? 0;
        const p01 = raw.data[(y1 * raw.width + x0) * 4 + channel] ?? 0;
        const p11 = raw.data[(y1 * raw.width + x1) * 4 + channel] ?? 0;
        const top = p00 * (1 - tx) + p10 * tx;
        const bottom = p01 * (1 - tx) + p11 * tx;
        dst[di + channel] = Math.round(top * (1 - ty) + bottom * ty);
      }
    }
  }
  return dst;
}

function encodeJpeg(image: RawImage): string {
  let quality = 70;
  let encoded = jpeg.encode(image, quality);
  let b64 = Buffer.from(encoded.data).toString("base64");
  if (b64.length > MAX_DATA_URL) {
    quality = 50;
    encoded = jpeg.encode(image, quality);
    b64 = Buffer.from(encoded.data).toString("base64");
  }
  return `data:image/jpeg;base64,${b64}`;
}

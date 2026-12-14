export type Point = { x: number; y: number };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function adjustChannel(value: number, brightness: number, contrast: number): number {
  const factor = (100 + contrast) / 100;
  const out = (value - 128) * factor + 128 + brightness * 1.6;
  return clamp(Math.round(out), 0, 255);
}

/** Maps destination pixels onto source pixels. `h[8]` is implicitly 1. */
export function homography(from: Point[], to: Point[]): number[] | null {
  if (from.length !== 4 || to.length !== 4) return null;
  const matrix: number[][] = [];
  const rhs: number[] = [];
  for (let i = 0; i < 4; i += 1) {
    const x = from[i].x;
    const y = from[i].y;
    const u = to[i].x;
    const v = to[i].y;
    matrix.push([x, y, 1, 0, 0, 0, -x * u, -y * u]);
    rhs.push(u);
    matrix.push([0, 0, 0, x, y, 1, -x * v, -y * v]);
    rhs.push(v);
  }
  const solved = solve(matrix, rhs);
  return solved;
}

export function applyHomography(h: number[], x: number, y: number): Point {
  const denom = h[6] * x + h[7] * y + 1;
  if (Math.abs(denom) < 1e-8) return { x: 0, y: 0 };
  return {
    x: (h[0] * x + h[1] * y + h[2]) / denom,
    y: (h[3] * x + h[4] * y + h[5]) / denom,
  };
}

function solve(rows: number[][], rhs: number[]): number[] | null {
  const n = rhs.length;
  const m = rows.map((row, index) => [...row, rhs[index]]);
  for (let col = 0; col < n; col += 1) {
    let pivot = col;
    for (let row = col + 1; row < n; row += 1) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
    }
    if (Math.abs(m[pivot][col]) < 1e-10) return null;
    const swap = m[col];
    m[col] = m[pivot];
    m[pivot] = swap;
    const div = m[col][col];
    for (let j = col; j <= n; j += 1) m[col][j] /= div;
    for (let row = 0; row < n; row += 1) {
      if (row === col) continue;
      const factor = m[row][col];
      if (factor === 0) continue;
      for (let j = col; j <= n; j += 1) m[row][j] -= factor * m[col][j];
    }
  }
  return m.map((row) => row[n]);
}

export function polygonArea(points: Point[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const next = points[(i + 1) % points.length];
    sum += points[i].x * next.y - next.x * points[i].y;
  }
  return Math.abs(sum) / 2;
}

function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

export function convexHull(points: Point[]): Point[] {
  if (points.length < 3) return [...points];
  const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const lower: Point[] = [];
  for (const point of sorted) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
    lower.push(point);
  }
  const upper: Point[] = [];
  for (let index = sorted.length - 1; index >= 0; index -= 1) {
    const point = sorted[index];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0) upper.pop();
    upper.push(point);
  }
  lower.pop();
  upper.pop();
  return lower.concat(upper);
}

/** Order a quadrilateral as top-left, top-right, bottom-right, bottom-left. */
export function orderQuad(points: Point[]): Point[] | null {
  if (points.length < 4) return null;
  const tl = points.reduce((best, point) => (point.x + point.y < best.x + best.y ? point : best));
  const br = points.reduce((best, point) => (point.x + point.y > best.x + best.y ? point : best));
  const tr = points.reduce((best, point) => (point.x - point.y > best.x - best.y ? point : best));
  const bl = points.reduce((best, point) => (point.x - point.y < best.x - best.y ? point : best));
  const quad = [tl, tr, br, bl];
  const unique = new Set(quad.map((point) => `${point.x},${point.y}`));
  if (unique.size < 4) return null;
  if (polygonArea(quad) < 1) return null;
  return quad;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function colorDistance(data: Uint8ClampedArray, index: number, bg: [number, number, number]): number {
  const dr = data[index] - bg[0];
  const dg = data[index + 1] - bg[1];
  const db = data[index + 2] - bg[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function largestComponent(mask: Uint8Array, width: number, height: number): { mask: Uint8Array; area: number } | null {
  const seen = new Uint8Array(mask.length);
  let bestArea = 0;
  let bestId = 0;
  const labels = new Uint32Array(mask.length);
  let nextId = 0;
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    nextId += 1;
    let area = 0;
    stack.push(start);
    seen[start] = 1;
    while (stack.length > 0) {
      const index = stack.pop() as number;
      labels[index] = nextId;
      area += 1;
      const x = index % width;
      const y = (index - x) / width;
      const neighbors = [index - 1, index + 1, index - width, index + width];
      if (x === 0) neighbors[0] = -1;
      if (x === width - 1) neighbors[1] = -1;
      if (y === 0) neighbors[2] = -1;
      if (y === height - 1) neighbors[3] = -1;
      for (const next of neighbors) {
        if (next < 0 || seen[next] || !mask[next]) continue;
        seen[next] = 1;
        stack.push(next);
      }
    }
    if (area > bestArea) {
      bestArea = area;
      bestId = nextId;
    }
  }
  if (bestArea < 16) return null;
  const out = new Uint8Array(mask.length);
  for (let index = 0; index < labels.length; index += 1) {
    if (labels[index] === bestId) out[index] = 1;
  }
  return { mask: out, area: bestArea };
}

function quadFromMask(mask: Uint8Array, width: number, height: number): Point[] | null {
  const points: Point[] = [];
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (!mask[index]) continue;
      const edge =
        x === 0 ||
        y === 0 ||
        x === width - 1 ||
        y === height - 1 ||
        !mask[index - 1] ||
        !mask[index + 1] ||
        !mask[index - width] ||
        !mask[index + width];
      if (edge) points.push({ x, y });
    }
  }
  if (points.length < 4) return null;
  const hull = convexHull(points);
  return orderQuad(hull.length >= 4 ? hull : points);
}

function validQuad(quad: Point[], width: number, height: number, componentArea: number): boolean {
  const area = polygonArea(quad);
  const frame = width * height;
  if (area < frame * 0.08 || area > frame * 0.94) return false;
  const minEdge = Math.min(width, height) * 0.12;
  for (let i = 0; i < 4; i += 1) {
    const next = quad[(i + 1) % 4];
    const dx = next.x - quad[i].x;
    const dy = next.y - quad[i].y;
    if (Math.hypot(dx, dy) < minEdge) return false;
  }
  const fill = componentArea / area;
  if (fill < 0.45 || fill > 1.35) return false;
  const top = Math.hypot(quad[1].x - quad[0].x, quad[1].y - quad[0].y);
  const bottom = Math.hypot(quad[2].x - quad[3].x, quad[2].y - quad[3].y);
  const left = Math.hypot(quad[3].x - quad[0].x, quad[3].y - quad[0].y);
  const right = Math.hypot(quad[2].x - quad[1].x, quad[2].y - quad[1].y);
  const ratio = ((top + bottom) / 2) / ((left + right) / 2);
  return ratio > 0.35 && ratio < 2.8;
}

/**
 * Find a card-shaped quadrilateral in a photo.
 * Returns pixel corners as top-left, top-right, bottom-right, bottom-left, or null.
 */
export function detectCardCorners(data: Uint8ClampedArray, width: number, height: number): Point[] | null {
  if (width < 24 || height < 24 || data.length < width * height * 4) return null;
  const maxEdge = 280;
  const scale = Math.min(1, maxEdge / Math.max(width, height));
  const sw = Math.max(24, Math.round(width * scale));
  const sh = Math.max(24, Math.round(height * scale));
  const small = new Uint8ClampedArray(sw * sh * 4);
  for (let y = 0; y < sh; y += 1) {
    const sy = Math.min(height - 1, Math.floor((y + 0.5) * (height / sh)));
    for (let x = 0; x < sw; x += 1) {
      const sx = Math.min(width - 1, Math.floor((x + 0.5) * (width / sw)));
      const from = (sy * width + sx) * 4;
      const to = (y * sw + x) * 4;
      small[to] = data[from];
      small[to + 1] = data[from + 1];
      small[to + 2] = data[from + 2];
      small[to + 3] = 255;
    }
  }

  const reds: number[] = [];
  const greens: number[] = [];
  const blues: number[] = [];
  const step = Math.max(1, Math.floor(Math.min(sw, sh) / 40));
  const ring = Math.max(2, Math.round(Math.min(sw, sh) * 0.04));
  for (let y = 0; y < sh; y += step) {
    for (let x = 0; x < sw; x += step) {
      if (x > ring && y > ring && x < sw - ring && y < sh - ring) continue;
      const index = (y * sw + x) * 4;
      reds.push(small[index]);
      greens.push(small[index + 1]);
      blues.push(small[index + 2]);
    }
  }
  const bg: [number, number, number] = [median(reds), median(greens), median(blues)];
  const distance = new Float32Array(sw * sh);
  for (let index = 0; index < sw * sh; index += 1) {
    distance[index] = colorDistance(small, index * 4, bg);
  }

  let best: { quad: Point[]; score: number } | null = null;
  for (const threshold of [18, 28, 40, 56, 76]) {
    const binary = new Uint8Array(sw * sh);
    for (let index = 0; index < distance.length; index += 1) binary[index] = distance[index] >= threshold ? 1 : 0;
    const component = largestComponent(binary, sw, sh);
    if (!component) continue;
    const quad = quadFromMask(component.mask, sw, sh);
    if (!quad || !validQuad(quad, sw, sh, component.area)) continue;
    const area = polygonArea(quad);
    const fill = component.area / area;
    const score = (1 - Math.min(1, Math.abs(fill - 0.9))) * Math.min(area / (sw * sh), 0.7);
    if (!best || score > best.score) best = { quad, score };
  }
  if (!best) return null;
  const sx = width / sw;
  const sy = height / sh;
  return best.quad.map((point) => ({ x: point.x * sx, y: point.y * sy }));
}

export function warpPixels(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  corners: Point[],
  outWidth: number,
  outHeight: number,
  brightness = 0,
  contrast = 0,
): Uint8ClampedArray | null {
  if (outWidth < 2 || outHeight < 2 || corners.length !== 4) return null;
  const map = homography(
    [
      { x: 0, y: 0 },
      { x: outWidth - 1, y: 0 },
      { x: outWidth - 1, y: outHeight - 1 },
      { x: 0, y: outHeight - 1 },
    ],
    corners,
  );
  if (!map) return null;
  const out = new Uint8ClampedArray(outWidth * outHeight * 4);
  const adjust = brightness !== 0 || contrast !== 0;
  for (let y = 0; y < outHeight; y += 1) {
    for (let x = 0; x < outWidth; x += 1) {
      const sample = applyHomography(map, x, y);
      const color = bilinear(source, width, height, sample.x, sample.y);
      const at = (y * outWidth + x) * 4;
      out[at] = adjust ? adjustChannel(color[0], brightness, contrast) : color[0];
      out[at + 1] = adjust ? adjustChannel(color[1], brightness, contrast) : color[1];
      out[at + 2] = adjust ? adjustChannel(color[2], brightness, contrast) : color[2];
      out[at + 3] = color[3];
    }
  }
  return out;
}

function bilinear(data: Uint8ClampedArray, width: number, height: number, x: number, y: number): [number, number, number, number] {
  if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return [0, 0, 0, 0];
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, width - 1);
  const y1 = Math.min(y0 + 1, height - 1);
  const tx = x - x0;
  const ty = y - y0;
  const i00 = (y0 * width + x0) * 4;
  const i10 = (y0 * width + x1) * 4;
  const i01 = (y1 * width + x0) * 4;
  const i11 = (y1 * width + x1) * 4;
  const mix = (channel: number) => {
    const top = data[i00 + channel] * (1 - tx) + data[i10 + channel] * tx;
    const bottom = data[i01 + channel] * (1 - tx) + data[i11 + channel] * tx;
    return Math.round(top * (1 - ty) + bottom * ty);
  };
  return [mix(0), mix(1), mix(2), mix(3)];
}

export function defaultCorners(): [Point, Point, Point, Point] {
  return [
    { x: 0.08, y: 0.08 },
    { x: 0.92, y: 0.08 },
    { x: 0.92, y: 0.92 },
    { x: 0.08, y: 0.92 },
  ];
}

export function fullFrameCorners(): [Point, Point, Point, Point] {
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
}

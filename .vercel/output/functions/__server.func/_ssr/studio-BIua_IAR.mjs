import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime, c as Dialog, d as DialogDescription, f as DialogOverlay, m as DialogTitle, p as DialogPortal, u as DialogContent } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { a as Search, b as Download, o as RotateCw, s as RotateCcw, x as Crop } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { B as sortCards, C as AppShell, D as cardGoneLabel, M as formatSgd, S as cn, b as Button, g as ensurePhotoBlob, l as useCards, r as Route$4, u as useLoadInventory, w as PageHeader } from "./router-CGGLnscc.mjs";
import { t as CardThumb } from "./card-thumb-DWuWHGqf.mjs";
import { t as compressCardPhoto } from "./image-A4tG4bhC.mjs";
import { t as Input } from "./input-D_0yBhvH.mjs";
import { n as ImageExportSheet, r as downloadBlob } from "./download-Bh4bhyfc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/studio-BIua_IAR.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function clamp(value, min, max) {
	return Math.min(max, Math.max(min, value));
}
function adjustChannel(value, brightness, contrast) {
	const factor = (100 + contrast) / 100;
	const out = (value - 128) * factor + 128 + brightness * 1.6;
	return clamp(Math.round(out), 0, 255);
}
/** Maps destination pixels onto source pixels. `h[8]` is implicitly 1. */
function homography(from, to) {
	if (from.length !== 4 || to.length !== 4) return null;
	const matrix = [];
	const rhs = [];
	for (let i = 0; i < 4; i += 1) {
		const x = from[i].x;
		const y = from[i].y;
		const u = to[i].x;
		const v = to[i].y;
		matrix.push([
			x,
			y,
			1,
			0,
			0,
			0,
			-x * u,
			-y * u
		]);
		rhs.push(u);
		matrix.push([
			0,
			0,
			0,
			x,
			y,
			1,
			-x * v,
			-y * v
		]);
		rhs.push(v);
	}
	return solve(matrix, rhs);
}
function applyHomography(h, x, y) {
	const denom = h[6] * x + h[7] * y + 1;
	if (Math.abs(denom) < 1e-8) return {
		x: 0,
		y: 0
	};
	return {
		x: (h[0] * x + h[1] * y + h[2]) / denom,
		y: (h[3] * x + h[4] * y + h[5]) / denom
	};
}
function solve(rows, rhs) {
	const n = rhs.length;
	const m = rows.map((row, index) => [...row, rhs[index]]);
	for (let col = 0; col < n; col += 1) {
		let pivot = col;
		for (let row = col + 1; row < n; row += 1) if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) pivot = row;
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
function polygonArea(points) {
	let sum = 0;
	for (let i = 0; i < points.length; i += 1) {
		const next = points[(i + 1) % points.length];
		sum += points[i].x * next.y - next.x * points[i].y;
	}
	return Math.abs(sum) / 2;
}
function cross(o, a, b) {
	return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}
function convexHull(points) {
	if (points.length < 3) return [...points];
	const sorted = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
	const lower = [];
	for (const point of sorted) {
		while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0) lower.pop();
		lower.push(point);
	}
	const upper = [];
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
function orderQuad(points) {
	if (points.length < 4) return null;
	const tl = points.reduce((best, point) => point.x + point.y < best.x + best.y ? point : best);
	const br = points.reduce((best, point) => point.x + point.y > best.x + best.y ? point : best);
	const quad = [
		tl,
		points.reduce((best, point) => point.x - point.y > best.x - best.y ? point : best),
		br,
		points.reduce((best, point) => point.x - point.y < best.x - best.y ? point : best)
	];
	if (new Set(quad.map((point) => `${point.x},${point.y}`)).size < 4) return null;
	if (polygonArea(quad) < 1) return null;
	return quad;
}
function median(values) {
	if (values.length === 0) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}
function colorDistance(data, index, bg) {
	const dr = data[index] - bg[0];
	const dg = data[index + 1] - bg[1];
	const db = data[index + 2] - bg[2];
	return Math.sqrt(dr * dr + dg * dg + db * db);
}
function largestComponent(mask, width, height) {
	const seen = new Uint8Array(mask.length);
	let bestArea = 0;
	let bestId = 0;
	const labels = new Uint32Array(mask.length);
	let nextId = 0;
	const stack = [];
	for (let start = 0; start < mask.length; start += 1) {
		if (!mask[start] || seen[start]) continue;
		nextId += 1;
		let area = 0;
		stack.push(start);
		seen[start] = 1;
		while (stack.length > 0) {
			const index = stack.pop();
			labels[index] = nextId;
			area += 1;
			const x = index % width;
			const y = (index - x) / width;
			const neighbors = [
				index - 1,
				index + 1,
				index - width,
				index + width
			];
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
	for (let index = 0; index < labels.length; index += 1) if (labels[index] === bestId) out[index] = 1;
	return {
		mask: out,
		area: bestArea
	};
}
function quadFromMask(mask, width, height) {
	const points = [];
	for (let y = 0; y < height; y += 1) for (let x = 0; x < width; x += 1) {
		const index = y * width + x;
		if (!mask[index]) continue;
		if (x === 0 || y === 0 || x === width - 1 || y === height - 1 || !mask[index - 1] || !mask[index + 1] || !mask[index - width] || !mask[index + width]) points.push({
			x,
			y
		});
	}
	if (points.length < 4) return null;
	const hull = convexHull(points);
	return orderQuad(hull.length >= 4 ? hull : points);
}
function validQuad(quad, width, height, componentArea) {
	const area = polygonArea(quad);
	const frame = width * height;
	if (area < frame * .08 || area > frame * .94) return false;
	const minEdge = Math.min(width, height) * .12;
	for (let i = 0; i < 4; i += 1) {
		const next = quad[(i + 1) % 4];
		const dx = next.x - quad[i].x;
		const dy = next.y - quad[i].y;
		if (Math.hypot(dx, dy) < minEdge) return false;
	}
	const fill = componentArea / area;
	if (fill < .45 || fill > 1.35) return false;
	const top = Math.hypot(quad[1].x - quad[0].x, quad[1].y - quad[0].y);
	const bottom = Math.hypot(quad[2].x - quad[3].x, quad[2].y - quad[3].y);
	const left = Math.hypot(quad[3].x - quad[0].x, quad[3].y - quad[0].y);
	const right = Math.hypot(quad[2].x - quad[1].x, quad[2].y - quad[1].y);
	const ratio = (top + bottom) / 2 / ((left + right) / 2);
	return ratio > .35 && ratio < 2.8;
}
/**
* Find a card-shaped quadrilateral in a photo.
* Returns pixel corners as top-left, top-right, bottom-right, bottom-left, or null.
*/
function detectCardCorners(data, width, height) {
	if (width < 24 || height < 24 || data.length < width * height * 4) return null;
	const scale = Math.min(1, 280 / Math.max(width, height));
	const sw = Math.max(24, Math.round(width * scale));
	const sh = Math.max(24, Math.round(height * scale));
	const small = new Uint8ClampedArray(sw * sh * 4);
	for (let y = 0; y < sh; y += 1) {
		const sy = Math.min(height - 1, Math.floor((y + .5) * (height / sh)));
		for (let x = 0; x < sw; x += 1) {
			const sx = Math.min(width - 1, Math.floor((x + .5) * (width / sw)));
			const from = (sy * width + sx) * 4;
			const to = (y * sw + x) * 4;
			small[to] = data[from];
			small[to + 1] = data[from + 1];
			small[to + 2] = data[from + 2];
			small[to + 3] = 255;
		}
	}
	const reds = [];
	const greens = [];
	const blues = [];
	const step = Math.max(1, Math.floor(Math.min(sw, sh) / 40));
	const ring = Math.max(2, Math.round(Math.min(sw, sh) * .04));
	for (let y = 0; y < sh; y += step) for (let x = 0; x < sw; x += step) {
		if (x > ring && y > ring && x < sw - ring && y < sh - ring) continue;
		const index = (y * sw + x) * 4;
		reds.push(small[index]);
		greens.push(small[index + 1]);
		blues.push(small[index + 2]);
	}
	const bg = [
		median(reds),
		median(greens),
		median(blues)
	];
	const distance = new Float32Array(sw * sh);
	for (let index = 0; index < sw * sh; index += 1) distance[index] = colorDistance(small, index * 4, bg);
	let best = null;
	for (const threshold of [
		18,
		28,
		40,
		56,
		76
	]) {
		const binary = new Uint8Array(sw * sh);
		for (let index = 0; index < distance.length; index += 1) binary[index] = distance[index] >= threshold ? 1 : 0;
		const component = largestComponent(binary, sw, sh);
		if (!component) continue;
		const quad = quadFromMask(component.mask, sw, sh);
		if (!quad || !validQuad(quad, sw, sh, component.area)) continue;
		const area = polygonArea(quad);
		const fill = component.area / area;
		const score = (1 - Math.min(1, Math.abs(fill - .9))) * Math.min(area / (sw * sh), .7);
		if (!best || score > best.score) best = {
			quad,
			score
		};
	}
	if (!best) return null;
	const sx = width / sw;
	const sy = height / sh;
	return best.quad.map((point) => ({
		x: point.x * sx,
		y: point.y * sy
	}));
}
function warpPixels(source, width, height, corners, outWidth, outHeight, brightness = 0, contrast = 0) {
	if (outWidth < 2 || outHeight < 2 || corners.length !== 4) return null;
	const map = homography([
		{
			x: 0,
			y: 0
		},
		{
			x: outWidth - 1,
			y: 0
		},
		{
			x: outWidth - 1,
			y: outHeight - 1
		},
		{
			x: 0,
			y: outHeight - 1
		}
	], corners);
	if (!map) return null;
	const out = new Uint8ClampedArray(outWidth * outHeight * 4);
	const adjust = brightness !== 0 || contrast !== 0;
	for (let y = 0; y < outHeight; y += 1) for (let x = 0; x < outWidth; x += 1) {
		const sample = applyHomography(map, x, y);
		const color = bilinear(source, width, height, sample.x, sample.y);
		const at = (y * outWidth + x) * 4;
		out[at] = adjust ? adjustChannel(color[0], brightness, contrast) : color[0];
		out[at + 1] = adjust ? adjustChannel(color[1], brightness, contrast) : color[1];
		out[at + 2] = adjust ? adjustChannel(color[2], brightness, contrast) : color[2];
		out[at + 3] = color[3];
	}
	return out;
}
function bilinear(data, width, height, x, y) {
	if (x < 0 || y < 0 || x > width - 1 || y > height - 1) return [
		0,
		0,
		0,
		0
	];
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
	const mix = (channel) => {
		const top = data[i00 + channel] * (1 - tx) + data[i10 + channel] * tx;
		const bottom = data[i01 + channel] * (1 - tx) + data[i11 + channel] * tx;
		return Math.round(top * (1 - ty) + bottom * ty);
	};
	return [
		mix(0),
		mix(1),
		mix(2),
		mix(3)
	];
}
function defaultCorners() {
	return [
		{
			x: .08,
			y: .08
		},
		{
			x: .92,
			y: .08
		},
		{
			x: .92,
			y: .92
		},
		{
			x: .08,
			y: .92
		}
	];
}
function fullFrameCorners() {
	return [
		{
			x: 0,
			y: 0
		},
		{
			x: 1,
			y: 0
		},
		{
			x: 1,
			y: 1
		},
		{
			x: 0,
			y: 1
		}
	];
}
var CARD_RATIO = 5 / 7;
function posterPixels(size) {
	if (size === "portrait") return {
		width: 1080,
		height: 1350
	};
	if (size === "story") return {
		width: 1080,
		height: 1920
	};
	return {
		width: 1080,
		height: 1080
	};
}
function placeCards(size, count, reserveBottom) {
	const { width, height } = posterPixels(size);
	const pad = size === "story" ? 84 : 72;
	const gap = 40;
	const bottom = reserveBottom ? size === "story" ? 280 : 200 : pad;
	const availableW = width - pad * 2 - (count === 2 ? gap : 0);
	const availableH = height - pad - bottom;
	let cardW = availableW / count;
	let cardH = cardW / CARD_RATIO;
	if (cardH > availableH) {
		cardH = availableH;
		cardW = cardH * CARD_RATIO;
	}
	const x0 = (width - (cardW * count + (count === 2 ? gap : 0))) / 2;
	const y0 = pad + Math.max(0, (availableH - cardH) / 2);
	return Array.from({ length: count }, (_, index) => ({
		x: x0 + index * (cardW + gap),
		y: y0,
		w: cardW,
		h: cardH
	}));
}
function token(name, fallback) {
	if (typeof document === "undefined") return fallback;
	return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}
function roundRect(ctx, x, y, w, h, radius) {
	const r = Math.min(radius, w / 2, h / 2);
	ctx.beginPath();
	ctx.moveTo(x + r, y);
	ctx.arcTo(x + w, y, x + w, y + h, r);
	ctx.arcTo(x + w, y + h, x, y + h, r);
	ctx.arcTo(x, y + h, x, y, r);
	ctx.arcTo(x, y, x + w, y, r);
	ctx.closePath();
}
function fitSize(ctx, text, maxWidth, size, min) {
	let next = size;
	ctx.font = `600 ${next}px "DM Sans", sans-serif`;
	while (next > min && ctx.measureText(text).width > maxWidth) {
		next -= 2;
		ctx.font = `600 ${next}px "DM Sans", sans-serif`;
	}
	return next;
}
function ellipsis(ctx, text, maxWidth) {
	if (ctx.measureText(text).width <= maxWidth) return text;
	let next = text;
	while (next.length > 1 && ctx.measureText(`${next}…`).width > maxWidth) next = next.slice(0, -1);
	return `${next}…`;
}
function paintBackground(ctx, width, height, background) {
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
		gradient.addColorStop(.42, "#14685c");
		gradient.addColorStop(1, ink);
		ctx.fillStyle = gradient;
		ctx.fillRect(0, 0, width, height);
		return;
	}
	ctx.fillStyle = bg;
	ctx.fillRect(0, 0, width, height);
}
function warpedCanvas(photo, width, height) {
	const corners = photo.corners.map((point) => ({
		x: point.x * photo.width,
		y: point.y * photo.height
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
function drawCard(ctx, photo, frame, scale, onLight) {
	const card = warpedCanvas(photo, Math.max(2, Math.round(frame.w)), Math.max(2, Math.round(frame.h)));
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
async function drawPoster(canvas, spec) {
	const full = posterPixels(spec.size);
	const scale = spec.scale;
	const width = Math.max(2, Math.round(full.width * scale));
	const height = Math.max(2, Math.round(full.height * scale));
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Could not draw the image.");
	if (document.fonts?.load) await Promise.all([document.fonts.load(`600 ${Math.round(42 * scale)}px "DM Sans"`), document.fonts.load(`600 ${Math.round(48 * scale)}px "IBM Plex Mono"`)]);
	const onLight = spec.background === "white";
	const fg = onLight ? token("--color-primary-fg", "#042421") : token("--color-fg", "#f4f7f6");
	const primary = token("--color-primary", "#2dd4bf");
	const ink = token("--color-primary-fg", "#042421");
	paintBackground(ctx, width, height, spec.background);
	const count = spec.layout === "pair" && spec.back ? 2 : 1;
	const reserve = Boolean(spec.name || spec.grade || spec.watermark);
	const frames = placeCards(spec.size, count, reserve).map((frame) => ({
		x: frame.x * scale,
		y: frame.y * scale,
		w: frame.w * scale,
		h: frame.h * scale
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
		ctx.font = `500 ${Math.round(26 * scale)}px "DM Sans", sans-serif`;
		ctx.fillStyle = onLight ? ink : primary;
		ctx.textAlign = "center";
		ctx.textBaseline = "top";
		ctx.fillText(ellipsis(ctx, spec.grade, maxText), width / 2, cursor);
	}
	if (spec.watermark) {
		ctx.font = `600 ${Math.round(22 * scale)}px "DM Sans", sans-serif`;
		ctx.fillStyle = onLight ? "rgba(4,36,33,0.55)" : "rgba(244,247,246,0.72)";
		ctx.textAlign = "center";
		ctx.textBaseline = "bottom";
		ctx.fillText(ellipsis(ctx, spec.watermark, maxText), width / 2, height - 28 * scale);
	}
}
function renderCleanCard(photo, width = 1e3, height = 1400) {
	return warpedCanvas(photo, width, height);
}
var MARK_KEY = "showmycard-watermark";
var DEFAULT_MARK = "@acmanssportscard";
var SIZES = [
	{
		id: "square",
		label: "Square"
	},
	{
		id: "portrait",
		label: "Portrait"
	},
	{
		id: "story",
		label: "Story"
	}
];
var BACKGROUNDS = [
	{
		id: "dark",
		label: "Dark"
	},
	{
		id: "white",
		label: "White"
	},
	{
		id: "teal",
		label: "Teal"
	}
];
var CORNER_LABELS = [
	"Top left",
	"Top right",
	"Bottom right",
	"Bottom left"
];
function StudioScreen({ initialCardId = null }) {
	useLoadInventory();
	const cards = useCards((state) => state.cards);
	const status = useCards((state) => state.status);
	const save = useCards((state) => state.save);
	const fileRef = (0, import_react.useRef)(null);
	const intentRef = (0, import_react.useRef)("front");
	const previewRef = (0, import_react.useRef)(null);
	const renderGen = (0, import_react.useRef)(0);
	const closedBitmaps = (0, import_react.useRef)(/* @__PURE__ */ new WeakSet());
	const liveBitmaps = (0, import_react.useRef)([]);
	const [front, setFront] = (0, import_react.useState)(null);
	const [back, setBack] = (0, import_react.useState)(null);
	const [cardId, setCardId] = (0, import_react.useState)(null);
	const [size, setSize] = (0, import_react.useState)("square");
	const [background, setBackground] = (0, import_react.useState)("dark");
	const [layout, setLayout] = (0, import_react.useState)("single");
	const [showPrice, setShowPrice] = (0, import_react.useState)(true);
	const [showCaption, setShowCaption] = (0, import_react.useState)(true);
	const [showMark, setShowMark] = (0, import_react.useState)(true);
	const [watermark, setWatermark] = (0, import_react.useState)(DEFAULT_MARK);
	const [priceText, setPriceText] = (0, import_react.useState)("");
	const [nameText, setNameText] = (0, import_react.useState)("");
	const [gradeText, setGradeText] = (0, import_react.useState)("");
	const [activeSide, setActiveSide] = (0, import_react.useState)("front");
	const [cropOpen, setCropOpen] = (0, import_react.useState)(false);
	const [picker, setPicker] = (0, import_react.useState)(null);
	const [note, setNote] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(null);
	const [imageOpen, setImageOpen] = (0, import_react.useState)(false);
	const [imageUrl, setImageUrl] = (0, import_react.useState)("");
	const [imageBlob, setImageBlob] = (0, import_react.useState)(null);
	const card = cards.find((item) => item.id === cardId) ?? null;
	const active = activeSide === "back" && back ? back : front;
	(0, import_react.useEffect)(() => {
		try {
			const stored = localStorage.getItem(MARK_KEY);
			if (stored) setWatermark(stored);
		} catch {}
	}, []);
	(0, import_react.useEffect)(() => {
		if (!previewRef.current || !front) return;
		const gen = ++renderGen.current;
		const spec = posterSpec({
			front,
			back: layout === "pair" ? back : null,
			size,
			background,
			layout,
			price: showPrice && priceText.trim() ? priceText.trim() : null,
			name: showCaption && nameText.trim() ? nameText.trim() : null,
			grade: showCaption && gradeText.trim() ? gradeText.trim() : null,
			watermark: showMark && watermark.trim() ? watermark.trim() : null,
			scale: size === "story" ? .28 : .34
		});
		let cancelled = false;
		(async () => {
			const scratch = document.createElement("canvas");
			try {
				await drawPoster(scratch, spec);
			} catch (error) {
				if (cancelled || gen !== renderGen.current) return;
				toast.error(error instanceof Error ? error.message : "Could not draw the preview.");
				return;
			}
			if (cancelled || gen !== renderGen.current) return;
			const target = previewRef.current;
			if (!target) return;
			target.width = scratch.width;
			target.height = scratch.height;
			target.getContext("2d")?.drawImage(scratch, 0, 0);
		})();
		return () => {
			cancelled = true;
		};
	}, [
		front,
		back,
		size,
		background,
		layout,
		showPrice,
		showCaption,
		showMark,
		priceText,
		nameText,
		gradeText,
		watermark
	]);
	(0, import_react.useEffect)(() => {
		return () => {
			for (const bitmap of liveBitmaps.current) {
				if (closedBitmaps.current.has(bitmap)) continue;
				closedBitmaps.current.add(bitmap);
				try {
					bitmap.close();
				} catch {}
			}
			liveBitmaps.current = [];
		};
	}, []);
	function retire(bitmap) {
		if (!bitmap || closedBitmaps.current.has(bitmap)) return;
		closedBitmaps.current.add(bitmap);
		liveBitmaps.current = liveBitmaps.current.filter((item) => item !== bitmap);
		try {
			bitmap.close();
		} catch {}
	}
	function track(bitmap) {
		if (closedBitmaps.current.has(bitmap)) return;
		if (!liveBitmaps.current.includes(bitmap)) liveBitmaps.current.push(bitmap);
	}
	function remember(edit, side) {
		track(edit.bitmap);
		if (side === "front") {
			setFront((current) => {
				if (current && current.bitmap !== edit.bitmap) retire(current.bitmap);
				return edit;
			});
			setActiveSide("front");
			return;
		}
		setBack((current) => {
			if (current && current.bitmap !== edit.bitmap) retire(current.bitmap);
			return edit;
		});
		setLayout("pair");
		setActiveSide("back");
	}
	function applyCard(next) {
		setCardId(next.id);
		setNameText(next.name);
		setGradeText(next.grade === "Raw" ? "Not graded" : next.grade);
		setPriceText(next.ask > 0 ? formatSgd(next.ask) : "");
	}
	const openedCard = (0, import_react.useRef)(null);
	async function onPickCard(next, intent) {
		setPicker(null);
		if (intent === "link") {
			applyCard(next);
			if (front) onSave(next);
			return;
		}
		if (intent === "front") applyCard(next);
		if (!next.photoId) {
			toast.error(`${next.code} has no photo yet.`);
			return;
		}
		try {
			const blob = await ensurePhotoBlob(next.photoId);
			if (!blob) throw new Error("That photo is missing on this device.");
			const edit = await editFromBlob(blob);
			remember(edit, intent);
			setNote(edit.detected ? "Edges found. Crop if a corner is off." : "Drag the corners around the card.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not open that photo.");
		}
	}
	(0, import_react.useEffect)(() => {
		if (!initialCardId || status !== "ready" || openedCard.current === initialCardId) return;
		const next = cards.find((item) => item.id === initialCardId);
		if (!next) return;
		openedCard.current = initialCardId;
		onPickCard(next, "front");
	}, [
		cards,
		initialCardId,
		status
	]);
	function openFile(intent) {
		intentRef.current = intent;
		fileRef.current?.click();
	}
	async function onFile(file) {
		const intent = intentRef.current;
		if (!file || intent === "link") return;
		try {
			const edit = await editFromBlob(file);
			remember(edit, intent);
			setNote(edit.detected ? "Edges found. Crop if a corner is off." : "Drag the corners around the card.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not open that photo.");
		}
	}
	function patchActive(partial) {
		const apply = (current) => current ? {
			...current,
			...partial
		} : current;
		if (activeSide === "back" && back) setBack(apply);
		else setFront(apply);
	}
	async function rotateActive(direction) {
		if (!active) return;
		try {
			const bitmap = await rotateBitmap(active.bitmap, direction);
			const pixels = pixelsOf(bitmap);
			const found = detectCardCorners(pixels, bitmap.width, bitmap.height);
			const corners = found ? toNorm(found, bitmap.width, bitmap.height) : defaultCorners();
			const next = {
				...active,
				bitmap,
				pixels,
				width: bitmap.width,
				height: bitmap.height,
				corners,
				detected: Boolean(found)
			};
			retire(active.bitmap);
			track(bitmap);
			if (activeSide === "back" && back) setBack(next);
			else setFront(next);
			setNote(found ? "Edges found after rotating." : "Drag the corners around the card.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not rotate that photo.");
		}
	}
	async function onExport() {
		if (!front || busy) return;
		setBusy("export");
		try {
			const canvas = document.createElement("canvas");
			await drawPoster(canvas, posterSpec({
				front,
				back: layout === "pair" ? back : null,
				size,
				background,
				layout,
				price: showPrice && priceText.trim() ? priceText.trim() : null,
				name: showCaption && nameText.trim() ? nameText.trim() : null,
				grade: showCaption && gradeText.trim() ? gradeText.trim() : null,
				watermark: showMark && watermark.trim() ? watermark.trim() : null,
				scale: 1
			}));
			const blob = await canvasBlob(canvas, "image/png");
			const name = `showmycard-${size}.png`;
			if (downloadBlob(name, blob) === "blocked") {
				setImageBlob(blob);
				setImageUrl((current) => {
					if (current) URL.revokeObjectURL(current);
					return URL.createObjectURL(blob);
				});
				setImageOpen(true);
				return;
			}
			toast.success("Studio image downloaded.");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not export the image.");
		} finally {
			setBusy(null);
		}
	}
	async function onSave(target = card) {
		if (!front || busy) return;
		if (!target) {
			setPicker("link");
			return;
		}
		setBusy("save");
		try {
			const clean = renderCleanCard(toPosterPhoto(front));
			if (!clean) throw new Error("Crop the card before saving it.");
			const jpeg = await canvasBlob(clean, "image/jpeg", .92);
			const photo = await compressCardPhoto(jpeg);
			await save({
				id: target.id,
				code: target.code,
				name: target.name,
				set: target.set,
				number: target.number,
				grade: target.grade,
				cost: target.cost,
				ask: target.ask,
				floor: target.floor,
				notes: target.notes,
				sold: target.sold,
				photo
			});
			toast.success(`Saved the photo on ${target.code}.`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save the photo.");
		} finally {
			setBusy(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			back: true,
			title: "Make a photo",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				"aria-label": "Export PNG",
				disabled: !front || busy !== null,
				onClick: () => void onExport(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
					className: "size-5",
					"aria-hidden": "true"
				})
			})
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: "image/*",
				className: "sr-only",
				onChange: (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					onFile(file);
				}
			}),
			!front ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-12 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xl font-semibold tracking-tight text-balance",
						children: "Make a post"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-xs text-sm leading-normal text-pretty text-muted",
						children: "Crop a card, pick a background, and export a square, portrait, or story."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "mt-6 w-full max-w-xs",
						disabled: status !== "ready",
						onClick: () => setPicker("front"),
						children: "From inventory"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						className: "mt-2 w-full max-w-xs",
						onClick: () => openFile("front"),
						children: "Camera or library"
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col gap-4 px-4 py-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
						ref: previewRef,
						"aria-label": "Studio preview",
						className: "mx-auto block h-auto max-h-96 w-auto max-w-full rounded-lg shadow-card"
					}),
					note ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-sm text-muted",
						children: note
					}) : null,
					card ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-center text-sm text-muted",
						children: ["For card ", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-primary",
							children: card.code
						})]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipRow, {
						label: "Size",
						children: SIZES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: size === item.id,
							onClick: () => setSize(item.id),
							children: item.label
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipRow, {
						label: "Background",
						children: BACKGROUNDS.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: background === item.id,
							onClick: () => setBackground(item.id),
							children: item.label
						}, item.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ChipRow, {
						label: "Layout",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: layout === "single",
							onClick: () => setLayout("single"),
							children: "Single"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: layout === "pair",
							onClick: () => {
								setLayout("pair");
								if (!back) setNote("Add a back photo to place them side by side.");
							},
							children: "Front + back"
						})]
					}),
					layout === "pair" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => openFile("back"),
							children: back ? "Replace back" : "Back photo"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: () => setPicker("back"),
							children: "Back from inventory"
						})]
					}) : null,
					back ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ChipRow, {
						label: "Adjust",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: activeSide === "front",
							onClick: () => setActiveSide("front"),
							children: "Front"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
							pressed: activeSide === "back",
							onClick: () => setActiveSide("back"),
							children: "Back"
						})]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
						label: "Brightness",
						value: active?.brightness ?? 0,
						min: -40,
						max: 40,
						onChange: (value) => patchActive({ brightness: value })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Slider, {
						label: "Contrast",
						value: active?.contrast ?? 0,
						min: -40,
						max: 40,
						onChange: (value) => patchActive({ contrast: value })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "secondary",
						onClick: () => setCropOpen(true),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Crop, {
							className: "size-4",
							"aria-hidden": "true"
						}), activeSide === "back" && back ? "Crop back" : "Crop the card"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(ChipRow, {
						label: "Show on photo",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								pressed: showPrice,
								onClick: () => setShowPrice((value) => !value),
								children: "Your price"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								pressed: showCaption,
								onClick: () => setShowCaption((value) => !value),
								children: "Caption"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Chip, {
								pressed: showMark,
								onClick: () => setShowMark((value) => !value),
								children: "Mark"
							})
						]
					}),
					showPrice ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Your price",
						value: priceText,
						onChange: setPriceText
					}) : null,
					showCaption ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Name",
							value: nameText,
							onChange: setNameText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Grade",
							value: gradeText,
							onChange: setGradeText
						})]
					}) : null,
					showMark ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
						label: "Watermark",
						value: watermark,
						onChange: (value) => {
							setWatermark(value);
							try {
								localStorage.setItem(MARK_KEY, value);
							} catch {}
						}
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: busy !== null,
						onClick: () => void onExport(),
						children: busy === "export" ? "Exporting..." : "Export PNG"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						disabled: busy !== null,
						onClick: () => void onSave(),
						children: busy === "save" ? "Saving..." : card ? `Use this photo for ${card.code}` : "Use this photo for a card"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-center text-xs text-subtle",
						children: "Saves the cropped front onto the card. Background and caption stay on the PNG."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2 pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => setPicker("front"),
							children: "Inventory"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "ghost",
							onClick: () => openFile("front"),
							children: "New photo"
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PickerSheet, {
				open: picker !== null,
				cards,
				ready: status === "ready",
				onClose: () => setPicker(null),
				onPick: (next) => {
					if (picker) onPickCard(next, picker);
				}
			}),
			active ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CropSheet, {
				open: cropOpen,
				photo: active,
				onClose: () => setCropOpen(false),
				onCorners: (corners) => patchActive({
					corners,
					detected: false
				}),
				onDetect: () => {
					const found = detectCardCorners(active.pixels, active.width, active.height);
					if (!found) {
						setNote("Couldn't find the card. Drag the corners.");
						return;
					}
					patchActive({
						corners: toNorm(found, active.width, active.height),
						detected: true
					});
					setNote("Edges found.");
				},
				onFull: () => patchActive({
					corners: fullFrameCorners(),
					detected: false
				}),
				onRotate: (direction) => void rotateActive(direction)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageExportSheet, {
				open: imageOpen,
				imageUrl,
				blob: imageBlob,
				title: "Studio image",
				description: "Download was blocked in this view. Long-press the image to save it.",
				alt: "Card post",
				onOpenChange: (open) => {
					setImageOpen(open);
					if (!open) {
						setImageUrl((current) => {
							if (current) URL.revokeObjectURL(current);
							return "";
						});
						setImageBlob(null);
					}
				}
			})
		]
	});
}
function posterSpec(input) {
	return {
		size: input.size,
		background: input.background,
		layout: input.layout,
		front: toPosterPhoto(input.front),
		back: input.back ? toPosterPhoto(input.back) : null,
		price: input.price,
		name: input.name,
		grade: input.grade,
		watermark: input.watermark,
		scale: input.scale
	};
}
function toPosterPhoto(photo) {
	return {
		pixels: photo.pixels,
		width: photo.width,
		height: photo.height,
		corners: photo.corners,
		brightness: photo.brightness,
		contrast: photo.contrast
	};
}
function ChipRow({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "mb-2 text-xs font-medium text-subtle",
		children: label
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex gap-2",
		children
	})] });
}
function Chip({ pressed, onClick, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		type: "button",
		"aria-pressed": pressed,
		onClick,
		className: cn("h-11 min-w-0 flex-1 rounded-full px-2 text-sm font-medium", pressed ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
		children
	});
}
function Field({ label, value, onChange }) {
	const id = (0, import_react.useId)();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		htmlFor: id,
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-subtle",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
			id,
			value,
			onChange: (event) => onChange(event.target.value)
		})]
	});
}
function Slider({ label, value, min, max, onChange }) {
	const id = (0, import_react.useId)();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		htmlFor: id,
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "flex items-center justify-between text-sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs text-subtle",
				children: value
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			id,
			type: "range",
			min,
			max,
			value,
			onChange: (event) => onChange(Number(event.target.value)),
			className: "mt-1 h-11 w-full accent-primary"
		})]
	});
}
function PickerSheet({ open, cards, ready, onClose, onPick }) {
	const [query, setQuery] = (0, import_react.useState)("");
	const needle = query.trim().toLowerCase();
	const visible = sortCards(cards.filter((card) => !needle || `${card.code} ${card.name}`.toLowerCase().includes(needle)), "code", "asc");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (next) => !next && onClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 pb-bar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-lg font-semibold tracking-tight",
						children: "Choose a card"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative mt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle",
							"aria-hidden": "true"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: query,
							onChange: (event) => setQuery(event.target.value),
							placeholder: "Search code or name",
							"aria-label": "Search cards",
							className: "pl-11"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 max-h-80 min-h-0 flex-1 overflow-y-auto",
						children: [
							!ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "py-6 text-sm text-muted",
								children: "Opening inventory..."
							}) : null,
							ready && visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "py-6 text-sm text-muted",
								children: "No cards match."
							}) : null,
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "divide-y divide-border",
								children: visible.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => onPick(card),
									className: "flex w-full items-center gap-3 py-3 text-left",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
										photoId: card.photoId,
										photoUrl: card.photoUrl
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block truncate font-medium",
											children: card.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "mt-1 block truncate text-sm text-muted",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-primary",
													children: card.code
												}),
												card.grade === "Raw" ? " · Not graded" : card.grade ? ` · ${card.grade}` : "",
												cardGoneLabel(card) ? ` · ${cardGoneLabel(card)}` : "",
												card.photoId ? "" : " · No photo"
											]
										})]
									})]
								}) }, card.id))
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						className: "mt-3 w-full",
						onClick: onClose,
						children: "Close"
					})
				]
			})
		})] })
	});
}
function CropSheet({ open, photo, onClose, onCorners, onDetect, onFull, onRotate }) {
	const frameRef = (0, import_react.useRef)(null);
	const sourceRef = (0, import_react.useRef)(null);
	const drag = (0, import_react.useRef)(null);
	const [box, setBox] = (0, import_react.useState)({
		x: 0,
		y: 0,
		w: 0,
		h: 0
	});
	const photoRef = (0, import_react.useRef)(photo);
	photoRef.current = photo;
	const measureFrame = (0, import_react.useCallback)((node) => {
		const current = photoRef.current;
		const rect = node.getBoundingClientRect();
		if (rect.width < 1 || rect.height < 1 || current.width < 1) return;
		const scale = Math.min(rect.width / current.width, rect.height / current.height);
		const w = current.width * scale;
		const h = current.height * scale;
		const x = (rect.width - w) / 2;
		const y = (rect.height - h) / 2;
		setBox((previous) => {
			if (Math.abs(previous.x - x) < .5 && Math.abs(previous.y - y) < .5 && Math.abs(previous.w - w) < .5 && Math.abs(previous.h - h) < .5) return previous;
			return {
				x,
				y,
				w,
				h
			};
		});
	}, []);
	const setFrame = (0, import_react.useCallback)((node) => {
		frameRef.current = node;
		if (!node) return;
		measureFrame(node);
	}, [measureFrame]);
	(0, import_react.useEffect)(() => {
		const frame = frameRef.current;
		if (!open || !frame) return;
		measureFrame(frame);
		const observer = new ResizeObserver(() => measureFrame(frame));
		observer.observe(frame);
		const retry = window.requestAnimationFrame(() => measureFrame(frame));
		return () => {
			window.cancelAnimationFrame(retry);
			observer.disconnect();
		};
	}, [
		open,
		photo.width,
		photo.height
	]);
	(0, import_react.useEffect)(() => {
		if (!open) return;
		let cancelled = false;
		const paint = () => {
			const canvas = sourceRef.current;
			if (!canvas || cancelled) return false;
			const ctx = canvas.getContext("2d");
			if (!ctx) return false;
			ctx.drawImage(photo.bitmap, 0, 0, photo.width, photo.height);
			return true;
		};
		if (!paint()) {
			const retry = window.requestAnimationFrame(() => {
				paint();
			});
			return () => {
				cancelled = true;
				window.cancelAnimationFrame(retry);
			};
		}
		return () => {
			cancelled = true;
		};
	}, [
		open,
		photo.bitmap,
		photo.width,
		photo.height
	]);
	function pointFrom(event) {
		const frame = frameRef.current;
		if (!frame || box.w < 1) return {
			x: 0,
			y: 0
		};
		const rect = frame.getBoundingClientRect();
		return {
			x: clamp((event.clientX - rect.left - box.x) / box.w, 0, 1),
			y: clamp((event.clientY - rect.top - box.y) / box.h, 0, 1)
		};
	}
	function move(event) {
		if (drag.current === null) return;
		const point = pointFrom(event);
		onCorners(photo.corners.map((corner, index) => index === drag.current ? point : corner));
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (next) => !next && onClose(),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 pb-bar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-lg font-semibold tracking-tight",
						children: "Crop"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "mt-1 text-sm text-muted",
						children: "Drag the corners around the card."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "secondary",
								className: "flex-1",
								onClick: () => onRotate(-1),
								"aria-label": "Rotate left",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, {
									className: "size-4",
									"aria-hidden": "true"
								}), "Left"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								className: "flex-1",
								onClick: onDetect,
								children: "Detect"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "secondary",
								className: "flex-1",
								onClick: () => onRotate(1),
								"aria-label": "Rotate right",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCw, {
									className: "size-4",
									"aria-hidden": "true"
								}), "Right"]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						ref: setFrame,
						className: "relative mt-3 h-80 overflow-hidden rounded-xl bg-bg",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("canvas", {
								ref: sourceRef,
								width: photo.width,
								height: photo.height,
								className: "absolute",
								style: {
									left: box.x,
									top: box.y,
									width: box.w,
									height: box.h
								}
							}),
							box.w > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", {
								className: "pointer-events-none absolute text-primary",
								style: {
									left: box.x,
									top: box.y,
									width: box.w,
									height: box.h
								},
								viewBox: "0 0 1 1",
								preserveAspectRatio: "none",
								"aria-hidden": "true",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polygon", {
									points: photo.corners.map((corner) => `${corner.x},${corner.y}`).join(" "),
									fill: "currentColor",
									fillOpacity: "0.18",
									stroke: "currentColor",
									strokeWidth: "2",
									vectorEffect: "non-scaling-stroke"
								})
							}) : null,
							photo.corners.map((corner, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-label": CORNER_LABELS[index],
								className: "absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center",
								style: {
									left: box.x + corner.x * box.w,
									top: box.y + corner.y * box.h
								},
								onPointerDown: (event) => {
									event.currentTarget.setPointerCapture(event.pointerId);
									drag.current = index;
								},
								onPointerMove: move,
								onPointerUp: () => {
									drag.current = null;
								},
								onPointerCancel: () => {
									drag.current = null;
								},
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "size-4 rounded-full border-2 border-bg bg-primary shadow-card" })
							}, CORNER_LABELS[index]))
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 grid grid-cols-2 gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							onClick: onFull,
							children: "Full photo"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: onClose,
							children: "Done"
						})]
					})
				]
			})
		})] })
	});
}
async function editFromBlob(blob) {
	if (typeof createImageBitmap !== "function") throw new Error("This browser cannot prepare photos.");
	let bitmap;
	try {
		bitmap = await createImageBitmap(blob);
	} catch {
		throw new Error("Could not read that photo. Use a JPEG or PNG.");
	}
	const scaled = await limitBitmap(bitmap, 1600);
	if (scaled !== bitmap) bitmap.close();
	const pixels = pixelsOf(scaled);
	const found = detectCardCorners(pixels, scaled.width, scaled.height);
	return {
		bitmap: scaled,
		pixels,
		width: scaled.width,
		height: scaled.height,
		corners: found ? toNorm(found, scaled.width, scaled.height) : defaultCorners(),
		brightness: 0,
		contrast: 0,
		detected: Boolean(found)
	};
}
function pixelsOf(bitmap) {
	const canvas = document.createElement("canvas");
	canvas.width = bitmap.width;
	canvas.height = bitmap.height;
	const ctx = canvas.getContext("2d", { willReadFrequently: true });
	if (!ctx) throw new Error("Could not read that photo.");
	ctx.drawImage(bitmap, 0, 0);
	return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
}
async function limitBitmap(bitmap, maxEdge) {
	const edge = Math.max(bitmap.width, bitmap.height);
	if (edge <= maxEdge) return bitmap;
	const scale = maxEdge / edge;
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(1, Math.round(bitmap.width * scale));
	canvas.height = Math.max(1, Math.round(bitmap.height * scale));
	const ctx = canvas.getContext("2d");
	if (!ctx) return bitmap;
	ctx.imageSmoothingEnabled = true;
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
	return createImageBitmap(canvas);
}
async function rotateBitmap(bitmap, direction) {
	const canvas = document.createElement("canvas");
	canvas.width = bitmap.height;
	canvas.height = bitmap.width;
	const ctx = canvas.getContext("2d");
	if (!ctx) throw new Error("Could not rotate that photo.");
	ctx.translate(canvas.width / 2, canvas.height / 2);
	ctx.rotate(direction * Math.PI / 2);
	ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
	return createImageBitmap(canvas);
}
function toNorm(points, width, height) {
	return points.map((point) => ({
		x: clamp(point.x / width, 0, 1),
		y: clamp(point.y / height, 0, 1)
	}));
}
function canvasBlob(canvas, type, quality) {
	return new Promise((resolve, reject) => {
		canvas.toBlob((blob) => {
			if (blob) resolve(blob);
			else reject(/* @__PURE__ */ new Error("Could not make the image."));
		}, type, quality);
	});
}
function StudioRoute() {
	const { card } = Route$4.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StudioScreen, { initialCardId: card || null });
}
//#endregion
export { StudioRoute as component };

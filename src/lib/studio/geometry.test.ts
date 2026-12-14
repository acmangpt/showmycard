import assert from "node:assert/strict";
import test from "node:test";
import { applyHomography, detectCardCorners, homography, polygonArea, warpPixels } from "./geometry.ts";
import { placeCards, posterPixels } from "./layout.ts";

test("homography maps a rectangle onto itself", () => {
  const corners = [
    { x: 0, y: 0 },
    { x: 99, y: 0 },
    { x: 99, y: 139 },
    { x: 0, y: 139 },
  ];
  const map = homography(
    [
      { x: 0, y: 0 },
      { x: 99, y: 0 },
      { x: 99, y: 139 },
      { x: 0, y: 139 },
    ],
    corners,
  );
  assert.ok(map);
  if (!map) return;
  const br = applyHomography(map, 99, 139);
  assert.ok(Math.abs(br.x - 99) < 0.05);
  assert.ok(Math.abs(br.y - 139) < 0.05);
});

test("warp copies a solid card and respects brightness", () => {
  const width = 12;
  const height = 16;
  const source = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < source.length; i += 4) {
    source[i] = 20;
    source[i + 1] = 40;
    source[i + 2] = 60;
    source[i + 3] = 255;
  }
  const warped = warpPixels(
    source,
    width,
    height,
    [
      { x: 0, y: 0 },
      { x: width - 1, y: 0 },
      { x: width - 1, y: height - 1 },
      { x: 0, y: height - 1 },
    ],
    8,
    10,
    0,
    0,
  );
  assert.ok(warped);
  if (!warped) return;
  const mid = (5 * 8 + 4) * 4;
  assert.equal(warped[mid], 20);
  assert.equal(warped[mid + 3], 255);
  const bright = warpPixels(
    source,
    width,
    height,
    [
      { x: 0, y: 0 },
      { x: width - 1, y: 0 },
      { x: width - 1, y: height - 1 },
      { x: 0, y: height - 1 },
    ],
    4,
    4,
    30,
    0,
  );
  assert.ok(bright);
  if (!bright) return;
  assert.ok(bright[0] > 20);
});

test("edge detection finds a card on a plain background", () => {
  const width = 100;
  const height = 140;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const inside = x >= 18 && x < 82 && y >= 22 && y < 118;
      const index = (y * width + x) * 4;
      data[index] = inside ? 214 : 28;
      data[index + 1] = inside ? 186 : 30;
      data[index + 2] = inside ? 150 : 32;
      data[index + 3] = 255;
    }
  }
  const corners = detectCardCorners(data, width, height);
  assert.ok(corners);
  if (!corners) return;
  assert.ok(Math.abs(corners[0].x - 18) < 6 && Math.abs(corners[0].y - 22) < 6);
  assert.ok(Math.abs(corners[2].x - 81) < 6 && Math.abs(corners[2].y - 117) < 6);
  assert.ok(polygonArea(corners) > 2000);
});

test("a flat photo has no card to crop", () => {
  const data = new Uint8ClampedArray(80 * 80 * 4).fill(0);
  for (let i = 3; i < data.length; i += 4) data[i] = 255;
  assert.equal(detectCardCorners(data, 80, 80), null);
});

test("poster frames stay inside the canvas", () => {
  for (const size of ["square", "portrait", "story"] as const) {
    const { width, height } = posterPixels(size);
    for (const count of [1, 2] as const) {
      const frames = placeCards(size, count, true);
      assert.equal(frames.length, count);
      for (const frame of frames) {
        assert.ok(frame.x >= 0 && frame.y >= 0);
        assert.ok(frame.x + frame.w <= width + 0.5);
        assert.ok(frame.y + frame.h <= height + 0.5);
        assert.ok(Math.abs(frame.w / frame.h - 5 / 7) < 0.02);
      }
      if (count === 2) assert.ok(frames[0].x + frames[0].w <= frames[1].x);
    }
  }
});

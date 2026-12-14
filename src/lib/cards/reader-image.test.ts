import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { compressReaderImage } from "./reader-image.ts";

const require = createRequire(import.meta.url);
const jpeg = require("jpeg-js") as {
  decode: (buffer: Buffer) => { width: number; height: number };
  encode: (image: { data: Uint8Array; width: number; height: number }, quality?: number) => { data: Uint8Array };
};

function solid(width: number, height: number, rgb: [number, number, number]): string {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    data[i * 4] = rgb[0];
    data[i * 4 + 1] = rgb[1];
    data[i * 4 + 2] = rgb[2];
    data[i * 4 + 3] = 255;
  }
  const encoded = jpeg.encode({ data, width, height }, 80);
  return `data:image/jpeg;base64,${Buffer.from(encoded.data).toString("base64")}`;
}

test("shrinks a wide photo to a 1024 JPEG the reader can decode", () => {
  const out = compressReaderImage(solid(1600, 400, [20, 40, 180]));
  assert.match(out, /^data:image\/jpeg;base64,/);
  const bytes = Buffer.from(out.slice(out.indexOf(",") + 1), "base64");
  const decoded = jpeg.decode(bytes);
  assert.equal(decoded.width, 1024);
  assert.equal(decoded.height, 256);
  assert.ok(bytes[0] === 0xff && bytes[1] === 0xd8);
});

test("lifts a tiny image to the reader minimum and strips base64 whitespace", () => {
  const url = solid(4, 4, [255, 0, 0]);
  const spaced = url.replace(",", ",\n");
  const out = compressReaderImage(spaced);
  const bytes = Buffer.from(out.slice(out.indexOf(",") + 1), "base64");
  const decoded = jpeg.decode(bytes);
  assert.ok(decoded.width >= 8 && decoded.height >= 8);
  assert.ok(decoded.width * decoded.height >= 512);
});

test("leaves a non-image data URL untouched", () => {
  assert.equal(compressReaderImage("data:text/plain;base64,aGk="), "data:text/plain;base64,aGk=");
});

import assert from "node:assert/strict";
import test from "node:test";
import { BULK_TEMPLATE, bulkSetLine, fallbackPhotoName, importBulkRows, parseBulkCsv, type BulkPrepared, type BulkRow } from "./bulk-import.ts";

test("the template lists the import columns", () => {
  assert.equal(
    BULK_TEMPLATE,
    "name,set,year,number,variant,grade,price,front_image_url,back_image_url\n",
  );
});

test("a bulk csv keeps a blank price and skips a bad row", () => {
  const csv = [
    "name,set,year,number,variant,grade,price,front_image_url,back_image_url",
    'Kon Knueppel,Chrome Update,2025-26,154,Raywave Refractor,Raw,,https://cdn.example.com/front.jpg,https://cdn.example.com/back.jpg',
    ",Prizm,2024-25,1,Silver,PSA 10,25,,",
    'Booker,Prizm,2023-24,12,Silver,Not graded,nope,,',
    'Curry,Select,2023-24,8,Base,PSA 10,18,not a link,',
  ].join("\n");
  const parsed = parseBulkCsv(csv);
  assert.equal("fatal" in parsed, false);
  if ("fatal" in parsed) return;
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0]?.name, "Kon Knueppel");
  assert.equal(parsed.rows[0]?.price, 0);
  assert.equal(parsed.rows[0]?.grade, "Raw");
  assert.deepEqual(parsed.skipped, [
    "Row 3: name is empty.",
    "Row 4: price is not a number.",
    "Row 5: front photo link is not a valid http address.",
  ]);
});

test("year, set, and variant join the way a card stores them", () => {
  assert.equal(bulkSetLine("2025-26", "Topps Chrome Update", "Raywave Refractor"), "2025-26 Topps Chrome Update · Raywave Refractor");
  assert.equal(bulkSetLine("2024-25", "Prizm", "Base"), "2024-25 Prizm");
  assert.equal(fallbackPhotoName("lebron_front.jpg"), "lebron front");
});

test("a file without the new columns is refused", () => {
  const parsed = parseBulkCsv("code,name\nA1,LeBron\n");
  assert.equal("fatal" in parsed, true);
});

function sampleRow(overrides: Partial<BulkRow>): BulkRow {
  return {
    row: 2,
    name: "Test CSV One",
    set: "Topps",
    year: "1961",
    number: "1",
    variant: "",
    grade: "Raw",
    price: 5,
    frontUrl: "https://cdn.example.com/a.jpg",
    backUrl: "",
    ...overrides,
  };
}

test("each data row keeps its own photo link", () => {
  const csv = [
    "name,set,year,number,variant,grade,price,front_image_url,back_image_url",
    "Test CSV One,Topps,1961,#1,,,5,https://cdn.example.com/a.jpg,",
    "Test CSV Two,Fleer,1961,#2,,,8,https://cdn.example.com/b.jpg,",
  ].join("\n");
  const parsed = parseBulkCsv(csv);
  assert.equal("fatal" in parsed, false);
  if ("fatal" in parsed) return;
  assert.deepEqual(
    parsed.rows.map((row) => [row.row, row.name, row.set, row.number, row.price, row.frontUrl]),
    [
      [2, "Test CSV One", "Topps", "1", 5, "https://cdn.example.com/a.jpg"],
      [3, "Test CSV Two", "Fleer", "2", 8, "https://cdn.example.com/b.jpg"],
    ],
  );
});

test("a skipped photo never creates a card or moves onto the other row", async () => {
  const photoA = new Blob([Uint8Array.from([1, 1, 1])], { type: "image/jpeg" });
  const photoB = new Blob([Uint8Array.from([2, 2, 2])], { type: "image/jpeg" });
  const one = sampleRow({});
  const two = sampleRow({
    row: 3,
    name: "Test CSV Two",
    set: "Fleer",
    number: "2",
    price: 8,
    frontUrl: "https://cdn.example.com/b.jpg",
  });
  const saved: BulkPrepared[] = [];

  const failedSecond = await importBulkRows([one, two], async (url) => {
    one.name = "Test CSV Two";
    one.set = "Fleer";
    one.year = "1961";
    one.number = "2";
    one.price = 8;
    if (url === two.frontUrl) throw new Error("nope");
    if (url !== one.frontUrl) throw new Error(`unexpected ${url}`);
    return photoA;
  }, async (row) => {
    saved.push(row);
  });

  assert.equal(failedSecond.added, 1);
  assert.deepEqual(failedSecond.skipped, ["Row 3: Couldn't download the front photo."]);
  assert.equal(saved.length, 1);
  assert.equal(saved[0]?.name, "Test CSV One");
  assert.equal(saved[0]?.set, "1961 Topps");
  assert.equal(saved[0]?.number, "1");
  assert.equal(saved[0]?.price, 5);
  assert.equal(saved[0]?.photo, photoA);

  saved.length = 0;
  one.name = "Test CSV One";
  one.set = "Topps";
  one.number = "1";
  one.price = 5;
  const failedFirst = await importBulkRows([one, two], async (url) => {
    if (url === one.frontUrl) throw new Error("nope");
    if (url !== two.frontUrl) throw new Error(`unexpected ${url}`);
    return photoB;
  }, async (row) => {
    saved.push(row);
  });

  assert.equal(failedFirst.added, 1);
  assert.deepEqual(failedFirst.skipped, ["Row 2: Couldn't download the front photo."]);
  assert.equal(saved.length, 1);
  assert.equal(saved[0]?.name, "Test CSV Two");
  assert.equal(saved[0]?.set, "1961 Fleer");
  assert.equal(saved[0]?.number, "2");
  assert.equal(saved[0]?.price, 8);
  assert.equal(saved[0]?.photo, photoB);
  assert.notEqual(saved[0]?.photo, photoA);
});

test("a failed back photo does not save the row", async () => {
  const front = new Blob([Uint8Array.from([3])], { type: "image/jpeg" });
  const row = sampleRow({ backUrl: "https://cdn.example.com/back.jpg" });
  const saved: BulkPrepared[] = [];
  const outcome = await importBulkRows([row], async (url) => {
    if (url === row.backUrl) throw new Error("nope");
    return front;
  }, async (item) => {
    saved.push(item);
  });
  assert.equal(outcome.added, 0);
  assert.deepEqual(outcome.skipped, ["Row 2: Couldn't download the back photo."]);
  assert.equal(saved.length, 0);
});

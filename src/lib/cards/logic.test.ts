import assert from "node:assert/strict";
import test from "node:test";
import { allocateSale, applyImport, discountedTotal, ebaySoldUrl, formatFloor, hasFloor, nextCode, parseImport, sortCards, toCsv } from "./logic.ts";
import type { CardRecord } from "./types.ts";

function card(partial: Partial<CardRecord> & Pick<CardRecord, "id" | "code" | "name">): CardRecord {
  return {
    set: "",
    number: "",
    grade: "Raw",
    cost: 0,
    ask: 0,
    floor: 0,
    notes: "",
    sold: false,
    photoId: null,
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

test("next code continues the A sequence and skips custom codes", () => {
  assert.equal(nextCode([]), "A1");
  assert.equal(nextCode(["A1", "A2", "LBJ"]), "A3");
  assert.equal(nextCode(["A2", "A10"]), "A11");
  assert.equal(nextCode(["a4"]), "A5");
});

test("eBay sold search skips empty fields and keeps a graded card", () => {
  const url = ebaySoldUrl({
    set: "2025-26 Topps Chrome Update",
    player: "Kon Knueppel",
    number: "154",
    parallel: "Raywave Refractor",
    grade: "Raw",
  });
  const params = new URL(url).searchParams;
  assert.equal(params.get("LH_Sold"), "1");
  assert.equal(params.get("LH_Complete"), "1");
  assert.equal(params.get("_nkw"), "2025-26 Topps Chrome Update Kon Knueppel #154 Raywave Refractor");
  const graded = new URL(
    ebaySoldUrl({
      set: "2025-26 Topps Chrome Update · Works in Progress · Raywave Refractor",
      player: "Kon Knueppel",
      number: "#154",
      grade: "PSA 10",
      parallelInSet: true,
    }),
  );
  assert.equal(
    graded.searchParams.get("_nkw"),
    "2025-26 Topps Chrome Update Kon Knueppel #154 Raywave Refractor PSA 10",
  );
});

test("csv round trip keeps commas, quotes, and money", () => {
  const source = card({
    id: "1",
    code: "A1",
    name: "LeBron, James",
    set: "Prizm",
    number: "23",
    grade: "PSA 10",
    cost: 40,
    ask: 180.5,
    comp: 150.25,
    floor: 120,
    notes: 'He said "mint"',
  });
  const csv = toCsv([source]);
  const parsed = parseImport(csv);
  assert.ok(!("fatal" in parsed));
  if ("fatal" in parsed) return;
  assert.equal(parsed.errors.length, 0);
  assert.deepEqual(parsed.rows[0], {
    code: "A1",
    name: "LeBron, James",
    set: "Prizm",
    number: "23",
    grade: "PSA 10",
    cost: 40,
    ask: 180.5,
    comp: 150.25,
    floor: 120,
    notes: 'He said "mint"',
  });
});

test("import matches by code and assigns a code when blank", () => {
  const existing = [
    card({ id: "1", code: "A1", name: "Old", ask: 10 }),
    card({ id: "2", code: "B2", name: "Keep" }),
  ];
  const parsed = parseImport(
    [
      "code,name,set,number,grade,cost,ask,floor,notes",
      "a1,LeBron,Prizm,23,psa 10,40,180,120,center",
      ",Curry,Select,1,Raw,5,30,20,",
      "A9,,Prizm,1,Raw,1,1,1,",
    ].join("\n"),
  );
  assert.ok(!("fatal" in parsed));
  if ("fatal" in parsed) return;
  assert.equal(parsed.rows[0]?.comp, undefined);
  assert.deepEqual(parsed.errors, ["Row 4: name is empty."]);
  const result = applyImport(existing, parsed.rows, 50, () => "new-id");
  assert.equal(result.added, 1);
  assert.equal(result.updated, 1);
  const updated = result.cards.find((item) => item.id === "1");
  assert.equal(updated?.name, "LeBron");
  assert.equal(updated?.grade, "PSA 10");
  assert.equal(updated?.code, "A1");
  assert.equal(updated?.sold, false);
  const created = result.cards.find((item) => item.id === "new-id");
  assert.equal(created?.code, "A2");
  assert.equal(created?.name, "Curry");
  assert.equal(result.cards.find((item) => item.id === "2")?.name, "Keep");
});

test("sorts codes numerically", () => {
  const cards = [
    card({ id: "1", code: "A10", name: "Ten" }),
    card({ id: "2", code: "A2", name: "Two" }),
  ];
  assert.deepEqual(
    sortCards(cards, "code", "asc").map((item) => item.code),
    ["A2", "A10"],
  );
});

test("a blank floor is a dash, not a zero price", () => {
  assert.equal(hasFloor(0), false);
  assert.equal(hasFloor(-1), false);
  assert.equal(formatFloor(0), "—");
  assert.equal(hasFloor(12), true);
  assert.equal(formatFloor(12), "S$12.00");
});

test("bundle discount and proportional split stay on the cent", () => {
  assert.equal(discountedTotal(180.5, "percent", 10), 162.45);
  assert.equal(discountedTotal(100, "amount", 15), 85);
  assert.equal(discountedTotal(40, "amount", 80), 0);
  assert.deepEqual(allocateSale([100, 50], 120), [80, 40]);
  const shares = allocateSale([10, 10, 10], 10);
  assert.equal(shares.reduce((sum, value) => sum + Math.round(value * 100), 0), 1000);
  assert.deepEqual(allocateSale([0, 0], 10), [5, 5]);
});

import assert from "node:assert/strict";
import test from "node:test";
import { mergeAccount } from "./merge.ts";
import type { CardRecord } from "./types.ts";

function card(partial: Partial<CardRecord> & Pick<CardRecord, "id" | "code" | "name">): CardRecord {
  return {
    set: "",
    number: "",
    grade: "Raw",
    cost: 0,
    ask: 1,
    floor: 0,
    notes: "",
    sold: false,
    photoId: null,
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

const empty = { cards: [], sales: [], trades: [] };

test("sample cards stay local and are never taken from the account", () => {
  const sample = card({ id: "s", code: "S1", name: "Sample · LeBron", sample: true });
  const merged = mergeAccount({
    local: { cards: [sample], sales: [], trades: [] },
    remote: { cards: [card({ id: "s", code: "S1", name: "Stolen", sample: true }), card({ id: "a", code: "A1", name: "Real" })], sales: [], trades: [] },
    pendingCardIds: new Set(),
    pendingSaleIds: new Set(),
    pendingTradeIds: new Set(),
    droppedSaleIds: new Set(),
    heldCardIds: new Set(),
  });
  assert.equal(merged.cards.find((item) => item.id === "s")?.name, "Sample · LeBron");
  assert.equal(merged.cards.find((item) => item.id === "a")?.name, "Real");
});

test("a pending edit beats the account copy, and a deleted remote card drops", () => {
  const local = card({ id: "a", code: "A1", name: "Local edit", updatedAt: 5 });
  const remote = card({ id: "a", code: "A1", name: "Server", updatedAt: 4 });
  const gone = card({ id: "b", code: "B1", name: "Gone locally" });
  const merged = mergeAccount({
    local: { cards: [local, gone], sales: [], trades: [] },
    remote: { cards: [remote], sales: [], trades: [] },
    pendingCardIds: new Set(["a"]),
    pendingSaleIds: new Set(),
    pendingTradeIds: new Set(),
    droppedSaleIds: new Set(),
    heldCardIds: new Set(),
  });
  assert.equal(merged.cards.find((item) => item.id === "a")?.name, "Local edit");
  assert.equal(merged.cards.some((item) => item.id === "b"), false);
});

test("held phone cards are kept until the seller imports them", () => {
  const phone = card({ id: "p", code: "P1", name: "From this phone" });
  const merged = mergeAccount({
    local: { cards: [phone], sales: [], trades: [] },
    remote: empty,
    pendingCardIds: new Set(),
    pendingSaleIds: new Set(),
    pendingTradeIds: new Set(),
    droppedSaleIds: new Set(),
    heldCardIds: new Set(["p"]),
  });
  assert.equal(merged.cards.length, 1);
  assert.equal(merged.cards[0]?.name, "From this phone");
});

import assert from "node:assert/strict";
import test from "node:test";
import { buildSummary, formatMargin, inSummaryRange, salesToCsv } from "./summary.ts";
import type { CardRecord, SaleRecord, TradeRecord } from "./types.ts";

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

const now = new Date(2026, 9, 17, 18, 0).getTime();
const todayAt = new Date(2026, 9, 17, 14, 5).getTime();
const yesterday = new Date(2026, 9, 16, 23, 50).getTime();

function sale(partial: Partial<SaleRecord> & Pick<SaleRecord, "id" | "at" | "lines">): SaleRecord {
  return {
    payment: "cash",
    buyerNote: "",
    total: partial.lines.reduce((sum, line) => sum + line.price, 0),
    ...partial,
  };
}

test("today excludes yesterday and keeps unsold cards", () => {
  assert.equal(inSummaryRange(todayAt, "today", now), true);
  assert.equal(inSummaryRange(yesterday, "today", now), false);
  assert.equal(inSummaryRange(yesterday, "all", now), true);

  const lebron = card({ id: "c1", code: "A1", name: "LeBron", grade: "PSA 10", cost: 40, ask: 180, sold: true });
  const curry = card({ id: "c2", code: "A2", name: "Curry", cost: 20, ask: 40, sold: true });
  const booker = card({ id: "c3", code: "A3", name: "Booker", cost: 10, ask: 30, sold: true });
  const wemby = card({ id: "c4", code: "A10", name: "Wemby", cost: 8, ask: 25, sold: false });
  const raw = card({ id: "c5", code: "A2b", name: "Raw extra", cost: 1, ask: 5, sold: false });

  const sales: SaleRecord[] = [
    sale({
      id: "s1",
      at: todayAt,
      payment: "cash",
      total: 100,
      lines: [{ cardId: lebron.id, price: 100, before: lebron }],
    }),
    sale({
      id: "s2",
      at: todayAt + 60_000,
      payment: "paynow",
      buyerNote: 'table "A"',
      total: 50,
      lines: [
        { cardId: curry.id, price: 30, before: { ...curry, name: "Curry, Stephen" } },
        { cardId: booker.id, price: 20, before: booker },
      ],
    }),
    sale({
      id: "s3",
      at: yesterday,
      payment: "card",
      total: 80,
      lines: [{ cardId: "old", price: 80, before: card({ id: "old", code: "B1", name: "Yesterday", cost: 10 }) }],
    }),
  ];
  const trades: TradeRecord[] = [
    { id: "t1", at: todayAt, cash: 15, givenIds: [], receivedIds: [] },
    { id: "t2", at: todayAt, cash: -5, givenIds: [], receivedIds: [] },
    { id: "t3", at: yesterday, cash: 100, givenIds: [], receivedIds: [] },
  ];

  const today = buildSummary([lebron, curry, booker, wemby, raw], sales, trades, "today", now);
  assert.equal(today.saleCount, 2);
  assert.equal(today.cardCount, 3);
  assert.equal(today.revenue, 150);
  assert.equal(today.cost, 70);
  assert.equal(today.profit, 80);
  assert.equal(formatMargin(today.margin), "53.3%");
  assert.deepEqual(
    today.payments.map((row) => [row.payment, row.count, row.revenue, row.profit]),
    [
      ["cash", 1, 100, 60],
      ["paynow", 1, 50, 20],
      ["card", 0, 0, 0],
      ["other", 0, 0, 0],
    ],
  );
  assert.equal(today.tradeCount, 2);
  assert.equal(today.netCash, 10);
  assert.equal(today.cashIn, 15);
  assert.equal(today.cashOut, 5);
  assert.deepEqual(
    today.sellers.map((row) => row.code),
    ["A1", "A2", "A3"],
  );
  assert.deepEqual(
    today.unsold.map((row) => row.code),
    ["A2b", "A10"],
  );

  const all = buildSummary([lebron, wemby], sales, trades, "all", now);
  assert.equal(all.saleCount, 3);
  assert.equal(all.revenue, 230);
  assert.equal(all.tradeCount, 3);
  assert.equal(all.netCash, 110);
  assert.equal(formatMargin(null), "—");
});

test("sales csv keeps commas, quotes, and profit", () => {
  const source = card({
    id: "c1",
    code: "A1",
    name: "LeBron, James",
    set: "Prizm",
    number: "23",
    grade: "PSA 10",
    cost: 40,
  });
  const csv = salesToCsv(
    [
      sale({
        id: "s1",
        at: todayAt,
        payment: "paynow",
        buyerNote: 'He said "mint"',
        total: 100,
        lines: [{ cardId: "c1", price: 100, before: source }],
      }),
    ],
    "today",
    now,
  );
  assert.ok(csv.startsWith("\uFEFF"));
  assert.match(csv, /when,sale,payment,code,name,set,number,grade,cost,price,profit,note/);
  assert.match(csv, /2026-10-17 14:05,s1,PayNow,A1,"LeBron, James",Prizm,23,PSA 10,40.00,100.00,60.00,"He said ""mint"""/);
});

import assert from "node:assert/strict";
import test from "node:test";
import {
  askFromComp,
  compSalesHint,
  compSummary,
  extractJsonObject,
  buildPricePrompt,
  compFromLinkedSales,
  compIsEstimate,
  fillFromChecklist,
  filterCompSales,
  formatCardNumber,
  formatCardSet,
  formatReadTitle,
  formatSetField,
  pickAutoFields,
  enrichFromSource,
  medianSalesComp,
  mergeIdentity,
  parseCompQuote,
  parseCompSales,
  parseSeenCard,
  impliedUsdToSgd,
  linkedCompSales,
  NO_MATCHING_SALES_NOTE,
  normalizeCompSales,
  priceSearchQuery,
  repriceAfterDrop,
  roundAskUp,
  suggestAsk,
  type SeenCard,
} from "./comps.ts";

const seen = (partial: Partial<SeenCard> = {}): SeenCard => ({
  player: "Jared McCain",
  year: "",
  brand: "",
  product: "",
  subset: "Works in Progress",
  number: "",
  parallel: "Base",
  printRun: "",
  team: "76ers",
  graded: false,
  company: "",
  grade: "",
  rookie: true,
  confidence: "medium",
  guessed: [],
  ...partial,
});

test("parses a fenced card read and keeps a raw base card raw", () => {
  const card = parseSeenCard(
    extractJsonObject(
      'Sure.\n```json\n{"player":"Jared McCain RC","year":"","brand":"","product":"","subset":"Works in Progress","number":"","parallel":"Base","printRun":"","team":"76ers","graded":false,"company":"","grade":"","rookie":true,"confidence":"medium"}\n```',
    ),
  );
  assert.equal(card.player, "Jared McCain");
  assert.equal(card.subset, "Works in Progress");
  assert.equal(card.graded, false);
  assert.equal(formatCardSet(card), "Works in Progress");
});

test("merges the checklist onto the photo without turning a base card into a parallel", () => {
  const merged = mergeIdentity(
    seen(),
    seen({
      year: "2024-25",
      brand: "Panini",
      product: "Court Kings",
      number: "18",
      parallel: "Gold",
      printRun: "10",
      graded: true,
      company: "PSA",
      grade: "10",
    }),
  );
  assert.equal(formatCardSet(merged), "2024-25 Panini Court Kings · Works in Progress");
  assert.equal(formatCardNumber(merged), "18");
  assert.equal(merged.graded, false);
  assert.equal(formatCardNumber(seen({ number: "18", printRun: "99", parallel: "Pink" })), "18/99");
  const kept = mergeIdentity(
    seen({
      year: "2025-26",
      brand: "Topps",
      product: "Chrome Update",
      number: "154",
      parallel: "Raywave Refractor",
      guessed: [],
    }),
    seen({ number: "254", parallel: "Refractor", product: "Topps" }),
  );
  assert.equal(kept.number, "154");
  assert.equal(kept.parallel, "Raywave Refractor");
  assert.equal(kept.product, "Chrome Update");
});

test("asking price follows the ungraded guide and leaves room to round up into SGD", () => {
  const suggestion = suggestAsk({
    graded: false,
    guideUsd: 2.99,
    salesUsd: [5.54, 2.99, 1.29, 3.5, 0.99, 5, 1.25, 1.1],
    usdToSgd: 1.279918,
  });
  assert.equal(suggestion?.basis, "guide");
  assert.equal(suggestion?.usd, 2.99);
  assert.equal(suggestion?.askSgd, 4);
  assert.equal(
    compSummary({
      suggestion,
      usdToSgd: 1.279918,
      approximate: false,
      grade: "Raw",
      source: "SportsCardsPro",
    }),
    "Asking price S$4.00 from an ungraded guide of US$2.99 on SportsCardsPro (about S$3.83). Cost left empty.",
  );
});

test("a raw guide far above clustered sales is treated as the wrong parallel", () => {
  const suggestion = suggestAsk({
    graded: false,
    guideUsd: 58.51,
    salesUsd: [2.5, 3, 3.5, 4, 2.99],
    usdToSgd: 1.28,
  });
  assert.equal(suggestion?.basis, "sales");
  assert.equal(suggestion?.usd, 3);
});

test("a graded guide is kept even when raw sales are cheaper", () => {
  const suggestion = suggestAsk({
    graded: true,
    guideUsd: 56,
    salesUsd: [2, 3, 4, 3.5],
    usdToSgd: 1.28,
  });
  assert.equal(suggestion?.basis, "guide");
  assert.equal(suggestion?.askSgd, 75);
});

test("scattered sales without a guide do not invent an ask", () => {
  assert.equal(
    suggestAsk({ graded: false, guideUsd: null, salesUsd: [1, 80, 3, 40], usdToSgd: 1.28 }),
    null,
  );
  assert.equal(roundAskUp(5), 5);
  assert.equal(roundAskUp(0.4), 1);
});

test("a price-guide link fills the set when the model only priced the card", () => {
  const card = enrichFromSource(
    seen(),
    "https://www.sportscardspro.com/game/basketball-cards-2024-panini-court-kings-works-in-progress/jared-mccain-18",
  );
  assert.equal(formatCardSet(card), "2024 Panini Court Kings · Works in Progress");
  assert.equal(formatCardNumber(card), "18");
  const listed = enrichFromSource(
    seen({ number: "18" }),
    "https://www.sportscardspro.com/console/basketball-cards-2024-panini-court-kings-works-in-progress",
  );
  assert.equal(formatCardSet(listed), "2024 Panini Court Kings · Works in Progress");
});

test("a later comp can replace the first automatic set without touching a typed one", () => {
  const blank = { name: "", set: "", number: "", ask: "", comp: "" };
  const first = pickAutoFields(
    blank,
    blank,
    { name: "Jared McCain", set: "Works in Progress", number: "", ask: "", comp: "" },
    "fill",
  );
  const priced = pickAutoFields(
    first,
    { name: "Jared McCain", set: "Works in Progress", number: "", ask: "", comp: "" },
    { name: "Jared McCain", set: "2024 Panini Court Kings · Works in Progress", number: "18", ask: "4", comp: "3.20" },
    "fill",
  );
  assert.equal(priced.set, "2024 Panini Court Kings · Works in Progress");
  assert.equal(priced.number, "18");
  assert.equal(priced.ask, "4");
  assert.equal(priced.comp, "3.20");
  const typed = pickAutoFields(
    { ...priced, set: "My set", ask: "25", comp: "10.00" },
    { name: "Jared McCain", set: "2024 Panini Court Kings · Works in Progress", number: "18", ask: "4", comp: "3.20" },
    { name: "Jared McCain", set: "2024 Panini Court Kings · Works in Progress", number: "18", ask: "4", comp: "3.20" },
    "fill",
  );
  assert.equal(typed.set, "My set");
  assert.equal(typed.ask, "25");
  assert.equal(typed.comp, "10.00");
});

test("median recent sales become a comp in SGD and an ask 20 percent higher", () => {
  const priced = medianSalesComp([10, 20, 30, 40], 1.28);
  assert.equal(priced?.count, 4);
  assert.equal(priced?.medianUsd, 25);
  assert.equal(priced?.compSgd, 32);
  assert.equal(priced?.askSgd, 38);
  assert.equal(askFromComp(0.4), 1);
  assert.equal(askFromComp(10), 12);
  assert.equal(compSalesHint(4, 25), "Median of 4 recent sales (US$25).");
  assert.equal(compSalesHint(1, 12.5), "Median of 1 recent sale (US$12.50).");
  assert.equal(medianSalesComp([], 1.28), null);
});

test("the photo read title lists the set, number, player, RC, and parallel", () => {
  assert.equal(
    formatReadTitle(
      seen({
        player: "Kon Knueppel",
        year: "2025-26",
        brand: "Topps",
        product: "Chrome Update",
        number: "154",
        parallel: "Raywave Refractor",
        rookie: true,
      }),
    ),
    "2025-26 Topps Chrome Update #154 Kon Knueppel RC Raywave Refractor · Not graded",
  );
  assert.equal(
    formatSetField(seen({ year: "2025-26", brand: "Topps", product: "Chrome Update", subset: "" })),
    "2025-26 Topps Chrome Update",
  );
});

test("a repeated year is shown once and the full product line is kept", () => {
  assert.equal(
    formatReadTitle(
      seen({
        player: "Kon Knueppel",
        year: "2025-26",
        brand: "2025",
        product: "Topps",
        number: "254",
        parallel: "Refractor",
        rookie: true,
      }),
    ),
    "2025-26 Topps #254 Kon Knueppel RC Refractor · Not graded",
  );
  assert.equal(
    formatSetField(seen({ year: "2025-26", brand: "2025", product: "Topps Chrome Update", subset: "" })),
    "2025-26 Topps Chrome Update",
  );
  assert.equal(
    formatReadTitle(
      seen({
        player: "Kon Knueppel",
        year: "2025-26 2025",
        brand: "Topps",
        product: "Chrome Update",
        number: "154",
        parallel: "Raywave Refractor",
        rookie: true,
      }),
    ),
    "2025-26 Topps Chrome Update #154 Kon Knueppel RC Raywave Refractor · Not graded",
  );
});

test("a checklist does not invent a number or a parallel the photo did not show", () => {
  const photo = seen({
    player: "Kon Knueppel",
    year: "2025-26",
    brand: "2025",
    product: "Topps",
    number: "254",
    parallel: "Refractor",
    rookie: true,
    guessed: ["number"],
  });
  const filled = fillFromChecklist(
    photo,
    seen({
      year: "2025-26",
      brand: "Topps",
      product: "Chrome Update",
      number: "154",
      parallel: "Raywave Refractor",
    }),
    false,
  );
  assert.equal(filled.number, "");
  assert.equal(filled.parallel, "Base");
  assert.equal(filled.product, "Chrome Update");
  assert.equal(filled.brand, "Topps");
  assert.equal(filled.year, "2025-26");
  assert.deepEqual(filled.guessed, ["product"]);
  assert.equal(formatReadTitle(filled), "2025-26 Topps Chrome Update Kon Knueppel RC · Not graded");

  const printed = fillFromChecklist(
    seen({
      player: "Kon Knueppel",
      year: "2025-26",
      brand: "Topps",
      product: "Chrome Update",
      subset: "",
      number: "154",
      parallel: "Raywave Refractor",
      rookie: true,
      guessed: [],
    }),
    seen({ number: "254", parallel: "Gold", product: "Topps", subset: "" }),
    false,
  );
  assert.equal(printed.number, "154");
  assert.equal(printed.parallel, "Raywave Refractor");
  assert.equal(printed.product, "Chrome Update");
  assert.deepEqual(printed.guessed, []);
  assert.equal(
    formatReadTitle(printed),
    "2025-26 Topps Chrome Update #154 Kon Knueppel RC Raywave Refractor · Not graded",
  );
});

test("a checklist fill is marked guessed and does not replace a named finish", () => {
  const photo = seen({
    year: "",
    brand: "",
    product: "",
    number: "",
    parallel: "Raywave Refractor",
    rookie: false,
    guessed: ["year"],
  });
  const filled = fillFromChecklist(
    photo,
    seen({
      year: "2025-26",
      brand: "Topps",
      product: "Chrome Update",
      number: "154",
      parallel: "Gold",
      rookie: true,
    }),
    false,
  );
  assert.equal(filled.year, "2025-26");
  assert.equal(filled.brand, "Topps");
  assert.equal(filled.product, "Chrome Update");
  assert.equal(filled.number, "");
  assert.equal(filled.parallel, "Raywave Refractor");
  assert.equal(filled.rookie, false);
  assert.deepEqual(filled.guessed, ["year", "brand", "product"]);

  const shortYear = fillFromChecklist(
    seen({ year: "2025", guessed: ["year"], subset: "", parallel: "Base" }),
    seen({ year: "2025-26", subset: "", parallel: "Base" }),
    false,
  );
  assert.equal(shortYear.year, "2025-26");
  assert.ok(shortYear.guessed.includes("year"));

  const unread = fillFromChecklist(seen({ parallel: "Base" }), seen({ parallel: "Refractor" }), true);
  assert.equal(unread.parallel, "Base");
  assert.deepEqual(unread.guessed, []);

  const unsureFinish = fillFromChecklist(
    seen({ parallel: "Raywave Refractor", guessed: ["parallel"], subset: "" }),
    seen({ parallel: "Gold", subset: "" }),
    false,
  );
  assert.equal(unsureFinish.parallel, "Base");
  assert.equal(unsureFinish.guessed.includes("parallel"), false);
});

test("pricing drops sales for a different number, a different parallel, or a slab on a raw card", () => {
  const sales = [
    { usd: 12, date: "2026-03-01", title: "2025-26 Topps Chrome Update #154 Kon Knueppel Raywave Refractor", url: "https://www.ebay.com/itm/1" },
    { usd: 40, date: null, title: "2025-26 Topps Chrome Update #254 Kon Knueppel Raywave Refractor", url: "https://www.ebay.com/itm/2" },
    { usd: 80, date: null, title: "2025-26 Topps Chrome Update #154 Kon Knueppel Gold Refractor", url: "https://www.ebay.com/itm/3" },
    { usd: 200, date: null, title: "2025-26 Topps Chrome Update #154 Kon Knueppel Raywave Refractor PSA 10", url: "https://www.ebay.com/itm/4" },
    { usd: 180, date: null, title: "Kon Knueppel BGS 9.5 Raywave Refractor", url: "https://www.ebay.com/itm/5" },
    { usd: 15, date: null, title: "Kon Knueppel Raywave Refractor SGC", url: "https://www.ebay.com/itm/6" },
    { usd: 16, date: null, title: "Kon Knueppel Raywave Refractor CGC 10", url: "https://www.ebay.com/itm/7" },
    { usd: 11, date: null, title: "2025 Topps Chrome Update Kon Knueppel Raywave Refractor", url: "https://www.ebay.com/itm/8" },
    { usd: 9, date: null, title: "Kon Knueppel #154 Raywave 25/99", url: "https://www.ebay.com/itm/9" },
  ];
  const kept = filterCompSales(sales, { number: "154", parallel: "Raywave Refractor", raw: true });
  assert.deepEqual(
    kept.map((sale) => sale.usd),
    [12, 9],
  );
  assert.equal(compIsEstimate(kept), true);

  const estimate = filterCompSales(sales.slice(0, 2), { number: "154", parallel: "Raywave Refractor", raw: true });
  assert.equal(estimate.length, 1);
  assert.equal(compIsEstimate(estimate), true);

  const graded = filterCompSales(sales, { number: "154", parallel: "Raywave Refractor", raw: false });
  assert.ok(graded.some((sale) => sale.title.includes("PSA 10")));

  const noNumber = filterCompSales(
    [
      { usd: 10, date: null, title: "Kon Knueppel Raywave Refractor", url: "https://www.ebay.com/itm/a" },
      { usd: 30, date: null, title: "Kon Knueppel #88 Raywave Refractor", url: "https://www.ebay.com/itm/b" },
    ],
    { number: "", parallel: "Raywave Refractor", raw: true },
  );
  assert.equal(noNumber.length, 2);

  const silver = filterCompSales(
    [{ usd: 10, date: null, title: "Silver Prizm #18", url: "https://www.ebay.com/itm/c" }],
    { number: "18", parallel: "Silver", raw: true },
  );
  assert.equal(silver.length, 0);
  const raywaveOnly = filterCompSales(
    [{ usd: 10, date: null, title: "Kon Knueppel #154 Raywave", url: "https://www.ebay.com/itm/d" }],
    { number: "154", parallel: "Raywave Refractor", raw: true },
  );
  assert.equal(raywaveOnly.length, 1);
  const missingNumber = filterCompSales(
    [{ usd: 11, date: null, title: "2025 Topps Chrome Update Kon Knueppel Raywave Refractor", url: "https://www.ebay.com/itm/8" }],
    { number: "154", parallel: "Raywave Refractor", raw: true },
  );
  assert.equal(missingNumber.length, 0);
  const generic = filterCompSales(
    [{ usd: 10, date: null, title: "Kon Knueppel Refractor #154", url: "https://www.ebay.com/itm/e" }],
    { number: "154", parallel: "Raywave Refractor", raw: true },
  );
  assert.equal(generic.length, 0);
});

test("the pricing search names the card number and parallel", () => {
  const card = seen({
    player: "Kon Knueppel",
    year: "2025-26",
    brand: "Topps",
    product: "Chrome Update",
    subset: "",
    number: "154",
    parallel: "Raywave Refractor",
    graded: false,
  });
  assert.equal(
    priceSearchQuery(card),
    "2025-26 Topps Chrome Update Kon Knueppel #154 Raywave Refractor raw sold",
  );
  const prompt = buildPricePrompt(card);
  assert.match(prompt, /Search this query first, as written, and do not change it: 2025-26 Topps Chrome Update Kon Knueppel #154 Raywave Refractor raw sold/);
  assert.match(prompt, /Every sale title must show #154/);
  assert.match(prompt, /Every sale title must show Raywave Refractor/);
  assert.equal(NO_MATCHING_SALES_NOTE, "No matching sales found. See eBay sold prices, then type the comp.");
  const base = buildPricePrompt(seen({ player: "Jared McCain", subset: "", number: "", parallel: "Base" }));
  assert.match(base, /this is the base card/i);
});


test("comp quotes ignore blank and non-money sales", () => {
  const quote = parseCompQuote({
    salesUsd: [2.99, 0, "US$4.50", { usd: 5 }, "nope"],
    guideUsd: "$2.99",
    guideLabel: "Ungraded",
    sourceUrl: "https://www.sportscardspro.com/game/example",
  });
  assert.deepEqual(quote.salesUsd, [2.99, 4.5, 5]);
  assert.equal(quote.guideUsd, 2.99);
});

test("linked sales set the median and a short list is an estimate", () => {
  const parsed = parseCompSales({
    sales: [
      { usd: 12.5, date: "2026-03-01", title: "Prizm silver", url: "https://www.ebay.com/itm/1" },
      { usd: "nope", title: "bad", url: "https://ebay.com/x" },
      { price: 4, date: "March 1", title: "Loose", url: "not a url" },
      { usd: 8, date: "2026-04-02", title: "  Gold  ", url: "http://130point.com/s" },
    ],
  });
  assert.equal(parsed.length, 3);
  assert.deepEqual(parsed[0], {
    usd: 12.5,
    date: "2026-03-01",
    title: "Prizm silver",
    url: "https://www.ebay.com/itm/1",
  });
  assert.equal(parsed[1]?.date, null);
  assert.equal(parsed[1]?.url, null);
  assert.equal(parsed[1]?.usd, 4);
  assert.equal(parsed[2]?.title, "Gold");
  assert.equal(normalizeCompSales(JSON.stringify(parsed))?.length, 3);
  assert.equal(normalizeCompSales("nope"), null);
  assert.equal(normalizeCompSales([]), null);

  const mixed = [
    { usd: 10, date: "2026-01-01", title: "Listed", url: "https://ebay.com/1" },
    { usd: 99, date: null, title: "", url: "https://ebay.com/2" },
    { usd: 30, date: null, title: "No link", url: null },
    { usd: 20, date: null, title: "Also", url: "https://ebay.com/3" },
  ];
  assert.deepEqual(
    linkedCompSales(mixed).map((sale) => sale.usd),
    [10, 20],
  );
  assert.equal(compIsEstimate(mixed), true);
  assert.equal(compFromLinkedSales(mixed, 1.28), 19.2);

  const full = [
    { usd: 10, date: null, title: "A", url: "https://ebay.com/a" },
    { usd: 20, date: null, title: "B", url: "https://ebay.com/b" },
    { usd: 40, date: null, title: "C", url: "https://ebay.com/c" },
  ];
  assert.equal(compIsEstimate(full), false);
  assert.equal(impliedUsdToSgd(full, 32), 1.6);
  assert.equal(repriceAfterDrop(full, full.slice(0, 2), 32), 24);
  assert.equal(repriceAfterDrop(full, [], 32), null);
  assert.equal(impliedUsdToSgd([{ usd: 100, date: null, title: "A", url: "https://a.example/a" }], 1), null);
});

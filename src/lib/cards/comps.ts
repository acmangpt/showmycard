import { formatSgd } from "./logic.ts";
import type { CompSale } from "./types.ts";

export type SeenCard = {
  player: string;
  year: string;
  brand: string;
  product: string;
  subset: string;
  number: string;
  parallel: string;
  printRun: string;
  team: string;
  graded: boolean;
  company: string;
  grade: string;
  rookie: boolean;
  confidence: "high" | "medium" | "low";
  /** Checklist fields that were not on the photo. */
  guessed: string[];
};

export type CompQuote = {
  salesUsd: number[];
  guideUsd: number | null;
  guideLabel: string;
  sourceUrl: string;
};

export type AskSuggestion = {
  usd: number;
  askSgd: number;
  basis: "guide" | "sales";
  count: number;
};

const EMPTY: SeenCard = {
  player: "",
  year: "",
  brand: "",
  product: "",
  subset: "",
  number: "",
  parallel: "Base",
  printRun: "",
  team: "",
  graded: false,
  company: "",
  grade: "",
  rookie: false,
  confidence: "medium",
  guessed: [],
};

export function emptySeenCard(): SeenCard {
  return { ...EMPTY, guessed: [] };
}

function clean(value: unknown, max: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

function flag(value: unknown): boolean {
  return value === true || value === "true";
}

export function companyName(value: string): string {
  const match = /\b(PSA|BGS|SGC|CGC|TAG)\b/i.exec(value);
  return match ? match[1].toUpperCase() : "";
}

const GUESSED_FIELDS = ["year", "brand", "product", "subset", "number", "parallel", "rookie"] as const;

function parseGuessed(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const allowed = new Set<string>(GUESSED_FIELDS);
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string" || !allowed.has(item) || seen.has(item)) continue;
    seen.add(item);
  }
  return [...seen];
}

function gradeNumber(value: string): string {
  const match = /(\d{1,2}(?:\.\d)?)/.exec(value);
  return match?.[1] ?? "";
}

function asMoney(value: unknown): number | null {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value.replace(/[^0-9.]/g, ""))
        : NaN;
  if (!Number.isFinite(numeric) || numeric <= 0 || numeric >= 250_000) return null;
  return Math.round(numeric * 100) / 100;
}

export function extractJsonObject(text: string): unknown {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/.exec(text);
  const source = fenced?.[1] ?? text;
  const start = source.indexOf("{");
  const end = source.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("no json");
  const slice = source.slice(start, end + 1);
  try {
    return JSON.parse(slice) as unknown;
  } catch {
    return JSON.parse(slice.replace(/,\s*([}\]])/g, "$1")) as unknown;
  }
}

export function responseText(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const record = body as {
    output_text?: unknown;
    output?: unknown;
    choices?: { message?: { content?: unknown } }[];
  };
  const chunks: string[] = [];
  if (typeof record.output_text === "string") chunks.push(record.output_text);
  if (Array.isArray(record.output)) {
    for (const item of record.output) {
      if (!item || typeof item !== "object") continue;
      const content = (item as { content?: unknown }).content;
      if (typeof content === "string") chunks.push(content);
      if (!Array.isArray(content)) continue;
      for (const part of content) {
        if (typeof part === "string") chunks.push(part);
        else if (part && typeof part === "object" && typeof (part as { text?: unknown }).text === "string") {
          chunks.push((part as { text: string }).text);
        }
      }
    }
  }
  const choice = record.choices?.[0]?.message?.content;
  if (typeof choice === "string") chunks.push(choice);
  return chunks.join("\n").trim();
}

export function parseSeenCard(raw: unknown): SeenCard {
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const player = clean(record.player, 80)
    .replace(/\s+\(?rookie\)?$/i, "")
    .replace(/\s+\(?RC\)?$/i, "")
    .trim();
  const confidence = record.confidence === "high" || record.confidence === "low" ? record.confidence : "medium";
  const graded = flag(record.graded);
  const company = graded ? companyName(clean(record.company, 20)) : "";
  const grade = graded ? gradeNumber(clean(record.grade, 20)) : "";
  const parallel = clean(record.parallel, 40) || "Base";
  return {
    player,
    year: clean(record.year, 20),
    brand: clean(record.brand, 40),
    product: clean(record.product, 60),
    subset: clean(record.subset, 60),
    number: clean(record.number, 20).replace(/^#/, ""),
    parallel,
    printRun: clean(record.printRun, 12).replace(/^\//, ""),
    team: clean(record.team, 60),
    graded: graded && Boolean(grade),
    company,
    grade,
    rookie: flag(record.rookie),
    confidence,
    guessed: parseGuessed(record.guessed),
  };
}

export function parseCompQuote(raw: unknown): CompQuote {
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const sales: number[] = [];
  if (Array.isArray(record.salesUsd)) {
    for (const item of record.salesUsd) {
      const money = asMoney(typeof item === "object" && item ? (item as { usd?: unknown }).usd : item);
      if (money !== null) sales.push(money);
      if (sales.length >= 8) break;
    }
  }
  return {
    salesUsd: sales,
    guideUsd: asMoney(record.guideUsd),
    guideLabel: clean(record.guideLabel, 80),
    sourceUrl: clean(record.sourceUrl, 300),
  };
}

function saleDate(value: unknown): string | null {
  const text = clean(value, 20);
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}

function saleUrl(value: unknown): string | null {
  const text = clean(value, 300);
  return /^https?:\/\//i.test(text) ? text : null;
}

/** Completed sales from a price search. Blank titles and bad URLs are kept so they can be shown, not counted. */
export function parseCompSales(raw: unknown): CompSale[] {
  const record = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const list = Array.isArray(record.sales) ? record.sales : Array.isArray(record.salesUsd) ? record.salesUsd : [];
  const sales: CompSale[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const row = item as { usd?: unknown; price?: unknown; date?: unknown; title?: unknown; url?: unknown; sourceUrl?: unknown };
    const usd = asMoney(row.usd ?? row.price);
    if (usd === null) continue;
    sales.push({
      usd,
      date: saleDate(row.date),
      title: clean(row.title, 120),
      url: saleUrl(row.url ?? row.sourceUrl),
    });
    if (sales.length >= 8) break;
  }
  return sales;
}

export function normalizeCompSales(value: unknown): CompSale[] | null {
  const raw = typeof value === "string" ? safeJson(value) : value;
  const sales = parseCompSales({ sales: raw });
  return sales.length > 0 ? sales : null;
}

function safeJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

/** A sale counts toward the median only when it has a title and a source URL. */
export function linkedCompSales(sales: CompSale[]): CompSale[] {
  return sales.filter((sale) => sale.usd > 0 && sale.title.trim() !== "" && Boolean(sale.url?.trim()));
}

const PARALLEL_PHRASES = [
  "raywave refractor",
  "gold refractor",
  "silver prizm",
  "pink refractor",
  "green refractor",
  "orange refractor",
  "purple refractor",
  "blue refractor",
  "red refractor",
  "black refractor",
  "aqua refractor",
  "sepia refractor",
  "cracked ice",
  "printing plate",
  "x-fractor",
  "x fractor",
  "superfractor",
  "raywave",
  "refractor",
  "prizm",
  "silver",
  "gold",
  "pink",
  "green",
  "orange",
  "purple",
  "aqua",
  "teal",
  "sepia",
  "ruby",
  "sapphire",
  "violet",
  "emerald",
  "mojo",
  "disco",
  "shimmer",
  "camo",
  "hyper",
  "lava",
  "holo",
  "scope",
  "ice",
  "wave",
];

function cardNumbersInTitle(title: string): string[] {
  const stripped = title
    .replace(/\b(?:19|20)\d{2}-\d{2}\b/g, " ")
    .replace(/\b(?:19|20)\d{2}\b/g, " ")
    .replace(/\b(?:PSA|BGS|SGC|CGC|TAG)\s*\d{1,2}(?:\.\d)?\b/gi, " ")
    .replace(/(?<!#)\b\d{1,4}\s*\/\s*\d{1,4}\b/g, " ")
    .replace(/\/\s*\d{1,4}\b/g, " ")
    .replace(/\b(?:of|out of)\s+\d{1,4}\b/gi, " ");
  const found = new Set<string>();
  for (const match of stripped.matchAll(/#\s*(\d{1,4}[a-z]?)\b/gi)) found.add((match[1] ?? "").toLowerCase());
  for (const match of stripped.matchAll(/\b(?:no\.?|number)\s*#?\s*(\d{1,4}[a-z]?)\b/gi)) {
    found.add((match[1] ?? "").toLowerCase());
  }
  if (found.size === 0) {
    for (const match of stripped.matchAll(/\b(\d{1,4})\b/g)) found.add(match[1] ?? "");
  }
  return [...found].filter(Boolean);
}

function parallelPhrases(title: string): string[] {
  const phrasesByLength = [...PARALLEL_PHRASES].sort((a, b) => b.length - a.length);
  const text = title.toLowerCase();
  const found: string[] = [];
  let index = 0;
  while (index < text.length) {
    let match = "";
    for (const phrase of phrasesByLength) {
      if (!text.startsWith(phrase, index)) continue;
      const before = index === 0 || !/[a-z0-9]/.test(text[index - 1] ?? "");
      const afterAt = index + phrase.length;
      const after = afterAt >= text.length || !/[a-z0-9]/.test(text[afterAt] ?? "");
      if (before && after) {
        match = phrase;
        break;
      }
    }
    if (match) {
      found.push(match);
      index += match.length;
    } else {
      index += 1;
    }
  }
  return found;
}

function parallelConflicts(formParallel: string, title: string): boolean {
  const wanted = formParallel.trim().toLowerCase().replace(/\s+/g, " ");
  if (!wanted || wanted === "base") return false;
  const phrases = parallelPhrases(title);
  if (phrases.length === 0) return false;
  return phrases.some((phrase) => {
    if (phrase === wanted) return false;
    if (wanted.includes(phrase) && !GENERIC_FINISH.has(phrase)) return false;
    return true;
  });
}

function parallelShown(formParallel: string, title: string): boolean {
  const wanted = formParallel.trim().toLowerCase().replace(/\s+/g, " ");
  if (!wanted || wanted === "base") return true;
  const text = ` ${title.toLowerCase().replace(/\s+/g, " ")} `;
  if (text.includes(` ${wanted} `) && !parallelConflicts(formParallel, title)) return true;
  const phrases = parallelPhrases(title);
  if (phrases.length === 0 || parallelConflicts(formParallel, title)) return false;
  return phrases.some((phrase) => phrase === wanted || (wanted.includes(phrase) && !GENERIC_FINISH.has(phrase)));
}

/** Drop sales that do not show this card's number and parallel, or a slab when this card is raw. */
export function filterCompSales(
  sales: CompSale[],
  input: { number: string; parallel: string; raw: boolean },
): CompSale[] {
  const wanted = input.number.trim().replace(/^#/, "").toLowerCase();
  return sales.filter((sale) => {
    const title = sale.title ?? "";
    if (input.raw && /\b(PSA|BGS|SGC|CGC)\b/i.test(title)) return false;
    if (wanted) {
      const numbers = cardNumbersInTitle(title);
      if (!numbers.includes(wanted) || numbers.some((number) => number !== wanted)) return false;
    }
    if (!parallelShown(input.parallel, title)) return false;
    return true;
  });
}

export function compIsEstimate(sales: CompSale[]): boolean {
  return linkedCompSales(sales).length < 3;
}

export function compFromLinkedSales(sales: CompSale[], usdToSgd: number): number | null {
  return medianSalesComp(
    linkedCompSales(sales).map((sale) => sale.usd),
    usdToSgd,
  )?.compSgd ?? null;
}

/** Rate implied by the current comp, so removing a sale does not jump to a new exchange rate. */
export function impliedUsdToSgd(sales: CompSale[], compSgd: number | null): number | null {
  if (!(compSgd && compSgd > 0)) return null;
  const medianUsd = medianSalesComp(
    linkedCompSales(sales).map((sale) => sale.usd),
    1,
  )?.medianUsd;
  if (!medianUsd) return null;
  const rate = compSgd / medianUsd;
  return rate > 0.5 && rate < 3 ? rate : null;
}

export function repriceAfterDrop(
  before: CompSale[],
  after: CompSale[],
  compSgd: number | null,
): number | null {
  const rate = impliedUsdToSgd(before, compSgd) ?? 1.28;
  return compFromLinkedSales(after, rate);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function titleSlug(slug: string): string {
  const small = new Set(["of", "the", "and", "in", "a"]);
  const acronym = new Set(["nba", "nfl", "mlb", "nhl", "wnba", "ufc", "rc", "ssp"]);
  return slug
    .split("-")
    .filter(Boolean)
    .map((word, index) => {
      if (/^\d/.test(word)) return word;
      if (acronym.has(word)) return word.toUpperCase();
      if (index > 0 && small.has(word)) return word;
      return word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(" ");
}

/** Fill a missing set from a price-guide URL when the model only returned the price. */
export function enrichFromSource(card: SeenCard, sourceUrl: string): SeenCard {
  const next = { ...card };
  let decoded = sourceUrl;
  try {
    decoded = decodeURIComponent(sourceUrl);
  } catch {
    decoded = sourceUrl;
  }
  const path = (decoded.split(/[?#]/)[0] ?? decoded).replace(/\/+$/, "");
  const match = /cards-([a-z0-9-]+?)(?:\/([a-z0-9-]+))?$/i.exec(path);
  if (!match || !/sportscardspro|130point/i.test(path)) return next;
  const setSlug = match[1].toLowerCase();
  const cardSlug = (match[2] ?? "").toLowerCase();
  const subsetSlug = slugify(next.subset);
  const productSlugGuess = slugify(next.product);
  let productSlug = setSlug;
  if (subsetSlug && setSlug.endsWith(`-${subsetSlug}`)) {
    productSlug = setSlug.slice(0, -(subsetSlug.length + 1));
  } else if (!subsetSlug && productSlugGuess && setSlug.endsWith(`-${productSlugGuess}`)) {
    productSlug = setSlug.slice(0, -(productSlugGuess.length + 1));
    next.subset = next.product;
  }
  const productMissing = !next.product || slugify(next.product) === slugify(next.subset);
  if (productMissing && productSlug) {
    const titled = titleSlug(productSlug);
    if (titled && slugify(titled) !== slugify(next.subset)) {
      next.product = titled;
      if (next.year && titled.toLowerCase().startsWith(next.year.toLowerCase())) next.year = "";
      if (next.brand && titled.toLowerCase().includes(next.brand.toLowerCase())) next.brand = "";
    }
  }
  if (!next.number) {
    const tail = cardSlug.split("-").pop() ?? "";
    if (/\d/.test(tail)) next.number = tail;
  }
  return next;
}

const MAKERS = ["Upper Deck", "Topps", "Panini", "Bowman", "Donruss", "Fleer", "Leaf"] as const;

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function preferYear(current: string, next: string): string {
  if (!current) return next;
  if (current.slice(0, 4) === next.slice(0, 4)) return current.includes("-") ? current : next.includes("-") ? next : current;
  return current.length >= next.length ? current : next;
}

/** One season, the manufacturer, and the rest of the product line. Drops a repeated year like "2025" next to "2025-26". */
export function normalizeIdentity<T extends { year: string; brand: string; product: string }>(card: T): T {
  const source = [card.year, card.brand, card.product]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
  if (!source) return card;
  const years = [...source.matchAll(/\b((?:19|20)\d{2}(?:-\d{2})?)\b/g)].map((match) => match[1] ?? "");
  let year = "";
  for (const item of years) {
    if (item) year = preferYear(year, item);
  }
  let rest = source;
  if (year) {
    rest = rest.replace(new RegExp(`\\b${escapeRegExp(year)}\\b`, "gi"), " ");
    rest = rest.replace(new RegExp(`\\b${year.slice(0, 4)}\\b`, "g"), " ");
  }
  rest = rest.replace(/\s+/g, " ").trim();
  let brand = "";
  for (const name of MAKERS) {
    if (new RegExp(`\\b${escapeRegExp(name)}\\b`, "i").test(rest)) {
      brand = name;
      rest = rest.replace(new RegExp(`\\b${escapeRegExp(name)}\\b`, "gi"), " ").replace(/\s+/g, " ").trim();
      break;
    }
  }
  return { ...card, year, brand, product: rest };
}

function cutsProduct(current: string, incoming: string): boolean {
  const a = current.trim().toLowerCase();
  const b = incoming.trim().toLowerCase();
  if (!a || !b || a === b) return false;
  if (a.includes(b) && b.length < a.length) return true;
  return MAKERS.some((name) => name.toLowerCase() === b);
}

function preferProduct(current: string, incoming: string): string {
  const a = current.trim();
  const b = incoming.trim();
  if (!b) return a;
  if (!a) return b;
  const al = a.toLowerCase();
  const bl = b.toLowerCase();
  if (al === bl || al.includes(bl)) return a;
  if (bl.includes(al)) return b;
  return a;
}

const GENERIC_FINISH = new Set(["refractor", "prizm", "holo", "parallel", "wave", "wave refractor", "refractors"]);

/** A specific finish the photo actually showed. A generic word such as Refractor is not one. */
export function printedParallel(value: string): string {
  const text = value.trim();
  const key = text.toLowerCase();
  if (!key || key === "base" || key === "unknown" || key === "n/a" || key === "?") return "";
  if (GENERIC_FINISH.has(key)) return "";
  return text;
}

function finishConfirmed(photo: string, found: string): boolean {
  const seen = photo.trim().toLowerCase();
  const named = found.trim().toLowerCase();
  if (!named || named === "base") return false;
  if (!seen || seen === "base" || seen === named) return true;
  return named.includes(seen) && named.length > seen.length;
}

function setHead(card: { year: string; brand: string; product: string }): string {
  const named = normalizeIdentity(card);
  return [named.year, named.brand, named.product]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

export function formatCardSet(card: Pick<SeenCard, "year" | "brand" | "product" | "subset" | "parallel">): string {
  const head = setHead(card);
  const subset = card.subset.trim();
  const parallel = card.parallel.trim();
  const parts = [head];
  if (subset && !head.toLowerCase().includes(subset.toLowerCase())) parts.push(subset);
  if (
    parallel &&
    parallel.toLowerCase() !== "base" &&
    !head.toLowerCase().includes(parallel.toLowerCase()) &&
    subset.toLowerCase() !== parallel.toLowerCase()
  ) {
    parts.push(parallel);
  }
  return parts.filter(Boolean).join(" · ");
}

/** Set line for the form: year, brand, product, and insert. Parallel stays in its own field. */
export function formatSetField(card: Pick<SeenCard, "year" | "brand" | "product" | "subset">): string {
  const head = setHead(card);
  const subset = card.subset.trim();
  if (subset && !head.toLowerCase().includes(subset.toLowerCase())) {
    return [head, subset].filter(Boolean).join(" · ");
  }
  return head;
}

export function formatParallelField(card: Pick<SeenCard, "parallel">): string {
  const parallel = card.parallel.trim();
  if (!parallel || parallel.toLowerCase() === "base") return "";
  return parallel;
}

export function formatCardNumber(card: Pick<SeenCard, "number" | "printRun">): string {
  const number = card.number.trim().replace(/^#/, "");
  const run = card.printRun.trim().replace(/^\//, "");
  if (!number) return run ? `/${run}` : "";
  if (!run || number.includes("/")) return number;
  return `${number}/${run}`;
}

/** One line for the photo read, e.g. "2025-26 Topps Chrome Update #154 Kon Knueppel RC Raywave Refractor · Not graded". */
export function formatReadTitle(
  card: Pick<SeenCard, "year" | "brand" | "product" | "number" | "player" | "rookie" | "parallel" | "graded" | "company" | "grade">,
): string {
  const setName = setHead(card);
  const number = card.number.trim().replace(/^#/, "");
  const parallel = card.parallel.trim();
  const parts = [
    setName,
    number ? `#${number}` : "",
    card.player.trim(),
    card.rookie ? "RC" : "",
    parallel && parallel.toLowerCase() !== "base" ? parallel : "",
  ].filter(Boolean);
  const head = parts.join(" ");
  const grade = gradeLabel(card);
  const shown = grade === "Raw" ? "Not graded" : grade;
  return head ? `${head} · ${shown}` : shown;
}

const CHECKLIST_KEYS = ["year", "brand", "product", "subset"] as const;

/** Fill a missing year, brand, product, or insert from a checklist and mark those guessed.
 * Card number and parallel stay what the photo showed. A number that was not printed stays empty.
 * A generic pattern word is not a named parallel. */
export function fillFromChecklist(photo: SeenCard, found: SeenCard, _parallelUnread: boolean): SeenCard {
  const seen = normalizeIdentity(photo);
  const checklist = normalizeIdentity(found);
  const next: SeenCard = { ...seen, guessed: [] };
  const guessed = seen.guessed.filter((key) => key !== "number" && key !== "parallel");
  for (const key of CHECKLIST_KEYS) {
    const photoValue = seen[key].trim();
    const foundValue = checklist[key].trim();
    if (!foundValue) continue;
    if (!photoValue) {
      next[key] = foundValue;
      if (!guessed.includes(key)) guessed.push(key);
      continue;
    }
    if (
      key === "year" &&
      seen.guessed.includes("year") &&
      !photoValue.includes("-") &&
      foundValue.includes("-") &&
      foundValue.startsWith(photoValue.slice(0, 4))
    ) {
      next.year = foundValue;
    }
  }
  const fuller = preferProduct(next.product, checklist.product);
  if (fuller && fuller.toLowerCase() !== next.product.trim().toLowerCase()) {
    next.product = fuller;
    if (!guessed.includes("product")) guessed.push("product");
  }
  next.number = seen.guessed.includes("number") ? "" : seen.number.trim().replace(/^#/, "");
  next.parallel = seen.guessed.includes("parallel") ? "Base" : printedParallel(seen.parallel) || "Base";
  next.rookie = seen.rookie;
  next.guessed = guessed;
  next.player = photo.player;
  next.graded = photo.graded;
  next.company = photo.company;
  next.grade = photo.grade;
  next.confidence = photo.confidence;
  return normalizeIdentity(next);
}

export type AutoFields = { name: string; set: string; number: string; ask: string; comp: string };

/** Fill blank fields, and replace a previous automatic value. Leave anything the user typed. */
export function pickAutoFields(
  current: AutoFields,
  previous: AutoFields,
  incoming: AutoFields,
  mode: "fill" | "replace",
): AutoFields {
  const next = { ...current };
  for (const field of ["name", "set", "number", "ask", "comp"] as const) {
    const value = incoming[field].trim();
    if (!value) continue;
    const owned = !current[field].trim() || current[field] === previous[field];
    if (mode === "replace" || owned) next[field] = value;
  }
  return next;
}

export function gradeLabel(card: Pick<SeenCard, "graded" | "company" | "grade">): string {
  if (!card.graded) return "Raw";
  return [card.company, card.grade].filter(Boolean).join(" ") || "Graded";
}

/** Sold-listing query. Names the number and parallel whenever they are set. */
export function priceSearchQuery(
  card: Pick<SeenCard, "year" | "brand" | "product" | "subset" | "player" | "number" | "parallel" | "graded" | "company" | "grade">,
): string {
  const number = card.number.trim().replace(/^#/, "");
  const parallel = card.parallel.trim();
  const finish = parallel && parallel.toLowerCase() !== "base" ? parallel : "";
  const grade = card.graded ? gradeLabel(card) : "raw";
  return [card.year, card.brand, card.product, card.subset, card.player, number ? `#${number}` : "", finish, grade, "sold"]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");
}

export const NO_MATCHING_SALES_NOTE = "No matching sales found. See eBay sold prices, then type the comp.";

/** Brief for the pricing search. The card number and parallel, when set, are the search. */
export function buildPricePrompt(
  card: Pick<
    SeenCard,
    "year" | "brand" | "product" | "subset" | "player" | "number" | "parallel" | "printRun" | "graded" | "company" | "grade" | "team" | "rookie"
  >,
): string {
  const grade = gradeLabel(card);
  const query = priceSearchQuery(card);
  const number = card.number.trim().replace(/^#/, "");
  const parallel = card.parallel.trim();
  const namedParallel = Boolean(parallel && parallel.toLowerCase() !== "base");
  const locks = [
    number
      ? `The card number is #${number}. Every sale title must show #${number}. Do not use any other number.`
      : "",
    namedParallel
      ? `The parallel is ${parallel}. Every sale title must show ${parallel}. Do not use Base or any other parallel.`
      : "No parallel was named, so this is the base card. Do not use a color parallel or a serial price.",
  ]
    .filter(Boolean)
    .join(" ");
  return `Find completed sold listings for this exact sports card. Use at most 4 web searches, then stop.

Search this query first, as written, and do not change it: ${query}
The first web search must use that text exactly.

${locks}
Grade to price: ${grade}. Price ungraded cards when the grade is Raw, otherwise that exact grade. Do not price a slab when the grade is Raw.

What to price:
- Player: ${card.player || "unknown"}
- Team: ${card.team || "unknown"}
- Year: ${card.year || "unknown"}
- Brand: ${card.brand || "unknown"}
- Product: ${card.product || "unknown"}
- Insert / subset: ${card.subset || "none"}
- Number: ${number ? `#${number}` : "not set"}
- Parallel: ${namedParallel ? parallel : "Base"}${card.printRun ? ` /${card.printRun}` : ""}
- Rookie mark: ${card.rookie ? "yes" : "no"}

Return JSON only:
{"player":"","year":"","brand":"","product":"","subset":"","number":"${number}","parallel":"${namedParallel ? parallel : "Base"}","printRun":"","sales":[{"usd":0,"date":"","title":"","url":""}],"guideUsd":null,"guideLabel":"","sourceUrl":""}
sales is up to 6 completed sales you actually saw for the search query, excluding shipping. Keep a sale only when its title shows ${number ? `#${number}` : "this card"}${namedParallel ? ` and ${parallel}` : ""}. Leave out every other number and every other parallel. Each sale needs the USD price, the date as YYYY-MM-DD when the page showed one (otherwise ""), the listing title, and the listing URL.
Do not invent a sale, a date, a title, or a URL. If none of the listings match, return [] for sales.
guideUsd is a price-guide value for this exact card and grade, or null. Do not use a guide for a different number or parallel.
sourceUrl is the page you read the price from.`;
}

/** Keep the photo's grade. Fill in set details the front of the card often hides. */
export function mergeIdentity(seen: SeenCard, found: SeenCard): SeenCard {
  const next: SeenCard = { ...seen };
  for (const key of ["year", "brand", "product", "subset", "number", "team"] as const) {
    const incoming = found[key].trim();
    if (!incoming) continue;
    if (key === "number" && seen.number.trim() && !seen.guessed.includes("number")) continue;
    if (key === "product" && cutsProduct(seen.product, incoming)) continue;
    next[key] = incoming;
  }
  if (!seen.player.trim() && found.player.trim()) next.player = found.player.trim();
  const sawParallel = seen.parallel.trim() && seen.parallel.trim().toLowerCase() !== "base";
  if (sawParallel) {
    const finish = found.parallel.trim();
    if (
      finish &&
      finish.toLowerCase() !== "base" &&
      (seen.guessed.includes("parallel") || finishConfirmed(seen.parallel, finish))
    ) {
      next.parallel = finish;
    }
    if (found.printRun.trim()) next.printRun = found.printRun.trim();
  } else {
    next.parallel = "Base";
    next.printRun = seen.printRun.trim();
  }
  next.graded = seen.graded;
  next.company = seen.company;
  next.grade = seen.grade;
  return next;
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const value = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  return Math.round(value * 100) / 100;
}

/** Ask is comp plus 20%, to the nearest dollar, and never under S$1. */
export function askFromComp(compSgd: number): number {
  if (!(compSgd > 0)) return 0;
  return Math.max(1, Math.round(compSgd * 1.2));
}

/** Median recent sale in S$, plus the ask that follows from it. Null when there are no sales. */
export function medianSalesComp(
  salesUsd: number[],
  usdToSgd: number,
): { medianUsd: number; compSgd: number; askSgd: number; count: number } | null {
  const sales = salesUsd.filter((value) => value > 0);
  if (sales.length === 0 || !(usdToSgd > 0)) return null;
  const medianUsd = median(sales);
  const compSgd = Math.round(medianUsd * usdToSgd * 100) / 100;
  if (!(compSgd > 0)) return null;
  return { medianUsd, compSgd, askSgd: askFromComp(compSgd), count: sales.length };
}

export function compSalesHint(count: number, medianUsd: number): string {
  const noun = count === 1 ? "sale" : "sales";
  return `Median of ${count} recent ${noun} (${formatUsd(medianUsd)}).`;
}

function tightSales(sales: number[]): number[] | null {
  if (sales.length === 0) return null;
  if (sales.length === 1) return sales;
  const sorted = [...sales].sort((a, b) => a - b);
  const spreadOk = (values: number[]) => values[values.length - 1] / values[0] <= 6;
  if (spreadOk(sorted)) return sorted;
  if (sorted.length >= 4) {
    const cut = Math.floor(sorted.length / 4);
    const trimmed = sorted.slice(cut, sorted.length - cut);
    if (trimmed.length >= 2 && spreadOk(trimmed)) return trimmed;
  }
  return null;
}

/** Round a converted comp up to a booth-friendly asking price. */
export function roundAskUp(sgd: number): number {
  if (!(sgd > 0)) return 0;
  const step = sgd < 20 ? 1 : sgd < 100 ? 5 : sgd < 400 ? 10 : sgd < 1_000 ? 25 : 50;
  const rounded = Math.ceil((sgd - 1e-6) / step) * step;
  return Math.round(rounded);
}

export function suggestAsk(input: {
  graded: boolean;
  guideUsd: number | null;
  salesUsd: number[];
  usdToSgd: number;
}): AskSuggestion | null {
  const rate = input.usdToSgd;
  if (!(rate > 0)) return null;
  const sales = tightSales(input.salesUsd);
  const guide = input.guideUsd;
  const salesMedian = sales ? median(sales) : null;
  let basis: "guide" | "sales" | null = null;
  let usd = 0;
  if (guide && salesMedian && !input.graded && sales && sales.length >= 4 && guide > salesMedian * 8) {
    basis = "sales";
    usd = salesMedian;
  } else if (guide) {
    basis = "guide";
    usd = guide;
  } else if (sales && salesMedian) {
    basis = "sales";
    usd = salesMedian;
  }
  if (!basis || !(usd > 0)) return null;
  const askSgd = roundAskUp(usd * rate);
  if (!(askSgd > 0)) return null;
  return { usd, askSgd, basis, count: sales?.length ?? 0 };
}

export function sourceLabel(url: string, guideLabel: string): string {
  const host = url.toLowerCase();
  if (host.includes("sportscardspro")) return "SportsCardsPro";
  if (host.includes("130point")) return "130point";
  if (host.includes("ebay")) return "eBay";
  if (host.includes("comc")) return "COMC";
  if (guideLabel.trim()) return guideLabel.trim();
  return "";
}

export function formatUsd(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `US$${rounded}` : `US$${rounded.toFixed(2)}`;
}

export function compSummary(input: {
  suggestion: AskSuggestion | null;
  usdToSgd: number;
  approximate: boolean;
  grade: string;
  source: string;
}): string {
  const grade = input.grade.trim() || "Raw";
  if (!input.suggestion) {
    return `No matching ${grade === "Raw" ? "raw" : grade} sales turned up, so the asking price was left blank. Cost stays empty.`;
  }
  const { suggestion } = input;
  const converted = formatSgd(Math.round(suggestion.usd * input.usdToSgd * 100) / 100);
  const rateNote = input.approximate ? ", using an approximate exchange rate" : "";
  const where =
    suggestion.basis === "guide"
      ? `${grade === "Raw" ? "an ungraded" : `a ${grade}`} guide of ${formatUsd(suggestion.usd)}${input.source ? ` on ${input.source}` : ""}`
      : `the median of ${suggestion.count} recent sale${suggestion.count === 1 ? "" : "s"}, ${formatUsd(suggestion.usd)}${input.source ? ` on ${input.source}` : ""}`;
  return `Asking price ${formatSgd(suggestion.askSgd)} from ${where} (about ${converted}${rateNote}). Cost left empty.`;
}

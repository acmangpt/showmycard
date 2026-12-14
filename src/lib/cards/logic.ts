import type { CardRecord, ImportRow } from "@/lib/cards/types";

export const CSV_COLUMNS = [
  "code",
  "name",
  "set",
  "number",
  "grade",
  "cost",
  "ask",
  "floor",
  "notes",
] as const;

export const GRADE_COMPANIES = ["PSA", "BGS", "SGC", "CGC", "TAG"] as const;
export type GradeCompany = (typeof GRADE_COMPANIES)[number];
export type GradeKind = "raw" | "graded";
export type StatusFilter = "all" | "raw" | "graded" | "sold" | "unsold";
export type SortKey = "code" | "price" | "name";
export type SortDir = "asc" | "desc";

const moneyFormat = new Intl.NumberFormat("en-SG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatSgd(value: number): string {
  const sign = value < 0 ? "-" : "";
  return `${sign}S$${moneyFormat.format(Math.abs(value))}`;
}

/** A blank floor is stored as 0. Zero is not a real lowest price. */
export function hasFloor(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

export function formatFloor(value: number): string {
  return hasFloor(value) ? formatSgd(value) : "—";
}

export function parseMoney(raw: string): number | null {
  let text = raw.trim();
  if (!text) return 0;
  text = text.replace(/^sgd/i, "").replace(/^s\$/i, "").trim();
  text = text.replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const value = Number(text);
  if (!Number.isFinite(value) || value < 0 || value > 1_000_000_000) return null;
  return Math.round(value * 100) / 100;
}

export function moneyToField(value: number): string {
  if (!value) return "";
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

export function sumMoney(values: number[]): number {
  const cents = values.reduce((total, value) => total + Math.round(value * 100), 0);
  return cents / 100;
}

export function cardGoneLabel(card: CardRecord): "Sold" | "Traded" | null {
  if (!card.sold) return null;
  return card.disposition === "traded" ? "Traded" : "Sold";
}

export function discountedTotal(askSum: number, mode: "percent" | "amount", discount: number): number {
  const askCents = Math.round(askSum * 100);
  if (mode === "percent") {
    const percent = Math.min(100, Math.max(0, discount));
    return Math.round((askCents * (100 - percent)) / 100) / 100;
  }
  const off = Math.min(askCents, Math.max(0, Math.round(discount * 100)));
  return (askCents - off) / 100;
}

/** Split `total` across asks. The shares sum to `total` exactly, in cents. */
export function allocateSale(asks: number[], total: number): number[] {
  const totalCents = Math.round(total * 100);
  const askCents = asks.map((ask) => Math.max(0, Math.round(ask * 100)));
  if (askCents.length === 0) return [];
  const askSum = askCents.reduce((sum, value) => sum + value, 0);
  if (askSum === 0) {
    const base = Math.floor(totalCents / askCents.length);
    let extra = totalCents - base * askCents.length;
    return askCents.map(() => {
      const cents = base + (extra > 0 ? 1 : 0);
      if (extra > 0) extra -= 1;
      return cents / 100;
    });
  }
  const raw = askCents.map((ask) => (totalCents * ask) / askSum);
  const floors = raw.map((value) => Math.floor(value));
  let leftover = totalCents - floors.reduce((sum, value) => sum + value, 0);
  const ranked = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  const cents = [...floors];
  for (const item of ranked) {
    if (leftover <= 0) break;
    cents[item.index] += 1;
    leftover -= 1;
  }
  return cents.map((value) => value / 100);
}

export function isRawGrade(grade: string): boolean {
  const text = grade.trim().toLowerCase();
  return text === "" || text === "raw";
}

export function normalizeGrade(grade: string): string {
  const text = grade.trim();
  if (isRawGrade(text)) return "Raw";
  const match = /^(PSA|BGS|SGC|CGC|TAG)\b\s*(.*)$/i.exec(text);
  if (!match) return text;
  const company = match[1].toUpperCase();
  const value = match[2].trim();
  return value ? `${company} ${value}` : company;
}

export function splitGrade(grade: string): {
  kind: GradeKind;
  company: GradeCompany;
  value: string;
} {
  const normalized = normalizeGrade(grade);
  if (isRawGrade(normalized)) return { kind: "raw", company: "PSA", value: "" };
  const match = /^(PSA|BGS|SGC|CGC|TAG)\b\s*(.*)$/i.exec(normalized);
  if (match) {
    return {
      kind: "graded",
      company: match[1].toUpperCase() as GradeCompany,
      value: match[2].trim(),
    };
  }
  return { kind: "graded", company: "PSA", value: normalized };
}

export function joinGrade(kind: GradeKind, company: GradeCompany, value: string): string {
  if (kind === "raw") return "Raw";
  const trimmed = value.trim();
  return trimmed ? `${company} ${trimmed}` : company;
}

/** eBay completed listings for this card. Skips empty parts. No API. */
export function ebaySoldUrl(input: {
  set: string;
  player: string;
  number: string;
  parallel?: string;
  grade?: string;
  /** Saved cards tuck the parallel on the end of the set, after " · ". */
  parallelInSet?: boolean;
}): string {
  const segments = input.set
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
  const head = segments[0] ?? "";
  const yearMatch = /^(\d{4}(?:-\d{2})?)\s+(.+)$/.exec(head);
  const year = yearMatch?.[1] ?? "";
  const product = (yearMatch?.[2] ?? head).trim();
  const named = input.parallel?.trim() ?? "";
  const stored = input.parallelInSet && segments.length > 1 ? (segments[segments.length - 1] ?? "") : "";
  const parallel = named || stored;
  const number = input.number.trim().replace(/^#/, "");
  const grade = input.grade?.trim() ?? "";
  const parts = [
    year,
    product,
    input.player.trim(),
    number ? `#${number}` : "",
    parallel && parallel.toLowerCase() !== "base" ? parallel : "",
    grade && !isRawGrade(grade) ? grade : "",
  ].filter((part) => part.trim());
  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(parts.join(" "))}&LH_Sold=1&LH_Complete=1`;
}

export function nextCode(codes: Iterable<string>): string {
  let max = 0;
  for (const code of codes) {
    const match = /^a(\d+)$/i.exec(code.trim());
    if (!match) continue;
    const value = Number(match[1]);
    if (Number.isSafeInteger(value) && value > max) max = value;
  }
  return `A${max + 1}`;
}

export function codeOwner(
  cards: CardRecord[],
  code: string,
  ignoreId?: string,
): CardRecord | undefined {
  const key = code.trim().toLowerCase();
  if (!key) return undefined;
  return cards.find((card) => card.id !== ignoreId && card.code.trim().toLowerCase() === key);
}

export function filterCards(
  cards: CardRecord[],
  query: string,
  filter: StatusFilter,
): CardRecord[] {
  const needle = query.trim().toLowerCase();
  return cards.filter((card) => {
    if (needle) {
      const haystack = `${card.code} ${card.name}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    if (filter === "raw") return isRawGrade(card.grade);
    if (filter === "graded") return !isRawGrade(card.grade);
    if (filter === "sold") return card.sold;
    if (filter === "unsold") return !card.sold;
    return true;
  });
}

export function sortCards(cards: CardRecord[], key: SortKey, dir: SortDir): CardRecord[] {
  const sign = dir === "asc" ? 1 : -1;
  return [...cards].sort((a, b) => {
    let compare = 0;
    if (key === "name") compare = a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
    else if (key === "price") compare = a.ask - b.ask;
    else compare = compareCode(a.code, b.code);
    if (compare === 0 && key !== "code") compare = compareCode(a.code, b.code);
    return compare * sign;
  });
}

function compareCode(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

export function parseCsv(text: string): string[][] {
  const source = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  let index = 0;

  const endRow = () => {
    row.push(cell);
    if (row.some((value) => value.trim() !== "")) rows.push(row);
    row = [];
    cell = "";
  };

  while (index < source.length) {
    const char = source[index];
    if (quoted) {
      if (char === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 2;
          continue;
        }
        quoted = false;
        index += 1;
        continue;
      }
      cell += char;
      index += 1;
      continue;
    }
    if (char === '"') {
      quoted = true;
      index += 1;
      continue;
    }
    if (char === ",") {
      row.push(cell);
      cell = "";
      index += 1;
      continue;
    }
    if (char === "\r") {
      if (source[index + 1] === "\n") index += 2;
      else index += 1;
      endRow();
      continue;
    }
    if (char === "\n") {
      index += 1;
      endRow();
      continue;
    }
    cell += char;
    index += 1;
  }

  if (cell.length > 0 || row.length > 0) endRow();
  return rows;
}

export function parseImport(text: string): { rows: ImportRow[]; errors: string[] } | { fatal: string } {
  const table = parseCsv(text);
  if (table.length === 0) return { fatal: "That file is empty." };

  const header = table[0].map((value) => value.trim().toLowerCase());
  const indexOf = new Map<string, number>();
  header.forEach((name, index) => {
    if (name && !indexOf.has(name)) indexOf.set(name, index);
  });

  const missing = CSV_COLUMNS.filter((column) => !indexOf.has(column));
  if (missing.length > 0) {
    return {
      fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Use code, name, set, number, grade, cost, ask, floor, notes.`,
    };
  }

  const rows: ImportRow[] = [];
  const errors: string[] = [];
  const hasComp = indexOf.has("comp_price");
  const cell = (line: string[], column: (typeof CSV_COLUMNS)[number]) =>
    (line[indexOf.get(column) ?? -1] ?? "").trim();
  const compCell = (line: string[]) => (line[indexOf.get("comp_price") ?? -1] ?? "").trim();

  for (let index = 1; index < table.length; index += 1) {
    const line = table[index];
    const rowNumber = index + 1;
    if (line.every((value) => value.trim() === "")) continue;
    const name = cell(line, "name");
    const cost = parseMoney(cell(line, "cost"));
    const ask = parseMoney(cell(line, "ask"));
    const floor = parseMoney(cell(line, "floor"));
    if (!name) {
      errors.push(`Row ${rowNumber}: name is empty.`);
      continue;
    }
    if (cost === null) {
      errors.push(`Row ${rowNumber}: cost is not a number.`);
      continue;
    }
    if (ask === null) {
      errors.push(`Row ${rowNumber}: ask is not a number.`);
      continue;
    }
    if (floor === null) {
      errors.push(`Row ${rowNumber}: floor is not a number.`);
      continue;
    }
    let comp: number | null = null;
    if (hasComp) {
      const rawComp = compCell(line);
      if (rawComp) {
        const parsed = parseMoney(rawComp);
        if (parsed === null) {
          errors.push(`Row ${rowNumber}: comp_price is not a number.`);
          continue;
        }
        comp = parsed > 0 ? parsed : null;
      }
    }
    rows.push({
      code: cell(line, "code"),
      name,
      set: cell(line, "set"),
      number: cell(line, "number"),
      grade: normalizeGrade(cell(line, "grade")),
      cost,
      ask,
      comp: hasComp ? comp : undefined,
      floor,
      notes: cell(line, "notes"),
    });
  }

  return { rows, errors };
}

function signature(card: CardRecord): string {
  return [
    card.code,
    card.name,
    card.set,
    card.number,
    card.grade,
    card.cost,
    card.ask,
    card.comp ?? "",
    card.floor,
    card.notes,
  ].join("\u0001");
}

export function applyImport(
  existing: CardRecord[],
  rows: ImportRow[],
  now: number,
  createId: () => string = () => crypto.randomUUID(),
): { cards: CardRecord[]; added: number; updated: number } {
  const byId = new Map(existing.map((card) => [card.id, card]));
  const byCode = new Map(existing.map((card) => [card.code.trim().toLowerCase(), card.id]));
  const used = new Set(byCode.keys());

  const remember = (card: CardRecord) => {
    byId.set(card.id, card);
    byCode.set(card.code.trim().toLowerCase(), card.id);
    used.add(card.code.trim().toLowerCase());
  };

  for (const row of rows) {
    const wanted = row.code.trim();
    const existingId = wanted ? byCode.get(wanted.toLowerCase()) : undefined;
    if (existingId) {
      const current = byId.get(existingId);
      if (!current) continue;
      const next: CardRecord = {
        ...current,
        name: row.name.trim(),
        set: row.set.trim(),
        number: row.number.trim(),
        grade: normalizeGrade(row.grade),
        cost: row.cost,
        ask: row.ask,
        comp: row.comp === undefined ? (current.comp ?? null) : row.comp,
        floor: row.floor,
        notes: row.notes.trim(),
      };
      if (signature(next) !== signature(current)) remember({ ...next, updatedAt: now });
      continue;
    }

    const code = wanted || nextCode(used);
    remember({
      id: createId(),
      code,
      name: row.name.trim(),
      set: row.set.trim(),
      number: row.number.trim(),
      grade: normalizeGrade(row.grade),
      cost: row.cost,
      ask: row.ask,
      comp: row.comp ?? null,
      floor: row.floor,
      notes: row.notes.trim(),
      sold: false,
      photoId: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  const original = new Map(existing.map((card) => [card.id, signature(card)]));
  const cards = [...byId.values()];
  let added = 0;
  let updated = 0;
  for (const card of cards) {
    const previous = original.get(card.id);
    if (previous === undefined) added += 1;
    else if (previous !== signature(card)) updated += 1;
  }
  return { cards, added, updated };
}

function csvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

function moneyCell(value: number): string {
  return (Math.round(value * 100) / 100).toFixed(2);
}

export function toCsv(cards: CardRecord[]): string {
  const sorted = sortCards(cards, "code", "asc");
  const lines = [["code", "name", "set", "number", "grade", "cost", "ask", "comp_price", "floor", "notes"].join(",")];
  for (const card of sorted) {
    lines.push(
      [
        card.code,
        card.name,
        card.set,
        card.number,
        card.grade,
        moneyCell(card.cost),
        moneyCell(card.ask),
        card.comp ? moneyCell(card.comp) : "",
        moneyCell(card.floor),
        card.notes,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}


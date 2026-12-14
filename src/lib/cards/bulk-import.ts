import { normalizeGrade, parseCsv, parseMoney } from "./logic.ts";

export const BULK_COLUMNS = [
  "name",
  "set",
  "year",
  "number",
  "variant",
  "grade",
  "price",
  "front_image_url",
  "back_image_url",
] as const;

export const BULK_TEMPLATE = `${BULK_COLUMNS.join(",")}\n`;

const MAX_ROWS = 300;

export type BulkRow = {
  row: number;
  name: string;
  set: string;
  year: string;
  number: string;
  variant: string;
  grade: string;
  price: number;
  frontUrl: string;
  backUrl: string;
};

export type BulkParse = { fatal: string } | { rows: BulkRow[]; skipped: string[] };

export function parseBulkCsv(text: string): BulkParse {
  const table = parseCsv(text);
  if (table.length === 0) return { fatal: "That file is empty." };

  const header = table[0].map((value) => value.trim().toLowerCase());
  const indexOf = new Map<string, number>();
  header.forEach((name, index) => {
    if (name && !indexOf.has(name)) indexOf.set(name, index);
  });
  const missing = BULK_COLUMNS.filter((column) => !indexOf.has(column));
  if (missing.length > 0) {
    return {
      fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Use ${BULK_COLUMNS.join(", ")}.`,
    };
  }

  const dataRows = table.slice(1).filter((line) => line.some((value) => value.trim() !== ""));
  if (dataRows.length > MAX_ROWS) {
    return { fatal: `That file has more than ${MAX_ROWS} cards. Split it and try again.` };
  }

  const cell = (line: string[], column: (typeof BULK_COLUMNS)[number]) => (line[indexOf.get(column) ?? -1] ?? "").trim();
  const rows: BulkRow[] = [];
  const skipped: string[] = [];

  for (let index = 1; index < table.length; index += 1) {
    const line = table[index];
    const row = index + 1;
    if (line.every((value) => value.trim() === "")) continue;
    const name = cell(line, "name");
    if (!name) {
      skipped.push(`Row ${row}: name is empty.`);
      continue;
    }
    const priceText = cell(line, "price");
    const price = parseMoney(priceText);
    if (price === null) {
      skipped.push(`Row ${row}: price is not a number.`);
      continue;
    }
    const frontUrl = cell(line, "front_image_url");
    const backUrl = cell(line, "back_image_url");
    if (frontUrl && !isImportImageUrl(frontUrl)) {
      skipped.push(`Row ${row}: front photo link is not a valid http address.`);
      continue;
    }
    if (backUrl && !isImportImageUrl(backUrl)) {
      skipped.push(`Row ${row}: back photo link is not a valid http address.`);
      continue;
    }
    const gradeText = cell(line, "grade");
    rows.push({
      row,
      name: name.slice(0, 200),
      set: cell(line, "set").slice(0, 200),
      year: cell(line, "year").slice(0, 40),
      number: cell(line, "number").replace(/^#/, "").slice(0, 40),
      variant: cell(line, "variant").slice(0, 80),
      grade: gradeText.toLowerCase() === "not graded" ? "Raw" : normalizeGrade(gradeText),
      price,
      frontUrl,
      backUrl,
    });
  }

  return { rows, skipped };
}

/** Year, set, and variant in the same shape the card form stores. */
export function bulkSetLine(year: string, set: string, variant: string): string {
  const head = [year.trim(), set.trim()].filter(Boolean).join(" ");
  const finish = variant.trim();
  if (!finish || finish.toLowerCase() === "base") return head;
  if (head.toLowerCase().includes(finish.toLowerCase())) return head;
  return head ? `${head} · ${finish}` : finish;
}

export function fallbackPhotoName(fileName: string): string {
  const base = fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
  return (base || "Untitled card").slice(0, 200);
}

export function isImportImageUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
  if (/^\d+$/.test(host)) return false;
  return true;
}

/** One row's fields, copied before any photo download so a later row cannot change them. */
export type BulkPrepared = {
  line: number;
  name: string;
  set: string;
  number: string;
  grade: string;
  price: number;
  photo?: Blob;
  backPhoto?: Blob;
};

/**
 * Download each row's own photos, then save only that snapshot.
 * A failed download skips that row and never hands its photo to another card.
 */
export async function importBulkRows(
  rows: readonly BulkRow[],
  download: (url: string) => Promise<Blob>,
  saveRow: (row: BulkPrepared) => Promise<void>,
  onRow?: (index: number, total: number) => void,
): Promise<{ added: number; skipped: string[] }> {
  const skipped: string[] = [];
  let added = 0;
  const total = rows.length;

  for (let index = 0; index < total; index += 1) {
    onRow?.(index, total);
    const source = rows[index];
    if (!source) continue;
    const line = source.row;
    const name = source.name;
    const set = bulkSetLine(source.year, source.set, source.variant);
    const number = source.number;
    const grade = source.grade;
    const price = source.price;
    const frontUrl = source.frontUrl;
    const backUrl = source.backUrl;

    let photo: Blob | undefined;
    let backPhoto: Blob | undefined;
    if (frontUrl) {
      try {
        photo = await download(frontUrl);
      } catch {
        skipped.push(`Row ${line}: Couldn't download the front photo.`);
        continue;
      }
    }
    if (backUrl) {
      try {
        backPhoto = await download(backUrl);
      } catch {
        skipped.push(`Row ${line}: Couldn't download the back photo.`);
        continue;
      }
    }

    const prepared: BulkPrepared = { line, name, set, number, grade, price, photo, backPhoto };
    try {
      await saveRow(prepared);
      added += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not save that card.";
      skipped.push(`Row ${line}: ${message}`);
    }
  }

  return { added, skipped };
}

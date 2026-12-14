import { createServerFn } from "@tanstack/react-start";
import { assertRowsOwned } from "@/lib/cards/account-guard";
import type { AccountOp, AccountSnapshot } from "@/lib/cards/account-types";
import { normalizeCompSales } from "@/lib/cards/comps";
import type { CardRecord, PaymentMethod, SaleRecord, TradeRecord } from "@/lib/cards/types";
import { authMiddleware } from "@/lib/auth/middleware";
import { accountPhotoUrl, isAccountPhotoUrl } from "@/lib/cards/photo-url";
import { getSql, type Sql } from "@/lib/db";

const PAYMENTS = new Set<PaymentMethod>(["cash", "paynow", "card", "other"]);
const MAX_PHOTO = 1_800_000;

function num(value: unknown, fallback = 0): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function asComp(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100) / 100;
}

function asPhotoUrl(value: unknown, photoId: string | null): string | null {
  if (typeof value === "string" && isAccountPhotoUrl(value)) return value.slice(0, 500);
  return photoId ? accountPhotoUrl(photoId) : null;
}

function asCard(value: unknown): CardRecord {
  if (!value || typeof value !== "object") throw new Error("That card is incomplete.");
  const c = value as Partial<CardRecord>;
  if (typeof c.id !== "string" || !c.id || typeof c.code !== "string" || typeof c.name !== "string") {
    throw new Error("That card is incomplete.");
  }
  const payment = c.payment ?? null;
  if (payment !== null && !PAYMENTS.has(payment)) throw new Error("That payment type is not supported.");
  const disposition = c.disposition === "sold" || c.disposition === "traded" ? c.disposition : null;
  const photoId = typeof c.photoId === "string" ? c.photoId.slice(0, 80) : null;
  const backPhotoId = typeof c.backPhotoId === "string" ? c.backPhotoId.slice(0, 80) : null;
  return {
    id: c.id.slice(0, 80),
    code: c.code.slice(0, 40),
    name: c.name.slice(0, 200),
    set: String(c.set ?? "").slice(0, 200),
    number: String(c.number ?? "").slice(0, 40),
    grade: String(c.grade ?? "").slice(0, 40),
    cost: num(c.cost),
    ask: num(c.ask),
    comp: asComp(c.comp),
    compSales: normalizeCompSales(c.compSales),
    floor: num(c.floor),
    notes: String(c.notes ?? "").slice(0, 2000),
    sold: Boolean(c.sold),
    soldAt: c.soldAt == null ? null : num(c.soldAt),
    salePrice: c.salePrice == null ? null : num(c.salePrice),
    payment,
    buyerNote: String(c.buyerNote ?? "").slice(0, 500),
    disposition,
    photoId,
    photoUrl: asPhotoUrl(c.photoUrl, photoId),
    backPhotoId,
    backPhotoUrl: asPhotoUrl(c.backPhotoUrl, backPhotoId),
    sample: Boolean(c.sample),
    createdAt: num(c.createdAt, Date.now()),
    updatedAt: num(c.updatedAt, Date.now()),
  };
}

function asSale(value: unknown): SaleRecord {
  if (!value || typeof value !== "object") throw new Error("That sale is incomplete.");
  const s = value as Partial<SaleRecord>;
  if (typeof s.id !== "string" || !s.id || !Array.isArray(s.lines)) throw new Error("That sale is incomplete.");
  if (!s.payment || !PAYMENTS.has(s.payment)) throw new Error("That payment type is not supported.");
  return {
    id: s.id.slice(0, 80),
    at: num(s.at, Date.now()),
    payment: s.payment,
    buyerNote: String(s.buyerNote ?? "").slice(0, 500),
    total: num(s.total),
    lines: s.lines.map((line) => {
      if (!line || typeof line !== "object") throw new Error("That sale is incomplete.");
      return { cardId: String(line.cardId ?? "").slice(0, 80), price: num(line.price), before: asCard(line.before) };
    }),
  };
}

function asTrade(value: unknown): TradeRecord {
  if (!value || typeof value !== "object") throw new Error("That trade is incomplete.");
  const t = value as Partial<TradeRecord>;
  if (typeof t.id !== "string" || !t.id || !Array.isArray(t.givenIds) || !Array.isArray(t.receivedIds)) {
    throw new Error("That trade is incomplete.");
  }
  return {
    id: t.id.slice(0, 80),
    at: num(t.at, Date.now()),
    cash: num(t.cash),
    givenIds: t.givenIds.filter((id): id is string => typeof id === "string").map((id) => id.slice(0, 80)),
    receivedIds: t.receivedIds.filter((id): id is string => typeof id === "string").map((id) => id.slice(0, 80)),
  };
}

function asOp(value: unknown): AccountOp {
  if (!value || typeof value !== "object") throw new Error("Could not save that.");
  const kind = (value as { kind?: string }).kind;
  if (kind === "card") {
    const photo = (value as { photo?: unknown }).photo;
    const backPhoto = (value as { backPhoto?: unknown }).backPhoto;
    const clearPhotoId = (value as { clearPhotoId?: unknown }).clearPhotoId;
    const clearBackPhotoId = (value as { clearBackPhotoId?: unknown }).clearBackPhotoId;
    if (photo != null && (typeof photo !== "string" || photo.length > MAX_PHOTO)) throw new Error("That photo is too large.");
    if (backPhoto != null && (typeof backPhoto !== "string" || backPhoto.length > MAX_PHOTO)) throw new Error("That photo is too large.");
    if (clearPhotoId != null && typeof clearPhotoId !== "string") throw new Error("That photo is missing.");
    if (clearBackPhotoId != null && typeof clearBackPhotoId !== "string") throw new Error("That photo is missing.");
    return {
      kind,
      card: asCard((value as { card?: unknown }).card),
      photo: photo as string | null | undefined,
      backPhoto: backPhoto as string | null | undefined,
      clearPhotoId: typeof clearPhotoId === "string" ? clearPhotoId.slice(0, 80) : undefined,
      clearBackPhotoId: typeof clearBackPhotoId === "string" ? clearBackPhotoId.slice(0, 80) : undefined,
    };
  }
  if (kind === "delete-card") {
    const cardId = (value as { cardId?: unknown }).cardId;
    if (typeof cardId !== "string" || !cardId) throw new Error("That card is missing.");
    return { kind, cardId: cardId.slice(0, 80) };
  }
  if (kind === "sale") {
    return {
      kind,
      sale: asSale((value as { sale?: unknown }).sale),
      cards: asList((value as { cards?: unknown }).cards),
    };
  }
  if (kind === "delete-sale") {
    const saleId = (value as { saleId?: unknown }).saleId;
    if (typeof saleId !== "string" || !saleId) throw new Error("That sale is missing.");
    return { kind, saleId: saleId.slice(0, 80), cards: asList((value as { cards?: unknown }).cards) };
  }
  if (kind === "trade") {
    return {
      kind,
      trade: asTrade((value as { trade?: unknown }).trade),
      cards: asList((value as { cards?: unknown }).cards),
    };
  }
  throw new Error("Could not save that.");
}

function asList(value: unknown): CardRecord[] {
  if (!Array.isArray(value)) throw new Error("That change is incomplete.");
  return value.map((item) => asCard(item));
}

type Owned = { user_id: string };

function assertMine(owner: string | null, userId: string): void {
  if (owner !== null && owner !== userId) throw new Error("Not allowed");
}

async function lookupOwner(sql: Sql, table: "cards" | "sales" | "trades" | "card_photos", id: string): Promise<string | null> {
  const found = await sql.query<Owned>(`select user_id from ${table} where id = $1`, [id]);
  if (found.length === 0) return null;
  return found[0]?.user_id ?? null;
}

async function upsertCard(sql: Sql, userId: string, card: CardRecord): Promise<void> {
  if (card.sample) return;
  const owner = await lookupOwner(sql, "cards", card.id);
  assertMine(owner, userId);
  const compSales = normalizeCompSales(card.compSales ?? null);
  const compSalesJson = compSales ? JSON.stringify(compSales) : null;
  if (owner === null) {
    await sql`insert into cards (
      id, user_id, code, name, set_name, number, grade, cost, ask, comp_price, comp_sales, floor, notes,
      sold, sold_at, sale_price, payment, buyer_note, disposition, photo_id, photo_url, back_photo_id, back_photo_url, created_at, updated_at
    ) values (
      ${card.id}, ${userId}, ${card.code}, ${card.name}, ${card.set}, ${card.number}, ${card.grade},
      ${card.cost}, ${card.ask}, ${card.comp ?? null}, ${compSalesJson}::jsonb, ${card.floor}, ${card.notes}, ${card.sold}, ${card.soldAt},
      ${card.salePrice}, ${card.payment}, ${card.buyerNote ?? ""}, ${card.disposition}, ${card.photoId},
      ${card.photoUrl ?? null}, ${card.backPhotoId ?? null}, ${card.backPhotoUrl ?? null},
      ${card.createdAt}, ${card.updatedAt}
    )`;
  } else {
    await sql`update cards set
      code = ${card.code}, name = ${card.name}, set_name = ${card.set}, number = ${card.number},
      grade = ${card.grade}, cost = ${card.cost}, ask = ${card.ask}, comp_price = ${card.comp ?? null},
      comp_sales = ${compSalesJson}::jsonb, floor = ${card.floor},
      notes = ${card.notes}, sold = ${card.sold}, sold_at = ${card.soldAt}, sale_price = ${card.salePrice},
      payment = ${card.payment}, buyer_note = ${card.buyerNote ?? ""}, disposition = ${card.disposition},
      photo_id = ${card.photoId}, photo_url = ${card.photoUrl ?? null},
      back_photo_id = ${card.backPhotoId ?? null}, back_photo_url = ${card.backPhotoUrl ?? null},
      updated_at = ${card.updatedAt}
      where id = ${card.id} and user_id = ${userId}`;
  }
  const check = await sql.query<Owned>("select user_id from cards where id = $1", [card.id]);
  assertRowsOwned(check, userId);
}

async function putPhoto(sql: Sql, userId: string, cardId: string, photoId: string, jpeg: string | null): Promise<void> {
  if (jpeg === null) {
    const owner = await lookupOwner(sql, "card_photos", photoId);
    assertMine(owner, userId);
    if (owner !== null) {
      await sql`delete from card_photos where id = ${photoId} and user_id = ${userId}`;
    }
    return;
  }
  const owner = await lookupOwner(sql, "card_photos", photoId);
  assertMine(owner, userId);
  const now = Date.now();
  if (owner === null) {
    await sql`insert into card_photos (id, user_id, card_id, jpeg, updated_at) values (${photoId}, ${userId}, ${cardId}, ${jpeg}, ${now})`;
  } else {
    await sql`update card_photos set card_id = ${cardId}, jpeg = ${jpeg}, updated_at = ${now} where id = ${photoId} and user_id = ${userId}`;
  }
  const check = await sql.query<Owned>("select user_id from card_photos where id = $1", [photoId]);
  assertRowsOwned(check, userId);
}

async function applyOp(sql: Sql, userId: string, op: AccountOp): Promise<void> {
  if (op.kind === "card") {
    await upsertCard(sql, userId, op.card);
    if (typeof op.photo === "string" && op.card.photoId && !op.card.sample) {
      await putPhoto(sql, userId, op.card.id, op.card.photoId, op.photo);
    }
    if (typeof op.backPhoto === "string" && op.card.backPhotoId && !op.card.sample) {
      await putPhoto(sql, userId, op.card.id, op.card.backPhotoId, op.backPhoto);
    }
    if (op.clearPhotoId && !op.card.sample) {
      await putPhoto(sql, userId, op.card.id, op.clearPhotoId, null);
    }
    if (op.clearBackPhotoId && !op.card.sample) {
      await putPhoto(sql, userId, op.card.id, op.clearBackPhotoId, null);
    }
    return;
  }
  if (op.kind === "delete-card") {
    const owner = await lookupOwner(sql, "cards", op.cardId);
    assertMine(owner, userId);
    if (owner === null) return;
    const photos = await sql.query<{ id: string; user_id: string }>(
      "select id, user_id from card_photos where card_id = $1 and user_id = $2",
      [op.cardId, userId],
    );
    assertRowsOwned(photos, userId);
    await sql`delete from card_photos where card_id = ${op.cardId} and user_id = ${userId}`;
    await sql`delete from cards where id = ${op.cardId} and user_id = ${userId}`;
    return;
  }
  if (op.kind === "sale") {
    if (op.sale.lines.some((line) => line.before.sample) || op.cards.some((card) => card.sample)) return;
    const owner = await lookupOwner(sql, "sales", op.sale.id);
    assertMine(owner, userId);
    for (const card of op.cards) await upsertCard(sql, userId, card);
    const lines = JSON.stringify(op.sale.lines);
    if (owner === null) {
      await sql`insert into sales (id, user_id, at, payment, buyer_note, total, lines) values (
        ${op.sale.id}, ${userId}, ${op.sale.at}, ${op.sale.payment}, ${op.sale.buyerNote}, ${op.sale.total}, ${lines}
      )`;
    } else {
      await sql`update sales set at = ${op.sale.at}, payment = ${op.sale.payment}, buyer_note = ${op.sale.buyerNote},
        total = ${op.sale.total}, lines = ${lines} where id = ${op.sale.id} and user_id = ${userId}`;
    }
    assertRowsOwned(await sql.query<Owned>("select user_id from sales where id = $1", [op.sale.id]), userId);
    return;
  }
  if (op.kind === "delete-sale") {
    const owner = await lookupOwner(sql, "sales", op.saleId);
    assertMine(owner, userId);
    if (owner === null) return;
    for (const card of op.cards) {
      if (!card.sample) await upsertCard(sql, userId, card);
    }
    await sql`delete from sales where id = ${op.saleId} and user_id = ${userId}`;
    return;
  }
  if (op.cards.some((card) => card.sample)) return;
  const owner = await lookupOwner(sql, "trades", op.trade.id);
  assertMine(owner, userId);
  for (const card of op.cards) await upsertCard(sql, userId, card);
  const given = JSON.stringify(op.trade.givenIds);
  const received = JSON.stringify(op.trade.receivedIds);
  if (owner === null) {
    await sql`insert into trades (id, user_id, at, cash, given_ids, received_ids) values (
      ${op.trade.id}, ${userId}, ${op.trade.at}, ${op.trade.cash}, ${given}, ${received}
    )`;
  } else {
    await sql`update trades set at = ${op.trade.at}, cash = ${op.trade.cash}, given_ids = ${given}, received_ids = ${received}
      where id = ${op.trade.id} and user_id = ${userId}`;
  }
  assertRowsOwned(await sql.query<Owned>("select user_id from trades where id = $1", [op.trade.id]), userId);
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== "string") return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

type CardRow = {
  user_id: string;
  id: string;
  code: string;
  name: string;
  set_name: string;
  number: string;
  grade: string;
  cost: number;
  ask: number;
  comp_price: number | null;
  comp_sales: unknown;
  floor: number;
  notes: string;
  sold: boolean;
  sold_at: number | null;
  sale_price: number | null;
  payment: string | null;
  buyer_note: string;
  disposition: string | null;
  photo_id: string | null;
  photo_url: string | null;
  back_photo_id: string | null;
  back_photo_url: string | null;
  created_at: number;
  updated_at: number;
};

function toCard(row: CardRow): CardRecord {
  const payment = row.payment === "cash" || row.payment === "paynow" || row.payment === "card" || row.payment === "other" ? row.payment : null;
  const disposition = row.disposition === "sold" || row.disposition === "traded" ? row.disposition : null;
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    set: row.set_name,
    number: row.number,
    grade: row.grade,
    cost: num(row.cost),
    ask: num(row.ask),
    comp: row.comp_price == null ? null : num(row.comp_price) > 0 ? Math.round(num(row.comp_price) * 100) / 100 : null,
    compSales: normalizeCompSales(row.comp_sales),
    floor: num(row.floor),
    notes: row.notes,
    sold: Boolean(row.sold),
    soldAt: row.sold_at == null ? null : num(row.sold_at),
    salePrice: row.sale_price == null ? null : num(row.sale_price),
    payment,
    buyerNote: row.buyer_note ?? "",
    disposition,
    photoId: row.photo_id,
    photoUrl: isAccountPhotoUrl(row.photo_url) ? row.photo_url : null,
    backPhotoId: row.back_photo_id,
    backPhotoUrl: isAccountPhotoUrl(row.back_photo_url) ? row.back_photo_url : null,
    createdAt: num(row.created_at),
    updatedAt: num(row.updated_at),
  };
}

export const pullAccount = createServerFn({ method: "GET" })
  .middleware([authMiddleware])
  .handler(async ({ context }): Promise<AccountSnapshot> => {
    const userId = context.userId;
    const sql = await getSql();
    const cardRows = assertRowsOwned(
      await sql<CardRow>`select user_id, id, code, name, set_name, number, grade, cost, ask, comp_price, comp_sales, floor, notes, sold, sold_at, sale_price, payment, buyer_note, disposition, photo_id, photo_url, back_photo_id, back_photo_url, created_at, updated_at from cards where user_id = ${userId} order by updated_at desc`,
      userId,
    );
    const saleRows = assertRowsOwned(
      await sql<{ user_id: string; id: string; at: number; payment: PaymentMethod; buyer_note: string; total: number; lines: string }>`select user_id, id, at, payment, buyer_note, total, lines from sales where user_id = ${userId} order by at desc`,
      userId,
    );
    const tradeRows = assertRowsOwned(
      await sql<{ user_id: string; id: string; at: number; cash: number; given_ids: string; received_ids: string }>`select user_id, id, at, cash, given_ids, received_ids from trades where user_id = ${userId} order by at desc`,
      userId,
    );
    return {
      cards: cardRows.map(toCard),
      sales: saleRows.map((row) => ({
        id: row.id,
        at: num(row.at),
        payment: row.payment,
        buyerNote: row.buyer_note ?? "",
        total: num(row.total),
        lines: parseJson(row.lines, []),
      })),
      trades: tradeRows.map((row) => ({
        id: row.id,
        at: num(row.at),
        cash: num(row.cash),
        givenIds: parseJson<string[]>(row.given_ids, []),
        receivedIds: parseJson<string[]>(row.received_ids, []),
      })),
    };
  });

export const pushAccountOp = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator(asOp)
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    await applyOp(sql, context.userId, data);
    return { ok: true as const };
  });

export const pullPhoto = createServerFn({ method: "POST" })
  .middleware([authMiddleware])
  .validator((id: string) => {
    if (typeof id !== "string" || !id) throw new Error("That photo is missing.");
    return id.slice(0, 80);
  })
  .handler(async ({ context, data }) => {
    const sql = await getSql();
    const rows = assertRowsOwned(
      await sql<{ user_id: string; jpeg: string }>`select user_id, jpeg from card_photos where id = ${data} and user_id = ${context.userId}`,
      context.userId,
    );
    return { jpeg: rows[0]?.jpeg ?? null };
  });

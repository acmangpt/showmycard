import { b as normalizeCompSales } from "./comps-DUcxsJnt.mjs";
import { r as createServerFn } from "./ssr.mjs";
import { r as getSql } from "./db-BUeWm-IZ.mjs";
import { t as authMiddleware } from "./middleware-BRMWRsaD.mjs";
import { n as isAccountPhotoUrl, t as accountPhotoUrl } from "./photo-url-CFAaifhO.mjs";
import { t as createServerRpc } from "./createServerRpc-CcvdN_gc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/account.functions-DW4oGHgZ.js
/** Throw if any row belongs to someone other than the session user. */
function assertRowsOwned(rows, userId) {
	for (const row of rows) if (row.user_id !== userId) throw new Error("Not allowed");
	return rows;
}
var PAYMENTS = /* @__PURE__ */ new Set([
	"cash",
	"paynow",
	"card",
	"other"
]);
var MAX_PHOTO = 18e5;
function num(value, fallback = 0) {
	const n = typeof value === "number" ? value : Number(value);
	return Number.isFinite(n) ? n : fallback;
}
function asComp(value) {
	if (value == null || value === "") return null;
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n) || n <= 0) return null;
	return Math.round(n * 100) / 100;
}
function asPhotoUrl(value, photoId) {
	if (typeof value === "string" && isAccountPhotoUrl(value)) return value.slice(0, 500);
	return photoId ? accountPhotoUrl(photoId) : null;
}
function asCard(value) {
	if (!value || typeof value !== "object") throw new Error("That card is incomplete.");
	const c = value;
	if (typeof c.id !== "string" || !c.id || typeof c.code !== "string" || typeof c.name !== "string") throw new Error("That card is incomplete.");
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
		notes: String(c.notes ?? "").slice(0, 2e3),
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
		updatedAt: num(c.updatedAt, Date.now())
	};
}
function asSale(value) {
	if (!value || typeof value !== "object") throw new Error("That sale is incomplete.");
	const s = value;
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
			return {
				cardId: String(line.cardId ?? "").slice(0, 80),
				price: num(line.price),
				before: asCard(line.before)
			};
		})
	};
}
function asTrade(value) {
	if (!value || typeof value !== "object") throw new Error("That trade is incomplete.");
	const t = value;
	if (typeof t.id !== "string" || !t.id || !Array.isArray(t.givenIds) || !Array.isArray(t.receivedIds)) throw new Error("That trade is incomplete.");
	return {
		id: t.id.slice(0, 80),
		at: num(t.at, Date.now()),
		cash: num(t.cash),
		givenIds: t.givenIds.filter((id) => typeof id === "string").map((id) => id.slice(0, 80)),
		receivedIds: t.receivedIds.filter((id) => typeof id === "string").map((id) => id.slice(0, 80))
	};
}
function asOp(value) {
	if (!value || typeof value !== "object") throw new Error("Could not save that.");
	const kind = value.kind;
	if (kind === "card") {
		const photo = value.photo;
		const backPhoto = value.backPhoto;
		const clearPhotoId = value.clearPhotoId;
		const clearBackPhotoId = value.clearBackPhotoId;
		if (photo != null && (typeof photo !== "string" || photo.length > MAX_PHOTO)) throw new Error("That photo is too large.");
		if (backPhoto != null && (typeof backPhoto !== "string" || backPhoto.length > MAX_PHOTO)) throw new Error("That photo is too large.");
		if (clearPhotoId != null && typeof clearPhotoId !== "string") throw new Error("That photo is missing.");
		if (clearBackPhotoId != null && typeof clearBackPhotoId !== "string") throw new Error("That photo is missing.");
		return {
			kind,
			card: asCard(value.card),
			photo,
			backPhoto,
			clearPhotoId: typeof clearPhotoId === "string" ? clearPhotoId.slice(0, 80) : void 0,
			clearBackPhotoId: typeof clearBackPhotoId === "string" ? clearBackPhotoId.slice(0, 80) : void 0
		};
	}
	if (kind === "delete-card") {
		const cardId = value.cardId;
		if (typeof cardId !== "string" || !cardId) throw new Error("That card is missing.");
		return {
			kind,
			cardId: cardId.slice(0, 80)
		};
	}
	if (kind === "sale") return {
		kind,
		sale: asSale(value.sale),
		cards: asList(value.cards)
	};
	if (kind === "delete-sale") {
		const saleId = value.saleId;
		if (typeof saleId !== "string" || !saleId) throw new Error("That sale is missing.");
		return {
			kind,
			saleId: saleId.slice(0, 80),
			cards: asList(value.cards)
		};
	}
	if (kind === "trade") return {
		kind,
		trade: asTrade(value.trade),
		cards: asList(value.cards)
	};
	throw new Error("Could not save that.");
}
function asList(value) {
	if (!Array.isArray(value)) throw new Error("That change is incomplete.");
	return value.map((item) => asCard(item));
}
function assertMine(owner, userId) {
	if (owner !== null && owner !== userId) throw new Error("Not allowed");
}
async function lookupOwner(sql, table, id) {
	const found = await sql.query(`select user_id from ${table} where id = $1`, [id]);
	if (found.length === 0) return null;
	return found[0]?.user_id ?? null;
}
async function upsertCard(sql, userId, card) {
	if (card.sample) return;
	const owner = await lookupOwner(sql, "cards", card.id);
	assertMine(owner, userId);
	const compSales = normalizeCompSales(card.compSales ?? null);
	const compSalesJson = compSales ? JSON.stringify(compSales) : null;
	if (owner === null) await sql`insert into cards (
      id, user_id, code, name, set_name, number, grade, cost, ask, comp_price, comp_sales, floor, notes,
      sold, sold_at, sale_price, payment, buyer_note, disposition, photo_id, photo_url, back_photo_id, back_photo_url, created_at, updated_at
    ) values (
      ${card.id}, ${userId}, ${card.code}, ${card.name}, ${card.set}, ${card.number}, ${card.grade},
      ${card.cost}, ${card.ask}, ${card.comp ?? null}, ${compSalesJson}::jsonb, ${card.floor}, ${card.notes}, ${card.sold}, ${card.soldAt},
      ${card.salePrice}, ${card.payment}, ${card.buyerNote ?? ""}, ${card.disposition}, ${card.photoId},
      ${card.photoUrl ?? null}, ${card.backPhotoId ?? null}, ${card.backPhotoUrl ?? null},
      ${card.createdAt}, ${card.updatedAt}
    )`;
	else await sql`update cards set
      code = ${card.code}, name = ${card.name}, set_name = ${card.set}, number = ${card.number},
      grade = ${card.grade}, cost = ${card.cost}, ask = ${card.ask}, comp_price = ${card.comp ?? null},
      comp_sales = ${compSalesJson}::jsonb, floor = ${card.floor},
      notes = ${card.notes}, sold = ${card.sold}, sold_at = ${card.soldAt}, sale_price = ${card.salePrice},
      payment = ${card.payment}, buyer_note = ${card.buyerNote ?? ""}, disposition = ${card.disposition},
      photo_id = ${card.photoId}, photo_url = ${card.photoUrl ?? null},
      back_photo_id = ${card.backPhotoId ?? null}, back_photo_url = ${card.backPhotoUrl ?? null},
      updated_at = ${card.updatedAt}
      where id = ${card.id} and user_id = ${userId}`;
	assertRowsOwned(await sql.query("select user_id from cards where id = $1", [card.id]), userId);
}
async function putPhoto(sql, userId, cardId, photoId, jpeg) {
	if (jpeg === null) {
		const owner = await lookupOwner(sql, "card_photos", photoId);
		assertMine(owner, userId);
		if (owner !== null) await sql`delete from card_photos where id = ${photoId} and user_id = ${userId}`;
		return;
	}
	const owner = await lookupOwner(sql, "card_photos", photoId);
	assertMine(owner, userId);
	const now = Date.now();
	if (owner === null) await sql`insert into card_photos (id, user_id, card_id, jpeg, updated_at) values (${photoId}, ${userId}, ${cardId}, ${jpeg}, ${now})`;
	else await sql`update card_photos set card_id = ${cardId}, jpeg = ${jpeg}, updated_at = ${now} where id = ${photoId} and user_id = ${userId}`;
	assertRowsOwned(await sql.query("select user_id from card_photos where id = $1", [photoId]), userId);
}
async function applyOp(sql, userId, op) {
	if (op.kind === "card") {
		await upsertCard(sql, userId, op.card);
		if (typeof op.photo === "string" && op.card.photoId && !op.card.sample) await putPhoto(sql, userId, op.card.id, op.card.photoId, op.photo);
		if (typeof op.backPhoto === "string" && op.card.backPhotoId && !op.card.sample) await putPhoto(sql, userId, op.card.id, op.card.backPhotoId, op.backPhoto);
		if (op.clearPhotoId && !op.card.sample) await putPhoto(sql, userId, op.card.id, op.clearPhotoId, null);
		if (op.clearBackPhotoId && !op.card.sample) await putPhoto(sql, userId, op.card.id, op.clearBackPhotoId, null);
		return;
	}
	if (op.kind === "delete-card") {
		const owner = await lookupOwner(sql, "cards", op.cardId);
		assertMine(owner, userId);
		if (owner === null) return;
		assertRowsOwned(await sql.query("select id, user_id from card_photos where card_id = $1 and user_id = $2", [op.cardId, userId]), userId);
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
		if (owner === null) await sql`insert into sales (id, user_id, at, payment, buyer_note, total, lines) values (
        ${op.sale.id}, ${userId}, ${op.sale.at}, ${op.sale.payment}, ${op.sale.buyerNote}, ${op.sale.total}, ${lines}
      )`;
		else await sql`update sales set at = ${op.sale.at}, payment = ${op.sale.payment}, buyer_note = ${op.sale.buyerNote},
        total = ${op.sale.total}, lines = ${lines} where id = ${op.sale.id} and user_id = ${userId}`;
		assertRowsOwned(await sql.query("select user_id from sales where id = $1", [op.sale.id]), userId);
		return;
	}
	if (op.kind === "delete-sale") {
		const owner = await lookupOwner(sql, "sales", op.saleId);
		assertMine(owner, userId);
		if (owner === null) return;
		for (const card of op.cards) if (!card.sample) await upsertCard(sql, userId, card);
		await sql`delete from sales where id = ${op.saleId} and user_id = ${userId}`;
		return;
	}
	if (op.cards.some((card) => card.sample)) return;
	const owner = await lookupOwner(sql, "trades", op.trade.id);
	assertMine(owner, userId);
	for (const card of op.cards) await upsertCard(sql, userId, card);
	const given = JSON.stringify(op.trade.givenIds);
	const received = JSON.stringify(op.trade.receivedIds);
	if (owner === null) await sql`insert into trades (id, user_id, at, cash, given_ids, received_ids) values (
      ${op.trade.id}, ${userId}, ${op.trade.at}, ${op.trade.cash}, ${given}, ${received}
    )`;
	else await sql`update trades set at = ${op.trade.at}, cash = ${op.trade.cash}, given_ids = ${given}, received_ids = ${received}
      where id = ${op.trade.id} and user_id = ${userId}`;
	assertRowsOwned(await sql.query("select user_id from trades where id = $1", [op.trade.id]), userId);
}
function parseJson(value, fallback) {
	if (typeof value !== "string") return fallback;
	try {
		return JSON.parse(value);
	} catch {
		return fallback;
	}
}
function toCard(row) {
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
		updatedAt: num(row.updated_at)
	};
}
var pullAccount_createServerFn_handler = createServerRpc({
	id: "a98e6c16d1806b92c283c4c5bc63ffa2dbbda5501b67424bd86546bdb264e40b",
	name: "pullAccount",
	filename: "src/lib/cards/account.functions.ts"
}, (opts) => pullAccount.__executeServer(opts));
var pullAccount = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(pullAccount_createServerFn_handler, async ({ context }) => {
	const userId = context.userId;
	const sql = await getSql();
	const cardRows = assertRowsOwned(await sql`select user_id, id, code, name, set_name, number, grade, cost, ask, comp_price, comp_sales, floor, notes, sold, sold_at, sale_price, payment, buyer_note, disposition, photo_id, photo_url, back_photo_id, back_photo_url, created_at, updated_at from cards where user_id = ${userId} order by updated_at desc`, userId);
	const saleRows = assertRowsOwned(await sql`select user_id, id, at, payment, buyer_note, total, lines from sales where user_id = ${userId} order by at desc`, userId);
	const tradeRows = assertRowsOwned(await sql`select user_id, id, at, cash, given_ids, received_ids from trades where user_id = ${userId} order by at desc`, userId);
	return {
		cards: cardRows.map(toCard),
		sales: saleRows.map((row) => ({
			id: row.id,
			at: num(row.at),
			payment: row.payment,
			buyerNote: row.buyer_note ?? "",
			total: num(row.total),
			lines: parseJson(row.lines, [])
		})),
		trades: tradeRows.map((row) => ({
			id: row.id,
			at: num(row.at),
			cash: num(row.cash),
			givenIds: parseJson(row.given_ids, []),
			receivedIds: parseJson(row.received_ids, [])
		}))
	};
});
var pushAccountOp_createServerFn_handler = createServerRpc({
	id: "0dd9a04ded99ad4ad6643df5f0534248c32bd8917360e76607d636b06a5f9031",
	name: "pushAccountOp",
	filename: "src/lib/cards/account.functions.ts"
}, (opts) => pushAccountOp.__executeServer(opts));
var pushAccountOp = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(asOp).handler(pushAccountOp_createServerFn_handler, async ({ context, data }) => {
	await applyOp(await getSql(), context.userId, data);
	return { ok: true };
});
var pullPhoto_createServerFn_handler = createServerRpc({
	id: "eaba6d96b4050a782d699a5e474d36e143d122f69029a06f398b3e421bf893a4",
	name: "pullPhoto",
	filename: "src/lib/cards/account.functions.ts"
}, (opts) => pullPhoto.__executeServer(opts));
var pullPhoto = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((id) => {
	if (typeof id !== "string" || !id) throw new Error("That photo is missing.");
	return id.slice(0, 80);
}).handler(pullPhoto_createServerFn_handler, async ({ context, data }) => {
	return { jpeg: assertRowsOwned(await (await getSql())`select user_id, jpeg from card_photos where id = ${data} and user_id = ${context.userId}`, context.userId)[0]?.jpeg ?? null };
});
//#endregion
export { pullAccount_createServerFn_handler, pullPhoto_createServerFn_handler, pushAccountOp_createServerFn_handler };

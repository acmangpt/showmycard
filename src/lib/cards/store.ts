import { useEffect } from "react";
import { create } from "zustand";
import {
  asStorageError,
  bindInventoryDb,
  deleteCardRecord,
  deleteSales,
  putPhotoBlob,
  readPhoto,
  undoSale,
  writeCardAndPhoto,
  writeCards,
  writeSale,
  writeTrade,
} from "@/lib/cards/db";
import { applyImport, codeOwner, nextCode, normalizeGrade, parseImport } from "@/lib/cards/logic";
import { forgetAllPhotos, forgetPhoto } from "@/lib/cards/photos";
import { accountPhotoUrl, isAccountPhotoUrl } from "@/lib/cards/photo-url";
import { markLoadFailed, markLoadSaved, publishAccountOp, refreshAccount, uploadLocalPhotos } from "@/lib/cards/sync";
import { blobToBase64, getActiveUserId, isPhotoSynced, markPhotoSynced, setActiveUserId, staysOnPhone } from "@/lib/cards/sync-queue";
import type { CardDisposition, CardRecord, CompSale, PaymentMethod, SaleRecord, TradeRecord } from "@/lib/cards/types";

export type SaveCardInput = {
  id?: string;
  code: string;
  name: string;
  set: string;
  number: string;
  grade: string;
  cost: number;
  ask: number;
  comp?: number | null;
  /** undefined keeps the saved list. null or an empty list clears it. */
  compSales?: CompSale[] | null;
  floor: number;
  notes: string;
  sold: boolean;
  sample?: boolean;
  soldAt?: number | null;
  salePrice?: number | null;
  payment?: PaymentMethod | null;
  buyerNote?: string;
  disposition?: CardDisposition | null;
  /** undefined keeps the current photo. null removes it. A blob replaces it. */
  photo?: Blob | null;
  /** undefined keeps the current back photo. null removes it. A blob replaces it. */
  backPhoto?: Blob | null;
};

export type ImportSummary = {
  added: number;
  updated: number;
  errors: string[];
  fatal?: string;
};

export type SellInput = {
  cards: { id: string; price: number }[];
  payment: PaymentMethod;
  buyerNote: string;
  total: number;
};

export type TradeReceivedInput = {
  name: string;
  cost: number;
};

export type TradeInput = {
  givenIds: string[];
  received: TradeReceivedInput[];
  /** Positive cash in, negative cash out. */
  cash: number;
};

type CardsState = {
  status: "loading" | "ready" | "error";
  error: string | null;
  cards: CardRecord[];
  sales: SaleRecord[];
  trades: TradeRecord[];
  lastSale: SaleRecord | null;
  ownerId: string | null;
  load: (force?: boolean) => Promise<void>;
  save: (input: SaveCardInput) => Promise<CardRecord>;
  remove: (id: string) => Promise<void>;
  importCsv: (text: string) => Promise<ImportSummary>;
  sell: (input: SellInput) => Promise<SaleRecord>;
  undoLastSale: () => Promise<SaleRecord | null>;
  trade: (input: TradeInput) => Promise<TradeRecord>;
  seedSamples: () => Promise<void>;
  clearSamples: () => Promise<void>;
  applyRemote: (next: { cards: CardRecord[]; sales: SaleRecord[]; trades: TradeRecord[] }, ownerId: string) => void;
};

function newestSale(sales: SaleRecord[]): SaleRecord | null {
  let best: SaleRecord | null = null;
  for (const sale of sales) {
    if (!best || sale.at >= best.at) best = sale;
  }
  return best;
}

let inflight: Promise<void> | null = null;
let loadGen = 0;

const SAMPLE_CARDS = [
  {
    code: "S1",
    name: "Sample · LeBron James",
    set: "2023-24 Prizm",
    number: "1",
    grade: "Raw",
    cost: 8,
    ask: 25,
    floor: 15,
    notes: "Sample card. Not your stock.",
  },
  {
    code: "S2",
    name: "Sample · Stephen Curry",
    set: "2023-24 Select",
    number: "12",
    grade: "Raw",
    cost: 6,
    ask: 18,
    floor: 12,
    notes: "Sample card. Not your stock.",
  },
  {
    code: "S3",
    name: "Sample · Victor Wembanyama",
    set: "2023-24 Prizm",
    number: "1",
    grade: "PSA 10",
    cost: 40,
    ask: 80,
    floor: 60,
    notes: "Sample card. Not your stock.",
  },
] as const;

function nextPhoto(
  existingId: string | null | undefined,
  existingUrl: string | null | undefined,
  input: Blob | null | undefined,
  onPhone: boolean,
): { id: string | null; url: string | null; fresh?: { id: string; blob: Blob }; clearId?: string } {
  if (input === null) {
    return { id: null, url: null, clearId: existingId || undefined };
  }
  if (input instanceof Blob) {
    const id = crypto.randomUUID();
    return {
      id,
      url: onPhone ? null : accountPhotoUrl(id),
      fresh: { id, blob: input },
      clearId: existingId || undefined,
    };
  }
  const id = existingId ?? null;
  if (!id) return { id: null, url: null };
  const url = onPhone ? (isAccountPhotoUrl(existingUrl) ? existingUrl : null) : isAccountPhotoUrl(existingUrl) ? existingUrl : accountPhotoUrl(id);
  return { id, url };
}

async function photoBytes(
  side: { id: string | null; fresh?: { blob: Blob } },
  onPhone: boolean,
): Promise<string | undefined> {
  if (side.fresh) return blobToBase64(side.fresh.blob);
  if (onPhone || !side.id) return undefined;
  const userId = getActiveUserId();
  if (!userId || isPhotoSynced(userId, side.id)) return undefined;
  const blob = await readPhoto(side.id);
  if (!blob) return undefined;
  return blobToBase64(blob);
}

export const useCards = create<CardsState>((set, get) => ({
  status: "loading",
  error: null,
  cards: [],
  sales: [],
  trades: [],
  lastSale: null,
  ownerId: null,
  load: (force = false) => {
    const owner = getActiveUserId();
    if (!owner) return Promise.resolve();
    if (!force && inflight) return inflight;
    if (!force && get().status === "ready" && get().ownerId === owner) return Promise.resolve();
    const gen = ++loadGen;
    if (get().status !== "ready" || get().ownerId !== owner) {
      set({ status: "loading", error: null, ownerId: owner });
    }
    const run = (async () => {
      try {
        const next = await refreshAccount(owner);
        if (gen !== loadGen || getActiveUserId() !== owner || !next) return;
        set({
          cards: next.cards,
          sales: next.sales,
          trades: next.trades,
          lastSale: newestSale(next.sales),
          status: "ready",
          error: null,
          ownerId: owner,
        });
        markLoadSaved();
        void uploadLocalPhotos(owner, next.cards);
      } catch (error) {
        if (gen !== loadGen) return;
        set({
          status: "error",
          error: error instanceof Error ? error.message : "Could not load your cards. Check your connection.",
        });
        markLoadFailed();
      } finally {
        if (gen === loadGen) inflight = null;
      }
    })();
    inflight = run;
    return run;
  },
  save: async (input) => {
    try {
      const existing = input.id ? get().cards.find((card) => card.id === input.id) : undefined;
      if (input.id && !existing) throw new Error("That card is no longer in inventory.");
      const code = input.code.trim();
      const name = input.name.trim();
      if (!code) throw new Error("Add a code.");
      if (!name) throw new Error("Add a name.");
      const owner = codeOwner(get().cards, code, existing?.id);
      if (owner) throw new Error(`Code ${code} is already used by ${owner.name}.`);

      const now = Date.now();
      const sold = input.sold;
      const id = existing?.id ?? crypto.randomUUID();
      const onPhone = staysOnPhone({ id, sample: input.sample ?? existing?.sample ?? false });
      const front = nextPhoto(existing?.photoId, existing?.photoUrl, input.photo, onPhone);
      const back = nextPhoto(existing?.backPhotoId, existing?.backPhotoUrl, input.backPhoto, onPhone);
      const record: CardRecord = {
        id,
        code,
        name,
        set: input.set.trim(),
        number: input.number.trim(),
        grade: normalizeGrade(input.grade),
        cost: input.cost,
        ask: input.ask,
        comp: input.comp === undefined ? (existing?.comp ?? null) : input.comp,
        compSales:
          input.compSales === undefined
            ? (existing?.compSales ?? null)
            : input.compSales && input.compSales.length > 0
              ? input.compSales
              : null,
        floor: input.floor,
        notes: input.notes.trim(),
        sold,
        soldAt: sold ? (input.soldAt !== undefined ? input.soldAt : (existing?.soldAt ?? now)) : null,
        salePrice: sold ? (input.salePrice !== undefined ? input.salePrice : (existing?.salePrice ?? null)) : null,
        payment: sold ? (input.payment !== undefined ? input.payment : (existing?.payment ?? null)) : null,
        buyerNote: sold ? (input.buyerNote !== undefined ? input.buyerNote : (existing?.buyerNote ?? "")) : "",
        disposition: sold
          ? input.disposition !== undefined
            ? input.disposition
            : (existing?.disposition ?? "sold")
          : null,
        photoId: front.id,
        photoUrl: front.url,
        backPhotoId: back.id,
        backPhotoUrl: back.url,
        sample: input.sample ?? existing?.sample ?? false,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      if (onPhone) {
        await writeCardAndPhoto(record, front.fresh, front.clearId, { photo: back.fresh, deleteId: back.clearId });
      } else {
        if (front.fresh) await putPhotoBlob(front.fresh.id, front.fresh.blob);
        if (back.fresh) await putPhotoBlob(back.fresh.id, back.fresh.blob);
      }
      if (front.clearId) forgetPhoto(front.clearId);
      if (back.clearId) forgetPhoto(back.clearId);
      const photo = await photoBytes(front, onPhone);
      const backPhoto = await photoBytes(back, onPhone);
      if (!onPhone) {
        await publishAccountOp({
          kind: "card",
          card: record,
          photo,
          backPhoto,
          clearPhotoId: front.clearId,
          clearBackPhotoId: back.clearId,
        });
        const userId = getActiveUserId();
        if (userId && front.id && photo) markPhotoSynced(userId, front.id);
        if (userId && back.id && backPhoto) markPhotoSynced(userId, back.id);
      }
      set((state) => ({
        cards: existing
          ? state.cards.map((card) => (card.id === record.id ? record : card))
          : [record, ...state.cards],
      }));
      return record;
    } catch (error) {
      throw asStorageError(error);
    }
  },
  remove: async (id) => {
    const card = get().cards.find((item) => item.id === id);
    if (!card) return;
    if (staysOnPhone(card)) {
      try {
        await deleteCardRecord(card);
      } catch (error) {
        throw asStorageError(error);
      }
    } else {
      await publishAccountOp({ kind: "delete-card", cardId: id });
      await deleteCardRecord(card).catch(() => undefined);
    }
    forgetPhoto(card.photoId);
    forgetPhoto(card.backPhotoId);
    set((state) => ({ cards: state.cards.filter((item) => item.id !== id) }));
  },
  importCsv: async (text) => {
    const parsed = parseImport(text);
    if ("fatal" in parsed) return { added: 0, updated: 0, errors: [], fatal: parsed.fatal };
    const existing = get().cards;
    const now = Date.now();
    const result = applyImport(existing, parsed.rows, now);
    const previous = new Map(existing.map((card) => [card.id, card]));
    const changed = result.cards.filter((card) => {
      const prior = previous.get(card.id);
      return !prior || prior.updatedAt !== card.updatedAt || prior.createdAt !== card.createdAt;
    });
    const localCards = changed.filter((card) => staysOnPhone(card));
    const accountCards = changed.filter((card) => !staysOnPhone(card));
    if (localCards.length > 0) {
      try {
        await writeCards(localCards);
      } catch (error) {
        throw asStorageError(error);
      }
    }
    for (const card of accountCards) await publishAccountOp({ kind: "card", card });
    set({ cards: result.cards, status: "ready", error: null });
    return { added: result.added, updated: result.updated, errors: parsed.errors };
  },
  sell: async (input) => {
    if (input.cards.length === 0) throw new Error("Pick a card to sell.");
    const now = Date.now();
    const inventory = get().cards;
    const lines = input.cards.map((item) => {
      const card = inventory.find((entry) => entry.id === item.id);
      if (!card) throw new Error("A card in this sale is no longer in inventory.");
      if (card.sold) throw new Error(`${card.code} is already sold.`);
      return { card, price: item.price };
    });
    const note = input.buyerNote.trim();
    const nextCards = lines.map(({ card, price }) => ({
      ...card,
      sold: true,
      soldAt: now,
      salePrice: price,
      payment: input.payment,
      buyerNote: note,
      disposition: "sold" as const,
      updatedAt: now,
    }));
    const sale: SaleRecord = {
      id: crypto.randomUUID(),
      at: now,
      payment: input.payment,
      buyerNote: note,
      total: input.total,
      lines: lines.map(({ card, price }) => ({ cardId: card.id, price, before: card })),
    };
    const onPhone = nextCards.some((card) => staysOnPhone(card));
    if (onPhone) {
      try {
        await writeSale(sale, nextCards);
      } catch (error) {
        throw asStorageError(error);
      }
    } else {
      await publishAccountOp({ kind: "sale", sale, cards: nextCards });
    }
    const soldIds = new Set(nextCards.map((card) => card.id));
    set((state) => ({
      cards: state.cards.map((card) => (soldIds.has(card.id) ? (nextCards.find((item) => item.id === card.id) ?? card) : card)),
      sales: [sale, ...state.sales],
      lastSale: sale,
    }));
    return sale;
  },
  undoLastSale: async () => {
    const sale = get().lastSale;
    if (!sale) return null;
    const onPhone = sale.lines.some((line) => staysOnPhone(line.before));
    if (onPhone) {
      try {
        await undoSale(sale);
      } catch (error) {
        throw asStorageError(error);
      }
    } else {
      await publishAccountOp({ kind: "delete-sale", saleId: sale.id, cards: sale.lines.map((line) => line.before) });
    }
    const restored = new Map(sale.lines.map((line) => [line.cardId, line.before]));
    set((state) => {
      const cards = state.cards.map((card) => restored.get(card.id) ?? card);
      for (const card of restored.values()) {
        if (!cards.some((item) => item.id === card.id)) cards.push(card);
      }
      const sales = state.sales.filter((item) => item.id !== sale.id);
      return { cards, sales, lastSale: newestSale(sales) };
    });
    return sale;
  },
  trade: async (input) => {
    if (input.givenIds.length === 0 && input.received.length === 0) {
      throw new Error("Add a card you're giving or one you're receiving.");
    }
    const now = Date.now();
    const inventory = get().cards;
    const given = input.givenIds.map((id) => {
      const card = inventory.find((entry) => entry.id === id);
      if (!card) throw new Error("A card in this trade is no longer in inventory.");
      if (card.sold) throw new Error(`${card.code} is already out of the case.`);
      return {
        ...card,
        sold: true,
        soldAt: now,
        salePrice: null,
        payment: null,
        buyerNote: "",
        disposition: "traded" as const,
        updatedAt: now,
      };
    });
    const taken = new Set(inventory.map((card) => card.code));
    const received: CardRecord[] = [];
    for (const item of input.received) {
      const name = item.name.trim();
      if (!name) throw new Error("Name the card you're receiving.");
      const code = nextCode(taken);
      taken.add(code);
      received.push({
        id: crypto.randomUUID(),
        code,
        name,
        set: "",
        number: "",
        grade: "Raw",
        cost: item.cost,
        ask: item.cost,
        floor: 0,
        notes: "",
        sold: false,
        soldAt: null,
        salePrice: null,
        payment: null,
        buyerNote: "",
        disposition: null,
        photoId: null,
        createdAt: now,
        updatedAt: now,
      });
    }
    const trade: TradeRecord = {
      id: crypto.randomUUID(),
      at: now,
      cash: input.cash,
      givenIds: given.map((card) => card.id),
      receivedIds: received.map((card) => card.id),
    };
    const involved = [...given, ...received];
    const onPhone = involved.some((card) => staysOnPhone(card));
    if (onPhone) {
      try {
        await writeTrade(trade, involved);
      } catch (error) {
        throw asStorageError(error);
      }
    } else {
      await publishAccountOp({ kind: "trade", trade, cards: involved });
    }
    const givenIds = new Set(given.map((card) => card.id));
    set((state) => ({
      cards: [
        ...received,
        ...state.cards.map((card) => (givenIds.has(card.id) ? (given.find((item) => item.id === card.id) ?? card) : card)),
      ],
      trades: [trade, ...state.trades],
    }));
    return trade;
  },
  seedSamples: async () => {
    if (get().cards.length > 0) return;
    for (const sample of SAMPLE_CARDS) {
      await get().save({ ...sample, sold: false, sample: true });
    }
  },
  clearSamples: async () => {
    const sampleIds = new Set(get().cards.filter((card) => card.sample).map((card) => card.id));
    const sampleSales = get().sales.filter((sale) => {
      const lines = Array.isArray(sale.lines) ? sale.lines : [];
      return lines.length > 0 && lines.every((line) => sampleIds.has(line.cardId) || line.before?.sample === true);
    });
    try {
      await deleteSales(sampleSales.map((sale) => sale.id));
    } catch (error) {
      throw asStorageError(error);
    }
    if (sampleSales.length > 0) {
      const dropped = new Set(sampleSales.map((sale) => sale.id));
      set((state) => {
        const sales = state.sales.filter((sale) => !dropped.has(sale.id));
        return { sales, lastSale: newestSale(sales) };
      });
    }
    const samples = get().cards.filter((card) => card.sample);
    for (const card of samples) {
      await get().remove(card.id);
    }
  },
  applyRemote: (next, ownerId) => {
    if (!ownerId || getActiveUserId() !== ownerId || get().ownerId !== ownerId) return;
    set({
      cards: next.cards,
      sales: next.sales,
      trades: next.trades,
      lastSale: newestSale(next.sales),
      status: "ready",
      error: null,
      ownerId,
    });
  },
}));

/** Drop this phone's in-memory copy before another account (or nobody) uses it. */
export function switchInventoryUser(userId: string | null): void {
  loadGen += 1;
  inflight = null;
  forgetAllPhotos();
  setActiveUserId(userId);
  if (userId) bindInventoryDb(userId);
  useCards.setState({
    status: "loading",
    error: null,
    cards: [],
    sales: [],
    trades: [],
    lastSale: null,
    ownerId: userId,
  });
}

export function useLoadInventory(): void {
  const load = useCards((state) => state.load);
  useEffect(() => {
    void load();
  }, [load]);
}

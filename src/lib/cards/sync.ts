import { pullAccount, pullPhoto, pushAccountOp } from "@/lib/cards/account.functions";
import type { AccountOp, AccountSnapshot } from "@/lib/cards/account-types";
import { putPhotoBlob, readAllCards, readAllSales, readAllTrades, readPhoto, replaceInventory } from "@/lib/cards/db";
import { mergeAccount } from "@/lib/cards/merge";
import { accountPhotoUrl, isAccountPhotoUrl } from "@/lib/cards/photo-url";
import { useCards } from "@/lib/cards/store";
import {
  base64ToBlob,
  blobToBase64,
  claimAccountIds,
  getActiveUserId,
  heldIds,
  importDecision,
  isPhotoSynced,
  markPhotoSynced,
  ownedBySomeoneElse,
  setActiveUserId,
  setHeldIds,
  setImportDecision,
  staysOnPhone,
} from "@/lib/cards/sync-queue";
import { create } from "zustand";

export type SavePhase = "saving" | "saved" | "error";

type SyncState = {
  phase: SavePhase;
  offerCount: number;
};

export const useSyncStatus = create<SyncState>(() => ({
  phase: "saving",
  offerCount: 0,
}));

let inflightSaves = 0;
let saveFailed = false;

export function saveLabel(phase: SavePhase): string {
  if (phase === "saving") return "Saving…";
  if (phase === "error") return "Not saved, check connection";
  return "Saved";
}

function beginSave(): void {
  inflightSaves += 1;
  useSyncStatus.setState({ phase: "saving" });
}

function finishSave(ok: boolean): void {
  if (!ok) saveFailed = true;
  inflightSaves = Math.max(0, inflightSaves - 1);
  if (inflightSaves > 0) return;
  useSyncStatus.setState({ phase: saveFailed ? "error" : "saved" });
  saveFailed = false;
}

function noteLoadResult(ok: boolean): void {
  if (inflightSaves > 0) return;
  useSyncStatus.setState({ phase: ok ? "saved" : "error" });
}

export async function publishAccountOp(op: AccountOp, force = false): Promise<void> {
  const userId = getActiveUserId();
  if (!userId) throw new Error("Sign in to save.");
  if (!force && isLocalOnly(op, userId)) return;
  beginSave();
  try {
    await pushAccountOp({ data: op });
    claimAccountIds(userId, idsOf(op));
    finishSave(true);
  } catch {
    finishSave(false);
    throw new Error("Not saved, check connection");
  }
}

function isLocalOnly(op: AccountOp, userId: string): boolean {
  if (op.kind === "card") return Boolean(op.card.sample) || heldIds(userId).has(op.card.id);
  if (op.kind === "delete-card") return heldIds(userId).has(op.cardId);
  return op.cards.some((card) => card.sample || heldIds(userId).has(card.id));
}

function idsOf(op: AccountOp): string[] {
  if (op.kind === "card") return [op.card.id];
  if (op.kind === "delete-card") return [op.cardId];
  if (op.kind === "sale") return [op.sale.id, ...op.cards.map((card) => card.id)];
  if (op.kind === "delete-sale") return [op.saleId, ...op.cards.map((card) => card.id)];
  return [op.trade.id, ...op.cards.map((card) => card.id)];
}

/** Account rows from the server, plus this phone's sample cards and any cards still waiting to be imported. */
export async function refreshAccount(owner: string): Promise<AccountSnapshot | null> {
  const remote = await pullAccount();
  if (getActiveUserId() !== owner) return null;
  const [cards, sales, trades] = await Promise.all([readAllCards(), readAllSales(), readAllTrades()]);
  if (getActiveUserId() !== owner) return null;
  const mine = {
    cards: cards.filter((card) => card.sample || !ownedBySomeoneElse(card.id, owner)),
    sales: sales.filter((sale) => !ownedBySomeoneElse(sale.id, owner)),
    trades: trades.filter((trade) => !ownedBySomeoneElse(trade.id, owner)),
  };
  claimAccountIds(owner, [
    ...remote.cards.map((card) => card.id),
    ...remote.sales.map((sale) => sale.id),
    ...remote.trades.map((trade) => trade.id),
  ]);
  const remoteIds = new Set(remote.cards.map((card) => card.id));
  const held = heldIds(owner);
  for (const id of [...held]) {
    if (!mine.cards.some((card) => card.id === id)) held.delete(id);
  }
  const decision = importDecision(owner);
  const fresh = mine.cards.filter((card) => !card.sample && !remoteIds.has(card.id) && !held.has(card.id));
  if (decision === "new" && fresh.length > 0) {
    for (const card of fresh) held.add(card.id);
  }
  setHeldIds(owner, held);
  useSyncStatus.setState({ offerCount: decision === "new" ? held.size : 0 });
  const merged = mergeAccount({
    local: mine,
    remote,
    pendingCardIds: new Set(),
    pendingSaleIds: new Set(),
    pendingTradeIds: new Set(),
    droppedSaleIds: new Set(),
    heldCardIds: held,
  });
  if (getActiveUserId() !== owner) return null;
  const keepIds = new Set(held);
  const keepCards = merged.cards.filter((card) => card.sample || keepIds.has(card.id));
  const keepCardIds = new Set(keepCards.map((card) => card.id));
  const keepSales = merged.sales.filter((sale) => {
    const lines = Array.isArray(sale.lines) ? sale.lines : [];
    return lines.length > 0 && lines.every((line) => line.before?.sample || keepCardIds.has(line.cardId));
  });
  const keepTrades = merged.trades.filter(
    (trade) =>
      trade.givenIds.every((id) => keepCardIds.has(id)) && trade.receivedIds.every((id) => keepCardIds.has(id)),
  );
  await replaceInventory({ cards: keepCards, sales: keepSales, trades: keepTrades });
  void cachePhotos(remote);
  return merged;
}

async function cachePhotos(remote: AccountSnapshot): Promise<void> {
  for (const card of remote.cards) {
    const ids = [card.photoId, card.backPhotoId].filter((id): id is string => Boolean(id));
    for (const id of ids) {
      const existing = await readPhoto(id);
      if (existing) continue;
      try {
        const result = await pullPhoto({ data: id });
        if (!result.jpeg) continue;
        await putPhotoBlob(id, base64ToBlob(result.jpeg));
        const owner = getActiveUserId();
        if (owner) markPhotoSynced(owner, id);
      } catch {
        /* the next visit tries again */
      }
    }
  }
}

/** Upload photos that still live only on this phone, and store their account URL. */
export async function uploadLocalPhotos(owner: string, cards: AccountSnapshot["cards"]): Promise<void> {
  for (const card of cards) {
    if (getActiveUserId() !== owner) return;
    const current = useCards.getState().cards.find((item) => item.id === card.id) ?? card;
    if (current.sample || staysOnPhone(current, owner)) continue;
    const snapUpdated = current.updatedAt;
    const front = await sidePayload(owner, current.photoId, current.photoUrl);
    const back = await sidePayload(owner, current.backPhotoId, current.backPhotoUrl);
    if (!front.include && !back.include) continue;
    if (getActiveUserId() !== owner) return;
    const latest = useCards.getState().cards.find((item) => item.id === card.id);
    if (!latest || latest.updatedAt !== snapUpdated || latest.sample || staysOnPhone(latest, owner)) continue;
    const next = {
      ...latest,
      photoUrl: latest.photoId ? (isAccountPhotoUrl(latest.photoUrl) ? latest.photoUrl : accountPhotoUrl(latest.photoId)) : null,
      backPhotoUrl: latest.backPhotoId
        ? isAccountPhotoUrl(latest.backPhotoUrl)
          ? latest.backPhotoUrl
          : accountPhotoUrl(latest.backPhotoId)
        : null,
    };
    const photo = front.bytes && latest.photoId && !isPhotoSynced(owner, latest.photoId) ? front.bytes : undefined;
    const backPhoto = back.bytes && latest.backPhotoId && !isPhotoSynced(owner, latest.backPhotoId) ? back.bytes : undefined;
    if (!photo && !backPhoto && next.photoUrl === latest.photoUrl && next.backPhotoUrl === latest.backPhotoUrl) continue;
    try {
      await publishAccountOp({
        kind: "card",
        card: next,
        ...(photo ? { photo } : {}),
        ...(backPhoto ? { backPhoto } : {}),
      });
    } catch {
      continue;
    }
    if (photo && latest.photoId) markPhotoSynced(owner, latest.photoId);
    if (backPhoto && latest.backPhotoId) markPhotoSynced(owner, latest.backPhotoId);
    if (getActiveUserId() !== owner) return;
    useCards.setState((state) => ({
      cards: state.cards.map((item) => {
        if (item.id !== next.id || item.updatedAt !== snapUpdated) return item;
        return { ...item, photoUrl: next.photoUrl, backPhotoUrl: next.backPhotoUrl };
      }),
    }));
  }
}

async function sidePayload(
  owner: string,
  photoId: string | null | undefined,
  photoUrl: string | null | undefined,
): Promise<{ include: boolean; bytes?: string }> {
  if (!photoId) return { include: false };
  const urlMissing = !isAccountPhotoUrl(photoUrl);
  if (isPhotoSynced(owner, photoId)) return { include: urlMissing };
  const blob = await readPhoto(photoId);
  if (!blob) return { include: urlMissing };
  return { include: true, bytes: await blobToBase64(blob) };
}

export function startAccountSync(userId: string): () => void {
  setActiveUserId(userId);
  void useCards.getState().load();
  return () => {
    if (getActiveUserId() === userId) setActiveUserId(null);
  };
}

export async function importPhoneCards(): Promise<void> {
  const userId = getActiveUserId();
  if (!userId) return;
  const held = heldIds(userId);
  const { cards, sales, trades } = useCards.getState();
  const importing = cards.filter((card) => held.has(card.id) && !card.sample);
  const ids = new Set(importing.map((card) => card.id));
  for (const card of importing) {
    let photo: string | undefined;
    let backPhoto: string | undefined;
    if (card.photoId) {
      const blob = await readPhoto(card.photoId);
      if (blob) photo = await blobToBase64(blob);
    }
    if (card.backPhotoId) {
      const blob = await readPhoto(card.backPhotoId);
      if (blob) backPhoto = await blobToBase64(blob);
    }
    const next = {
      ...card,
      sample: false as const,
      photoUrl: card.photoId ? accountPhotoUrl(card.photoId) : null,
      backPhotoUrl: card.backPhotoId ? accountPhotoUrl(card.backPhotoId) : null,
    };
    await publishAccountOp({ kind: "card", card: next, photo, backPhoto }, true);
    if (photo && card.photoId) markPhotoSynced(userId, card.photoId);
    if (backPhoto && card.backPhotoId) markPhotoSynced(userId, card.backPhotoId);
  }
  for (const sale of sales) {
    if (sale.lines.length === 0 || sale.lines.some((line) => line.before.sample || !ids.has(line.cardId))) continue;
    const sold = cards.filter((card) => sale.lines.some((line) => line.cardId === card.id));
    await publishAccountOp({ kind: "sale", sale, cards: sold }, true);
  }
  for (const trade of trades) {
    if (trade.givenIds.some((id) => !ids.has(id))) continue;
    const involved = cards.filter((card) => trade.givenIds.includes(card.id) || trade.receivedIds.includes(card.id));
    if (involved.some((card) => card.sample)) continue;
    await publishAccountOp({ kind: "trade", trade, cards: involved }, true);
  }
  setHeldIds(userId, []);
  setImportDecision(userId, "done");
  useSyncStatus.setState({ offerCount: 0 });
  await useCards.getState().load(true);
}

export function dismissPhoneImport(): void {
  const userId = getActiveUserId();
  if (!userId) return;
  setImportDecision(userId, "skip");
  useSyncStatus.setState({ offerCount: 0 });
}

export function markLoadFailed(): void {
  noteLoadResult(false);
}

export function markLoadSaved(): void {
  noteLoadResult(true);
}

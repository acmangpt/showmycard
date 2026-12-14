import type { CardRecord } from "@/lib/cards/types";

let activeUserId: string | null = null;

export function setActiveUserId(userId: string | null): void {
  activeUserId = userId;
}

export function getActiveUserId(): string | null {
  return activeUserId;
}

function heldKey(userId: string): string {
  return `showmycard.held:${userId}`;
}

function decisionKey(userId: string): string {
  return `showmycard.import:${userId}`;
}

function accountKey(): string {
  return "showmycard.accountIds";
}

function readAccountIds(): Record<string, string[]> {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed = JSON.parse(localStorage.getItem(accountKey()) ?? "{}") as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    return parsed as Record<string, string[]>;
  } catch {
    return {};
  }
}

export function claimAccountIds(userId: string, ids: string[]): void {
  if (!userId || ids.length === 0 || typeof localStorage === "undefined") return;
  const all = readAccountIds();
  const next = new Set(all[userId] ?? []);
  for (const id of ids) next.add(id);
  all[userId] = [...next];
  localStorage.setItem(accountKey(), JSON.stringify(all));
}

export function ownedBySomeoneElse(id: string, userId: string): boolean {
  const all = readAccountIds();
  return Object.entries(all).some(([owner, ids]) => owner !== userId && Array.isArray(ids) && ids.includes(id));
}

export function heldIds(userId: string): Set<string> {
  if (typeof localStorage === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(heldKey(userId));
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : []);
  } catch {
    return new Set();
  }
}

export function setHeldIds(userId: string, ids: Iterable<string>): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(heldKey(userId), JSON.stringify([...ids]));
}

export type ImportDecision = "new" | "done" | "skip";

export function importDecision(userId: string): ImportDecision {
  if (typeof localStorage === "undefined") return "new";
  const value = localStorage.getItem(decisionKey(userId));
  return value === "done" || value === "skip" ? value : "new";
}

export function setImportDecision(userId: string, decision: ImportDecision): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(decisionKey(userId), decision);
}

export function staysOnPhone(card: Pick<CardRecord, "id" | "sample">, userId: string | null = activeUserId): boolean {
  if (card.sample) return true;
  if (!userId) return false;
  return heldIds(userId).has(card.id);
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  const size = 0x8000;
  for (let index = 0; index < bytes.length; index += size) {
    binary += String.fromCharCode(...bytes.subarray(index, index + size));
  }
  return btoa(binary);
}

export function base64ToBlob(value: string): Blob {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: "image/jpeg" });
}

function photoSyncKey(userId: string): string {
  return `showmycard.photoSynced:${userId}`;
}

function readPhotoSynced(userId: string): string[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(photoSyncKey(userId)) ?? "[]") as unknown;
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === "string") : [];
  } catch {
    return [];
  }
}

/** This device already uploaded this photo id to the account. */
export function isPhotoSynced(userId: string, photoId: string): boolean {
  return readPhotoSynced(userId).includes(photoId);
}

export function markPhotoSynced(userId: string, photoId: string): void {
  if (!userId || !photoId || typeof localStorage === "undefined") return;
  const next = new Set(readPhotoSynced(userId));
  next.add(photoId);
  localStorage.setItem(photoSyncKey(userId), JSON.stringify([...next]));
}

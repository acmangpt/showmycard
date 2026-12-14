import { pullPhoto } from "@/lib/cards/account.functions";
import { putPhotoBlob, readPhoto } from "@/lib/cards/db";
import { base64ToBlob } from "@/lib/cards/sync-queue";

const urls = new Map<string, string>();
const pending = new Map<string, Promise<string | null>>();

export function cachedPhotoUrl(photoId: string): string | null {
  return urls.get(photoId) ?? null;
}

/** Local copy, or the account photo when this device does not have it yet. */
export async function ensurePhotoBlob(photoId: string): Promise<Blob | null> {
  const existing = await readPhoto(photoId);
  if (existing) return existing;
  try {
    const result = await pullPhoto({ data: photoId });
    if (!result.jpeg) return null;
    const blob = base64ToBlob(result.jpeg);
    await putPhotoBlob(photoId, blob);
    return blob;
  } catch {
    return null;
  }
}

export function loadPhotoUrl(photoId: string): Promise<string | null> {
  const cached = urls.get(photoId);
  if (cached) return Promise.resolve(cached);
  const inflight = pending.get(photoId);
  if (inflight) return inflight;
  const task = ensurePhotoBlob(photoId)
    .then((blob) => {
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      urls.set(photoId, url);
      return url;
    })
    .finally(() => {
      pending.delete(photoId);
    });
  pending.set(photoId, task);
  return task;
}

export function forgetAllPhotos(): void {
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
  pending.clear();
}

export function forgetPhoto(photoId: string | null | undefined): void {
  if (!photoId) return;
  const url = urls.get(photoId);
  if (url) URL.revokeObjectURL(url);
  urls.delete(photoId);
  pending.delete(photoId);
}

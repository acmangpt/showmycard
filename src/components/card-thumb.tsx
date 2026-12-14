import { RectangleVertical } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { accountPhotoUrl, isAccountPhotoUrl } from "@/lib/cards/photo-url";
import { cachedPhotoUrl, loadPhotoUrl } from "@/lib/cards/photos";
import { cn } from "@/lib/utils";

/** Saved account URL when the card has one, otherwise the account address for this photo id. */
export function displayPhotoUrl(photoUrl: string | null | undefined, photoId: string | null | undefined): string | null {
  if (isAccountPhotoUrl(photoUrl)) return photoUrl;
  if (photoId) return accountPhotoUrl(photoId);
  return null;
}

export function useCardImage(
  photoUrl: string | null | undefined,
  photoId: string | null | undefined,
): { src: string | null; onError: () => void } {
  const account = displayPhotoUrl(photoUrl, photoId);
  const [src, setSrc] = useState<string | null>(() => account ?? (photoId ? cachedPhotoUrl(photoId) : null));
  const [usedLocal, setUsedLocal] = useState(false);

  useEffect(() => {
    setUsedLocal(false);
    if (account) {
      setSrc(account);
      return;
    }
    if (!photoId) {
      setSrc(null);
      return;
    }
    const cached = cachedPhotoUrl(photoId);
    if (cached) {
      setSrc(cached);
      setUsedLocal(true);
      return;
    }
    let cancelled = false;
    void loadPhotoUrl(photoId)
      .then((next) => {
        if (cancelled) return;
        setSrc(next);
        setUsedLocal(Boolean(next));
      })
      .catch(() => {
        if (!cancelled) setSrc(null);
      });
    return () => {
      cancelled = true;
    };
  }, [account, photoId]);

  const onError = useCallback(() => {
    if (!photoId || usedLocal) {
      setSrc(null);
      return;
    }
    const cached = cachedPhotoUrl(photoId);
    if (cached) {
      setUsedLocal(true);
      setSrc(cached);
      return;
    }
    setUsedLocal(true);
    void loadPhotoUrl(photoId)
      .then((next) => setSrc(next))
      .catch(() => setSrc(null));
  }, [photoId, usedLocal]);

  return { src, onError };
}

export function CardThumb({
  photoId,
  photoUrl,
  className,
}: {
  photoId: string | null;
  photoUrl?: string | null;
  className?: string;
}) {
  const image = useCardImage(photoUrl, photoId);
  return (
    <div
      className={cn(
        "flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface shadow-card",
        className,
      )}
    >
      {image.src ? (
        <img src={image.src} alt="" draggable={false} onError={image.onError} className="h-full w-full object-contain" />
      ) : (
        <RectangleVertical className="size-5 text-subtle" aria-hidden="true" />
      )}
    </div>
  );
}

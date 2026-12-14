let unreachable = false;
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function markUnreachable(): void {
  unreachable = true;
  emit();
}

export function markReachable(): void {
  if (!unreachable) return;
  unreachable = false;
  emit();
}

/** Browser offline, or a request just failed. */
export function isEffectivelyOffline(): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return unreachable;
}

export function subscribeNet(onStoreChange: () => void): () => void {
  listeners.add(onStoreChange);
  if (typeof window === "undefined") {
    return () => listeners.delete(onStoreChange);
  }
  const onBrowser = () => onStoreChange();
  window.addEventListener("online", onBrowser);
  window.addEventListener("offline", onBrowser);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("online", onBrowser);
    window.removeEventListener("offline", onBrowser);
  };
}

export function netSnapshot(): string {
  const onLine = typeof navigator === "undefined" || navigator.onLine !== false;
  return `${onLine ? "1" : "0"}${unreachable ? "0" : "1"}`;
}

export function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? "");
  return /failed to fetch|networkerror|load failed|internet disconnected|network request failed|offline|aborted|econnrefused|fetch failed/i.test(
    message,
  );
}

/**
 * Ask the server, not a cached file. The shell cache answers static assets
 * while the network is down, which used to look like "still online".
 */
export async function probeOnline(): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    markUnreachable();
    return false;
  }
  if (typeof fetch !== "function") return !unreachable;
  try {
    const response = await fetch("/api/auth/get-session", {
      method: "GET",
      cache: "no-store",
      credentials: "include",
      signal: AbortSignal.timeout(1500),
    });
    if (!response) throw new Error("offline");
    markReachable();
    return true;
  } catch {
    markUnreachable();
    return false;
  }
}

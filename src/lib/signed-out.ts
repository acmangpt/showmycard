export const SIGNED_OUT_COOKIE = "showmycard_signed_out";

const STORAGE_KEY = "showmycard.signed-out";
const LAST_USER_KEY = "showmycard.last-user";
const EVENT = "showmycard-signed-out";

/** The account this phone last confirmed with the server. Used only while offline. */
export type LastAccount = {
  id: string;
  displayName: string | null;
  primaryEmail: string | null;
  profileImageUrl: string | null;
};

function secureCookieSuffix(): string {
  if (typeof location === "undefined" || location.protocol !== "https:") return "";
  return "; Secure";
}

export function hasSignedOutCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((part) => part.trim().startsWith(`${SIGNED_OUT_COOKIE}=`));
}

/** True after Sign out on this phone, until the next successful sign-in. */
export function readSignedOut(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (window.localStorage.getItem(STORAGE_KEY) === "1") return true;
    if (window.sessionStorage.getItem(STORAGE_KEY) === "1") return true;
  } catch {
    /* storage unavailable */
  }
  return hasSignedOutCookie();
}

export function subscribeSignedOut(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === LAST_USER_KEY) onStoreChange();
  };
  window.addEventListener(EVENT, onStoreChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function markSignedOut(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, "1");
    window.sessionStorage.setItem(STORAGE_KEY, "1");
    window.localStorage.removeItem(LAST_USER_KEY);
  } catch {
    /* storage unavailable — the cookie is the fallback */
  }
  document.cookie = `${SIGNED_OUT_COOKIE}=1; Path=/; Max-Age=31536000; SameSite=Lax${secureCookieSuffix()}`;
  window.dispatchEvent(new Event(EVENT));
}

export function clearSignedOut(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
  document.cookie = `${SIGNED_OUT_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax${secureCookieSuffix()}`;
  window.dispatchEvent(new Event(EVENT));
}

export function rememberLastAccount(account: LastAccount): void {
  if (typeof window === "undefined" || !account.id) return;
  const next = JSON.stringify(account);
  try {
    if (window.localStorage.getItem(LAST_USER_KEY) === next) return;
    window.localStorage.setItem(LAST_USER_KEY, next);
  } catch {
    /* storage unavailable — offline reload cannot restore this account */
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

let lastAccountCache: { raw: string | null; value: LastAccount | null } | null = null;

export function readLastAccount(): LastAccount | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_USER_KEY);
    if (lastAccountCache && lastAccountCache.raw === raw) return lastAccountCache.value;
    if (!raw) {
      lastAccountCache = { raw, value: null };
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LastAccount>;
    const value =
      parsed && typeof parsed.id === "string" && parsed.id
        ? {
            id: parsed.id,
            displayName: typeof parsed.displayName === "string" ? parsed.displayName : null,
            primaryEmail: typeof parsed.primaryEmail === "string" ? parsed.primaryEmail : null,
            profileImageUrl: typeof parsed.profileImageUrl === "string" ? parsed.profileImageUrl : null,
          }
        : null;
    lastAccountCache = { raw, value };
    return value;
  } catch {
    return null;
  }
}

export function forgetLastAccount(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.localStorage.getItem(LAST_USER_KEY) == null) return;
    window.localStorage.removeItem(LAST_USER_KEY);
  } catch {
    return;
  }
  window.dispatchEvent(new Event(EVENT));
}

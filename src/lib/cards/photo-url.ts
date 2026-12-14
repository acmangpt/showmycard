/** Permanent photo address for a card image stored on the signed-in account. */
export function accountPhotoUrl(id: string): string {
  return `/api/card-photos/${id}`;
}

/** True when the value is a saved account or web address, not a local blob: URL. */
export function isAccountPhotoUrl(value: string | null | undefined): value is string {
  if (!value || value.startsWith("blob:")) return false;
  return value.startsWith("/api/card-photos/") || value.startsWith("https://") || value.startsWith("http://");
}

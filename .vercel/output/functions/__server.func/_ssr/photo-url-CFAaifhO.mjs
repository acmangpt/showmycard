//#region node_modules/.nitro/vite/services/ssr/assets/photo-url-CFAaifhO.js
/** Permanent photo address for a card image stored on the signed-in account. */
function accountPhotoUrl(id) {
	return `/api/card-photos/${id}`;
}
/** True when the value is a saved account or web address, not a local blob: URL. */
function isAccountPhotoUrl(value) {
	if (!value || value.startsWith("blob:")) return false;
	return value.startsWith("/api/card-photos/") || value.startsWith("https://") || value.startsWith("http://");
}
//#endregion
export { isAccountPhotoUrl as n, accountPhotoUrl as t };

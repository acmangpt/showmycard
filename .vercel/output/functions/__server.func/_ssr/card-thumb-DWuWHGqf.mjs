import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { n as isAccountPhotoUrl, t as accountPhotoUrl } from "./photo-url-CFAaifhO.mjs";
import { c as RectangleVertical } from "../_libs/lucide-react.mjs";
import { S as cn, _ as loadPhotoUrl, h as cachedPhotoUrl } from "./router-CGGLnscc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/card-thumb-DWuWHGqf.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/** Saved account URL when the card has one, otherwise the account address for this photo id. */
function displayPhotoUrl(photoUrl, photoId) {
	if (isAccountPhotoUrl(photoUrl)) return photoUrl;
	if (photoId) return accountPhotoUrl(photoId);
	return null;
}
function useCardImage(photoUrl, photoId) {
	const account = displayPhotoUrl(photoUrl, photoId);
	const [src, setSrc] = (0, import_react.useState)(() => account ?? (photoId ? cachedPhotoUrl(photoId) : null));
	const [usedLocal, setUsedLocal] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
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
		loadPhotoUrl(photoId).then((next) => {
			if (cancelled) return;
			setSrc(next);
			setUsedLocal(Boolean(next));
		}).catch(() => {
			if (!cancelled) setSrc(null);
		});
		return () => {
			cancelled = true;
		};
	}, [account, photoId]);
	return {
		src,
		onError: (0, import_react.useCallback)(() => {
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
			loadPhotoUrl(photoId).then((next) => setSrc(next)).catch(() => setSrc(null));
		}, [photoId, usedLocal])
	};
}
function CardThumb({ photoId, photoUrl, className }) {
	const image = useCardImage(photoUrl, photoId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("flex h-20 w-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-surface shadow-card", className),
		children: image.src ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: image.src,
			alt: "",
			draggable: false,
			onError: image.onError,
			className: "h-full w-full object-contain"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RectangleVertical, {
			className: "size-5 text-subtle",
			"aria-hidden": "true"
		})
	});
}
//#endregion
export { useCardImage as n, CardThumb as t };

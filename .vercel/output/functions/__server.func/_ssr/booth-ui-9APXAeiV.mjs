import { S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as create } from "../_libs/zustand.mjs";
import { m as useSyncStatus, p as saveLabel } from "./router-CGGLnscc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/booth-ui-9APXAeiV.js
var import_jsx_runtime = require_jsx_runtime();
function SyncStatus() {
	const phase = useSyncStatus((state) => state.phase);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
		className: "text-xs text-subtle",
		"aria-live": "polite",
		children: saveLabel(phase)
	});
}
var useBoothUi = create((set) => ({
	query: "",
	showSold: false,
	cartIds: [],
	bundleFromList: false,
	setQuery: (query) => set({ query }),
	setShowSold: (showSold) => set({ showSold }),
	addToCart: (id) => set((state) => ({ cartIds: state.cartIds.includes(id) ? state.cartIds : [...state.cartIds, id] })),
	removeFromCart: (id) => set((state) => ({ cartIds: state.cartIds.filter((item) => item !== id) })),
	setCart: (ids) => set({ cartIds: [...new Set(ids)] }),
	clearCart: () => set({ cartIds: [] }),
	setBundleFromList: (bundleFromList) => set({ bundleFromList })
}));
//#endregion
export { useBoothUi as n, SyncStatus as t };

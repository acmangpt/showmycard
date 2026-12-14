import { S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { I as nextCode, l as useCards, u as useLoadInventory } from "./router-CGGLnscc.mjs";
import { t as CardForm } from "./card-form-CpqbD4n2.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/add-pWCtI8VU.js
var import_jsx_runtime = require_jsx_runtime();
function AddPage() {
	useLoadInventory();
	const navigate = useNavigate();
	const status = useCards((state) => state.status);
	const cards = useCards((state) => state.cards);
	if (status !== "ready") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-dvh bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto w-full max-w-3xl px-4 pt-header",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "py-4 text-base font-semibold",
				children: "New card"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto mt-4 aspect-card animate-pulse rounded-xl bg-elevated" })]
		})
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardForm, {
		title: "New card",
		submitLabel: "Save card",
		existingPhotoId: null,
		autoIdentify: true,
		initial: {
			code: nextCode(cards.map((card) => card.code)),
			name: "",
			set: "",
			number: "",
			grade: "Raw",
			cost: 0,
			ask: 0,
			floor: 0,
			notes: "",
			sold: false
		},
		onCancel: () => {
			navigate({ to: "/" });
		},
		onSaved: () => {
			navigate({
				to: "/",
				replace: true
			});
		}
	});
}
//#endregion
export { AddPage as component };

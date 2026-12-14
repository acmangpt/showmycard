import { S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as cn } from "./router-CGGLnscc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/textarea-DF3Rl6K0.js
var import_jsx_runtime = require_jsx_runtime();
function Textarea({ className, ref, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
		ref,
		className: cn("min-h-28 w-full resize-y rounded-md border border-border bg-surface px-3 py-3 text-base leading-normal text-fg outline-none placeholder:text-subtle focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/40", className),
		...props
	});
}
//#endregion
export { Textarea as t };

import { S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { a as Route$7 } from "./router-CGGLnscc.mjs";
import { t as BoothScreen } from "./booth-screen-Co0Uu10a.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/booth-BstZ8raA.js
var import_jsx_runtime = require_jsx_runtime();
function BoothRoute() {
	const { start } = Route$7.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothScreen, { start: start === "bundle" || start === "trade" ? start : null });
}
//#endregion
export { BoothRoute as component };

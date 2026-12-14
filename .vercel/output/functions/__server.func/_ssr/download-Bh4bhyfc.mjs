import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime, c as Dialog, d as DialogDescription, f as DialogOverlay, l as DialogClose, m as DialogTitle, p as DialogPortal, u as DialogContent } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as cn, b as Button } from "./router-CGGLnscc.mjs";
import { t as Textarea } from "./textarea-DF3Rl6K0.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/download-Bh4bhyfc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ExportSheet({ open, title, description, text, copyLabel, textLabel, onOpenChange }) {
	const areaRef = (0, import_react.useRef)(null);
	const [notice, setNotice] = (0, import_react.useState)("");
	const rowCount = Math.min(12, Math.max(6, text.split(/\r?\n/).filter((line) => line.length > 0).length));
	async function onCopy() {
		let copied = false;
		try {
			if (navigator.clipboard?.writeText) {
				await navigator.clipboard.writeText(text);
				copied = true;
			}
		} catch {
			copied = false;
		}
		if (!copied) {
			const area = areaRef.current;
			if (area) {
				area.focus();
				area.select();
				try {
					copied = document.execCommand("copy");
				} catch {
					copied = false;
				}
			}
		}
		setNotice(copied ? "Copied." : "Select the text above and copy it from here.");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (next) => {
			if (!next) setNotice("");
			onOpenChange(next);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-col px-4 pt-3 pb-bar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-lg font-semibold tracking-tight text-fg",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "mt-1 text-sm text-muted",
						children: description
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
						ref: areaRef,
						readOnly: true,
						rows: rowCount,
						wrap: "off",
						value: text,
						spellCheck: false,
						"aria-label": textLabel,
						className: "mt-3 resize-none overflow-auto bg-bg font-mono text-sm"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						role: "status",
						className: cn("mt-2 min-h-5 text-sm", notice === "Copied." ? "text-primary" : "text-danger"),
						children: notice
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-col gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "w-full",
							onClick: () => void onCopy(),
							children: copyLabel
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								className: "w-full",
								children: "Close"
							})
						})]
					})
				]
			})
		})] })
	});
}
function ImageExportSheet({ open, imageUrl, blob, onOpenChange, title = "Summary image", description = "Download was blocked in this view. Long-press the image to save it.", alt = "Summary of sales, profit, and unsold cards" }) {
	const [notice, setNotice] = (0, import_react.useState)("");
	async function onCopy() {
		if (!blob) {
			setNotice("Long-press the image to save it.");
			return;
		}
		try {
			if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
				setNotice("Long-press the image to save it.");
				return;
			}
			await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
			setNotice("Copied.");
		} catch {
			setNotice("Long-press the image to save it.");
		}
	}
	const failed = notice !== "" && notice !== "Copied.";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange: (next) => {
			if (!next) setNotice("");
			onOpenChange(next);
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex min-h-0 flex-col px-4 pt-3 pb-bar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border",
						"aria-hidden": "true"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
						className: "text-lg font-semibold tracking-tight text-fg",
						children: title
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
						className: "mt-1 text-sm text-muted",
						children: description
					}),
					imageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3 max-h-96 overflow-auto rounded-md bg-bg",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
							src: imageUrl,
							alt,
							className: "w-full"
						})
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						role: "status",
						className: cn("mt-2 min-h-5 text-sm", notice === "Copied." ? "text-primary" : failed ? "text-muted" : ""),
						children: notice
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-col gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							className: "w-full",
							onClick: () => void onCopy(),
							children: "Copy image"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
							asChild: true,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "secondary",
								className: "w-full",
								children: "Close"
							})
						})]
					})
				]
			})
		})] })
	});
}
function isFramed() {
	if (typeof window === "undefined") return true;
	try {
		return window.self !== window.top;
	} catch {
		return true;
	}
}
/**
* Start a file download. Inside a frame the click is aimed at a hidden iframe
* so a blocked download cannot navigate the app away, and the caller should
* open the copy sheet.
*/
function downloadBlob(filename, blob) {
	if (typeof document === "undefined" || !document.body) return "blocked";
	const framed = isFramed();
	const url = URL.createObjectURL(blob);
	const anchor = document.createElement("a");
	anchor.href = url;
	anchor.download = filename;
	anchor.rel = "noopener";
	let frame = null;
	try {
		if (framed) {
			frame = document.createElement("iframe");
			frame.name = "showmycard-download";
			frame.style.display = "none";
			frame.setAttribute("aria-hidden", "true");
			document.body.appendChild(frame);
			anchor.target = frame.name;
		}
		document.body.appendChild(anchor);
		anchor.click();
	} catch {
		anchor.remove();
		frame?.remove();
		URL.revokeObjectURL(url);
		return "blocked";
	}
	anchor.remove();
	window.setTimeout(() => {
		frame?.remove();
		URL.revokeObjectURL(url);
	}, 3e4);
	return framed ? "blocked" : "saved";
}
function textFile(filename, text) {
	return {
		filename,
		blob: new Blob([text], { type: "text/csv;charset=utf-8" })
	};
}
//#endregion
export { textFile as i, ImageExportSheet as n, downloadBlob as r, ExportSheet as t };

import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { b as Download, g as ImageDown } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as create } from "../_libs/zustand.mjs";
import { C as AppShell, H as sumMoney, M as formatSgd, S as cn, b as Button, l as useCards, u as useLoadInventory, w as PageHeader } from "./router-CGGLnscc.mjs";
import { i as textFile, n as ImageExportSheet, r as downloadBlob, t as ExportSheet } from "./download-Bh4bhyfc.mjs";
import { a as summaryImageName, i as salesToCsv, n as formatMargin, r as salesFileName, t as buildSummary } from "./summary-CsKVMp_G.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/summary-DHCtjK-B.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var SAFE_RING = "0 0 0 1px rgba(255,255,255,0.08)";
var scratch = null;
/** Resolve any CSS color, including color-mix and oklch, to a legacy rgb() html2canvas can parse. */
function legacyColor(value) {
	if (!value || value === "transparent" || value === "rgba(0, 0, 0, 0)") return "transparent";
	if (!scratch) {
		const canvas = document.createElement("canvas");
		canvas.width = 1;
		canvas.height = 1;
		scratch = canvas.getContext("2d", { willReadFrequently: true });
	}
	if (!scratch) return "transparent";
	scratch.clearRect(0, 0, 1, 1);
	scratch.fillStyle = "#000000";
	try {
		scratch.fillStyle = value;
	} catch {
		return "transparent";
	}
	scratch.fillRect(0, 0, 1, 1);
	const pixel = scratch.getImageData(0, 0, 1, 1).data;
	const r = pixel[0] ?? 0;
	const g = pixel[1] ?? 0;
	const b = pixel[2] ?? 0;
	const a = pixel[3] ?? 0;
	if (a === 0) return "transparent";
	if (a === 255) return `rgb(${r}, ${g}, ${b})`;
	return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`;
}
function flattenColors(root) {
	const view = root.ownerDocument.defaultView;
	if (!view) return;
	const stack = [root];
	while (stack.length > 0) {
		const el = stack.pop();
		if (!el) break;
		const computed = view.getComputedStyle(el);
		el.style.setProperty("color", legacyColor(computed.color));
		el.style.setProperty("background-color", legacyColor(computed.backgroundColor));
		el.style.setProperty("border-top-color", legacyColor(computed.borderTopColor));
		el.style.setProperty("border-right-color", legacyColor(computed.borderRightColor));
		el.style.setProperty("border-bottom-color", legacyColor(computed.borderBottomColor));
		el.style.setProperty("border-left-color", legacyColor(computed.borderLeftColor));
		el.style.setProperty("text-decoration-color", legacyColor(computed.textDecorationColor));
		el.style.setProperty("outline-color", legacyColor(computed.outlineColor));
		el.style.setProperty("box-shadow", computed.boxShadow && computed.boxShadow !== "none" ? SAFE_RING : "none");
		el.style.setProperty("text-shadow", "none");
		for (const child of el.children) if (child instanceof HTMLElement) stack.push(child);
	}
}
async function elementToPng(node) {
	const { default: html2canvas } = await import("../_libs/html2canvas.mjs").then((n) => n.t);
	const width = Math.max(1, Math.ceil(node.getBoundingClientRect().width));
	const host = document.createElement("div");
	host.setAttribute("data-summary-shot", "true");
	host.style.position = "fixed";
	host.style.left = "0";
	host.style.top = "0";
	host.style.width = `${width}px`;
	host.style.zIndex = "-1";
	host.style.pointerEvents = "none";
	host.style.background = "#090c0b";
	const clone = node.cloneNode(true);
	clone.style.width = `${width}px`;
	clone.style.maxHeight = "none";
	clone.style.height = "auto";
	clone.style.overflow = "visible";
	host.appendChild(clone);
	document.body.appendChild(host);
	const height = Math.max(1, Math.ceil(clone.scrollHeight));
	host.style.height = `${height}px`;
	try {
		const canvas = await html2canvas(clone, {
			backgroundColor: "#090c0b",
			scale: height > 4e3 ? 1 : 2,
			logging: false,
			width,
			height,
			windowWidth: width,
			windowHeight: height,
			scrollX: 0,
			scrollY: 0,
			onclone: (doc, cloned) => {
				doc.documentElement.style.backgroundColor = "#090c0b";
				if (doc.body) doc.body.style.backgroundColor = "#090c0b";
				cloned.style.width = `${width}px`;
				flattenColors(cloned);
			}
		});
		const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
		if (!blob) throw new Error("Could not make the image.");
		return blob;
	} finally {
		host.remove();
	}
}
var useSummaryUi = create((set) => ({
	range: "today",
	setRange: (range) => set({ range })
}));
var RANGES = [{
	id: "today",
	label: "Today"
}, {
	id: "all",
	label: "All"
}];
var dayFormat = new Intl.DateTimeFormat("en-SG", {
	weekday: "short",
	day: "numeric",
	month: "short",
	year: "numeric"
});
function SummaryScreen() {
	useLoadInventory();
	const status = useCards((state) => state.status);
	const error = useCards((state) => state.error);
	const cards = useCards((state) => state.cards);
	const sales = useCards((state) => state.sales);
	const trades = useCards((state) => state.trades);
	const load = useCards((state) => state.load);
	const range = useSummaryUi((state) => state.range);
	const setRange = useSummaryUi((state) => state.setRange);
	const reportRef = (0, import_react.useRef)(null);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [csvOpen, setCsvOpen] = (0, import_react.useState)(false);
	const [csvText, setCsvText] = (0, import_react.useState)("");
	const [imageOpen, setImageOpen] = (0, import_react.useState)(false);
	const [imageUrl, setImageUrl] = (0, import_react.useState)("");
	const [imageBlob, setImageBlob] = (0, import_react.useState)(null);
	const now = Date.now();
	const ready = status === "ready";
	const summary = ready ? buildSummary(cards, sales, trades, range, now) : null;
	const csv = ready ? salesToCsv(sales, range, now) : "";
	function openCsvFallback(text) {
		setCsvText(text);
		setCsvOpen(true);
	}
	function onExportCsv() {
		const file = textFile(salesFileName(range, now), csv);
		if (downloadBlob(file.filename, file.blob) === "blocked") {
			openCsvFallback(csv);
			return;
		}
		toast.success("Sales CSV downloaded.");
	}
	function rememberImage(blob) {
		setImageBlob(blob);
		setImageUrl((current) => {
			if (current) URL.revokeObjectURL(current);
			return URL.createObjectURL(blob);
		});
		setImageOpen(true);
	}
	async function onSaveImage() {
		const node = reportRef.current;
		if (!node || saving) return;
		setSaving(true);
		try {
			const blob = await elementToPng(node);
			if (downloadBlob(summaryImageName(range, now), blob) === "blocked") {
				rememberImage(blob);
				return;
			}
			toast.success("Summary image downloaded.");
		} catch (imageError) {
			toast.error(imageError instanceof Error ? imageError.message : "Could not make the image.");
		} finally {
			setSaving(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			back: true,
			title: "Sales summary",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				"aria-label": "Save summary as image",
				disabled: !ready || saving,
				"aria-busy": saving,
				onClick: () => void onSaveImage(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageDown, {
					className: "size-5",
					"aria-hidden": "true"
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "icon",
				"aria-label": "Export sales CSV",
				disabled: !ready,
				onClick: onExportCsv,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, {
					className: "size-5",
					"aria-hidden": "true"
				})
			})] }),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid grid-cols-2 gap-2",
				role: "group",
				"aria-label": "Date range",
				children: RANGES.map((item) => {
					const active = range === item.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-pressed": active,
						onClick: () => setRange(item.id),
						className: cn("h-11 rounded-full text-sm font-medium", active ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
						children: item.label
					}, item.id);
				})
			})
		}),
		children: [
			status === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummarySkeleton, {}) : null,
			status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Summary did not open"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 max-w-xs text-sm text-pretty text-muted",
						children: error
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "mt-6",
						onClick: () => void load(),
						children: "Try again"
					})
				]
			}) : null,
			summary ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
				ref: reportRef,
				className: "flex flex-col gap-3 bg-bg px-4 py-4",
				"aria-live": "polite",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-primary",
							children: "ShowMyCard"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold tracking-tight",
							children: range === "today" ? "Today" : "All dates"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: range === "today" ? dayFormat.format(now) : "Every sale and trade on your account"
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl bg-surface px-4 py-4 shadow-card",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-subtle",
								children: "Profit"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: cn("font-mono text-3xl font-semibold tabular-nums", moneyTone(summary.profit)),
								children: formatSgd(summary.profit)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted",
								children: summary.margin === null ? "No sales in this period." : `${formatMargin(summary.margin)} profit`
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Sales",
								value: String(summary.saleCount),
								hint: cardHint(summary.cardCount)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Revenue",
								value: formatSgd(summary.revenue)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Cost",
								value: formatSgd(summary.cost)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Profit %",
								value: formatMargin(summary.margin),
								tone: summary.margin !== null && summary.margin < 0 ? "bad" : "plain"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl bg-surface px-4 py-4 shadow-card",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "By payment"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
							className: "mt-3 flex flex-col gap-3",
							children: summary.payments.map((row) => {
								const share = summary.revenue > 0 ? Math.max(0, Math.min(100, row.revenue / summary.revenue * 100)) : 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline justify-between gap-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: cn("text-sm font-medium", row.count ? "text-fg" : "text-subtle"),
											children: row.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-mono text-sm tabular-nums",
											children: formatSgd(row.revenue)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "mt-1.5 h-1.5 overflow-hidden rounded-full bg-elevated",
										"aria-hidden": "true",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "h-full rounded-full bg-primary",
											style: { width: `${share}%` }
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-xs text-subtle",
										children: [
											row.count,
											" ",
											row.count === 1 ? "sale" : "sales",
											" · ",
											formatSgd(row.profit),
											" profit"
										]
									})
								] }, row.payment);
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-xl bg-surface px-4 py-4 shadow-card",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-medium",
								children: "Trades"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-mono text-lg font-semibold tabular-nums",
									children: summary.tradeCount
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-subtle",
									children: "Trades"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "border-l border-border pl-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("font-mono text-lg font-semibold tabular-nums", moneyTone(summary.netCash)),
										children: formatSgd(summary.netCash)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-subtle",
										children: "Cash overall"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-3 text-sm text-muted",
								children: tradeCaption(summary.tradeCount, summary.cashIn, summary.cashOut)
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "Best sellers"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-subtle",
							children: "By profit"
						}),
						summary.sellers.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-3 text-sm text-muted",
							children: "No cards sold in this period."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
							className: "mt-1 divide-y divide-border",
							children: summary.sellers.map((seller, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
								className: "flex items-baseline gap-3 py-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "w-5 shrink-0 font-mono text-xs text-subtle",
										children: index + 1
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate font-medium",
											children: seller.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "mt-0.5 truncate text-sm text-muted",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-mono text-primary",
													children: seller.code
												}),
												seller.grade === "Raw" ? " · Not graded" : seller.grade ? ` · ${seller.grade}` : "",
												` · ${formatSgd(seller.price)}`
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: cn("shrink-0 font-mono text-sm tabular-nums", moneyTone(seller.profit)),
										children: formatSgd(seller.profit)
									})
								]
							}, `${seller.cardId}-${index}`))
						})
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium",
							children: "Unsold"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono text-xs text-subtle tabular-nums",
							children: [
								summary.unsold.length,
								" · Your prices add up to ",
								formatSgd(sumMoney(summary.unsold.map((card) => card.ask)))
							]
						})]
					}), summary.unsold.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-muted",
						children: "Nothing left in the case."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "mt-1 divide-y divide-border",
						children: summary.unsold.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
							to: "/cards/$id",
							params: { id: card.id },
							search: { edit: false },
							className: "flex items-baseline justify-between gap-3 py-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block truncate font-medium",
									children: card.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "mt-0.5 block truncate text-sm text-muted",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-primary",
										children: card.code
									}), card.grade === "Raw" ? " · Not graded" : card.grade ? ` · ${card.grade}` : ""]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0 font-mono text-sm tabular-nums",
								children: formatSgd(card.ask)
							})]
						}) }, card.id))
					})] })
				]
			}) : null,
			ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-4 py-6 text-center text-xs text-subtle",
				children: "Saved to your account."
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportSheet, {
				open: csvOpen,
				title: "Sales CSV",
				description: "Download was blocked in this view. Copy the sales CSV from here.",
				text: csvText,
				copyLabel: "Copy CSV",
				textLabel: "Sales CSV",
				onOpenChange: setCsvOpen
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImageExportSheet, {
				open: imageOpen,
				imageUrl,
				blob: imageBlob,
				onOpenChange: (open) => {
					setImageOpen(open);
					if (!open) {
						setImageUrl((current) => {
							if (current) URL.revokeObjectURL(current);
							return "";
						});
						setImageBlob(null);
					}
				}
			})
		]
	});
}
function cardHint(count) {
	return `${count} ${count === 1 ? "card" : "cards"}`;
}
function tradeCaption(count, cashIn, cashOut) {
	if (count === 0) return "No trades in this period.";
	if (cashIn === 0 && cashOut === 0) return "No cash on these trades.";
	return `In ${formatSgd(cashIn)} · out ${formatSgd(cashOut)}`;
}
function moneyTone(value) {
	if (value < 0) return "text-danger";
	if (value > 0) return "text-primary";
	return "text-fg";
}
function Stat({ label, value, hint, tone = "plain" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl bg-surface px-3 py-3 shadow-card",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: cn("font-mono text-lg font-semibold tabular-nums", tone === "bad" ? "text-danger" : "text-fg"),
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-subtle",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "min-h-4 text-xs text-muted",
				children: hint ?? ""
			})
		]
	});
}
function SummarySkeleton() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"aria-hidden": "true",
		className: "flex flex-col gap-3 px-4 py-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-16 animate-pulse rounded-md bg-elevated" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-28 animate-pulse rounded-xl bg-elevated" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 animate-pulse rounded-xl bg-elevated" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 animate-pulse rounded-xl bg-elevated" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 animate-pulse rounded-xl bg-elevated" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 animate-pulse rounded-xl bg-elevated" })
				]
			})
		]
	});
}
var SplitComponent = SummaryScreen;
//#endregion
export { SplitComponent as component };

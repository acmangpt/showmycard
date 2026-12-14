import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime, c as Dialog, d as DialogDescription, f as DialogOverlay, l as DialogClose, m as DialogTitle, p as DialogPortal, u as DialogContent } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as useNavigate, b as Link } from "../_libs/@tanstack/react-router+[...].mjs";
import { d as markSignedOut } from "./signed-out-DJMaxBJ7.mjs";
import { i as signOut } from "./client-B_iDXhKC.mjs";
import { a as hasGateSessionMarker } from "./verify.server-Bi76Acvu.mjs";
import { E as ChartPie, O as ArrowLeftRight, S as ChevronUp, T as Check, a as Search, b as Download, c as RectangleVertical, d as Maximize2, f as LayoutGrid, i as Trash2, l as Printer, m as Images, n as Upload, p as Layers, t as X, u as Plus, w as ChevronDown, y as Ellipsis } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { t as create } from "../_libs/zustand.mjs";
import { A as filterCards, B as sortCards, C as AppShell, D as cardGoneLabel, H as sumMoney, M as formatSgd, S as cn, U as toCsv, b as Button, c as switchInventoryUser, d as dismissPhoneImport, f as importPhoneCards, l as useCards, m as useSyncStatus, o as useCurrentUser, u as useLoadInventory, w as PageHeader, y as deleteInventoryDb } from "./router-CGGLnscc.mjs";
import { n as useCardImage, t as CardThumb } from "./card-thumb-DWuWHGqf.mjs";
import { t as Input } from "./input-D_0yBhvH.mjs";
import { n as useBoothUi, t as SyncStatus } from "./booth-ui-9APXAeiV.mjs";
import { i as textFile, r as downloadBlob, t as ExportSheet } from "./download-Bh4bhyfc.mjs";
import { t as buildSummary } from "./summary-CsKVMp_G.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/routes-CrgWYHi2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ImportOffer() {
	const count = useSyncStatus((state) => state.offerCount);
	const [busy, setBusy] = (0, import_react.useState)(false);
	if (count < 1) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		className: "rounded-xl bg-surface px-4 py-4 shadow-card",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-sm font-medium",
				children: [
					"Import ",
					count,
					" ",
					count === 1 ? "card" : "cards",
					" from this phone to your account"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-sm text-muted",
				children: "They stay on this phone either way. Sample cards are not included."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "h-11 flex-1",
					disabled: busy,
					onClick: () => {
						setBusy(true);
						importPhoneCards().catch((error) => {
							toast.error(error instanceof Error ? error.message : "Could not import those cards.");
						}).finally(() => setBusy(false));
					},
					children: busy ? "Importing…" : "Import"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					className: "h-11 flex-1",
					disabled: busy,
					onClick: dismissPhoneImport,
					children: "Not now"
				})]
			})
		]
	});
}
function MoreMenu({ open, onOpenChange, hasSamples, onPriceSheet, onImport, onExport, onClearSamples }) {
	function close() {
		onOpenChange(false);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 pt-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto mb-3 h-1 w-10 rounded-full bg-border",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
								className: "text-lg font-semibold tracking-tight",
								children: "More"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogClose, {
								className: "flex size-11 items-center justify-center text-muted",
								"aria-label": "Close",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
									className: "size-5",
									"aria-hidden": "true"
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
							className: "sr-only",
							children: "Other things you can do with your cards."
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountRow, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
					className: "min-h-0 flex-1 overflow-y-auto px-2 pb-bar",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuLink, {
							to: "/booth",
							search: { start: "bundle" },
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "size-5" }),
							label: "Sell cards together",
							onClick: close
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuLink, {
							to: "/booth",
							search: { start: "trade" },
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeftRight, { className: "size-5" }),
							label: "Trade cards",
							onClick: close
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "size-5" }),
							label: "Price sheet",
							onClick: () => {
								close();
								onPriceSheet();
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuLink, {
							to: "/import",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Images, { className: "size-5" }),
							label: "Import cards",
							onClick: close
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuLink, {
							to: "/summary",
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartPie, { className: "size-5" }),
							label: "Sales summary",
							onClick: close
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "size-5" }),
							label: "Import a spreadsheet",
							onClick: () => {
								close();
								onImport();
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "size-5" }),
							label: "Export a spreadsheet",
							onClick: () => {
								close();
								onExport();
							}
						}),
						hasSamples ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MenuButton, {
							icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "size-5" }),
							label: "Remove sample cards",
							onClick: () => {
								close();
								onClearSamples();
							}
						}) : null
					]
				})
			]
		})] })
	});
}
function AccountMark() {
	const user = useCurrentUser();
	if (!user) return null;
	const label = user.displayName ?? user.primaryEmail ?? "Account";
	if (user.profileImageUrl) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: user.profileImageUrl,
		alt: "",
		className: "size-7 rounded-full object-cover"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "grid size-7 place-items-center rounded-full bg-elevated text-xs font-semibold text-primary",
		children: label.charAt(0).toUpperCase()
	});
}
function AccountRow() {
	const user = useCurrentUser();
	const [signingOut, setSigningOut] = (0, import_react.useState)(false);
	const gateSession = (0, import_react.useSyncExternalStore)(subscribeNothing, hasGateSessionMarker, () => false);
	if (!user) return null;
	const label = user.displayName ?? user.primaryEmail ?? "Account";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-4 mb-2 flex items-center gap-3 border-b border-border pb-3",
		children: [
			user.profileImageUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: user.profileImageUrl,
				alt: "",
				className: "size-10 rounded-full object-cover"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "grid size-10 place-items-center rounded-full bg-elevated text-sm font-semibold text-primary",
				children: label.charAt(0).toUpperCase()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-sm font-medium",
					children: label
				}), user.primaryEmail && user.displayName ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "truncate text-xs text-subtle",
					children: user.primaryEmail
				}) : null]
			}),
			gateSession ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled: signingOut,
				onClick: () => {
					setSigningOut(true);
					const userId = user.id;
					(async () => {
						markSignedOut();
						switchInventoryUser(null);
						await deleteInventoryDb(userId);
						await signOut("/login");
					})().catch(() => setSigningOut(false));
				},
				className: "shrink-0 text-sm font-medium text-primary disabled:opacity-40",
				children: signingOut ? "Signing out…" : "Sign out"
			})
		]
	});
}
function subscribeNothing() {
	return () => void 0;
}
function MenuLink({ to, search, icon, label, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
		to,
		search,
		onClick,
		className: "flex h-14 items-center gap-3 rounded-lg px-3 text-base font-medium text-fg hover:bg-elevated",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-primary",
			"aria-hidden": "true",
			children: icon
		}), label]
	}) });
}
function MenuButton({ icon, label, onClick }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		onClick,
		className: "flex h-14 w-full items-center gap-3 rounded-lg px-3 text-left text-base font-medium text-fg hover:bg-elevated",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-primary",
			"aria-hidden": "true",
			children: icon
		}), label]
	}) });
}
var useInventoryUi = create((set) => ({
	query: "",
	filter: "all",
	sortKey: "code",
	sortDir: "asc",
	view: "list",
	sheetColumns: 2,
	sheetHideSold: true,
	sheetSortKey: "code",
	sheetSortDir: "asc",
	setQuery: (query) => set({ query }),
	setFilter: (filter) => set({ filter }),
	setSortKey: (sortKey) => set({ sortKey }),
	toggleDir: () => set((state) => ({ sortDir: state.sortDir === "asc" ? "desc" : "asc" })),
	clearFilters: () => set({
		query: "",
		filter: "all"
	}),
	setView: (view) => set({ view }),
	setSheetColumns: (sheetColumns) => set({ sheetColumns }),
	setSheetHideSold: (sheetHideSold) => set({ sheetHideSold }),
	setSheetSortKey: (sheetSortKey) => set({ sheetSortKey }),
	toggleSheetDir: () => set((state) => ({ sheetSortDir: state.sheetSortDir === "asc" ? "desc" : "asc" }))
}));
var COLUMNS = [
	2,
	3,
	4
];
var SORTS$1 = [{
	id: "code",
	label: "Code"
}, {
	id: "price",
	label: "Your price"
}];
function printPriceSheet() {
	document.body.classList.add("printing-sheet");
	document.body.dataset.sheetPrint = "1";
	const media = window.matchMedia("print");
	let settled = false;
	let sawPrint = false;
	let timer = 0;
	const done = () => {
		if (settled) return;
		settled = true;
		document.body.classList.remove("printing-sheet");
		delete document.body.dataset.sheetPrint;
		window.removeEventListener("afterprint", done);
		media.removeEventListener("change", onMedia);
		window.clearTimeout(timer);
	};
	const onMedia = () => {
		if (media.matches) sawPrint = true;
		else if (sawPrint) done();
	};
	window.addEventListener("afterprint", done);
	media.addEventListener("change", onMedia);
	timer = window.setTimeout(done, 9e4);
	window.print();
}
function useSheetCards() {
	const cards = useCards((state) => state.cards);
	const hideSold = useInventoryUi((state) => state.sheetHideSold);
	const sortKey = useInventoryUi((state) => state.sheetSortKey);
	const sortDir = useInventoryUi((state) => state.sheetSortDir);
	const pool = hideSold ? cards.filter((card) => !card.sold) : cards;
	return sortCards(pool, sortKey, sortDir);
}
function PriceSheet({ ready, onDisplay }) {
	const columns = useInventoryUi((state) => state.sheetColumns);
	const hideSold = useInventoryUi((state) => state.sheetHideSold);
	const sortKey = useInventoryUi((state) => state.sheetSortKey);
	const sortDir = useInventoryUi((state) => state.sheetSortDir);
	const setColumns = useInventoryUi((state) => state.setSheetColumns);
	const setHideSold = useInventoryUi((state) => state.setSheetHideSold);
	const setSortKey = useInventoryUi((state) => state.setSheetSortKey);
	const toggleDir = useInventoryUi((state) => state.toggleSheetDir);
	const cards = useSheetCards();
	const inventoryCount = useCards((state) => state.cards.length);
	const ask = sumMoney(cards.map((card) => card.ask));
	const canPublish = ready && cards.length > 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "no-print flex flex-col gap-2 px-4 py-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InventoryViewSwitch, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColumnSwitch, {
							columns,
							onChange: setColumns,
							className: "w-36 shrink-0"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortSwitch, {
							sortKey,
							sortDir,
							onSort: setSortKey,
							onToggleDir: toggleDir
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": hideSold,
							"aria-label": hideSold ? "Sold cards hidden. Include sold cards." : "Sold cards shown. Hide sold cards.",
							onClick: () => setHideSold(!hideSold),
							className: cn("flex h-11 shrink-0 items-center justify-center rounded-md px-3 text-sm font-medium", hideSold ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
							children: hideSold ? "Not sold yet" : "All"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "secondary",
						disabled: !canPublish,
						onClick: printPriceSheet,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Print"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						disabled: !canPublish,
						onClick: onDisplay,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Maximize2, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Display"]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-center text-xs text-subtle",
					"aria-live": "polite",
					children: ready ? `${cards.length} ${cards.length === 1 ? "card" : "cards"} · ${formatAsk(ask)}` : "Opening inventory…"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHead, { count: cards.length }),
		ready && cards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetEmpty, {
			hideSold: hideSold && inventoryCount > 0,
			onShow: () => setHideSold(false)
		}) : null,
		cards.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceGrid, {
			cards,
			columns,
			interactive: true
		}) : null
	] });
}
function PriceDisplay({ onClose }) {
	const columns = useInventoryUi((state) => state.sheetColumns);
	const sortKey = useInventoryUi((state) => state.sheetSortKey);
	const sortDir = useInventoryUi((state) => state.sheetSortDir);
	const setColumns = useInventoryUi((state) => state.setSheetColumns);
	const setSortKey = useInventoryUi((state) => state.setSheetSortKey);
	const toggleDir = useInventoryUi((state) => state.toggleSheetDir);
	const cards = useSheetCards();
	const closeRef = (0, import_react.useRef)(null);
	const onCloseRef = (0, import_react.useRef)(onClose);
	onCloseRef.current = onClose;
	(0, import_react.useEffect)(() => {
		closeRef.current?.focus();
		const root = document.documentElement;
		let acquired = false;
		let lock = null;
		let cancelled = false;
		const close = () => onCloseRef.current();
		const enter = root.requestFullscreen?.bind(root);
		if (enter) enter().then(() => {
			acquired = true;
		}).catch(() => {});
		else root.webkitRequestFullscreen?.();
		const markAcquired = window.setTimeout(() => {
			const doc = document;
			if (document.fullscreenElement || doc.webkitFullscreenElement) acquired = true;
		}, 400);
		navigator.wakeLock?.request("screen").then((sentinel) => {
			if (cancelled) sentinel.release();
			else lock = sentinel;
		}).catch(() => {});
		const onFullscreen = () => {
			if (document.body.dataset.sheetPrint === "1") return;
			const doc = document;
			const active = document.fullscreenElement ?? doc.webkitFullscreenElement;
			if (acquired && !active) close();
		};
		const onKey = (event) => {
			if (event.key === "Escape") close();
		};
		document.addEventListener("fullscreenchange", onFullscreen);
		document.addEventListener("webkitfullscreenchange", onFullscreen);
		window.addEventListener("keydown", onKey);
		return () => {
			cancelled = true;
			window.clearTimeout(markAcquired);
			document.removeEventListener("fullscreenchange", onFullscreen);
			document.removeEventListener("webkitfullscreenchange", onFullscreen);
			window.removeEventListener("keydown", onKey);
			lock?.release();
			const doc = document;
			if (document.fullscreenElement) document.exitFullscreen?.();
			else doc.webkitExitFullscreen?.();
		};
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": "Price display",
		className: "price-display overlay-fade fixed inset-0 z-50 flex flex-col bg-bg text-fg",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "no-print shrink-0 border-b border-border bg-bg pt-header",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2 px-4 pt-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold text-primary",
							children: "ShowMyCard"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "truncate text-lg font-semibold tracking-tight",
							children: "Prices"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "ml-auto shrink-0 font-mono text-xs text-muted tabular-nums",
						children: [
							cards.length,
							" ",
							cards.length === 1 ? "card" : "cards"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "ghost",
						size: "icon",
						"aria-label": "Print price sheet",
						onClick: printPriceSheet,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Printer, {
							className: "size-5",
							"aria-hidden": "true"
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						ref: closeRef,
						variant: "secondary",
						size: "sm",
						onClick: onClose,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "size-4",
							"aria-hidden": "true"
						}), "Close"]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-2 flex items-center gap-2 px-4 pb-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ColumnSwitch, {
					columns,
					onChange: setColumns,
					className: "w-36 shrink-0"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SortSwitch, {
					sortKey,
					sortDir,
					onSort: setSortKey,
					onToggleDir: toggleDir
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "price-display-scroll min-h-0 flex-1 overflow-y-auto pb-safe",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHead, { count: cards.length }), cards.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceGrid, {
				cards,
				columns,
				interactive: false
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "px-6 py-16 text-center text-sm text-muted",
				children: "No cards on this sheet."
			})]
		})]
	});
}
function SortSwitch({ sortKey, sortDir, onSort, onToggleDir }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid flex-1 grid-cols-2 gap-1",
		role: "group",
		"aria-label": "Sort",
		children: SORTS$1.map((item) => {
			const active = sortKey === item.id;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				"aria-pressed": active,
				"aria-label": active ? `${item.label}, ${sortDir === "asc" ? "low to high" : "high to low"}. Reverse sort.` : `Sort by ${item.label}`,
				onClick: () => {
					if (active) onToggleDir();
					else onSort(item.id);
				},
				className: cn("flex h-11 items-center justify-center gap-1 rounded-md text-sm font-medium", active ? "bg-elevated text-fg shadow-card" : "text-muted"),
				children: [item.label, active ? sortDir === "asc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
					className: "size-4",
					"aria-hidden": "true"
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
					className: "size-4",
					"aria-hidden": "true"
				}) : null]
			}, item.id);
		})
	});
}
function ColumnSwitch({ columns, onChange, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("grid grid-cols-3 gap-1", className),
		role: "group",
		"aria-label": "Columns",
		children: COLUMNS.map((count) => {
			const active = columns === count;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				"aria-pressed": active,
				"aria-label": `${count} columns`,
				onClick: () => onChange(count),
				className: cn("flex h-11 min-w-11 items-center justify-center rounded-md text-sm font-medium", active ? "bg-elevated text-fg shadow-card" : "text-muted"),
				children: count
			}, count);
		})
	});
}
function SheetHead({ count }) {
	const hideSold = useInventoryUi((state) => state.sheetHideSold);
	const sortKey = useInventoryUi((state) => state.sheetSortKey);
	const sortDir = useInventoryUi((state) => state.sheetSortDir);
	const printed = (/* @__PURE__ */ new Date()).toLocaleDateString("en-SG", {
		day: "numeric",
		month: "short",
		year: "numeric"
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "price-print-head",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "price-print-brand",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "price-print-kicker",
					children: "ShowMyCard"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "price-print-title",
					children: "Prices"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "price-print-sub",
					children: [
						hideSold ? "Unsold cards" : "All cards, including sold",
						" · ",
						`${sortKey === "price" ? "Your price" : "Code"}, ${sortDir === "asc" ? "low to high" : "high to low"}`
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "price-print-meta",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
					count,
					" ",
					count === 1 ? "card" : "cards"
				] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: "SGD" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: printed })
			]
		})]
	});
}
function SheetEmpty({ hideSold, onShow }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "no-print flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-lg font-semibold",
				children: hideSold ? "No unsold cards" : "No cards yet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 max-w-xs text-sm text-pretty text-muted",
				children: hideSold ? "Sold and traded cards are hidden. Show them, or add a card to the sheet." : "Add a card to build the price sheet."
			}),
			hideSold ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				className: "mt-6",
				onClick: onShow,
				children: "Include sold cards"
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				asChild: true,
				className: "mt-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/add",
					children: "Add card"
				})
			})
		]
	});
}
function PriceGrid({ cards, columns, interactive }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: cn("price-grid grid px-4 pb-8", columns === 2 ? "grid-cols-2 gap-3" : columns === 3 ? "grid-cols-3 gap-2" : "grid-cols-4 gap-2"),
		"data-cols": columns,
		children: cards.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
			className: "min-w-0",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
				card,
				columns,
				interactive
			})
		}, card.id))
	});
}
function PriceTile({ card, columns, interactive }) {
	const gone = cardGoneLabel(card);
	const askLabel = formatAsk(card.ask);
	const tight = columns === 4;
	const body = /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PricePhoto, {
		photoId: card.photoId,
		photoUrl: card.photoUrl,
		flag: gone
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex flex-1 flex-col", tight ? "gap-0.5 p-1.5" : "gap-1 p-2.5"),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "price-figure",
				style: { "--chars": String(askLabel.length) },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("price-ask block font-mono font-semibold tracking-tight tabular-nums", gone ? "text-subtle line-through" : "text-primary"),
					children: askLabel
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "truncate text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "price-code font-mono font-medium text-primary",
					children: card.code
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "price-grade text-muted",
					children: [" · ", card.grade === "Raw" ? "Not graded" : card.grade]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: cn("price-name line-clamp-2 font-medium leading-snug", tight ? "text-xs" : "text-sm"),
				children: card.name
			})
		]
	})] });
	const className = "price-tile flex h-full w-full flex-col overflow-hidden rounded-lg bg-surface text-left shadow-card";
	if (!interactive) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("article", {
		className,
		children: body
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
		to: "/cards/$id",
		params: { id: card.id },
		search: { edit: false },
		className,
		children: body
	});
}
function PricePhoto({ photoId, photoUrl, flag }) {
	const image = useCardImage(photoUrl, photoId);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "price-photo relative flex aspect-[5/7] items-center justify-center bg-bg",
		children: [image.src ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
			src: image.src,
			alt: "",
			draggable: false,
			decoding: "async",
			onError: image.onError,
			className: "h-full w-full object-contain"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RectangleVertical, {
			className: "size-6 text-subtle",
			"aria-hidden": "true"
		}), flag ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "price-flag absolute top-1.5 left-1.5 rounded-sm bg-bg/80 px-1.5 py-0.5 text-xs font-medium text-fg",
			children: flag
		}) : null]
	});
}
function formatAsk(value) {
	const cents = Math.round(value * 100);
	const whole = cents % 100 === 0;
	const amount = new Intl.NumberFormat("en-SG", {
		minimumFractionDigits: whole ? 0 : 2,
		maximumFractionDigits: whole ? 0 : 2
	}).format(cents / 100);
	return `${cents < 0 ? "-" : ""}S$${amount.replace("-", "")}`;
}
function InventoryViewSwitch() {
	const view = useInventoryUi((state) => state.view);
	const setView = useInventoryUi((state) => state.setView);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "no-print grid grid-cols-2 gap-1 rounded-lg bg-elevated p-1",
		role: "group",
		"aria-label": "Inventory view",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-pressed": view === "list",
			onClick: () => setView("list"),
			className: cn("h-11 rounded-md text-sm font-medium", view === "list" ? "bg-primary text-primary-fg" : "text-muted"),
			children: "List"
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			"aria-pressed": view === "sheet",
			onClick: () => setView("sheet"),
			className: cn("h-11 rounded-md text-sm font-medium", view === "sheet" ? "bg-primary text-primary-fg" : "text-muted"),
			children: "Price sheet"
		})]
	});
}
var FILTERS = [
	{
		id: "all",
		label: "All"
	},
	{
		id: "raw",
		label: "Not graded"
	},
	{
		id: "graded",
		label: "Graded"
	},
	{
		id: "sold",
		label: "Sold"
	},
	{
		id: "unsold",
		label: "For sale"
	}
];
var SORTS = [
	{
		id: "code",
		label: "Code"
	},
	{
		id: "price",
		label: "Your price"
	},
	{
		id: "name",
		label: "Name"
	}
];
function InventoryScreen() {
	useLoadInventory();
	const status = useCards((state) => state.status);
	const error = useCards((state) => state.error);
	const cards = useCards((state) => state.cards);
	const sales = useCards((state) => state.sales);
	const trades = useCards((state) => state.trades);
	const load = useCards((state) => state.load);
	const importCsv = useCards((state) => state.importCsv);
	const seedSamples = useCards((state) => state.seedSamples);
	const clearSamples = useCards((state) => state.clearSamples);
	const query = useInventoryUi((state) => state.query);
	const filter = useInventoryUi((state) => state.filter);
	const sortKey = useInventoryUi((state) => state.sortKey);
	const sortDir = useInventoryUi((state) => state.sortDir);
	const setQuery = useInventoryUi((state) => state.setQuery);
	const setFilter = useInventoryUi((state) => state.setFilter);
	const setSortKey = useInventoryUi((state) => state.setSortKey);
	const toggleDir = useInventoryUi((state) => state.toggleDir);
	const clearFilters = useInventoryUi((state) => state.clearFilters);
	const view = useInventoryUi((state) => state.view);
	const setView = useInventoryUi((state) => state.setView);
	const fileRef = (0, import_react.useRef)(null);
	const [report, setReport] = (0, import_react.useState)(null);
	const [importing, setImporting] = (0, import_react.useState)(false);
	const [exportOpen, setExportOpen] = (0, import_react.useState)(false);
	const [exportText, setExportText] = (0, import_react.useState)("");
	const [display, setDisplay] = (0, import_react.useState)(false);
	const [moreOpen, setMoreOpen] = (0, import_react.useState)(false);
	const [filtersOpen, setFiltersOpen] = (0, import_react.useState)(false);
	const [seeding, setSeeding] = (0, import_react.useState)(false);
	const [picked, setPicked] = (0, import_react.useState)(null);
	const navigate = useNavigate();
	const setCart = useBoothUi((state) => state.setCart);
	const setBundleFromList = useBoothUi((state) => state.setBundleFromList);
	const selecting = picked !== null;
	const visible = sortCards(filterCards(cards, query, filter), sortKey, sortDir);
	const ready = status === "ready";
	const filtering = query.trim() !== "" || filter !== "all";
	const hasSamples = cards.some((card) => card.sample);
	const today = buildSummary(cards, sales, trades, "today", Date.now());
	async function onImport(file) {
		if (!file) return;
		setImporting(true);
		try {
			const text = await file.text();
			const summary = await importCsv(text);
			setReport(summary);
		} catch (importError) {
			setReport({
				added: 0,
				updated: 0,
				errors: [],
				fatal: importError instanceof Error ? importError.message : "Could not import that file."
			});
		} finally {
			setImporting(false);
		}
	}
	function onExport() {
		const csv = toCsv(cards);
		const file = textFile("showmycard-inventory.csv", csv);
		if (downloadBlob(file.filename, file.blob) === "blocked") {
			setExportText(csv);
			setExportOpen(true);
			return;
		}
		toast.success("Spreadsheet downloaded.");
	}
	async function onSeed() {
		setSeeding(true);
		try {
			await seedSamples();
		} catch (seedError) {
			toast.error(seedError instanceof Error ? seedError.message : "Could not add sample cards.");
		} finally {
			setSeeding(false);
		}
	}
	async function onClearSamples() {
		try {
			await clearSamples();
			toast.success("Sample data cleared.");
		} catch (clearError) {
			toast.error(clearError instanceof Error ? clearError.message : "Could not clear sample data.");
		}
	}
	if (view === "sheet" && display) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceDisplay, { onClose: () => setDisplay(false) });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PageHeader, {
			title: view === "sheet" ? "Price sheet" : "Cards",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "ghost",
				size: "sm",
				disabled: !ready,
				onClick: () => setMoreOpen(true),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountMark, {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ellipsis, {
						className: "size-5",
						"aria-hidden": "true"
					}),
					"More"
				]
			}),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/summary",
					className: "inline-flex h-9 w-fit items-center rounded-full bg-elevated px-3 text-sm font-medium text-fg shadow-card",
					children: [
						"Sold today: ",
						today.cardCount,
						" · ",
						formatSgd(today.revenue)
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncStatus, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImportOffer, {}),
				view === "list" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: query,
							onChange: (event) => setQuery(event.target.value),
							placeholder: "Find a card by code or name",
							"aria-label": "Find a card by code or name",
							className: "h-14 pr-12 pl-11 text-base"
						}),
						query ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": "Clear search",
							onClick: () => setQuery(""),
							className: "absolute top-1/2 right-1 flex size-12 -translate-y-1/2 items-center justify-center text-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "size-5",
								"aria-hidden": "true"
							})
						}) : null
					]
				}) : null
			]
		}),
		children: [
			report ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImportReport, {
				report,
				onDismiss: () => setReport(null)
			}) : null,
			status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Inventory did not open"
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
			view === "sheet" && status !== "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceSheet, {
				ready,
				onDisplay: () => setDisplay(true)
			}) : null,
			view === "list" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				hasSamples && ready ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "border-b border-border bg-elevated px-4 py-3 text-sm text-muted",
					children: "Sample cards are labelled. Remove them from More when you want them gone."
				}) : null,
				cards.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3 px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex h-11 items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-expanded": filtersOpen,
								onClick: () => setFiltersOpen((open) => !open),
								className: "flex h-11 min-w-0 flex-1 items-center text-sm font-medium text-muted",
								children: "Filter"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-pressed": selecting,
								onClick: () => setPicked((current) => current ?? []),
								className: "h-9 shrink-0 rounded-full bg-elevated px-4 text-sm font-medium text-fg shadow-card",
								children: "Select cards"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"aria-expanded": filtersOpen,
								"aria-label": filtersOpen ? "Hide filters" : "Show filters",
								onClick: () => setFiltersOpen((open) => !open),
								className: "flex size-11 shrink-0 items-center justify-center text-muted",
								children: filtersOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
									className: "size-5",
									"aria-hidden": "true"
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
									className: "size-5",
									"aria-hidden": "true"
								})
							})
						]
					}), filtersOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4",
							children: FILTERS.map((item) => {
								const active = filter === item.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"aria-pressed": active,
									onClick: () => setFilter(item.id),
									className: cn("h-11 shrink-0 rounded-full px-4 text-sm font-medium", active ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
									children: item.label
								}, item.id);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-subtle",
									children: "Sort"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid flex-1 grid-cols-3 gap-1",
									children: SORTS.map((item) => {
										const active = sortKey === item.id;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-pressed": active,
											onClick: () => setSortKey(item.id),
											className: cn("h-11 rounded-md text-sm font-medium", active ? "bg-elevated text-fg shadow-card" : "text-muted"),
											children: item.label
										}, item.id);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: toggleDir,
									"aria-label": sortDir === "asc" ? "Sorted ascending. Switch to descending." : "Sorted descending. Switch to ascending.",
									className: "flex size-11 items-center justify-center rounded-md bg-elevated text-fg shadow-card",
									children: sortDir === "asc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, {
										className: "size-5",
										"aria-hidden": "true"
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
										className: "size-5",
										"aria-hidden": "true"
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Totals, {
							count: ready ? visible.length : null,
							cost: ready ? sumMoney(visible.map((card) => card.cost)) : null,
							ask: ready ? sumMoney(visible.map((card) => card.ask)) : null
						})
					] }) : null]
				}) : null,
				status === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListSkeleton, {}) : null,
				ready && cards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyInventory, {
					seeding,
					onSeed: () => void onSeed()
				}) : null,
				ready && cards.length > 0 && visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-lg font-semibold",
							children: "No cards match"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm text-muted",
							children: "Try another code, name, or filter."
						}),
						filtering ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							className: "mt-6",
							onClick: clearFilters,
							children: "Clear filters"
						}) : null
					]
				}) : null,
				ready && visible.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
					className: "divide-y divide-border",
					children: visible.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InventoryRow, {
						card,
						selecting,
						selected: picked?.includes(card.id) ?? false,
						onOpen: () => {
							navigate({
								to: "/cards/$id",
								params: { id: card.id },
								search: { edit: false }
							});
						},
						onToggle: () => {
							if (card.sold) return;
							setPicked((current) => {
								const ids = current ?? [];
								return ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id];
							});
						},
						onLongPress: () => {
							if (card.sold) return;
							setPicked((current) => current?.includes(card.id) ? current : [...current ?? [], card.id]);
						}
					}, card.id))
				}) : null,
				ready && cards.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "px-4 pt-6 pb-24 text-center text-xs text-subtle",
					children: "Saved to your account."
				}) : null
			] }) : null,
			ready && view === "list" && cards.length > 0 && !selecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/add",
				className: "absolute right-4 bottom-4 z-30 flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-fg shadow-card",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
					className: "size-5",
					"aria-hidden": "true"
				}), "Add card"]
			}) : null,
			selecting && view === "list" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "absolute inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-bg px-4 pt-3 pb-bar",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setPicked(null),
						className: "h-12 px-2 text-sm font-medium text-muted",
						children: "Cancel"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "min-w-0 flex-1 text-sm font-medium",
						children: [picked?.length ?? 0, " selected"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						className: "h-12 shrink-0",
						disabled: !picked || picked.length === 0,
						onClick: () => {
							if (!picked || picked.length === 0) return;
							setBundleFromList(true);
							setCart(picked);
							setPicked(null);
							navigate({
								to: "/booth",
								search: { start: "bundle" }
							});
						},
						children: "Sell together"
					})
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				ref: fileRef,
				type: "file",
				accept: ".csv,text/csv",
				className: "sr-only",
				onChange: (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					onImport(file);
				}
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoreMenu, {
				open: moreOpen,
				onOpenChange: setMoreOpen,
				hasSamples,
				onPriceSheet: () => setView("sheet"),
				onImport: () => fileRef.current?.click(),
				onExport,
				onClearSamples: () => void onClearSamples()
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportSheet, {
				open: exportOpen,
				title: "Export CSV",
				description: "Download was blocked in this view. Copy the inventory CSV from here.",
				text: exportText,
				copyLabel: "Copy CSV",
				textLabel: "Inventory CSV",
				onOpenChange: setExportOpen
			})
		]
	});
}
function InventoryRow({ card, selecting, selected, onOpen, onToggle, onLongPress }) {
	const hold = (0, import_react.useRef)(0);
	const held = (0, import_react.useRef)(false);
	function clearHold() {
		window.clearTimeout(hold.current);
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		"aria-pressed": selecting ? selected : void 0,
		onPointerDown: () => {
			if (card.sold) return;
			held.current = false;
			clearHold();
			hold.current = window.setTimeout(() => {
				held.current = true;
				onLongPress();
			}, 450);
		},
		onPointerUp: clearHold,
		onPointerLeave: clearHold,
		onPointerCancel: clearHold,
		onContextMenu: (event) => {
			if (card.sold) return;
			event.preventDefault();
			held.current = true;
			onLongPress();
		},
		onClick: () => {
			if (held.current) {
				held.current = false;
				return;
			}
			if (selecting) {
				onToggle();
				return;
			}
			onOpen();
		},
		className: "flex w-full items-center gap-3 px-4 py-3 text-left select-none hover:bg-elevated active:bg-elevated",
		children: [
			selecting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("flex size-6 shrink-0 items-center justify-center rounded-md border", selected ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface", card.sold && "opacity-40"),
				"aria-hidden": "true",
				children: selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "size-4" }) : null
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
				photoId: card.photoId,
				photoUrl: card.photoUrl
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex min-w-0 items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate font-medium text-fg",
							children: card.name
						}), card.sample ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "shrink-0 text-xs font-medium text-primary",
							children: "Sample"
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: cn("shrink-0 font-mono text-sm tabular-nums", card.sold ? "text-subtle line-through" : "text-fg"),
						children: formatSgd(card.ask)
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-1 truncate text-sm text-muted",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-primary",
							children: card.code
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [" · ", card.grade === "Raw" ? "Not graded" : card.grade] }),
						cardGoneLabel(card) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [" · ", cardGoneLabel(card)] }) : null
					]
				})]
			})
		]
	}) });
}
function Totals({ count, cost, ask }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid grid-cols-3 border-t border-border pt-3",
		"aria-live": "polite",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Total, {
				label: "Cards",
				value: count === null ? "—" : String(count)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Total, {
				label: "Cost",
				value: cost === null ? "—" : formatSgd(cost),
				border: true
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Total, {
				label: "Your prices (total)",
				value: ask === null ? "—" : formatSgd(ask),
				border: true,
				emphasis: true
			})
		]
	});
}
function Total({ label, value, border, emphasis }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("px-1 text-center", border && "border-l border-border"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: cn("font-mono text-sm font-medium tabular-nums", emphasis ? "text-primary" : "text-fg"),
			children: value
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-subtle",
			children: label
		})]
	});
}
function ImportReport({ report, onDismiss }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		role: "status",
		className: "border-b border-border bg-elevated px-4 py-3 text-sm",
		children: [report.fatal ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-danger",
			children: report.fatal
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-fg",
				children: [
					"Added ",
					report.added,
					", updated ",
					report.updated,
					".",
					report.added + report.updated > 0 ? " Rows match by code. Photos and sold status stay as they were." : ""
				]
			}),
			report.errors.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 list-disc space-y-1 pl-5 text-danger",
				children: report.errors.slice(0, 4).map((message, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: message }, `${message}-${index}`))
			}) : null,
			report.errors.length > 4 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-danger",
				children: [report.errors.length - 4, " more rows skipped."]
			}) : null
		] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			type: "button",
			onClick: onDismiss,
			className: "mt-1 h-11 text-sm font-medium text-primary",
			children: "Dismiss"
		})]
	});
}
function EmptyInventory({ seeding, onSeed }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-1 flex-col px-5 py-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
				className: "text-xl font-semibold tracking-tight text-balance",
				children: "Start with your first card"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ol", {
				className: "mt-5 flex flex-col gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						n: "1",
						title: "Add your cards",
						body: "A photo, a name, and a price is enough."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						n: "2",
						title: "Tap a card to sell",
						body: "Take cash, PayNow, or card, then confirm."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Step, {
						n: "3",
						title: "See today's total",
						body: "The chip at the top shows what you sold."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/add",
				className: "mt-6 flex h-14 items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-fg",
				children: "Add my first card"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				disabled: seeding,
				onClick: onSeed,
				className: "mt-2 h-14 rounded-md bg-elevated text-base font-medium text-fg shadow-card disabled:opacity-40",
				children: seeding ? "Adding..." : "Try with sample cards"
			})
		]
	});
}
function Step({ n, title, body }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
		className: "flex gap-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-fg",
			children: n
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "block text-base font-medium text-fg",
			children: title
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "block text-sm text-muted",
			children: body
		})] })]
	});
}
function ListSkeleton() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		children: Array.from({ length: 5 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 border-b border-border px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-20 w-14 animate-pulse rounded-md bg-elevated" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-2/3 animate-pulse rounded-sm bg-elevated" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-elevated" })]
			})]
		}, index))
	});
}
var SplitComponent = InventoryScreen;
//#endregion
export { SplitComponent as component };

import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime, c as Dialog, d as DialogDescription, f as DialogOverlay, m as DialogTitle, p as DialogPortal, u as DialogContent } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { C as useRouter, S as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { C as ChevronLeft, _ as Eye, a as Search, t as X, u as Plus, v as EyeOff } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { B as sortCards, C as AppShell, D as cardGoneLabel, E as allocateSale, H as sumMoney, M as formatSgd, N as hasFloor, S as cn, b as Button, j as formatFloor, l as useCards, u as useLoadInventory, w as PageHeader, z as parseMoney } from "./router-CGGLnscc.mjs";
import { t as CardThumb } from "./card-thumb-DWuWHGqf.mjs";
import { t as Input } from "./input-D_0yBhvH.mjs";
import { t as Textarea } from "./textarea-DF3Rl6K0.mjs";
import { n as useBoothUi, t as SyncStatus } from "./booth-ui-9APXAeiV.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/booth-screen-Co0Uu10a.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PAYMENTS = [
	{
		id: "cash",
		label: "Cash"
	},
	{
		id: "paynow",
		label: "PayNow"
	},
	{
		id: "card",
		label: "Card"
	},
	{
		id: "other",
		label: "Other"
	}
];
var whenFormat = new Intl.DateTimeFormat("en-SG", {
	day: "numeric",
	month: "short",
	hour: "numeric",
	minute: "2-digit"
});
function BoothScreen({ start = null }) {
	useLoadInventory();
	const status = useCards((state) => state.status);
	const error = useCards((state) => state.error);
	const cards = useCards((state) => state.cards);
	const lastSale = useCards((state) => state.lastSale);
	const load = useCards((state) => state.load);
	const undoLastSale = useCards((state) => state.undoLastSale);
	const query = useBoothUi((state) => state.query);
	const showSold = useBoothUi((state) => state.showSold);
	const cartIds = useBoothUi((state) => state.cartIds);
	const setQuery = useBoothUi((state) => state.setQuery);
	const setShowSold = useBoothUi((state) => state.setShowSold);
	const addToCart = useBoothUi((state) => state.addToCart);
	const removeFromCart = useBoothUi((state) => state.removeFromCart);
	const clearCart = useBoothUi((state) => state.clearCart);
	const navigate = useNavigate();
	const router = useRouter();
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [sheet, setSheet] = (0, import_react.useState)(null);
	const [undoing, setUndoing] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		if (start === "bundle" || start === "trade") setSheet(start);
	}, [start]);
	const ready = status === "ready";
	const needle = query.trim().toLowerCase();
	const selected = cards.find((card) => card.id === selectedId) ?? null;
	const cartCards = cartIds.map((id) => cards.find((card) => card.id === id)).filter((card) => Boolean(card && !card.sold));
	const visible = sortCards(cards.filter((card) => {
		if (!showSold && card.sold) return false;
		if (!needle) return true;
		return `${card.code} ${card.name}`.toLowerCase().includes(needle);
	}), "code", "asc");
	const soldHidden = ready && visible.length === 0 && cards.some((card) => {
		if (!card.sold) return false;
		if (!needle) return true;
		return `${card.code} ${card.name}`.toLowerCase().includes(needle);
	});
	function openBundleFromBooth() {
		useBoothUi.getState().setBundleFromList(false);
		setSheet("bundle");
	}
	function closeBundle() {
		const goBack = useBoothUi.getState().bundleFromList;
		useBoothUi.getState().setBundleFromList(false);
		setSheet(null);
		if (!goBack) return;
		if (window.history.length > 1) router.history.back();
		else navigate({ to: "/" });
	}
	async function undo() {
		setUndoing(true);
		try {
			const sale = await undoLastSale();
			if (!sale) return;
			toast.success(`Undid the sale of ${formatSgd(sale.total)}`);
			setSheet(null);
		} catch (undoError) {
			toast.error(undoError instanceof Error ? undoError.message : "Could not undo that sale.");
		} finally {
			setUndoing(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-2 pt-header",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => setSelectedId(null),
				className: "flex h-12 items-center gap-1 px-2 text-sm font-medium text-primary",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
					className: "size-5",
					"aria-hidden": "true"
				}), "Search"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: openBundleFromBooth,
				className: "h-11 rounded-md px-3 text-sm font-medium text-fg",
				children: ["Bundle", cartCards.length > 0 ? ` ${cartCards.length}` : ""]
			})]
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(PageHeader, {
			back: true,
			title: start === "trade" ? "Trade" : "Sell together",
			actions: lastSale ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "ghost",
				size: "sm",
				onClick: () => setSheet("undo"),
				children: "Undo"
			}) : null,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
							className: "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
							value: query,
							onChange: (event) => setQuery(event.target.value),
							placeholder: "Code or name",
							"aria-label": "Search by code or name",
							autoComplete: "off",
							className: "h-14 pr-12 pl-11 text-lg"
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
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": showSold,
							onClick: () => setShowSold(!showSold),
							className: cn("h-11 shrink-0 rounded-full px-4 text-sm font-medium", showSold ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
							children: "Include sold cards"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "secondary",
							size: "sm",
							className: "h-11 flex-1",
							onClick: openBundleFromBooth,
							children: ["Bundle", cartCards.length > 0 ? ` ${cartCards.length}` : ""]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							size: "sm",
							className: "h-11 flex-1",
							onClick: () => setSheet("trade"),
							children: "Trade"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SyncStatus, {})
			]
		}),
		children: [
			status === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothSkeleton, {}) : null,
			status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: "Booth did not open"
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
			ready && !selected && cards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Nothing in the case"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 max-w-xs text-sm text-pretty text-muted",
					children: "Add a card first, then come back here."
				})]
			}) : null,
			ready && !selected && cards.length > 0 && visible.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-1 flex-col items-center justify-center px-8 py-16 text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-lg font-semibold",
						children: soldHidden && !showSold ? "Sold cards are hidden" : "No cards match"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-muted",
						children: soldHidden && !showSold ? "Turn on Sold to see them." : "Try another code or name."
					}),
					soldHidden && !showSold ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						className: "mt-6",
						onClick: () => setShowSold(true),
						children: "Include sold cards"
					}) : null
				]
			}) : null,
			ready && !selected && visible.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "divide-y divide-border",
				children: visible.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => setSelectedId(card.id),
					className: "flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-elevated active:bg-elevated",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
						photoId: card.photoId,
						photoUrl: card.photoUrl,
						className: "h-28 w-20"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-baseline justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate font-medium text-fg",
								children: card.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: cn("shrink-0 font-mono text-lg tabular-nums", card.sold ? "text-subtle line-through" : "text-fg"),
								children: formatSgd(card.ask)
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "mt-1 flex items-baseline justify-between gap-3 text-sm text-muted",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "truncate",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono text-base text-primary",
										children: card.code
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [" · ", card.grade === "Raw" ? "Not graded" : card.grade] }),
									cardGoneLabel(card) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [" · ", cardGoneLabel(card)] }) : null
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "shrink-0",
								children: hasFloor(card.floor) ? `Lowest ${formatSgd(card.floor)}` : ""
							})]
						})]
					})]
				}) }, card.id))
			}) : null,
			ready && selected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardFocus, {
				card: selected,
				inCart: cartCards.some((card) => card.id === selected.id),
				onSell: () => setSheet("sell"),
				onToggleCart: () => {
					if (cartCards.some((card) => card.id === selected.id)) {
						removeFromCart(selected.id);
						return;
					}
					addToCart(selected.id);
					toast.success(`Added ${selected.code} to the bundle`);
				}
			}) : null,
			sheet === "sell" && selected && !selected.sold ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SellSheet, {
				card: selected,
				onClose: () => setSheet(null),
				onSold: () => {
					removeFromCart(selected.id);
					setSelectedId(null);
					setSheet(null);
				},
				onBundle: () => {
					addToCart(selected.id);
					openBundleFromBooth();
				}
			}) : null,
			sheet === "bundle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BundleSheet, {
				cards: cartCards,
				available: cards.filter((card) => !card.sold),
				onAdd: addToCart,
				onRemove: removeFromCart,
				onClose: closeBundle,
				onSold: () => {
					clearCart();
					setSelectedId(null);
					setSheet(null);
					useBoothUi.getState().setBundleFromList(false);
				}
			}) : null,
			sheet === "trade" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TradeSheet, {
				cards: cards.filter((card) => !card.sold),
				onClose: () => setSheet(null),
				onDone: (givenIds) => {
					for (const id of givenIds) removeFromCart(id);
					setSheet(null);
				}
			}) : null,
			sheet === "undo" && lastSale ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BoothSheet, {
				title: "Undo last sale",
				description: `${lastSale.lines.map((line) => line.before.code).join(", ")} · ${formatSgd(lastSale.total)} · ${paymentLabel(lastSale.payment)}`,
				onClose: () => {
					if (!undoing) setSheet(null);
				},
				footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: undoing,
						onClick: () => void undo(),
						children: undoing ? "Undoing..." : "Undo sale"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						disabled: undoing,
						onClick: () => setSheet(null),
						children: "Close"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm leading-normal text-pretty text-muted",
					children: [
						"Puts ",
						lastSale.lines.length === 1 ? "that card" : "those cards",
						" back in the case. The sale is removed from your account."
					]
				})
			}) : null
		]
	});
}
function CardFocus({ card, inCart, onSell, onToggleCart }) {
	const [showFloor, setShowFloor] = (0, import_react.useState)(false);
	const gone = cardGoneLabel(card);
	const meta = [card.set, card.number ? `#${card.number}` : ""].filter(Boolean).join(" · ");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-1 flex-col px-4 py-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
					photoId: card.photoId,
					photoUrl: card.photoUrl,
					className: "h-36 w-24"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-base font-medium text-primary",
							children: card.code
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "mt-1 text-xl font-semibold tracking-tight text-balance",
							children: card.name
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "mt-1 text-sm text-muted",
							children: [card.grade === "Raw" ? "Not graded" : card.grade, meta ? ` · ${meta}` : ""]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: cn("mt-6 font-mono text-4xl font-semibold tracking-tight tabular-nums", card.sold ? "text-subtle line-through" : "text-primary"),
				children: formatSgd(card.ask)
			}),
			gone ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-2 text-sm text-muted",
				children: [
					gone,
					card.salePrice != null ? ` for ${formatSgd(card.salePrice)}` : "",
					card.payment ? ` · ${paymentLabel(card.payment)}` : "",
					card.soldAt ? ` · ${whenFormat.format(card.soldAt)}` : ""
				]
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3 flex items-center gap-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": showFloor,
					"aria-label": showFloor ? "Hide the lowest you'll accept" : "Show the lowest you'll accept",
					onClick: () => setShowFloor((value) => !value),
					className: "flex h-11 items-center gap-2 rounded-full bg-elevated px-3 text-sm font-medium text-muted shadow-card",
					children: [showFloor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, {
						className: "size-5",
						"aria-hidden": "true"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, {
						className: "size-5",
						"aria-hidden": "true"
					}), showFloor ? `Lowest you'll accept ${formatFloor(card.floor)}` : "Lowest you'll accept"]
				})
			}),
			card.buyerNote ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: card.buyerNote
			}) : null,
			!card.sold ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-auto flex flex-col gap-2 pt-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					onClick: onSell,
					children: "Sell"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					variant: "secondary",
					onClick: onToggleCart,
					children: inCart ? "Remove from bundle" : "Add to bundle"
				})]
			}) : null
		]
	});
}
function SellSheet({ card, onClose, onSold, onBundle }) {
	const sell = useCards((state) => state.sell);
	const uid = (0, import_react.useId)();
	const [raw, setRaw] = (0, import_react.useState)(() => card.ask ? formatPlain(card.ask) : "0");
	const [payment, setPayment] = (0, import_react.useState)("cash");
	const [note, setNote] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const price = parseMoney(raw);
	const belowFloor = price !== null && card.floor > 0 && price < card.floor;
	async function onConfirm() {
		if (price === null || busy) return;
		setBusy(true);
		try {
			await sell({
				cards: [{
					id: card.id,
					price
				}],
				payment,
				buyerNote: note,
				total: price
			});
			toast.success(`Sold ${card.code} for ${formatSgd(price)}`);
			onSold();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not record that sale.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BoothSheet, {
		title: `Sell ${card.name}`,
		description: card.code,
		onClose: () => {
			if (!busy) onClose();
		},
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				className: "h-14 w-full text-base",
				disabled: busy || price === null,
				onClick: () => void onConfirm(),
				children: busy ? "Saving..." : "Confirm"
			}), onBundle ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				className: "h-12",
				disabled: busy,
				onClick: onBundle,
				children: "Sell together"
			}) : null]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
				id: `${uid}-price`,
				label: "Your price",
				value: raw,
				onChange: setRaw,
				hint: price === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-danger",
					children: "Enter a price."
				}) : belowFloor ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "mt-2 text-sm font-medium text-warn",
					children: [
						"Below the lowest you'll accept (",
						formatSgd(card.floor),
						")."
					]
				}) : null
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-4 text-sm font-medium text-fg",
				children: "Payment"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-2",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentPicker, {
					value: payment,
					onChange: setPayment
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: `${uid}-note`,
				className: "mt-4 block text-sm font-medium text-fg",
				children: "Note"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
				id: `${uid}-note`,
				value: note,
				onChange: (event) => setNote(event.target.value),
				placeholder: "Optional",
				className: "mt-2 min-h-20"
			})
		]
	});
}
function BundleSheet({ cards, available, onAdd, onRemove, onClose, onSold }) {
	const sell = useCards((state) => state.sell);
	const uid = (0, import_react.useId)();
	const [query, setQuery] = (0, import_react.useState)("");
	const [payment, setPayment] = (0, import_react.useState)("cash");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [priceTouched, setPriceTouched] = (0, import_react.useState)(false);
	const askSum = sumMoney(cards.map((card) => card.ask));
	const [raw, setRaw] = (0, import_react.useState)(() => formatPlain(askSum));
	const price = raw.trim() === "" ? null : parseMoney(raw);
	const prices = price === null ? [] : allocateSale(cards.map((card) => card.ask), price);
	const belowFloor = cards.some((card, index) => card.floor > 0 && (prices[index] ?? 0) < card.floor);
	const included = new Set(cards.map((card) => card.id));
	const needle = query.trim().toLowerCase();
	const others = sortCards(available.filter((card) => {
		if (included.has(card.id) || card.sold) return false;
		if (!needle) return true;
		return `${card.code} ${card.name}`.toLowerCase().includes(needle);
	}), "code", "asc");
	(0, import_react.useEffect)(() => {
		if (!priceTouched) setRaw(formatPlain(askSum));
	}, [askSum, priceTouched]);
	async function onConfirm() {
		if (price === null || cards.length === 0 || busy) return;
		setBusy(true);
		try {
			await sell({
				cards: cards.map((card, index) => ({
					id: card.id,
					price: prices[index] ?? 0
				})),
				payment,
				buyerNote: "",
				total: price
			});
			toast.success(`Sold ${cards.length} ${cards.length === 1 ? "card" : "cards"} for ${formatSgd(price)}`);
			onSold();
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not record that bundle.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BoothSheet, {
		title: "Bundle",
		description: `${cards.length} ${cards.length === 1 ? "card" : "cards"} · Your prices add up to ${formatSgd(askSum)}`,
		onClose: () => {
			if (!busy) onClose();
		},
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [
				belowFloor ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-warn",
					children: "A price is below the lowest you'll accept."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-fg",
					children: "Payment"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-2",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PaymentPicker, {
						value: payment,
						onChange: setPayment
					})
				})] }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: busy || price === null || cards.length === 0,
						onClick: () => void onConfirm(),
						children: busy ? "Saving..." : "Confirm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						disabled: busy,
						onClick: onClose,
						children: "Close"
					})]
				})
			]
		}),
		children: [
			cards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted",
				children: "No cards in this bundle yet."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "divide-y divide-border",
				children: cards.map((card, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-3 py-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
							photoId: card.photoId,
							photoUrl: card.photoUrl,
							className: "h-12 w-9"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "truncate text-sm font-medium",
								children: card.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "font-mono text-sm text-primary",
								children: card.code
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-sm tabular-nums",
							children: formatSgd(prices[index] ?? card.ask)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-label": `Remove ${card.code}`,
							onClick: () => onRemove(card.id),
							className: "flex size-11 items-center justify-center text-muted",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
								className: "size-5",
								"aria-hidden": "true"
							})
						})
					]
				}, card.id))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-4 flex items-baseline justify-between",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-sm text-muted",
					children: [
						cards.length,
						" ",
						cards.length === 1 ? "card" : "cards"
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "font-mono text-base tabular-nums",
					children: ["Your prices add up to ", formatSgd(askSum)]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
					id: `${uid}-bundle`,
					label: "Bundle price",
					value: raw,
					onChange: (value) => {
						setPriceTouched(true);
						setRaw(value);
					},
					hint: price === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-danger",
						children: "Enter a bundle price."
					}) : null
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: "Confirm marks each card sold at its share of the bundle price."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mt-5 text-sm font-medium text-fg",
				children: "+ Add card"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative mt-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, {
					className: "pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle",
					"aria-hidden": "true"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
					value: query,
					onChange: (event) => setQuery(event.target.value),
					placeholder: "Code or name",
					"aria-label": "Find a card to add",
					autoComplete: "off",
					className: "pl-11"
				})]
			}),
			others.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-3 text-sm text-muted",
				children: needle ? "No cards match." : "No other cards for sale."
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 divide-y divide-border",
				children: others.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => onAdd(card.id),
					className: "flex w-full items-center gap-3 py-2 text-left",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
							photoId: card.photoId,
							photoUrl: card.photoUrl,
							className: "h-12 w-9"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "block truncate text-sm font-medium",
								children: card.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-sm text-primary",
								children: card.code
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-mono text-sm tabular-nums",
							children: formatSgd(card.ask)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
							className: "size-5 shrink-0 text-primary",
							"aria-hidden": "true"
						})
					]
				}) }, card.id))
			})
		]
	});
}
function TradeSheet({ cards, onClose, onDone }) {
	const trade = useCards((state) => state.trade);
	const uid = (0, import_react.useId)();
	const [givenIds, setGivenIds] = (0, import_react.useState)([]);
	const [query, setQuery] = (0, import_react.useState)("");
	const [received, setReceived] = (0, import_react.useState)([]);
	const [name, setName] = (0, import_react.useState)("");
	const [value, setValue] = (0, import_react.useState)("");
	const [formError, setFormError] = (0, import_react.useState)("");
	const [cashDir, setCashDir] = (0, import_react.useState)(null);
	const [cashRaw, setCashRaw] = (0, import_react.useState)("");
	const [busy, setBusy] = (0, import_react.useState)(false);
	const needle = query.trim().toLowerCase();
	const matches = needle ? sortCards(cards.filter((card) => !givenIds.includes(card.id) && `${card.code} ${card.name}`.toLowerCase().includes(needle)), "code", "asc").slice(0, 8) : [];
	const given = givenIds.map((id) => cards.find((card) => card.id === id)).filter((card) => Boolean(card));
	const cashAmount = cashRaw.trim() === "" ? 0 : parseMoney(cashRaw);
	const cashInvalid = cashDir !== null && cashAmount === null;
	const cash = !cashDir || !cashAmount ? 0 : cashDir === "in" ? cashAmount : -cashAmount;
	function addReceived() {
		const nextName = name.trim();
		const cost = parseMoney(value);
		if (!nextName) {
			setFormError("Name the card you're receiving.");
			return;
		}
		if (cost === null) {
			setFormError("Enter the agreed value.");
			return;
		}
		setReceived((items) => [...items, {
			name: nextName,
			cost
		}]);
		setName("");
		setValue("");
		setFormError("");
	}
	function draftReceived() {
		const nextName = name.trim();
		const rawValue = value.trim();
		if (!nextName && !rawValue) return {
			item: null,
			error: ""
		};
		if (!nextName) return {
			item: null,
			error: "Name the card you're receiving."
		};
		const cost = parseMoney(rawValue);
		if (rawValue === "" || cost === null) return {
			item: null,
			error: "Enter the agreed price."
		};
		return {
			item: {
				name: nextName,
				cost
			},
			error: ""
		};
	}
	async function onConfirm() {
		if (busy || cashInvalid) return;
		const draft = draftReceived();
		if (draft.error) {
			setFormError(draft.error);
			return;
		}
		const nextReceived = draft.item ? [...received, draft.item] : received;
		if (given.length === 0 && nextReceived.length === 0) {
			setFormError("Add a card you're giving or one you're receiving.");
			return;
		}
		setBusy(true);
		try {
			await trade({
				givenIds: given.map((card) => card.id),
				received: nextReceived,
				cash
			});
			const cashText = cash > 0 ? ` Cash received ${formatSgd(cash)}.` : cash < 0 ? ` Cash paid out ${formatSgd(Math.abs(cash))}.` : "";
			toast.success(`Trade saved.${cashText}`);
			onDone(given.map((card) => card.id));
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not record that trade.");
			setBusy(false);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BoothSheet, {
		title: "Trade",
		description: "Cards you give leave the case. Cards you get are added at the agreed cost.",
		onClose: () => {
			if (!busy) onClose();
		},
		footer: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-fg",
						children: "Cash"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-2 grid grid-cols-2 gap-2",
						children: ["in", "out"].map((dir) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"aria-pressed": cashDir === dir,
							onClick: () => setCashDir((current) => current === dir ? null : dir),
							className: cn("h-12 rounded-md text-sm font-medium", cashDir === dir ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
							children: dir === "in" ? "Cash received" : "Cash paid out"
						}, dir))
					}),
					cashDir ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "mt-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
							id: `${uid}-cash`,
							label: cashDir === "in" ? "Amount in" : "Amount out",
							value: cashRaw,
							onChange: setCashRaw
						})
					}) : null,
					cashInvalid ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm text-danger",
						children: "Enter the cash amount."
					}) : null
				] }),
				formError ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-danger",
					children: formError
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: busy || cashInvalid,
						onClick: () => void onConfirm(),
						children: busy ? "Saving..." : "Confirm"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "secondary",
						disabled: busy,
						onClick: onClose,
						children: "Close"
					})]
				})
			]
		}),
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-sm font-medium text-fg",
				children: "Giving"
			}),
			given.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 divide-y divide-border",
				children: given.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-sm font-medium",
							children: card.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono text-sm text-primary",
							children: card.code
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Remove ${card.code}`,
						onClick: () => setGivenIds((ids) => ids.filter((id) => id !== card.id)),
						className: "flex size-11 items-center justify-center text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "size-5",
							"aria-hidden": "true"
						})
					})]
				}, card.id))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: "None yet."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				value: query,
				onChange: (event) => setQuery(event.target.value),
				placeholder: "Search inventory to add",
				"aria-label": "Search cards to give",
				autoComplete: "off",
				className: "mt-2"
			}),
			matches.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 overflow-hidden rounded-md shadow-card",
				children: matches.map((card) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setGivenIds((ids) => [...ids, card.id]);
						setQuery("");
					},
					className: "flex h-12 w-full items-center justify-between gap-3 bg-elevated px-3 text-left text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "truncate",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-primary",
								children: card.code
							}),
							" ",
							card.name
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, {
						className: "size-4 shrink-0",
						"aria-hidden": "true"
					})]
				}) }, card.id))
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "mt-5 text-sm font-medium text-fg",
				children: "Receiving"
			}),
			received.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
				className: "mt-2 divide-y divide-border",
				children: received.map((item, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
					className: "flex items-center gap-3 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "truncate text-sm font-medium",
							children: item.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-sm text-muted",
							children: ["Cost ", formatSgd(item.cost)]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"aria-label": `Remove ${item.name}`,
						onClick: () => setReceived((items) => items.filter((_, itemIndex) => itemIndex !== index)),
						className: "flex size-11 items-center justify-center text-muted",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
							className: "size-5",
							"aria-hidden": "true"
						})
					})]
				}, `${item.name}-${index}`))
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-sm text-muted",
				children: "None yet. Cost is the agreed price."
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: `${uid}-name`,
				className: "mt-3 block text-sm font-medium text-fg",
				children: "Name"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				id: `${uid}-name`,
				value: name,
				onChange: (event) => setName(event.target.value),
				autoComplete: "off",
				className: "mt-2"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
					id: `${uid}-value`,
					label: "Agreed price",
					value,
					onChange: setValue
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "secondary",
				className: "mt-3",
				onClick: addReceived,
				children: "Add received card"
			})
		]
	});
}
function BoothSheet({ title, description, onClose, footer, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
		open: true,
		onOpenChange: (next) => {
			if (!next) onClose();
		},
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "shrink-0 px-4 pt-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mx-auto mb-3 h-1 w-10 rounded-full bg-border",
							"aria-hidden": "true"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
							className: "text-lg font-semibold tracking-tight text-fg",
							children: title
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
							className: cn("mt-1 text-sm text-muted", !description && "sr-only"),
							children: description ?? title
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-1",
					children
				}),
				footer ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "shrink-0 border-t border-border bg-surface px-4 pt-4 pb-bar",
					children: footer
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "pb-bar" })
			]
		})] })
	});
}
function PaymentPicker({ value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-2 gap-2",
		role: "radiogroup",
		"aria-label": "Payment type",
		children: PAYMENTS.map((item) => {
			const active = value === item.id;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				role: "radio",
				"aria-checked": active,
				onClick: () => onChange(item.id),
				className: cn("h-14 rounded-md text-base font-medium", active ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card"),
				children: item.label
			}, item.id);
		})
	});
}
function MoneyField({ id, label, value, onChange, hint }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			htmlFor: id,
			className: "text-sm font-medium text-fg",
			children: label
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative mt-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle",
				children: "S$"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				id,
				value,
				onChange: (event) => onChange(event.target.value),
				inputMode: "decimal",
				autoComplete: "off",
				className: "pl-10 font-mono text-lg tabular-nums"
			})]
		}),
		hint
	] });
}
function paymentLabel(payment) {
	return PAYMENTS.find((item) => item.id === payment)?.label ?? payment;
}
function formatPlain(value) {
	const rounded = Math.round(value * 100) / 100;
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
function BoothSkeleton() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		"aria-hidden": "true",
		children: Array.from({ length: 4 }, (_, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-3 border-b border-border px-4 py-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-28 w-20 animate-pulse rounded-md bg-elevated" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-2/3 animate-pulse rounded-sm bg-elevated" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-elevated" })]
			})]
		}, index))
	});
}
//#endregion
export { SellSheet as n, BoothScreen as t };

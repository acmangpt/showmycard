import { o as __toESM } from "./_runtime.mjs";
import { E as repriceAfterDrop, i as compIsEstimate, n as askFromComp } from "./_ssr/comps-DUcxsJnt.mjs";
import { C as require_react, S as require_jsx_runtime, a as AlertDialogOverlay, i as AlertDialogDescription, n as AlertDialogCancel, o as AlertDialogPortal, r as AlertDialogContent, s as AlertDialogTitle, t as AlertDialog } from "./_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { S as useNavigate, b as Link } from "./_libs/@tanstack/react-router+[...].mjs";
import { C as ChevronLeft } from "./_libs/lucide-react.mjs";
import { n as toast } from "./_libs/sonner.mjs";
import { C as AppShell, D as cardGoneLabel, M as formatSgd, N as hasFloor, S as cn, b as Button, k as ebaySoldUrl, l as useCards, n as Route$2, u as useLoadInventory, x as buttonVariants } from "./_ssr/router-CGGLnscc.mjs";
import { n as useCardImage } from "./_ssr/card-thumb-DWuWHGqf.mjs";
import { t as compressCardPhoto } from "./_ssr/image-A4tG4bhC.mjs";
import { n as CompSalesList, t as CardForm } from "./_ssr/card-form-CpqbD4n2.mjs";
import { n as useBoothUi } from "./_ssr/booth-ui-9APXAeiV.mjs";
import { n as SellSheet } from "./_ssr/booth-screen-Co0Uu10a.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/_id-CJhqDq9X.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function ConfirmDialog({ open, title, body, confirmLabel, pending, onConfirm, onOpenChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialog, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogOverlay, { className: "overlay-fade fixed inset-0 z-50 bg-bg/80" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, {
			className: "dialog-pop dialog-panel fixed top-1/2 left-1/2 z-50 rounded-2xl bg-surface p-5 shadow-card",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, {
					className: "text-lg font-semibold tracking-tight text-balance text-fg",
					children: title
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, {
					className: "mt-2 text-sm leading-normal text-pretty text-muted",
					children: body
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-5 flex flex-col gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, {
						asChild: true,
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "secondary",
							disabled: pending,
							children: "Cancel"
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "danger",
						disabled: pending,
						onClick: onConfirm,
						children: pending ? "Deleting..." : confirmLabel
					})]
				})
			]
		})] })
	});
}
function CardScreen({ id, edit }) {
	useLoadInventory();
	const navigate = useNavigate();
	const status = useCards((state) => state.status);
	const card = useCards((state) => state.cards).find((item) => item.id === id);
	if (status !== "ready") return edit ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormPlaceholder, { title: "Edit card" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DetailPlaceholder, {});
	if (!card) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MissingCard, {});
	if (edit) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardForm, {
		cardId: card.id,
		existingPhotoId: card.photoId,
		existingPhotoUrl: card.photoUrl,
		existingBackPhotoId: card.backPhotoId ?? null,
		existingBackPhotoUrl: card.backPhotoUrl,
		title: "Edit card",
		submitLabel: "Save changes",
		initial: card,
		onCancel: () => {
			navigate({
				to: "/cards/$id",
				params: { id: card.id },
				search: { edit: false }
			});
		},
		onSaved: () => {
			navigate({
				to: "/cards/$id",
				params: { id: card.id },
				search: { edit: false },
				replace: true
			});
		}
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardDetail, { card });
}
function CardDetail({ card }) {
	const navigate = useNavigate();
	const addToCart = useBoothUi((state) => state.addToCart);
	const save = useCards((state) => state.save);
	const remove = useCards((state) => state.remove);
	const [confirmOpen, setConfirmOpen] = (0, import_react.useState)(false);
	const [sellOpen, setSellOpen] = (0, import_react.useState)(false);
	const [busy, setBusy] = (0, import_react.useState)(null);
	const [replacing, setReplacing] = (0, import_react.useState)(null);
	const [dropping, setDropping] = (0, import_react.useState)(false);
	const droppingRef = (0, import_react.useRef)(false);
	const meta = [card.set, card.number ? `#${card.number}` : ""].filter(Boolean).join(" · ");
	const sales = card.compSales ?? [];
	const compEstimate = Boolean(card.comp && card.comp > 0 && sales.length > 0 && compIsEstimate(sales));
	async function toggleSold() {
		setBusy("sold");
		try {
			await save({
				id: card.id,
				code: card.code,
				name: card.name,
				set: card.set,
				number: card.number,
				grade: card.grade,
				cost: card.cost,
				ask: card.ask,
				floor: card.floor,
				notes: card.notes,
				sold: !card.sold
			});
			toast.success(card.sold ? `Marked ${card.code} unsold` : `Marked ${card.code} sold`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update that card.");
		} finally {
			setBusy(null);
		}
	}
	async function removeSale(index) {
		const before = card.compSales ?? [];
		if (droppingRef.current || index < 0 || index >= before.length) return;
		const after = before.filter((_, item) => item !== index);
		const nextComp = repriceAfterDrop(before, after, card.comp ?? null);
		const ask = Boolean(card.comp && card.comp > 0 && askFromComp(card.comp) === Math.round(card.ask)) && nextComp && nextComp > 0 ? askFromComp(nextComp) : card.ask;
		droppingRef.current = true;
		setDropping(true);
		try {
			await save({
				id: card.id,
				code: card.code,
				name: card.name,
				set: card.set,
				number: card.number,
				grade: card.grade,
				cost: card.cost,
				ask,
				comp: nextComp,
				compSales: after.length > 0 ? after : null,
				floor: card.floor,
				notes: card.notes,
				sold: card.sold
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not update that comp.");
		} finally {
			droppingRef.current = false;
			setDropping(false);
		}
	}
	async function onDelete() {
		setBusy("delete");
		try {
			await remove(card.id);
			toast.success(`Deleted ${card.code}`);
			navigate({ to: "/" });
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not delete that card.");
			setBusy(null);
		}
	}
	async function replacePhoto(side, file) {
		setReplacing(side);
		try {
			const blob = await compressCardPhoto(file);
			await save({
				id: card.id,
				code: card.code,
				name: card.name,
				set: card.set,
				number: card.number,
				grade: card.grade,
				cost: card.cost,
				ask: card.ask,
				floor: card.floor,
				notes: card.notes,
				sold: card.sold,
				photo: side === "front" ? blob : void 0,
				backPhoto: side === "back" ? blob : void 0
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not save that photo.");
		} finally {
			setReplacing(null);
		}
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "flex shrink-0 items-center justify-between border-b border-border bg-bg px-2 pt-header",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
				to: "/",
				className: "flex h-12 items-center gap-1 px-2 text-sm font-medium text-primary",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
					className: "size-5",
					"aria-hidden": "true"
				}), "Cards"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/cards/$id",
				params: { id: card.id },
				search: { edit: true },
				className: buttonVariants({
					variant: "secondary",
					size: "sm"
				}),
				children: "Edit"
			})]
		}),
		children: [
			cardGoneLabel(card) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "bg-elevated py-2 text-center text-sm font-medium text-muted",
				children: cardGoneLabel(card)
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col px-4 py-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mx-auto flex w-full max-w-xs flex-col gap-6",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountPhoto, {
							label: "Front",
							photoUrl: card.photoUrl,
							photoId: card.photoId,
							disabled: replacing !== null || busy !== null,
							onFile: (file) => void replacePhoto("front", file)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountPhoto, {
							label: "Back",
							photoUrl: card.backPhotoUrl,
							photoId: card.backPhotoId ?? null,
							disabled: replacing !== null || busy !== null,
							onFile: (file) => void replacePhoto("back", file)
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-5 font-mono text-sm font-medium text-primary",
						children: card.code
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-2xl font-semibold tracking-tight text-balance",
						children: card.name
					}),
					meta ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-muted",
						children: meta
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 inline-flex w-fit rounded-full bg-elevated px-3 py-1 text-sm font-medium text-fg shadow-card",
						children: card.grade === "Raw" ? "Not graded" : card.grade
					}),
					card.comp ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 grid grid-cols-2 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: sales.length === 0 ? "Your comp" : compEstimate ? "Comp price · estimate" : "Comp price",
								value: card.comp
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Your price",
								value: card.ask,
								emphasis: true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Cost",
								value: card.cost
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Lowest you'll accept",
								value: card.floor,
								empty: !hasFloor(card.floor)
							})
						]
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 grid grid-cols-3 gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Cost",
								value: card.cost
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Your price",
								value: card.ask,
								emphasis: true
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PriceTile, {
								label: "Lowest you'll accept",
								value: card.floor,
								empty: !hasFloor(card.floor)
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompSalesList, {
						sales,
						onRemove: (index) => void removeSale(index),
						disabled: dropping || busy !== null
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
						href: ebaySoldUrl({
							set: card.set,
							player: card.name,
							number: card.number,
							grade: card.grade,
							parallelInSet: true
						}),
						target: "_blank",
						rel: "noreferrer",
						className: "mt-3 inline-flex h-11 items-center text-sm font-medium text-primary",
						children: "See eBay sold prices"
					}),
					hasFloor(card.floor) && card.floor > card.ask ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-3 text-sm text-danger",
						children: "The lowest you'll accept is above your price."
					}) : null,
					card.notes ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 border-t border-border pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-medium text-subtle",
							children: "Notes"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mt-2 text-sm leading-normal whitespace-pre-wrap text-pretty text-fg",
							children: card.notes
						})]
					}) : null,
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-6 flex flex-col gap-2",
						children: [
							!card.sold ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								className: "h-14 text-base",
								onClick: () => setSellOpen(true),
								children: "Sell"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								className: "h-14 text-base",
								variant: "secondary",
								onClick: () => void toggleSold(),
								disabled: busy !== null,
								children: busy === "sold" ? "Saving..." : "Put back for sale"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
								to: "/studio",
								search: { card: card.id },
								className: cn(buttonVariants({ variant: "secondary" }), "h-14 text-base"),
								children: "Make photo"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "dangerGhost",
								disabled: busy !== null,
								onClick: () => setConfirmOpen(true),
								children: "Delete card"
							})
						]
					})
				]
			}),
			sellOpen && !card.sold ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SellSheet, {
				card,
				onClose: () => setSellOpen(false),
				onSold: () => setSellOpen(false),
				onBundle: () => {
					addToCart(card.id);
					navigate({
						to: "/booth",
						search: { start: "bundle" }
					});
				}
			}) : null,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: confirmOpen,
				title: `Delete ${card.code}?`,
				body: `${card.name} will be removed from your account. This cannot be undone.`,
				confirmLabel: "Delete card",
				pending: busy === "delete",
				onConfirm: () => void onDelete(),
				onOpenChange: (open) => {
					if (busy !== "delete") setConfirmOpen(open);
				}
			})
		]
	});
}
function AccountPhoto({ label, photoUrl, photoId, disabled, onFile }) {
	const image = useCardImage(photoUrl, photoId);
	const inputId = (0, import_react.useId)();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-2 text-center text-sm font-medium text-fg",
			children: label
		}),
		image.src ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "aspect-card overflow-hidden rounded-xl bg-surface shadow-card",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				src: image.src,
				alt: "",
				onError: image.onError,
				className: "h-full w-full object-contain"
			})
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "aspect-card flex items-center justify-center rounded-xl bg-surface text-sm text-subtle shadow-card",
			children: "No photo"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			id: inputId,
			type: "file",
			accept: "image/*",
			className: "sr-only",
			disabled,
			onChange: (event) => {
				const file = event.target.files?.[0];
				event.target.value = "";
				if (file) onFile(file);
			}
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			htmlFor: inputId,
			className: cn("mt-2 flex h-11 cursor-pointer items-center justify-center text-sm font-medium text-primary", disabled && "pointer-events-none opacity-40"),
			children: "Replace photo"
		})
	] });
}
function PriceTile({ label, value, emphasis, empty }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("rounded-lg px-1 py-3 text-center shadow-card", emphasis ? "bg-primary/10" : "bg-elevated"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs text-subtle",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: cn("mt-1 font-mono text-sm font-medium tabular-nums", empty ? "text-subtle" : emphasis ? "text-primary" : "text-fg"),
			children: empty ? "—" : formatSgd(value)
		})]
	});
}
function MissingCard() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "border-b border-border bg-bg px-4 pt-header pb-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-primary",
				children: "ShowMyCard"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Card"
			})]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col items-center justify-center px-8 text-center",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
					className: "text-lg font-semibold",
					children: "Card not found"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-2 text-sm text-muted",
					children: "It may have been deleted from your account."
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
					to: "/",
					className: cn(buttonVariants(), "mt-6"),
					children: "Back to cards"
				})
			]
		})
	});
}
function DetailPlaceholder() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
			className: "border-b border-border bg-bg px-4 pt-header pb-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-primary",
				children: "ShowMyCard"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Card"
			})]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "px-4 py-6",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto aspect-card animate-pulse rounded-xl bg-elevated" })
		})
	});
}
function FormPlaceholder({ title }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-dvh bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mx-auto h-dvh w-full max-w-3xl",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
				className: "border-b border-border px-4 pt-header pb-4",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-base font-semibold",
					children: title
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "px-4 py-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mx-auto aspect-card animate-pulse rounded-xl bg-elevated" })
			})]
		})
	});
}
function CardRoute() {
	const { id } = Route$2.useParams();
	const { edit } = Route$2.useSearch();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardScreen, {
		id,
		edit
	});
}
//#endregion
export { CardRoute as component };

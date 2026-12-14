import { o as __toESM } from "../_runtime.mjs";
import { E as repriceAfterDrop, T as pickAutoFields, _ as linkedCompSales, a as compSalesHint, d as formatCardNumber, g as formatUsd, h as formatSetField, i as compIsEstimate, m as formatReadTitle, n as askFromComp, p as formatParallelField, t as NO_MATCHING_SALES_NOTE, v as medianSalesComp, x as normalizeIdentity } from "./comps-DUcxsJnt.mjs";
import { C as require_react, S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { C as ChevronLeft, D as Camera, c as RectangleVertical, h as ImagePlus, t as X, w as ChevronDown } from "../_libs/lucide-react.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { F as moneyToField, O as codeOwner, P as joinGrade, S as cn, T as GRADE_COMPANIES, V as splitGrade, b as Button, k as ebaySoldUrl, l as useCards, z as parseMoney } from "./router-CGGLnscc.mjs";
import { t as CardThumb } from "./card-thumb-DWuWHGqf.mjs";
import { n as photoDataUrl, t as compressCardPhoto } from "./image-A4tG4bhC.mjs";
import { t as Input } from "./input-D_0yBhvH.mjs";
import { t as Textarea } from "./textarea-DF3Rl6K0.mjs";
import { n as readCardPhoto, t as priceCardPhoto } from "./identify-B0QHnQNz.mjs";
import { n as SwitchThumb, t as Switch } from "../_libs/@radix-ui/react-switch+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/card-form-CpqbD4n2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var QUICK_GRADES = [
	"10",
	"9.5",
	"9",
	"8.5",
	"8"
];
function CardForm({ cardId, initial, existingPhotoId, existingPhotoUrl, existingBackPhotoId, existingBackPhotoUrl, title, submitLabel, autoIdentify = false, onCancel, onSaved }) {
	const cards = useCards((state) => state.cards);
	const save = useCards((state) => state.save);
	const uid = (0, import_react.useId)();
	const parsedGrade = splitGrade(initial.grade);
	const [values, setValues] = (0, import_react.useState)({
		code: initial.code,
		name: initial.name,
		set: initial.set,
		number: initial.number,
		cost: moneyToField(initial.cost),
		comp: initial.comp ? (Math.round(initial.comp * 100) / 100).toFixed(2) : "",
		ask: moneyToField(initial.ask),
		floor: moneyToField(initial.floor),
		notes: initial.notes,
		sold: initial.sold
	});
	const [kind, setKind] = (0, import_react.useState)(parsedGrade.kind);
	const [company, setCompany] = (0, import_react.useState)(parsedGrade.company);
	const [gradeValue, setGradeValue] = (0, import_react.useState)(parsedGrade.value);
	const [photo, setPhoto] = (0, import_react.useState)({ kind: "keep" });
	const [backPhoto, setBackPhoto] = (0, import_react.useState)({ kind: "keep" });
	const [detailsOpen, setDetailsOpen] = (0, import_react.useState)(Boolean(initial.set || initial.number || initial.notes || initial.cost || initial.floor || initial.sold || initial.grade && initial.grade !== "Raw"));
	const [preparing, setPreparing] = (0, import_react.useState)(false);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const [photoError, setPhotoError] = (0, import_react.useState)(null);
	const [errors, setErrors] = (0, import_react.useState)({});
	const [readPhase, setReadPhase] = (0, import_react.useState)("idle");
	const [readTitle, setReadTitle] = (0, import_react.useState)("");
	const [readSummary, setReadSummary] = (0, import_react.useState)("");
	const [readError, setReadError] = (0, import_react.useState)("");
	const [readSoft, setReadSoft] = (0, import_react.useState)(false);
	const [compNote, setCompNote] = (0, import_react.useState)("");
	const [numberOnBack, setNumberOnBack] = (0, import_react.useState)(false);
	const [updatingComp, setUpdatingComp] = (0, import_react.useState)(false);
	const [compSales, setCompSales] = (0, import_react.useState)(() => Array.isArray(initial.compSales) ? initial.compSales : []);
	const [parallel, setParallel] = (0, import_react.useState)("");
	const [guessed, setGuessed] = (0, import_react.useState)([]);
	const requestId = (0, import_react.useRef)(0);
	const alive = (0, import_react.useRef)(true);
	const kindRef = (0, import_react.useRef)(kind);
	const gradeValueRef = (0, import_react.useRef)(gradeValue);
	const valuesRef = (0, import_react.useRef)(values);
	const filled = (0, import_react.useRef)({
		name: "",
		set: "",
		number: "",
		ask: "",
		comp: ""
	});
	const filledParallel = (0, import_react.useRef)("");
	const parallelRef = (0, import_react.useRef)("");
	const askEdited = (0, import_react.useRef)(initial.ask > 0 && !(initial.comp && initial.comp > 0 && askFromComp(initial.comp) === Math.round(initial.ask)));
	const filledGrade = (0, import_react.useRef)("");
	const photoData = (0, import_react.useRef)("");
	kindRef.current = kind;
	gradeValueRef.current = gradeValue;
	valuesRef.current = values;
	parallelRef.current = parallel;
	(0, import_react.useEffect)(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);
	(0, import_react.useEffect)(() => {
		return () => {
			if (photo.kind === "new") URL.revokeObjectURL(photo.preview);
		};
	}, [photo]);
	const askNumber = parseMoney(values.ask);
	const floorNumber = parseMoney(values.floor);
	const compAmount = parseMoney(values.comp);
	const compEstimate = Boolean(compAmount && compAmount > 0 && compSales.length > 0 && compIsEstimate(compSales));
	const manualComp = Boolean(compAmount && compAmount > 0 && compSales.length === 0);
	const noMatch = compNote === "No matching sales found. See eBay sold prices, then type the comp." && !(compAmount && compAmount > 0);
	const floorAboveAsk = askNumber !== null && floorNumber !== null && floorNumber > askNumber;
	function focusComp() {
		requestAnimationFrame(() => {
			requestAnimationFrame(() => {
				if (!alive.current) return;
				document.getElementById(`${uid}-comp`)?.focus();
			});
		});
	}
	function update(field, value) {
		setValues((current) => ({
			...current,
			[field]: value
		}));
		if (field === "name" || field === "set" || field === "number" || field === "ask" || field === "comp") valuesRef.current = {
			...valuesRef.current,
			[field]: value
		};
	}
	function onAskChange(value) {
		askEdited.current = true;
		update("ask", value);
	}
	function onCompChange(value) {
		setCompNote("");
		setCompSales([]);
		const parsed = parseMoney(value);
		setValues((current) => {
			let ask = current.ask;
			if (!askEdited.current && parsed !== null && parsed > 0) {
				ask = moneyToField(askFromComp(parsed));
				filled.current = {
					...filled.current,
					ask
				};
			}
			const next = {
				...current,
				comp: value,
				ask
			};
			valuesRef.current = next;
			return next;
		});
	}
	function removeSale(index) {
		const before = compSales;
		if (index < 0 || index >= before.length) return;
		const after = before.filter((_, item) => item !== index);
		const currentComp = parseMoney(valuesRef.current.comp);
		const nextComp = repriceAfterDrop(before, after, currentComp && currentComp > 0 ? currentComp : null);
		const compText = nextComp && nextComp > 0 ? nextComp.toFixed(2) : "";
		const updateAsk = !askEdited.current && Boolean(nextComp && nextComp > 0);
		const askText = updateAsk && nextComp ? moneyToField(askFromComp(nextComp)) : valuesRef.current.ask;
		filled.current = {
			...filled.current,
			comp: compText,
			...updateAsk ? { ask: askText } : {}
		};
		const nextValues = {
			...valuesRef.current,
			comp: compText,
			ask: askText
		};
		valuesRef.current = nextValues;
		setValues(nextValues);
		setCompSales(after);
		const median = medianSalesComp(linkedCompSales(after).map((sale) => sale.usd), 1);
		setCompNote(nextComp && median ? compSalesHint(median.count, median.medianUsd) : "");
	}
	async function updateComp() {
		const head = valuesRef.current.set.split("·")[0]?.trim() ?? "";
		const subset = valuesRef.current.set.split("·").slice(1).map((part) => part.trim()).filter(Boolean).join(" · ");
		const named = normalizeIdentity({
			year: "",
			brand: "",
			product: head
		});
		const graded = kind === "graded";
		const card = {
			player: valuesRef.current.name.trim(),
			year: named.year,
			brand: named.brand,
			product: named.product,
			subset,
			number: valuesRef.current.number.trim().replace(/^#/, ""),
			parallel: parallelRef.current.trim() || "Base",
			printRun: "",
			team: "",
			graded,
			company: graded ? company : "",
			grade: graded ? gradeValue.trim() : "",
			rookie: false,
			confidence: "medium",
			guessed: []
		};
		if (!card.player) {
			toast.error("Add a name before updating the comp.");
			return;
		}
		setUpdatingComp(true);
		try {
			const priced = await withTimeout(priceCardPhoto({ data: { card } }), 55e3, "Couldn't check recent sales in time.");
			if (!alive.current) return;
			if (!priced.ok) {
				toast.error(priced.error);
				return;
			}
			const compText = priced.compSgd && priced.compSgd > 0 ? priced.compSgd.toFixed(2) : "";
			if (!compText) {
				const askText = askEdited.current ? valuesRef.current.ask : "";
				filled.current = {
					...filled.current,
					comp: "",
					...askEdited.current ? {} : { ask: "" }
				};
				const nextValues = {
					...valuesRef.current,
					comp: "",
					ask: askText
				};
				valuesRef.current = nextValues;
				setValues(nextValues);
				setCompSales([]);
				setCompNote(NO_MATCHING_SALES_NOTE);
				focusComp();
				return;
			}
			const updateAsk = !askEdited.current;
			const askText = updateAsk && priced.askSgd ? moneyToField(priced.askSgd) : valuesRef.current.ask;
			filled.current = {
				...filled.current,
				comp: compText,
				...updateAsk ? { ask: askText } : {}
			};
			const nextValues = {
				...valuesRef.current,
				comp: compText,
				ask: askText
			};
			valuesRef.current = nextValues;
			setValues(nextValues);
			setCompSales(priced.sales);
			setCompNote(priced.compNote);
		} catch (error) {
			if (!alive.current) return;
			toast.error(error instanceof Error ? error.message : "Couldn't check recent sales in time.");
		} finally {
			if (alive.current) setUpdatingComp(false);
		}
	}
	function applyCard(card, mode, pricing) {
		const incoming = {
			name: card.player,
			set: formatSetField(card),
			number: formatCardNumber(card),
			ask: pricing?.ask ?? "",
			comp: pricing?.comp ?? ""
		};
		const current = valuesRef.current;
		const picked = pickAutoFields({
			name: current.name,
			set: current.set,
			number: current.number,
			ask: current.ask,
			comp: current.comp
		}, filled.current, incoming, mode);
		if (askEdited.current && mode !== "replace") picked.ask = current.ask;
		const unmatched = Boolean(pricing && !pricing.comp.trim());
		if (unmatched) {
			picked.comp = "";
			if (!askEdited.current) picked.ask = "";
		}
		filled.current = {
			name: picked.name === incoming.name.trim() ? picked.name : filled.current.name,
			set: picked.set === incoming.set.trim() ? picked.set : filled.current.set,
			number: picked.number === incoming.number.trim() ? picked.number : filled.current.number,
			ask: picked.ask === incoming.ask.trim() ? picked.ask : filled.current.ask,
			comp: picked.comp === incoming.comp.trim() ? picked.comp : filled.current.comp
		};
		if (mode === "replace" && incoming.ask.trim() && picked.ask === incoming.ask.trim()) askEdited.current = false;
		valuesRef.current = {
			...current,
			...picked
		};
		setValues((prev) => ({
			...prev,
			...picked
		}));
		const incomingParallel = formatParallelField(card);
		const parallelOwned = !parallelRef.current.trim() || parallelRef.current === filledParallel.current;
		if (mode === "replace" || parallelOwned) {
			if (incomingParallel || mode === "replace") {
				parallelRef.current = incomingParallel;
				filledParallel.current = incomingParallel;
				setParallel(incomingParallel);
			}
		}
		if (!pricing) {
			setGuessed(card.guessed);
			setNumberOnBack(!card.number.trim());
		}
		if (pricing && !unmatched && incoming.comp.trim() && picked.comp === incoming.comp.trim()) {
			setCompNote(pricing.note);
			setCompSales(pricing.sales);
		} else if (unmatched) {
			setCompNote(NO_MATCHING_SALES_NOTE);
			setCompSales([]);
			focusComp();
		}
		if (incoming.set || incoming.number || incomingParallel || card.graded || !pricing && !card.number.trim()) setDetailsOpen(true);
		const untouched = kindRef.current === "raw" || gradeValueRef.current === filledGrade.current;
		if (mode === "replace" || untouched) {
			if (card.graded && card.grade) {
				const companyMatch = GRADE_COMPANIES.find((item) => item.toLowerCase() === card.company.toLowerCase());
				setKind("graded");
				if (companyMatch) setCompany(companyMatch);
				setGradeValue(card.grade);
				filledGrade.current = card.grade;
			} else if (mode === "replace") {
				setKind("raw");
				setGradeValue("");
				filledGrade.current = "";
			}
		}
	}
	function resetRead() {
		requestId.current += 1;
		setReadPhase("idle");
		setReadTitle("");
		setReadSummary("");
		setReadError("");
		setReadSoft(false);
	}
	async function readPhoto(image, mode) {
		const id = ++requestId.current;
		setReadPhase("reading");
		setReadError("");
		setReadSummary("");
		setReadSoft(false);
		let stage = "read";
		try {
			if (!image) throw new Error("Add a photo first.");
			if (id !== requestId.current || !alive.current) return;
			setReadSummary(`Reading the card...`);
			const read = await withTimeout(readCardPhoto({ data: { image } }), 8e4, "That photo took too long to read. Try again.");
			if (id !== requestId.current || !alive.current) return;
			if (!read.ok) {
				setReadPhase("error");
				setReadError(read.error);
				return;
			}
			applyCard(read.card, mode, null);
			setReadTitle(formatReadTitle(read.card));
			setReadSoft(read.card.confidence === "low");
			stage = "price";
			setReadPhase("pricing");
			const priced = await withTimeout(priceCardPhoto({ data: { card: read.card } }), 55e3, "Couldn't check recent sales in time. The name is filled in, and cost stays empty.");
			if (id !== requestId.current || !alive.current) return;
			if (!priced.ok) {
				setReadPhase("error");
				setReadError(`${priced.error} The name is filled in. Cost stays empty.`);
				return;
			}
			const identity = {
				...priced.card,
				number: read.card.number,
				parallel: read.card.parallel
			};
			applyCard(identity, mode, {
				ask: priced.askSgd && priced.askSgd > 0 ? moneyToField(priced.askSgd) : "",
				comp: priced.compSgd && priced.compSgd > 0 ? priced.compSgd.toFixed(2) : "",
				note: priced.compNote,
				sales: priced.sales
			});
			setReadTitle(formatReadTitle(identity));
			setReadSummary(priced.summary);
			setReadSoft(priced.card.confidence === "low" || read.card.confidence === "low");
			setReadPhase("done");
		} catch (error) {
			if (id !== requestId.current || !alive.current) return;
			const raw = error instanceof Error ? error.message : "";
			const timedOut = /aborted|timeout/i.test(raw);
			setReadPhase("error");
			setReadError(timedOut ? stage === "price" ? "Couldn't check recent sales in time. The name is filled in, and cost stays empty." : "That photo took too long to read. Try again." : raw || "Couldn't read that card.");
		}
	}
	async function onPick(file) {
		if (!file) return;
		setPhotoError(null);
		setPreparing(true);
		try {
			const blob = await compressCardPhoto(file);
			const preview = URL.createObjectURL(blob);
			const encoded = autoIdentify ? await photoDataUrl(file) : "";
			photoData.current = encoded;
			setPhoto({
				kind: "new",
				blob,
				preview
			});
			if (autoIdentify && encoded) readPhoto(encoded, "fill");
		} catch (error) {
			setPhotoError(error instanceof Error ? error.message : "Could not use that photo.");
		} finally {
			setPreparing(false);
		}
	}
	async function onPickBack(file) {
		if (!file) return;
		setPhotoError(null);
		setPreparing(true);
		try {
			const blob = await compressCardPhoto(file);
			const preview = URL.createObjectURL(blob);
			setBackPhoto({
				kind: "new",
				blob,
				preview
			});
		} catch (error) {
			setPhotoError(error instanceof Error ? error.message : "Could not use that photo.");
		} finally {
			setPreparing(false);
		}
	}
	async function onSubmit(event) {
		event.preventDefault();
		const nextErrors = {};
		if (!values.code.trim()) nextErrors.code = "Add a code.";
		else if (codeOwner(cards, values.code, cardId)) nextErrors.code = `Code ${values.code.trim()} is already used.`;
		if (!values.name.trim()) nextErrors.name = "Add a name.";
		if (!cardId && photo.kind !== "new") {
			nextErrors.photo = "Add a photo.";
			setPhotoError("Add a photo.");
		}
		const cost = parseMoney(values.cost);
		const ask = parseMoney(values.ask);
		const floor = parseMoney(values.floor);
		const compText = values.comp.trim();
		let comp = null;
		if (compText) {
			const parsedComp = parseMoney(compText);
			if (parsedComp === null) nextErrors.comp = "Enter a price like 25, or leave it blank.";
			else if (parsedComp > 0) comp = parsedComp;
		}
		if (cost === null) nextErrors.cost = "Enter what you paid, or leave it blank.";
		if (!cardId && !values.ask.trim()) nextErrors.ask = "Add a price.";
		else if (ask === null) nextErrors.ask = "Enter a price like 25.";
		if (floor === null) nextErrors.floor = "Enter the lowest you'll accept, or leave it blank.";
		if (kind === "graded" && !gradeValue.trim()) nextErrors.grade = "Add the grade, like 10 or 9.5.";
		if (nextErrors.code || nextErrors.cost || nextErrors.floor || nextErrors.grade) setDetailsOpen(true);
		setErrors(nextErrors);
		if (Object.keys(nextErrors).length > 0 || cost === null || ask === null || floor === null) return;
		const input = {
			id: cardId,
			code: values.code,
			name: values.name,
			set: composeSet(values.set, parallel),
			number: values.number,
			grade: joinGrade(kind, company, gradeValue),
			cost,
			comp,
			ask,
			floor,
			notes: values.notes,
			sold: values.sold,
			compSales: compSales.length > 0 ? compSales : null,
			photo: photo.kind === "new" ? photo.blob : photo.kind === "clear" ? null : void 0,
			backPhoto: cardId ? backPhoto.kind === "new" ? backPhoto.blob : backPhoto.kind === "clear" ? null : void 0 : void 0
		};
		setSaving(true);
		try {
			const saved = await save(input);
			toast.success(`Saved ${saved.code}`);
			onSaved(saved);
		} catch (error) {
			setErrors({ form: error instanceof Error ? error.message : "Could not save." });
		} finally {
			setSaving(false);
		}
	}
	const busy = saving || preparing;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "h-dvh bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
			id: "card-form",
			onSubmit,
			className: "mx-auto flex h-dvh w-full max-w-3xl flex-col",
			noValidate: true,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("header", {
					className: "shrink-0 border-b border-border bg-bg pt-header",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-3 items-center px-2 py-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: onCancel,
								className: "flex h-11 items-center gap-1 justify-self-start px-2 text-sm font-medium text-primary",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
									className: "size-5",
									"aria-hidden": "true"
								}), "Back"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "truncate text-center text-base font-semibold",
								children: title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "submit",
								disabled: busy,
								className: "h-11 justify-self-end px-3 text-sm font-semibold text-primary disabled:opacity-40",
								children: saving ? "Saving" : "Save"
							})
						]
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-5",
					children: [
						errors.form ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							role: "alert",
							className: "rounded-md bg-danger/10 px-3 py-3 text-sm text-danger",
							children: errors.form
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoField, {
							uid,
							label: cardId ? "Front" : "Photo",
							photo,
							existingPhotoId,
							existingPhotoUrl,
							preparing,
							error: photoError,
							showReplace: Boolean(cardId),
							onPick,
							onClear: () => {
								setPhotoError(null);
								resetRead();
								setPhoto({ kind: "clear" });
							}
						}),
						cardId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhotoField, {
							uid: `${uid}-back`,
							label: "Back",
							photo: backPhoto,
							existingPhotoId: existingBackPhotoId ?? null,
							existingPhotoUrl: existingBackPhotoUrl,
							preparing,
							error: null,
							showReplace: true,
							onPick: onPickBack,
							onClear: () => setBackPhoto({ kind: "clear" })
						}) : null,
						autoIdentify && photo.kind === "new" && readPhase !== "idle" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "status",
							"aria-live": "polite",
							className: "flex flex-col gap-2",
							children: [
								readPhase === "reading" || readPhase === "pricing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-subtle",
									children: readPhase === "reading" ? readSummary || "Reading the card..." : "Checking recent sales..."
								}) : null,
								readPhase === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-danger",
									children: readError
								}) : null,
								readPhase === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-md bg-elevated px-3 py-3 shadow-card",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-medium text-fg",
										children: readTitle
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-1 text-sm text-subtle",
										children: [
											readSoft ? "Check this. " : "",
											"Filled from the photo. Cost left empty.",
											guessed.length > 0 ? " Checklist fields are marked guessed." : ""
										]
									})]
								}) : null,
								readPhase === "done" || readPhase === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void readPhoto(photoData.current, "replace"),
									className: "h-11 text-sm font-medium text-primary",
									children: "Read again"
								}) : null
							]
						}) : null,
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							id: `${uid}-name`,
							label: "Name",
							error: errors.name,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
								id: `${uid}-name`,
								value: values.name,
								onChange: (event) => update("name", event.target.value),
								autoComplete: "off",
								"aria-invalid": Boolean(errors.name)
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
								id: `${uid}-comp`,
								label: manualComp ? "Your comp" : compEstimate ? "Comp price · estimate" : "Comp price",
								value: values.comp,
								error: errors.comp,
								hint: noMatch ? void 0 : compNote || void 0,
								onChange: onCompChange,
								aside: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => void updateComp(),
									disabled: updatingComp || readPhase === "reading" || readPhase === "pricing",
									className: "h-11 shrink-0 text-sm font-medium text-primary disabled:opacity-40",
									children: updatingComp ? "Updating..." : "Update comp"
								})
							}), noMatch ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-subtle",
									children: NO_MATCHING_SALES_NOTE
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
									href: ebaySoldUrl({
										set: values.set,
										player: values.name,
										number: values.number,
										parallel,
										grade: kind === "graded" ? joinGrade(kind, company, gradeValue) : ""
									}),
									target: "_blank",
									rel: "noreferrer",
									className: "inline-flex h-11 items-center text-sm font-medium text-primary",
									children: "See eBay sold prices"
								})]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompSalesList, {
								sales: compSales,
								onRemove: removeSale
							})]
						}),
						noMatch ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: ebaySoldUrl({
								set: values.set,
								player: values.name,
								number: values.number,
								parallel,
								grade: kind === "graded" ? joinGrade(kind, company, gradeValue) : ""
							}),
							target: "_blank",
							rel: "noreferrer",
							className: "inline-flex h-11 items-center text-sm font-medium text-primary",
							children: "See eBay sold prices"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
							id: `${uid}-ask`,
							label: "Your price",
							value: values.ask,
							error: errors.ask,
							hint: !askEdited.current && parseMoney(values.comp) ? "Comp + 20%. Change it if you want." : void 0,
							onChange: onAskChange
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"aria-expanded": detailsOpen,
							onClick: () => setDetailsOpen((open) => !open),
							className: "flex h-12 items-center justify-between text-sm font-medium text-fg",
							children: ["More details", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
								className: cn("size-5 text-muted", detailsOpen && "rotate-180"),
								"aria-hidden": "true"
							})]
						}),
						detailsOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: `${uid}-code`,
								label: "Code",
								error: errors.code,
								hint: "Filled in for you. Change it if you want.",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: `${uid}-code`,
									value: values.code,
									onChange: (event) => update("code", event.target.value),
									autoCapitalize: "characters",
									autoCorrect: "off",
									spellCheck: false,
									maxLength: 16,
									"aria-invalid": Boolean(errors.code),
									className: "font-mono"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									id: `${uid}-set`,
									label: "Set",
									hint: guessedHint(guessed, [
										"year",
										"brand",
										"product",
										"subset"
									]),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: `${uid}-set`,
										value: values.set,
										onChange: (event) => {
											update("set", event.target.value);
											setGuessed((current) => current.filter((item) => ![
												"year",
												"brand",
												"product",
												"subset"
											].includes(item)));
										},
										autoComplete: "off"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									id: `${uid}-number`,
									label: "Card number",
									hint: !values.number.trim() && numberOnBack ? "Number is on the back. Add a back photo or type it." : guessedHint(guessed, ["number"]),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
										id: `${uid}-number`,
										value: values.number,
										onChange: (event) => {
											update("number", event.target.value);
											if (event.target.value.trim()) setNumberOnBack(false);
											setGuessed((current) => current.filter((item) => item !== "number"));
										},
										autoComplete: "off",
										spellCheck: false
									})
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: `${uid}-parallel`,
								label: "Variant (e.g. Silver, Holo)",
								hint: guessedHint(guessed, ["parallel"]),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
									id: `${uid}-parallel`,
									value: parallel,
									onChange: (event) => {
										parallelRef.current = event.target.value;
										filledParallel.current = "";
										setParallel(event.target.value);
										setGuessed((current) => current.filter((item) => item !== "parallel"));
									},
									autoComplete: "off",
									placeholder: "Base"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("fieldset", {
								className: "flex flex-col gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("legend", {
										className: "text-sm font-medium text-fg",
										children: "Grade"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-2 gap-2",
										children: ["raw", "graded"].map((option) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											"aria-pressed": kind === option,
											onClick: () => setKind(option),
											className: cn("h-12 rounded-md text-base font-medium", kind === option ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card"),
											children: option === "raw" ? "Not graded" : "Graded"
										}, option))
									}),
									kind === "graded" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "grid grid-cols-5 gap-2",
											role: "group",
											"aria-label": "Grading company",
											children: GRADE_COMPANIES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-pressed": company === item,
												onClick: () => setCompany(item),
												className: cn("h-11 rounded-md text-sm font-medium", company === item ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card"),
												children: item
											}, item))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap gap-2",
											children: QUICK_GRADES.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												"aria-pressed": gradeValue === item,
												onClick: () => setGradeValue(item),
												className: cn("h-11 min-w-11 rounded-full px-3 font-mono text-sm", gradeValue === item ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card"),
												children: item
											}, item))
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
											id: `${uid}-grade`,
											label: "Grade",
											error: errors.grade,
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
												id: `${uid}-grade`,
												value: gradeValue,
												onChange: (event) => setGradeValue(event.target.value),
												inputMode: "decimal",
												placeholder: "10",
												"aria-invalid": Boolean(errors.grade),
												className: "font-mono"
											})
										})
									] }) : null
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
								id: `${uid}-cost`,
								label: "Cost",
								value: values.cost,
								error: errors.cost,
								onChange: (value) => update("cost", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MoneyField, {
								id: `${uid}-floor`,
								label: "Lowest you'll accept",
								value: values.floor,
								error: errors.floor,
								hint: floorAboveAsk ? "That's higher than your price." : "Optional. We'll warn you if you sell below this.",
								hintTone: floorAboveAsk ? "danger" : "muted",
								onChange: (value) => update("floor", value)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex min-h-12 items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: `${uid}-sold`,
									className: "text-sm font-medium text-fg",
									children: "Sold"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Switch, {
									id: `${uid}-sold`,
									checked: values.sold,
									onCheckedChange: (checked) => update("sold", checked),
									className: "relative inline-flex h-8 w-14 shrink-0 items-center rounded-full bg-border outline-none focus-visible:ring-2 focus-visible:ring-primary/70 data-[state=checked]:bg-primary",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SwitchThumb, { className: "block size-6 translate-x-1 rounded-full bg-fg transition-transform duration-150 data-[state=checked]:translate-x-7 data-[state=checked]:bg-primary-fg" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								id: `${uid}-notes`,
								label: "Notes",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Textarea, {
									id: `${uid}-notes`,
									value: values.notes,
									onChange: (event) => update("notes", event.target.value),
									placeholder: "Anything you want to remember"
								})
							})
						] }) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "shrink-0 border-t border-border bg-bg px-4 pt-3 pb-bar",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						type: "submit",
						className: "w-full",
						disabled: busy,
						children: saving ? "Saving..." : submitLabel
					})
				})
			]
		})
	});
}
function CompSalesList({ sales, onRemove, disabled = false }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	if (sales.length === 0) return null;
	const noun = sales.length === 1 ? "sale" : "sales";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
		type: "button",
		"aria-expanded": open,
		onClick: () => setOpen((value) => !value),
		className: "flex h-11 w-full items-center justify-between text-sm font-medium text-fg",
		children: [
			"Based on ",
			sales.length,
			" ",
			noun,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, {
				className: cn("size-4 text-muted", open && "rotate-180"),
				"aria-hidden": "true"
			})
		]
	}), open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: "flex flex-col",
		children: sales.map((sale, index) => {
			const price = formatUsd(sale.usd);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
				className: "flex items-start gap-2 border-t border-border",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1 py-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "font-mono text-sm tabular-nums text-fg",
						children: [price, sale.date ? ` · ${sale.date}` : ""]
					}), sale.title || sale.url ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 flex min-w-0 items-baseline gap-2 text-sm",
						children: [sale.title ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "min-w-0 truncate text-fg",
							children: sale.title
						}) : null, sale.url ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							href: sale.url,
							target: "_blank",
							rel: "noreferrer",
							className: "shrink-0 py-2 text-primary",
							children: "Source"
						}) : null]
					}) : null]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": `Remove ${price} sale`,
					disabled,
					onClick: () => onRemove(index),
					className: "flex size-11 shrink-0 items-center justify-center text-muted disabled:opacity-40",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
						className: "size-4",
						"aria-hidden": "true"
					})
				})]
			}, `${sale.url ?? "sale"}-${sale.usd}-${index}`);
		})
	}) : null] });
}
function composeSet(set, parallel) {
	const base = set.trim();
	const finish = parallel.trim();
	if (!finish || finish.toLowerCase() === "base") return base;
	if (base.toLowerCase().includes(finish.toLowerCase())) return base;
	return base ? `${base} · ${finish}` : finish;
}
function guessedHint(guessed, keys) {
	return keys.some((key) => guessed.includes(key)) ? "guessed" : void 0;
}
function withTimeout(promise, ms, message) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => reject(new Error(message)), ms);
		promise.then((value) => {
			clearTimeout(timer);
			resolve(value);
		}, (error) => {
			clearTimeout(timer);
			reject(error);
		});
	});
}
function Field({ id, label, error, hint, hintTone = "muted", aside, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
					htmlFor: id,
					className: "text-sm font-medium text-fg",
					children: label
				}), aside]
			}),
			children,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-danger",
				children: error
			}) : hint ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: hintTone === "danger" ? "text-sm text-danger" : "text-sm text-subtle",
				children: hint
			}) : null
		]
	});
}
function MoneyField({ id, label, value, error, hint, hintTone, aside, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
		id,
		label,
		error,
		hint,
		hintTone,
		aside,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle",
				children: "S$"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Input, {
				id,
				value,
				onChange: (event) => onChange(event.target.value),
				inputMode: "decimal",
				placeholder: "0.00",
				"aria-invalid": Boolean(error),
				className: "pl-10 font-mono tabular-nums"
			})]
		})
	});
}
function PhotoField({ uid, label, photo, existingPhotoId, existingPhotoUrl, preparing, error, showReplace, onPick, onClear }) {
	const showExisting = photo.kind === "keep" && Boolean(existingPhotoId || existingPhotoUrl);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-medium text-fg",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-center",
				children: photo.kind === "new" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "aspect-card overflow-hidden rounded-xl bg-surface shadow-card",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: photo.preview,
						alt: "",
						className: "h-full w-full object-contain"
					})
				}) : showExisting ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "aspect-card overflow-hidden rounded-xl bg-surface shadow-card",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExistingPhoto, {
						photoId: existingPhotoId,
						photoUrl: existingPhotoUrl
					})
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "aspect-card flex flex-col items-center justify-center gap-2 rounded-xl bg-surface text-subtle shadow-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RectangleVertical, {
						className: "size-8",
						"aria-hidden": "true"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm",
						children: "No photo"
					})]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: `${uid}-camera`,
						type: "file",
						accept: "image/*",
						capture: "environment",
						className: "sr-only",
						onChange: (event) => {
							const file = event.target.files?.[0];
							event.target.value = "";
							onPick(file);
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						id: `${uid}-library`,
						type: "file",
						accept: "image/*",
						className: "sr-only",
						onChange: (event) => {
							const file = event.target.files?.[0];
							event.target.value = "";
							onPick(file);
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						htmlFor: `${uid}-camera`,
						className: cn("flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-elevated text-sm font-medium text-fg shadow-card", preparing && "pointer-events-none opacity-40"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Camera"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						htmlFor: `${uid}-library`,
						className: cn("flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-elevated text-sm font-medium text-fg shadow-card", preparing && "pointer-events-none opacity-40"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
							className: "size-5",
							"aria-hidden": "true"
						}), "Library"]
					})
				]
			}),
			showReplace ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
				id: `${uid}-replace`,
				type: "file",
				accept: "image/*",
				className: "sr-only",
				disabled: preparing,
				onChange: (event) => {
					const file = event.target.files?.[0];
					event.target.value = "";
					onPick(file);
				}
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
				htmlFor: `${uid}-replace`,
				className: cn("flex h-11 cursor-pointer items-center justify-center text-sm font-medium text-primary", preparing && "pointer-events-none opacity-40"),
				children: "Replace photo"
			})] }) : null,
			photo.kind !== "clear" && (photo.kind === "new" || existingPhotoId || existingPhotoUrl) ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onClear,
				className: "h-11 text-sm font-medium text-danger",
				children: "Remove photo"
			}) : null,
			preparing ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-subtle",
				children: "Preparing photo..."
			}) : null,
			error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-danger",
				children: error
			}) : null
		]
	});
}
function ExistingPhoto({ photoId, photoUrl }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CardThumb, {
		photoId,
		photoUrl,
		className: "h-full w-full rounded-none shadow-none"
	});
}
//#endregion
export { CompSalesList as n, CardForm as t };

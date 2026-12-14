import { o as __toESM } from "../_runtime.mjs";
import { C as require_react, S as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { r as createServerFn } from "./ssr.mjs";
import { t as authMiddleware } from "./middleware-BRMWRsaD.mjs";
import { C as AppShell, I as nextCode, L as normalizeGrade, M as formatSgd, R as parseCsv, S as cn, b as Button, l as useCards, u as useLoadInventory, v as createSsrRpc, w as PageHeader, x as buttonVariants, z as parseMoney } from "./router-CGGLnscc.mjs";
import { n as photoDataUrl, t as compressCardPhoto } from "./image-A4tG4bhC.mjs";
import { n as readCardPhoto } from "./identify-B0QHnQNz.mjs";
import { i as textFile, r as downloadBlob, t as ExportSheet } from "./download-Bh4bhyfc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/import-DAmEXOqM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function blockedIpv4(host) {
	const parts = host.split(".").map((part) => Number(part));
	if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return false;
	const [a, b] = parts;
	if (a === 0 || a === 10 || a === 127) return true;
	if (a === 169 && b === 254) return true;
	if (a === 172 && b >= 16 && b <= 31) return true;
	if (a === 192 && b === 168) return true;
	if (a === 100 && b >= 64 && b <= 127) return true;
	return false;
}
function blockedAddress(address) {
	const host = address.toLowerCase().replace(/^\[|\]$/g, "");
	if (host === "::1" || host === "0:0:0:0:0:0:0:1") return true;
	if (host.includes(":")) {
		if (host.startsWith("fe80:") || host.startsWith("fc") || host.startsWith("fd")) return true;
		const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(host);
		if (mapped) return blockedIpv4(mapped[1] ?? "");
		return false;
	}
	return blockedIpv4(host);
}
function publicImageUrl(value) {
	let url;
	try {
		url = new URL(value.trim());
	} catch {
		throw new Error("That image link is not a valid address.");
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Image links must start with http:// or https://.");
	if (url.username || url.password) throw new Error("That image link is not allowed.");
	const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
	if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || /^\d+$/.test(host)) throw new Error("That image link is not allowed.");
	if (blockedAddress(host)) throw new Error("That image link is not allowed.");
	return url;
}
var fetchCardImage = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((input) => {
	const echo = String(input?.url ?? "").trim();
	const url = publicImageUrl(echo);
	const nonce = String(input?.nonce ?? "").trim();
	if (nonce.length < 8 || nonce.length > 80 || !/^[0-9a-f-]+$/i.test(nonce)) throw new Error("Couldn't download that image.");
	return {
		url: url.toString(),
		nonce,
		echo
	};
}).handler(createSsrRpc("49b50e4b9a04778640ae611308f418d6c4e5d870828b837a16a75175afbeffca"));
var BULK_COLUMNS = [
	"name",
	"set",
	"year",
	"number",
	"variant",
	"grade",
	"price",
	"front_image_url",
	"back_image_url"
];
var BULK_TEMPLATE = `${BULK_COLUMNS.join(",")}\n`;
var MAX_ROWS = 300;
function parseBulkCsv(text) {
	const table = parseCsv(text);
	if (table.length === 0) return { fatal: "That file is empty." };
	const header = table[0].map((value) => value.trim().toLowerCase());
	const indexOf = /* @__PURE__ */ new Map();
	header.forEach((name, index) => {
		if (name && !indexOf.has(name)) indexOf.set(name, index);
	});
	const missing = BULK_COLUMNS.filter((column) => !indexOf.has(column));
	if (missing.length > 0) return { fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Use ${BULK_COLUMNS.join(", ")}.` };
	if (table.slice(1).filter((line) => line.some((value) => value.trim() !== "")).length > MAX_ROWS) return { fatal: `That file has more than ${MAX_ROWS} cards. Split it and try again.` };
	const cell = (line, column) => (line[indexOf.get(column) ?? -1] ?? "").trim();
	const rows = [];
	const skipped = [];
	for (let index = 1; index < table.length; index += 1) {
		const line = table[index];
		const row = index + 1;
		if (line.every((value) => value.trim() === "")) continue;
		const name = cell(line, "name");
		if (!name) {
			skipped.push(`Row ${row}: name is empty.`);
			continue;
		}
		const priceText = cell(line, "price");
		const price = parseMoney(priceText);
		if (price === null) {
			skipped.push(`Row ${row}: price is not a number.`);
			continue;
		}
		const frontUrl = cell(line, "front_image_url");
		const backUrl = cell(line, "back_image_url");
		if (frontUrl && !isImportImageUrl(frontUrl)) {
			skipped.push(`Row ${row}: front photo link is not a valid http address.`);
			continue;
		}
		if (backUrl && !isImportImageUrl(backUrl)) {
			skipped.push(`Row ${row}: back photo link is not a valid http address.`);
			continue;
		}
		const gradeText = cell(line, "grade");
		rows.push({
			row,
			name: name.slice(0, 200),
			set: cell(line, "set").slice(0, 200),
			year: cell(line, "year").slice(0, 40),
			number: cell(line, "number").replace(/^#/, "").slice(0, 40),
			variant: cell(line, "variant").slice(0, 80),
			grade: gradeText.toLowerCase() === "not graded" ? "Raw" : normalizeGrade(gradeText),
			price,
			frontUrl,
			backUrl
		});
	}
	return {
		rows,
		skipped
	};
}
/** Year, set, and variant in the same shape the card form stores. */
function bulkSetLine(year, set, variant) {
	const head = [year.trim(), set.trim()].filter(Boolean).join(" ");
	const finish = variant.trim();
	if (!finish || finish.toLowerCase() === "base") return head;
	if (head.toLowerCase().includes(finish.toLowerCase())) return head;
	return head ? `${head} · ${finish}` : finish;
}
function fallbackPhotoName(fileName) {
	return (fileName.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || "Untitled card").slice(0, 200);
}
function isImportImageUrl(value) {
	let url;
	try {
		url = new URL(value.trim());
	} catch {
		return false;
	}
	if (url.protocol !== "http:" && url.protocol !== "https:") return false;
	if (url.username || url.password) return false;
	const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
	if (!host || host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return false;
	if (/^\d+$/.test(host)) return false;
	return true;
}
/**
* Download each row's own photos, then save only that snapshot.
* A failed download skips that row and never hands its photo to another card.
*/
async function importBulkRows(rows, download, saveRow, onRow) {
	const skipped = [];
	let added = 0;
	const total = rows.length;
	for (let index = 0; index < total; index += 1) {
		onRow?.(index, total);
		const source = rows[index];
		if (!source) continue;
		const line = source.row;
		const name = source.name;
		const set = bulkSetLine(source.year, source.set, source.variant);
		const number = source.number;
		const grade = source.grade;
		const price = source.price;
		const frontUrl = source.frontUrl;
		const backUrl = source.backUrl;
		let photo;
		let backPhoto;
		if (frontUrl) try {
			photo = await download(frontUrl);
		} catch {
			skipped.push(`Row ${line}: Couldn't download the front photo.`);
			continue;
		}
		if (backUrl) try {
			backPhoto = await download(backUrl);
		} catch {
			skipped.push(`Row ${line}: Couldn't download the back photo.`);
			continue;
		}
		const prepared = {
			line,
			name,
			set,
			number,
			grade,
			price,
			photo,
			backPhoto
		};
		try {
			await saveRow(prepared);
			added += 1;
		} catch (error) {
			const message = error instanceof Error ? error.message : "Could not save that card.";
			skipped.push(`Row ${line}: ${message}`);
		}
	}
	return {
		added,
		skipped
	};
}
var MAX_PHOTOS = 100;
function base64Image(image, type) {
	const binary = atob(image);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new Blob([bytes], { type: type || "image/jpeg" });
}
function previewLine(row) {
	const grade = row.grade === "Raw" ? "Not graded" : row.grade;
	const price = row.price > 0 ? formatSgd(row.price) : "Price blank";
	const photos = [row.frontUrl ? "Front photo" : "", row.backUrl ? "Back photo" : ""].filter(Boolean).join(", ");
	return [
		bulkSetLine(row.year, row.set, row.variant),
		row.number ? `#${row.number}` : "",
		grade,
		price,
		photos || "No photos"
	].filter(Boolean).join(" · ");
}
function SkipList({ lines }) {
	if (lines.length === 0) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
		className: "text-sm font-medium text-fg",
		children: "Skipped"
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
		className: "mt-2 flex flex-col gap-1",
		children: lines.map((line, index) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
			className: "text-sm text-danger",
			children: line
		}, `${index}-${line}`))
	})] });
}
function ImportScreen() {
	useLoadInventory();
	const status = useCards((state) => state.status);
	const loadError = useCards((state) => state.error);
	const save = useCards((state) => state.save);
	const photoRef = (0, import_react.useRef)(null);
	const csvRef = (0, import_react.useRef)(null);
	const running = (0, import_react.useRef)(false);
	const [photoProgress, setPhotoProgress] = (0, import_react.useState)(null);
	const [photoResult, setPhotoResult] = (0, import_react.useState)(null);
	const [csvProgress, setCsvProgress] = (0, import_react.useState)(null);
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [csvResult, setCsvResult] = (0, import_react.useState)(null);
	const [templateOpen, setTemplateOpen] = (0, import_react.useState)(false);
	const busy = photoProgress !== null || csvProgress !== null;
	async function onPhotos(list) {
		const files = list ? [...list] : [];
		if (photoRef.current) photoRef.current.value = "";
		if (files.length === 0 || running.current) return;
		if (files.length > MAX_PHOTOS) {
			setPhotoResult({
				added: 0,
				skipped: [`Choose ${MAX_PHOTOS} photos or fewer at a time.`]
			});
			return;
		}
		running.current = true;
		setPhotoResult(null);
		const skipped = [];
		let added = 0;
		try {
			for (let index = 0; index < files.length; index += 1) {
				const file = files[index];
				setPhotoProgress({
					current: index + 1,
					total: files.length
				});
				try {
					const blob = await compressCardPhoto(file);
					let name = fallbackPhotoName(file.name);
					try {
						const image = await photoDataUrl(file);
						const read = await readCardPhoto({ data: { image } });
						const player = read.ok ? read.card.player.trim() : "";
						if (player) name = player.slice(0, 200);
					} catch {}
					const code = nextCode(useCards.getState().cards.map((card) => card.code));
					await save({
						code,
						name,
						set: "",
						number: "",
						grade: "Raw",
						cost: 0,
						ask: 0,
						floor: 0,
						notes: "",
						sold: false,
						photo: blob
					});
					added += 1;
				} catch (error) {
					const message = error instanceof Error ? error.message : "Could not use that photo.";
					skipped.push(`${file.name}: ${message}`);
				}
			}
		} finally {
			running.current = false;
			setPhotoProgress(null);
			setPhotoResult({
				added,
				skipped
			});
		}
	}
	function onTemplate() {
		const file = textFile("showmycard-import-template.csv", BULK_TEMPLATE);
		if (downloadBlob(file.filename, file.blob) === "blocked") setTemplateOpen(true);
	}
	async function onCsvFile(file) {
		if (!file || running.current) return;
		setCsvResult(null);
		try {
			const text = await file.text();
			setPreview(parseBulkCsv(text));
		} catch (error) {
			setPreview({ fatal: error instanceof Error ? error.message : "Could not read that file." });
		}
	}
	async function imageBlob(url) {
		const nonce = crypto.randomUUID();
		const requested = url;
		const result = await fetchCardImage({ data: {
			url: requested,
			nonce
		} });
		if (result.nonce !== nonce || result.url !== requested) throw new Error("Couldn't download that image.");
		const blob = await compressCardPhoto(base64Image(result.image, result.type));
		return blob.slice(0, blob.size, blob.type || "image/jpeg");
	}
	async function onImportCsv(rows, alreadySkipped) {
		if (running.current || rows.length === 0) return;
		running.current = true;
		setCsvResult(null);
		const skipped = [...alreadySkipped];
		let added = 0;
		try {
			const outcome = await importBulkRows(rows, (url) => imageBlob(url), async (item) => {
				const code = nextCode(useCards.getState().cards.map((card) => card.code));
				await save({
					code,
					name: item.name,
					set: item.set,
					number: item.number,
					grade: item.grade,
					cost: 0,
					ask: item.price,
					floor: 0,
					notes: "",
					sold: false,
					photo: item.photo,
					backPhoto: item.backPhoto
				});
			}, (index, total) => setCsvProgress({
				current: index + 1,
				total
			}));
			added = outcome.added;
			skipped.push(...outcome.skipped);
		} finally {
			running.current = false;
			setCsvProgress(null);
			setPreview(null);
			setCsvResult({
				added,
				skipped
			});
		}
	}
	const ready = status === "ready";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Import cards",
			back: true
		}),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-col gap-8 px-4 py-5",
			children: [
				status === "loading" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted",
					children: "Opening inventory..."
				}) : null,
				status === "error" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-danger",
					children: loadError ?? "Could not open inventory."
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: "Upload photos"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Pick many photos. Each one becomes a card. The name is read from the photo, and the price stays blank."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: photoRef,
							id: "import-photos",
							type: "file",
							accept: "image/*",
							multiple: true,
							className: "sr-only",
							disabled: !ready || busy,
							onChange: (event) => void onPhotos(event.target.files)
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "import-photos",
							className: cn(buttonVariants({ variant: "secondary" }), "w-full", (!ready || busy) && "pointer-events-none opacity-40"),
							children: "Choose photos"
						}),
						photoProgress ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							role: "status",
							"aria-live": "polite",
							className: "text-sm font-medium text-fg",
							children: [
								"Uploading ",
								photoProgress.current,
								" of ",
								photoProgress.total
							]
						}) : null,
						photoResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								role: "status",
								className: "text-sm text-fg",
								children: [
									"Added ",
									photoResult.added,
									" ",
									photoResult.added === 1 ? "card" : "cards",
									"."
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipList, { lines: photoResult.skipped })]
						}) : null
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold",
							children: "CSV file"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted",
							children: "Columns: name, set, year, number, variant, grade, price, front_image_url, back_image_url. You'll see the rows before anything is saved."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							type: "button",
							variant: "secondary",
							disabled: !ready || busy,
							onClick: onTemplate,
							children: "Download template"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							ref: csvRef,
							id: "import-csv",
							type: "file",
							accept: ".csv,text/csv",
							className: "sr-only",
							disabled: !ready || busy,
							onChange: (event) => {
								const file = event.target.files?.[0];
								event.target.value = "";
								onCsvFile(file);
							}
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							htmlFor: "import-csv",
							className: cn(buttonVariants({ variant: "secondary" }), "w-full", (!ready || busy) && "pointer-events-none opacity-40"),
							children: "Choose CSV file"
						}),
						preview && "fatal" in preview ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							role: "alert",
							className: "text-sm text-danger",
							children: preview.fatal
						}) : null,
						preview && "rows" in preview ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3",
							children: [
								preview.rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted",
									children: "No cards to import."
								}) : null,
								preview.rows.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "divide-y divide-border rounded-lg bg-surface px-3 shadow-card",
									children: preview.rows.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "py-3",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "font-medium text-fg",
											children: row.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1 text-sm text-muted",
											children: previewLine(row)
										})]
									}, row.row))
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipList, { lines: preview.skipped }),
								csvProgress ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									role: "status",
									"aria-live": "polite",
									className: "text-sm font-medium text-fg",
									children: [
										"Importing ",
										csvProgress.current,
										" of ",
										csvProgress.total
									]
								}) : null,
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									type: "button",
									disabled: !ready || busy || preview.rows.length === 0,
									onClick: () => void onImportCsv(preview.rows, preview.skipped),
									children: [
										"Import ",
										preview.rows.length,
										" ",
										preview.rows.length === 1 ? "card" : "cards"
									]
								})
							]
						}) : null,
						csvResult ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								role: "status",
								className: "text-sm text-fg",
								children: [
									"Added ",
									csvResult.added,
									" ",
									csvResult.added === 1 ? "card" : "cards",
									"."
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SkipList, { lines: csvResult.skipped })]
						}) : null
					]
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExportSheet, {
			open: templateOpen,
			title: "CSV template",
			description: "Download was blocked in this view. Copy the template and save it as a .csv file.",
			text: BULK_TEMPLATE,
			copyLabel: "Copy template",
			textLabel: "CSV template",
			onOpenChange: setTemplateOpen
		})]
	});
}
var SplitComponent = ImportScreen;
//#endregion
export { SplitComponent as component };

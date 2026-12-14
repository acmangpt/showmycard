import { o as __toESM } from "../_runtime.mjs";
import { b as normalizeCompSales } from "./comps-DUcxsJnt.mjs";
import { t as __exportAll } from "./reader-image-DoORb-Zi.mjs";
import { C as require_react, S as require_jsx_runtime, y as Slot } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { C as useRouter, _ as lazyRouteComponent, b as Link, d as Scripts, f as HeadContent, g as Outlet, h as createRouter, p as useRouterState, v as createFileRoute, x as Navigate, y as createRootRoute } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as stripSearchParams } from "../_libs/@tanstack/router-core+[...].mjs";
import { a as getServerFnById, i as TSS_SERVER_FUNCTION, r as createServerFn } from "./ssr.mjs";
import { L as string, N as number, P as object, R as union, j as literal } from "../_libs/@better-auth/core+[...].mjs";
import { f as readSignedOut, m as subscribeSignedOut } from "./signed-out-DJMaxBJ7.mjs";
import { t as authClient } from "./client-B_iDXhKC.mjs";
import { r as getSql } from "./db-BUeWm-IZ.mjs";
import { i as auth, n as requireUserId, t as UnauthorizedError } from "./verify.server-Bi76Acvu.mjs";
import { t as authMiddleware } from "./middleware-BRMWRsaD.mjs";
import { n as isAccountPhotoUrl, t as accountPhotoUrl } from "./photo-url-CFAaifhO.mjs";
import { C as ChevronLeft, r as TriangleAlert } from "../_libs/lucide-react.mjs";
import { n as clsx, t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as twMerge } from "../_libs/tailwind-merge.mjs";
import { t as Toaster } from "../_libs/sonner.mjs";
import { t as create } from "../_libs/zustand.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/router-CGGLnscc.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CSV_COLUMNS = [
	"code",
	"name",
	"set",
	"number",
	"grade",
	"cost",
	"ask",
	"floor",
	"notes"
];
var GRADE_COMPANIES = [
	"PSA",
	"BGS",
	"SGC",
	"CGC",
	"TAG"
];
var moneyFormat = new Intl.NumberFormat("en-SG", {
	minimumFractionDigits: 2,
	maximumFractionDigits: 2
});
function formatSgd(value) {
	return `${value < 0 ? "-" : ""}S$${moneyFormat.format(Math.abs(value))}`;
}
/** A blank floor is stored as 0. Zero is not a real lowest price. */
function hasFloor(value) {
	return Number.isFinite(value) && value > 0;
}
function formatFloor(value) {
	return hasFloor(value) ? formatSgd(value) : "—";
}
function parseMoney(raw) {
	let text = raw.trim();
	if (!text) return 0;
	text = text.replace(/^sgd/i, "").replace(/^s\$/i, "").trim();
	text = text.replace(/[$,\s]/g, "");
	if (!/^\d+(\.\d+)?$/.test(text)) return null;
	const value = Number(text);
	if (!Number.isFinite(value) || value < 0 || value > 1e9) return null;
	return Math.round(value * 100) / 100;
}
function moneyToField(value) {
	if (!value) return "";
	const rounded = Math.round(value * 100) / 100;
	return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}
function sumMoney(values) {
	return values.reduce((total, value) => total + Math.round(value * 100), 0) / 100;
}
function cardGoneLabel(card) {
	if (!card.sold) return null;
	return card.disposition === "traded" ? "Traded" : "Sold";
}
/** Split `total` across asks. The shares sum to `total` exactly, in cents. */
function allocateSale(asks, total) {
	const totalCents = Math.round(total * 100);
	const askCents = asks.map((ask) => Math.max(0, Math.round(ask * 100)));
	if (askCents.length === 0) return [];
	const askSum = askCents.reduce((sum, value) => sum + value, 0);
	if (askSum === 0) {
		const base = Math.floor(totalCents / askCents.length);
		let extra = totalCents - base * askCents.length;
		return askCents.map(() => {
			const cents = base + (extra > 0 ? 1 : 0);
			if (extra > 0) extra -= 1;
			return cents / 100;
		});
	}
	const raw = askCents.map((ask) => totalCents * ask / askSum);
	const floors = raw.map((value) => Math.floor(value));
	let leftover = totalCents - floors.reduce((sum, value) => sum + value, 0);
	const ranked = raw.map((value, index) => ({
		index,
		fraction: value - Math.floor(value)
	})).sort((a, b) => b.fraction - a.fraction || a.index - b.index);
	const cents = [...floors];
	for (const item of ranked) {
		if (leftover <= 0) break;
		cents[item.index] += 1;
		leftover -= 1;
	}
	return cents.map((value) => value / 100);
}
function isRawGrade(grade) {
	const text = grade.trim().toLowerCase();
	return text === "" || text === "raw";
}
function normalizeGrade(grade) {
	const text = grade.trim();
	if (isRawGrade(text)) return "Raw";
	const match = /^(PSA|BGS|SGC|CGC|TAG)\b\s*(.*)$/i.exec(text);
	if (!match) return text;
	const company = match[1].toUpperCase();
	const value = match[2].trim();
	return value ? `${company} ${value}` : company;
}
function splitGrade(grade) {
	const normalized = normalizeGrade(grade);
	if (isRawGrade(normalized)) return {
		kind: "raw",
		company: "PSA",
		value: ""
	};
	const match = /^(PSA|BGS|SGC|CGC|TAG)\b\s*(.*)$/i.exec(normalized);
	if (match) return {
		kind: "graded",
		company: match[1].toUpperCase(),
		value: match[2].trim()
	};
	return {
		kind: "graded",
		company: "PSA",
		value: normalized
	};
}
function joinGrade(kind, company, value) {
	if (kind === "raw") return "Raw";
	const trimmed = value.trim();
	return trimmed ? `${company} ${trimmed}` : company;
}
/** eBay completed listings for this card. Skips empty parts. No API. */
function ebaySoldUrl(input) {
	const segments = input.set.split("·").map((part) => part.trim()).filter(Boolean);
	const head = segments[0] ?? "";
	const yearMatch = /^(\d{4}(?:-\d{2})?)\s+(.+)$/.exec(head);
	const year = yearMatch?.[1] ?? "";
	const product = (yearMatch?.[2] ?? head).trim();
	const named = input.parallel?.trim() ?? "";
	const stored = input.parallelInSet && segments.length > 1 ? segments[segments.length - 1] ?? "" : "";
	const parallel = named || stored;
	const number = input.number.trim().replace(/^#/, "");
	const grade = input.grade?.trim() ?? "";
	const parts = [
		year,
		product,
		input.player.trim(),
		number ? `#${number}` : "",
		parallel && parallel.toLowerCase() !== "base" ? parallel : "",
		grade && !isRawGrade(grade) ? grade : ""
	].filter((part) => part.trim());
	return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(parts.join(" "))}&LH_Sold=1&LH_Complete=1`;
}
function nextCode(codes) {
	let max = 0;
	for (const code of codes) {
		const match = /^a(\d+)$/i.exec(code.trim());
		if (!match) continue;
		const value = Number(match[1]);
		if (Number.isSafeInteger(value) && value > max) max = value;
	}
	return `A${max + 1}`;
}
function codeOwner(cards, code, ignoreId) {
	const key = code.trim().toLowerCase();
	if (!key) return void 0;
	return cards.find((card) => card.id !== ignoreId && card.code.trim().toLowerCase() === key);
}
function filterCards(cards, query, filter) {
	const needle = query.trim().toLowerCase();
	return cards.filter((card) => {
		if (needle) {
			if (!`${card.code} ${card.name}`.toLowerCase().includes(needle)) return false;
		}
		if (filter === "raw") return isRawGrade(card.grade);
		if (filter === "graded") return !isRawGrade(card.grade);
		if (filter === "sold") return card.sold;
		if (filter === "unsold") return !card.sold;
		return true;
	});
}
function sortCards(cards, key, dir) {
	const sign = dir === "asc" ? 1 : -1;
	return [...cards].sort((a, b) => {
		let compare = 0;
		if (key === "name") compare = a.name.localeCompare(b.name, void 0, { sensitivity: "base" });
		else if (key === "price") compare = a.ask - b.ask;
		else compare = compareCode(a.code, b.code);
		if (compare === 0 && key !== "code") compare = compareCode(a.code, b.code);
		return compare * sign;
	});
}
function compareCode(a, b) {
	return a.localeCompare(b, void 0, {
		numeric: true,
		sensitivity: "base"
	});
}
function parseCsv(text) {
	const source = text.replace(/^\uFEFF/, "");
	const rows = [];
	let row = [];
	let cell = "";
	let quoted = false;
	let index = 0;
	const endRow = () => {
		row.push(cell);
		if (row.some((value) => value.trim() !== "")) rows.push(row);
		row = [];
		cell = "";
	};
	while (index < source.length) {
		const char = source[index];
		if (quoted) {
			if (char === "\"") {
				if (source[index + 1] === "\"") {
					cell += "\"";
					index += 2;
					continue;
				}
				quoted = false;
				index += 1;
				continue;
			}
			cell += char;
			index += 1;
			continue;
		}
		if (char === "\"") {
			quoted = true;
			index += 1;
			continue;
		}
		if (char === ",") {
			row.push(cell);
			cell = "";
			index += 1;
			continue;
		}
		if (char === "\r") {
			if (source[index + 1] === "\n") index += 2;
			else index += 1;
			endRow();
			continue;
		}
		if (char === "\n") {
			index += 1;
			endRow();
			continue;
		}
		cell += char;
		index += 1;
	}
	if (cell.length > 0 || row.length > 0) endRow();
	return rows;
}
function parseImport(text) {
	const table = parseCsv(text);
	if (table.length === 0) return { fatal: "That file is empty." };
	const header = table[0].map((value) => value.trim().toLowerCase());
	const indexOf = /* @__PURE__ */ new Map();
	header.forEach((name, index) => {
		if (name && !indexOf.has(name)) indexOf.set(name, index);
	});
	const missing = CSV_COLUMNS.filter((column) => !indexOf.has(column));
	if (missing.length > 0) return { fatal: `Missing column${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Use code, name, set, number, grade, cost, ask, floor, notes.` };
	const rows = [];
	const errors = [];
	const hasComp = indexOf.has("comp_price");
	const cell = (line, column) => (line[indexOf.get(column) ?? -1] ?? "").trim();
	const compCell = (line) => (line[indexOf.get("comp_price") ?? -1] ?? "").trim();
	for (let index = 1; index < table.length; index += 1) {
		const line = table[index];
		const rowNumber = index + 1;
		if (line.every((value) => value.trim() === "")) continue;
		const name = cell(line, "name");
		const cost = parseMoney(cell(line, "cost"));
		const ask = parseMoney(cell(line, "ask"));
		const floor = parseMoney(cell(line, "floor"));
		if (!name) {
			errors.push(`Row ${rowNumber}: name is empty.`);
			continue;
		}
		if (cost === null) {
			errors.push(`Row ${rowNumber}: cost is not a number.`);
			continue;
		}
		if (ask === null) {
			errors.push(`Row ${rowNumber}: ask is not a number.`);
			continue;
		}
		if (floor === null) {
			errors.push(`Row ${rowNumber}: floor is not a number.`);
			continue;
		}
		let comp = null;
		if (hasComp) {
			const rawComp = compCell(line);
			if (rawComp) {
				const parsed = parseMoney(rawComp);
				if (parsed === null) {
					errors.push(`Row ${rowNumber}: comp_price is not a number.`);
					continue;
				}
				comp = parsed > 0 ? parsed : null;
			}
		}
		rows.push({
			code: cell(line, "code"),
			name,
			set: cell(line, "set"),
			number: cell(line, "number"),
			grade: normalizeGrade(cell(line, "grade")),
			cost,
			ask,
			comp: hasComp ? comp : void 0,
			floor,
			notes: cell(line, "notes")
		});
	}
	return {
		rows,
		errors
	};
}
function signature(card) {
	return [
		card.code,
		card.name,
		card.set,
		card.number,
		card.grade,
		card.cost,
		card.ask,
		card.comp ?? "",
		card.floor,
		card.notes
	].join("");
}
function applyImport(existing, rows, now, createId = () => crypto.randomUUID()) {
	const byId = new Map(existing.map((card) => [card.id, card]));
	const byCode = new Map(existing.map((card) => [card.code.trim().toLowerCase(), card.id]));
	const used = new Set(byCode.keys());
	const remember = (card) => {
		byId.set(card.id, card);
		byCode.set(card.code.trim().toLowerCase(), card.id);
		used.add(card.code.trim().toLowerCase());
	};
	for (const row of rows) {
		const wanted = row.code.trim();
		const existingId = wanted ? byCode.get(wanted.toLowerCase()) : void 0;
		if (existingId) {
			const current = byId.get(existingId);
			if (!current) continue;
			const next = {
				...current,
				name: row.name.trim(),
				set: row.set.trim(),
				number: row.number.trim(),
				grade: normalizeGrade(row.grade),
				cost: row.cost,
				ask: row.ask,
				comp: row.comp === void 0 ? current.comp ?? null : row.comp,
				floor: row.floor,
				notes: row.notes.trim()
			};
			if (signature(next) !== signature(current)) remember({
				...next,
				updatedAt: now
			});
			continue;
		}
		const code = wanted || nextCode(used);
		remember({
			id: createId(),
			code,
			name: row.name.trim(),
			set: row.set.trim(),
			number: row.number.trim(),
			grade: normalizeGrade(row.grade),
			cost: row.cost,
			ask: row.ask,
			comp: row.comp ?? null,
			floor: row.floor,
			notes: row.notes.trim(),
			sold: false,
			photoId: null,
			createdAt: now,
			updatedAt: now
		});
	}
	const original = new Map(existing.map((card) => [card.id, signature(card)]));
	const cards = [...byId.values()];
	let added = 0;
	let updated = 0;
	for (const card of cards) {
		const previous = original.get(card.id);
		if (previous === void 0) added += 1;
		else if (previous !== signature(card)) updated += 1;
	}
	return {
		cards,
		added,
		updated
	};
}
function csvCell(value) {
	if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, "\"\"")}"`;
	return value;
}
function moneyCell(value) {
	return (Math.round(value * 100) / 100).toFixed(2);
}
function toCsv(cards) {
	const sorted = sortCards(cards, "code", "asc");
	const lines = [[
		"code",
		"name",
		"set",
		"number",
		"grade",
		"cost",
		"ask",
		"comp_price",
		"floor",
		"notes"
	].join(",")];
	for (const card of sorted) lines.push([
		card.code,
		card.name,
		card.set,
		card.number,
		card.grade,
		moneyCell(card.cost),
		moneyCell(card.ask),
		card.comp ? moneyCell(card.comp) : "",
		moneyCell(card.floor),
		card.notes
	].map(csvCell).join(","));
	return `\uFEFF${lines.join("\r\n")}\r\n`;
}
function AppShell({ header, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "shell h-dvh bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "shell-frame relative mx-auto flex h-dvh w-full max-w-3xl flex-col",
			children: [header, /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "shell-scroll flex min-h-0 flex-1 flex-col overflow-y-auto",
				children
			})]
		})
	});
}
function PageHeader({ title, actions, children, back }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
		className: "shrink-0 border-b border-border bg-bg pt-header",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center justify-between gap-2 px-4 pt-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0",
				children: [back ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Link, {
					to: "/",
					className: "flex h-8 items-center gap-0.5 text-sm font-medium text-primary",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, {
						className: "size-5",
						"aria-hidden": "true"
					}), "Cards"]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold text-primary",
					children: "ShowMyCard"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "truncate text-lg font-semibold tracking-tight text-fg",
					children: title
				})]
			}), actions ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex shrink-0 items-center gap-1",
				children: actions
			}) : null]
		}), children ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-3 flex flex-col gap-3 px-4 pb-3",
			children
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3" })]
	});
}
function cn(...inputs) {
	return twMerge(clsx(inputs));
}
var buttonVariants = cva("inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium outline-none transition-[background-color,opacity] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-primary/70 disabled:pointer-events-none disabled:opacity-40", {
	variants: {
		variant: {
			primary: "bg-primary text-primary-fg hover:bg-primary/90",
			secondary: "bg-elevated text-fg shadow-card hover:bg-fg/5",
			ghost: "bg-transparent text-fg hover:bg-fg/5",
			danger: "bg-danger text-danger-fg hover:bg-danger/90",
			dangerGhost: "bg-transparent text-danger hover:bg-danger/10"
		},
		size: {
			md: "h-12 px-4 text-base",
			sm: "h-11 px-3 text-sm",
			icon: "size-11"
		}
	},
	defaultVariants: {
		variant: "primary",
		size: "md"
	}
});
function Button({ className, variant, size, asChild = false, type, ref, ...props }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(asChild ? Slot : "button", {
		ref,
		className: cn(buttonVariants({
			variant,
			size
		}), className),
		type: asChild ? void 0 : type ?? "button",
		...props
	});
}
function NotFound() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AppShell, {
		header: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, { title: "Not found" }),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-1 flex-col items-center justify-center px-8 text-center",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-lg font-semibold",
				children: "That page is not in ShowMyCard."
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Link, {
				to: "/",
				className: cn(buttonVariants(), "mt-6"),
				children: "Back to inventory"
			})]
		})
	});
}
var FALLBACK_MESSAGE = "An unexpected error occurred. Try reloading the page.";
function errorMessage(error) {
	if (error instanceof Error && error.message) return error.message;
	if (typeof error === "string" && error) return error;
	return FALLBACK_MESSAGE;
}
function AppErrorComponent({ error }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("main", {
		className: "flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-50",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-red-500",
				"aria-hidden": "true",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, {
					className: "size-10",
					strokeWidth: 2
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-lg font-semibold",
				children: "Something went wrong"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "max-w-md text-sm break-words text-zinc-500 dark:text-zinc-400",
				children: errorMessage(error)
			})
		]
	});
}
/**
* Path-based preview hosts serve the dev server under `/{port_id}/` and strip
* that prefix before forwarding, so SSR sees `/` while the browser URL keeps the
* prefix. TanStack Start resets `basepath` on hydration, so a `rewrite` keeps
* client routing and generated links aligned with the public URL.
*/
var PATH_BASED_PREVIEW_HOSTS = /* @__PURE__ */ new Set([
	"preview.grok.genai.mil",
	"preview.grok.mil",
	"preview.grokgsac.com"
]);
var PORT_ID_PREFIX = /^\/hds-[a-z0-9]+-\d+-[a-z0-9]+(?=\/|$)/i;
function previewPathPrefix(hostname, pathname) {
	if (!PATH_BASED_PREVIEW_HOSTS.has(hostname.toLowerCase())) return void 0;
	return PORT_ID_PREFIX.exec(pathname)?.[0];
}
function prefixRewrite(prefix) {
	return {
		input: ({ url }) => {
			if (url.pathname === prefix) url.pathname = "/";
			else if (url.pathname.startsWith(`${prefix}/`)) url.pathname = url.pathname.slice(prefix.length);
			return url;
		},
		output: ({ url }) => {
			url.pathname = `${prefix}${url.pathname}`;
			return url;
		}
	};
}
function previewPathRewrite() {
	if (typeof window === "undefined") return void 0;
	const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
	return prefix ? prefixRewrite(prefix) : void 0;
}
var DB_VERSION = 3;
var boundName = "";
var databasePromise = null;
function inventoryDbName(userId) {
	return `showmycard-u-${userId}`;
}
function bindInventoryDb(userId) {
	const name = inventoryDbName(userId);
	if (name === boundName) return;
	boundName = name;
	databasePromise?.then((database) => database.close()).catch(() => void 0);
	databasePromise = null;
}
async function deleteInventoryDb(userId) {
	if (typeof indexedDB === "undefined") return;
	const name = inventoryDbName(userId);
	if (boundName === name) {
		const open = databasePromise;
		databasePromise = null;
		boundName = "";
		if (open) try {
			(await open).close();
		} catch {}
	}
	await deleteDatabase(name);
}
function deleteDatabase(name) {
	return new Promise((resolve) => {
		const request = indexedDB.deleteDatabase(name);
		request.onsuccess = () => resolve();
		request.onerror = () => resolve();
		request.onblocked = () => {
			window.setTimeout(() => {
				const retry = indexedDB.deleteDatabase(name);
				retry.onsuccess = () => resolve();
				retry.onerror = () => resolve();
				retry.onblocked = () => resolve();
			}, 40);
		};
	});
}
function requestToPromise(request) {
	return new Promise((resolve, reject) => {
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error ?? /* @__PURE__ */ new Error("Storage request failed"));
	});
}
function transactionDone(transaction) {
	return new Promise((resolve, reject) => {
		transaction.oncomplete = () => resolve();
		transaction.onerror = () => reject(transaction.error ?? /* @__PURE__ */ new Error("Could not save on this device."));
		transaction.onabort = () => reject(transaction.error ?? /* @__PURE__ */ new Error("Save was interrupted."));
	});
}
function openDb() {
	if (typeof indexedDB === "undefined") return Promise.reject(/* @__PURE__ */ new Error("This browser cannot store inventory on the device."));
	if (!boundName) return Promise.reject(/* @__PURE__ */ new Error("Sign in to save cards on this phone."));
	if (!databasePromise) {
		const name = boundName;
		databasePromise = new Promise((resolve, reject) => {
			const request = indexedDB.open(name, DB_VERSION);
			request.onupgradeneeded = () => {
				const database = request.result;
				if (!database.objectStoreNames.contains("cards")) database.createObjectStore("cards", { keyPath: "id" });
				if (!database.objectStoreNames.contains("photos")) database.createObjectStore("photos");
				if (!database.objectStoreNames.contains("sales")) database.createObjectStore("sales", { keyPath: "id" });
				if (!database.objectStoreNames.contains("trades")) database.createObjectStore("trades", { keyPath: "id" });
				if (!database.objectStoreNames.contains("outbox")) database.createObjectStore("outbox", { keyPath: "id" });
			};
			request.onsuccess = () => {
				const database = request.result;
				database.onversionchange = () => {
					database.close();
					databasePromise = null;
				};
				resolve(database);
			};
			request.onerror = () => {
				databasePromise = null;
				reject(request.error ?? /* @__PURE__ */ new Error("Could not open inventory storage."));
			};
			request.onblocked = () => {
				databasePromise = null;
				reject(/* @__PURE__ */ new Error("Inventory storage is busy in another tab. Close it and try again."));
			};
		});
	}
	return databasePromise;
}
async function readAllCards() {
	const cards = await requestToPromise((await openDb()).transaction("cards", "readonly").objectStore("cards").getAll());
	return Array.isArray(cards) ? cards : [];
}
async function putPhotoBlob(id, blob) {
	const transaction = (await openDb()).transaction("photos", "readwrite");
	transaction.objectStore("photos").put(blob, id);
	await transactionDone(transaction);
}
async function readPhoto(photoId) {
	const result = await requestToPromise((await openDb()).transaction("photos", "readonly").objectStore("photos").get(photoId));
	return result instanceof Blob ? result : null;
}
async function writeCardAndPhoto(record, photo, deletePhotoId, back) {
	const transaction = (await openDb()).transaction(["cards", "photos"], "readwrite");
	const photos = transaction.objectStore("photos");
	if (photo) photos.put(photo.blob, photo.id);
	if (deletePhotoId) photos.delete(deletePhotoId);
	if (back?.photo) photos.put(back.photo.blob, back.photo.id);
	if (back?.deleteId) photos.delete(back.deleteId);
	transaction.objectStore("cards").put(record);
	await transactionDone(transaction);
}
async function deleteCardRecord(card) {
	const transaction = (await openDb()).transaction(["cards", "photos"], "readwrite");
	transaction.objectStore("cards").delete(card.id);
	if (card.photoId) transaction.objectStore("photos").delete(card.photoId);
	if (card.backPhotoId) transaction.objectStore("photos").delete(card.backPhotoId);
	await transactionDone(transaction);
}
async function writeCards(cards) {
	if (cards.length === 0) return;
	const transaction = (await openDb()).transaction("cards", "readwrite");
	const store = transaction.objectStore("cards");
	for (const card of cards) store.put(card);
	await transactionDone(transaction);
}
/** Replace this phone's copy with the account's cards, sales, and trades. */
async function replaceInventory(snapshot) {
	const transaction = (await openDb()).transaction([
		"cards",
		"sales",
		"trades"
	], "readwrite");
	const cards = transaction.objectStore("cards");
	const sales = transaction.objectStore("sales");
	const trades = transaction.objectStore("trades");
	cards.clear();
	sales.clear();
	trades.clear();
	for (const card of snapshot.cards) cards.put(card);
	for (const sale of snapshot.sales) sales.put(sale);
	for (const trade of snapshot.trades) trades.put(trade);
	await transactionDone(transaction);
}
async function readAllSales() {
	const sales = await requestToPromise((await openDb()).transaction("sales", "readonly").objectStore("sales").getAll());
	return Array.isArray(sales) ? sales : [];
}
async function readAllTrades() {
	const trades = await requestToPromise((await openDb()).transaction("trades", "readonly").objectStore("trades").getAll());
	return Array.isArray(trades) ? trades : [];
}
async function writeSale(sale, cards) {
	const transaction = (await openDb()).transaction(["cards", "sales"], "readwrite");
	const cardStore = transaction.objectStore("cards");
	for (const card of cards) cardStore.put(card);
	transaction.objectStore("sales").put(sale);
	await transactionDone(transaction);
}
async function deleteSales(ids) {
	if (ids.length === 0) return;
	const transaction = (await openDb()).transaction("sales", "readwrite");
	const store = transaction.objectStore("sales");
	for (const id of ids) store.delete(id);
	await transactionDone(transaction);
}
async function undoSale(sale) {
	const transaction = (await openDb()).transaction(["cards", "sales"], "readwrite");
	const cardStore = transaction.objectStore("cards");
	for (const line of sale.lines) cardStore.put(line.before);
	transaction.objectStore("sales").delete(sale.id);
	await transactionDone(transaction);
}
async function writeTrade(trade, cards) {
	const transaction = (await openDb()).transaction(["cards", "trades"], "readwrite");
	const cardStore = transaction.objectStore("cards");
	for (const card of cards) cardStore.put(card);
	transaction.objectStore("trades").put(trade);
	await transactionDone(transaction);
}
function asStorageError(error) {
	if (error instanceof DOMException && error.name === "QuotaExceededError") return /* @__PURE__ */ new Error("This device is out of room for more photos.");
	if (error instanceof Error && error.message) return error;
	return /* @__PURE__ */ new Error("Could not save on this device.");
}
var createSsrRpc = (functionId) => {
	const url = "/_serverFn/" + functionId;
	const serverFnMeta = { id: functionId };
	const fn = async (...args) => {
		return (await getServerFnById(functionId, { origin: "server" }))(...args);
	};
	return Object.assign(fn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var PAYMENTS = /* @__PURE__ */ new Set([
	"cash",
	"paynow",
	"card",
	"other"
]);
var MAX_PHOTO = 18e5;
function num(value, fallback = 0) {
	const n = typeof value === "number" ? value : Number(value);
	return Number.isFinite(n) ? n : fallback;
}
function asComp(value) {
	if (value == null || value === "") return null;
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n) || n <= 0) return null;
	return Math.round(n * 100) / 100;
}
function asPhotoUrl(value, photoId) {
	if (typeof value === "string" && isAccountPhotoUrl(value)) return value.slice(0, 500);
	return photoId ? accountPhotoUrl(photoId) : null;
}
function asCard(value) {
	if (!value || typeof value !== "object") throw new Error("That card is incomplete.");
	const c = value;
	if (typeof c.id !== "string" || !c.id || typeof c.code !== "string" || typeof c.name !== "string") throw new Error("That card is incomplete.");
	const payment = c.payment ?? null;
	if (payment !== null && !PAYMENTS.has(payment)) throw new Error("That payment type is not supported.");
	const disposition = c.disposition === "sold" || c.disposition === "traded" ? c.disposition : null;
	const photoId = typeof c.photoId === "string" ? c.photoId.slice(0, 80) : null;
	const backPhotoId = typeof c.backPhotoId === "string" ? c.backPhotoId.slice(0, 80) : null;
	return {
		id: c.id.slice(0, 80),
		code: c.code.slice(0, 40),
		name: c.name.slice(0, 200),
		set: String(c.set ?? "").slice(0, 200),
		number: String(c.number ?? "").slice(0, 40),
		grade: String(c.grade ?? "").slice(0, 40),
		cost: num(c.cost),
		ask: num(c.ask),
		comp: asComp(c.comp),
		compSales: normalizeCompSales(c.compSales),
		floor: num(c.floor),
		notes: String(c.notes ?? "").slice(0, 2e3),
		sold: Boolean(c.sold),
		soldAt: c.soldAt == null ? null : num(c.soldAt),
		salePrice: c.salePrice == null ? null : num(c.salePrice),
		payment,
		buyerNote: String(c.buyerNote ?? "").slice(0, 500),
		disposition,
		photoId,
		photoUrl: asPhotoUrl(c.photoUrl, photoId),
		backPhotoId,
		backPhotoUrl: asPhotoUrl(c.backPhotoUrl, backPhotoId),
		sample: Boolean(c.sample),
		createdAt: num(c.createdAt, Date.now()),
		updatedAt: num(c.updatedAt, Date.now())
	};
}
function asSale(value) {
	if (!value || typeof value !== "object") throw new Error("That sale is incomplete.");
	const s = value;
	if (typeof s.id !== "string" || !s.id || !Array.isArray(s.lines)) throw new Error("That sale is incomplete.");
	if (!s.payment || !PAYMENTS.has(s.payment)) throw new Error("That payment type is not supported.");
	return {
		id: s.id.slice(0, 80),
		at: num(s.at, Date.now()),
		payment: s.payment,
		buyerNote: String(s.buyerNote ?? "").slice(0, 500),
		total: num(s.total),
		lines: s.lines.map((line) => {
			if (!line || typeof line !== "object") throw new Error("That sale is incomplete.");
			return {
				cardId: String(line.cardId ?? "").slice(0, 80),
				price: num(line.price),
				before: asCard(line.before)
			};
		})
	};
}
function asTrade(value) {
	if (!value || typeof value !== "object") throw new Error("That trade is incomplete.");
	const t = value;
	if (typeof t.id !== "string" || !t.id || !Array.isArray(t.givenIds) || !Array.isArray(t.receivedIds)) throw new Error("That trade is incomplete.");
	return {
		id: t.id.slice(0, 80),
		at: num(t.at, Date.now()),
		cash: num(t.cash),
		givenIds: t.givenIds.filter((id) => typeof id === "string").map((id) => id.slice(0, 80)),
		receivedIds: t.receivedIds.filter((id) => typeof id === "string").map((id) => id.slice(0, 80))
	};
}
function asOp(value) {
	if (!value || typeof value !== "object") throw new Error("Could not save that.");
	const kind = value.kind;
	if (kind === "card") {
		const photo = value.photo;
		const backPhoto = value.backPhoto;
		const clearPhotoId = value.clearPhotoId;
		const clearBackPhotoId = value.clearBackPhotoId;
		if (photo != null && (typeof photo !== "string" || photo.length > MAX_PHOTO)) throw new Error("That photo is too large.");
		if (backPhoto != null && (typeof backPhoto !== "string" || backPhoto.length > MAX_PHOTO)) throw new Error("That photo is too large.");
		if (clearPhotoId != null && typeof clearPhotoId !== "string") throw new Error("That photo is missing.");
		if (clearBackPhotoId != null && typeof clearBackPhotoId !== "string") throw new Error("That photo is missing.");
		return {
			kind,
			card: asCard(value.card),
			photo,
			backPhoto,
			clearPhotoId: typeof clearPhotoId === "string" ? clearPhotoId.slice(0, 80) : void 0,
			clearBackPhotoId: typeof clearBackPhotoId === "string" ? clearBackPhotoId.slice(0, 80) : void 0
		};
	}
	if (kind === "delete-card") {
		const cardId = value.cardId;
		if (typeof cardId !== "string" || !cardId) throw new Error("That card is missing.");
		return {
			kind,
			cardId: cardId.slice(0, 80)
		};
	}
	if (kind === "sale") return {
		kind,
		sale: asSale(value.sale),
		cards: asList(value.cards)
	};
	if (kind === "delete-sale") {
		const saleId = value.saleId;
		if (typeof saleId !== "string" || !saleId) throw new Error("That sale is missing.");
		return {
			kind,
			saleId: saleId.slice(0, 80),
			cards: asList(value.cards)
		};
	}
	if (kind === "trade") return {
		kind,
		trade: asTrade(value.trade),
		cards: asList(value.cards)
	};
	throw new Error("Could not save that.");
}
function asList(value) {
	if (!Array.isArray(value)) throw new Error("That change is incomplete.");
	return value.map((item) => asCard(item));
}
var pullAccount = createServerFn({ method: "GET" }).middleware([authMiddleware]).handler(createSsrRpc("a98e6c16d1806b92c283c4c5bc63ffa2dbbda5501b67424bd86546bdb264e40b"));
var pushAccountOp = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator(asOp).handler(createSsrRpc("0dd9a04ded99ad4ad6643df5f0534248c32bd8917360e76607d636b06a5f9031"));
var pullPhoto = createServerFn({ method: "POST" }).middleware([authMiddleware]).validator((id) => {
	if (typeof id !== "string" || !id) throw new Error("That photo is missing.");
	return id.slice(0, 80);
}).handler(createSsrRpc("eaba6d96b4050a782d699a5e474d36e143d122f69029a06f398b3e421bf893a4"));
var activeUserId = null;
function setActiveUserId(userId) {
	activeUserId = userId;
}
function getActiveUserId() {
	return activeUserId;
}
function heldKey(userId) {
	return `showmycard.held:${userId}`;
}
function decisionKey(userId) {
	return `showmycard.import:${userId}`;
}
function accountKey() {
	return "showmycard.accountIds";
}
function readAccountIds() {
	if (typeof localStorage === "undefined") return {};
	try {
		const parsed = JSON.parse(localStorage.getItem(accountKey()) ?? "{}");
		if (!parsed || typeof parsed !== "object") return {};
		return parsed;
	} catch {
		return {};
	}
}
function claimAccountIds(userId, ids) {
	if (!userId || ids.length === 0 || typeof localStorage === "undefined") return;
	const all = readAccountIds();
	const next = new Set(all[userId] ?? []);
	for (const id of ids) next.add(id);
	all[userId] = [...next];
	localStorage.setItem(accountKey(), JSON.stringify(all));
}
function ownedBySomeoneElse(id, userId) {
	const all = readAccountIds();
	return Object.entries(all).some(([owner, ids]) => owner !== userId && Array.isArray(ids) && ids.includes(id));
}
function heldIds(userId) {
	if (typeof localStorage === "undefined") return /* @__PURE__ */ new Set();
	try {
		const raw = localStorage.getItem(heldKey(userId));
		const parsed = raw ? JSON.parse(raw) : [];
		return new Set(Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : []);
	} catch {
		return /* @__PURE__ */ new Set();
	}
}
function setHeldIds(userId, ids) {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(heldKey(userId), JSON.stringify([...ids]));
}
function importDecision(userId) {
	if (typeof localStorage === "undefined") return "new";
	const value = localStorage.getItem(decisionKey(userId));
	return value === "done" || value === "skip" ? value : "new";
}
function setImportDecision(userId, decision) {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(decisionKey(userId), decision);
}
function staysOnPhone(card, userId = activeUserId) {
	if (card.sample) return true;
	if (!userId) return false;
	return heldIds(userId).has(card.id);
}
async function blobToBase64(blob) {
	const bytes = new Uint8Array(await blob.arrayBuffer());
	let binary = "";
	const size = 32768;
	for (let index = 0; index < bytes.length; index += size) binary += String.fromCharCode(...bytes.subarray(index, index + size));
	return btoa(binary);
}
function base64ToBlob(value) {
	const binary = atob(value);
	const bytes = new Uint8Array(binary.length);
	for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
	return new Blob([bytes], { type: "image/jpeg" });
}
function photoSyncKey(userId) {
	return `showmycard.photoSynced:${userId}`;
}
function readPhotoSynced(userId) {
	if (typeof localStorage === "undefined") return [];
	try {
		const parsed = JSON.parse(localStorage.getItem(photoSyncKey(userId)) ?? "[]");
		return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
	} catch {
		return [];
	}
}
/** This device already uploaded this photo id to the account. */
function isPhotoSynced(userId, photoId) {
	return readPhotoSynced(userId).includes(photoId);
}
function markPhotoSynced(userId, photoId) {
	if (!userId || !photoId || typeof localStorage === "undefined") return;
	const next = new Set(readPhotoSynced(userId));
	next.add(photoId);
	localStorage.setItem(photoSyncKey(userId), JSON.stringify([...next]));
}
var urls = /* @__PURE__ */ new Map();
var pending = /* @__PURE__ */ new Map();
function cachedPhotoUrl(photoId) {
	return urls.get(photoId) ?? null;
}
/** Local copy, or the account photo when this device does not have it yet. */
async function ensurePhotoBlob(photoId) {
	const existing = await readPhoto(photoId);
	if (existing) return existing;
	try {
		const result = await pullPhoto({ data: photoId });
		if (!result.jpeg) return null;
		const blob = base64ToBlob(result.jpeg);
		await putPhotoBlob(photoId, blob);
		return blob;
	} catch {
		return null;
	}
}
function loadPhotoUrl(photoId) {
	const cached = urls.get(photoId);
	if (cached) return Promise.resolve(cached);
	const inflight = pending.get(photoId);
	if (inflight) return inflight;
	const task = ensurePhotoBlob(photoId).then((blob) => {
		if (!blob) return null;
		const url = URL.createObjectURL(blob);
		urls.set(photoId, url);
		return url;
	}).finally(() => {
		pending.delete(photoId);
	});
	pending.set(photoId, task);
	return task;
}
function forgetAllPhotos() {
	for (const url of urls.values()) URL.revokeObjectURL(url);
	urls.clear();
	pending.clear();
}
function forgetPhoto(photoId) {
	if (!photoId) return;
	const url = urls.get(photoId);
	if (url) URL.revokeObjectURL(url);
	urls.delete(photoId);
	pending.delete(photoId);
}
function isSampleSale(sale, sampleIds) {
	return sale.lines.length > 0 && sale.lines.every((line) => line.before?.sample === true || sampleIds.has(line.cardId));
}
/** Remote account data overlaid with this phone's samples, held cards, and unsynced edits. */
function mergeAccount(input) {
	const sampleIds = new Set(input.local.cards.filter((card) => card.sample).map((card) => card.id));
	const localById = new Map(input.local.cards.map((card) => [card.id, card]));
	const cards = [];
	const seen = /* @__PURE__ */ new Set();
	for (const card of input.local.cards) {
		if (!card.sample) continue;
		cards.push(card);
		seen.add(card.id);
	}
	for (const card of input.remote.cards) {
		if (seen.has(card.id) || card.sample) continue;
		const keepLocal = input.pendingCardIds.has(card.id) || input.heldCardIds.has(card.id);
		const local = localById.get(card.id);
		cards.push(keepLocal && local ? local : {
			...card,
			sample: false
		});
		seen.add(card.id);
	}
	for (const card of input.local.cards) {
		if (seen.has(card.id)) continue;
		if (input.pendingCardIds.has(card.id) || input.heldCardIds.has(card.id)) {
			cards.push(card);
			seen.add(card.id);
		}
	}
	const sales = [];
	const seenSales = /* @__PURE__ */ new Set();
	for (const sale of input.local.sales) {
		if (!isSampleSale(sale, sampleIds)) continue;
		sales.push(sale);
		seenSales.add(sale.id);
	}
	for (const sale of input.remote.sales) {
		if (seenSales.has(sale.id) || input.droppedSaleIds.has(sale.id)) continue;
		if (input.pendingSaleIds.has(sale.id)) {
			const local = input.local.sales.find((item) => item.id === sale.id);
			if (local) sales.push(local);
			seenSales.add(sale.id);
			continue;
		}
		sales.push(sale);
		seenSales.add(sale.id);
	}
	for (const sale of input.local.sales) {
		if (seenSales.has(sale.id) || input.droppedSaleIds.has(sale.id)) continue;
		if (input.pendingSaleIds.has(sale.id)) sales.push(sale);
	}
	const trades = [];
	const seenTrades = /* @__PURE__ */ new Set();
	for (const trade of input.remote.trades) {
		if (input.pendingTradeIds.has(trade.id)) {
			const local = input.local.trades.find((item) => item.id === trade.id);
			trades.push(local ?? trade);
		} else trades.push(trade);
		seenTrades.add(trade.id);
	}
	for (const trade of input.local.trades) {
		if (seenTrades.has(trade.id)) continue;
		if (input.pendingTradeIds.has(trade.id)) trades.push(trade);
	}
	return {
		cards,
		sales,
		trades
	};
}
var useSyncStatus = create(() => ({
	phase: "saving",
	offerCount: 0
}));
var inflightSaves = 0;
var saveFailed = false;
function saveLabel(phase) {
	if (phase === "saving") return "Saving…";
	if (phase === "error") return "Not saved, check connection";
	return "Saved";
}
function beginSave() {
	inflightSaves += 1;
	useSyncStatus.setState({ phase: "saving" });
}
function finishSave(ok) {
	if (!ok) saveFailed = true;
	inflightSaves = Math.max(0, inflightSaves - 1);
	if (inflightSaves > 0) return;
	useSyncStatus.setState({ phase: saveFailed ? "error" : "saved" });
	saveFailed = false;
}
function noteLoadResult(ok) {
	if (inflightSaves > 0) return;
	useSyncStatus.setState({ phase: ok ? "saved" : "error" });
}
async function publishAccountOp(op, force = false) {
	const userId = getActiveUserId();
	if (!userId) throw new Error("Sign in to save.");
	if (!force && isLocalOnly(op, userId)) return;
	beginSave();
	try {
		await pushAccountOp({ data: op });
		claimAccountIds(userId, idsOf(op));
		finishSave(true);
	} catch {
		finishSave(false);
		throw new Error("Not saved, check connection");
	}
}
function isLocalOnly(op, userId) {
	if (op.kind === "card") return Boolean(op.card.sample) || heldIds(userId).has(op.card.id);
	if (op.kind === "delete-card") return heldIds(userId).has(op.cardId);
	return op.cards.some((card) => card.sample || heldIds(userId).has(card.id));
}
function idsOf(op) {
	if (op.kind === "card") return [op.card.id];
	if (op.kind === "delete-card") return [op.cardId];
	if (op.kind === "sale") return [op.sale.id, ...op.cards.map((card) => card.id)];
	if (op.kind === "delete-sale") return [op.saleId, ...op.cards.map((card) => card.id)];
	return [op.trade.id, ...op.cards.map((card) => card.id)];
}
/** Account rows from the server, plus this phone's sample cards and any cards still waiting to be imported. */
async function refreshAccount(owner) {
	const remote = await pullAccount();
	if (getActiveUserId() !== owner) return null;
	const [cards, sales, trades] = await Promise.all([
		readAllCards(),
		readAllSales(),
		readAllTrades()
	]);
	if (getActiveUserId() !== owner) return null;
	const mine = {
		cards: cards.filter((card) => card.sample || !ownedBySomeoneElse(card.id, owner)),
		sales: sales.filter((sale) => !ownedBySomeoneElse(sale.id, owner)),
		trades: trades.filter((trade) => !ownedBySomeoneElse(trade.id, owner))
	};
	claimAccountIds(owner, [
		...remote.cards.map((card) => card.id),
		...remote.sales.map((sale) => sale.id),
		...remote.trades.map((trade) => trade.id)
	]);
	const remoteIds = new Set(remote.cards.map((card) => card.id));
	const held = heldIds(owner);
	for (const id of [...held]) if (!mine.cards.some((card) => card.id === id)) held.delete(id);
	const decision = importDecision(owner);
	const fresh = mine.cards.filter((card) => !card.sample && !remoteIds.has(card.id) && !held.has(card.id));
	if (decision === "new" && fresh.length > 0) for (const card of fresh) held.add(card.id);
	setHeldIds(owner, held);
	useSyncStatus.setState({ offerCount: decision === "new" ? held.size : 0 });
	const merged = mergeAccount({
		local: mine,
		remote,
		pendingCardIds: /* @__PURE__ */ new Set(),
		pendingSaleIds: /* @__PURE__ */ new Set(),
		pendingTradeIds: /* @__PURE__ */ new Set(),
		droppedSaleIds: /* @__PURE__ */ new Set(),
		heldCardIds: held
	});
	if (getActiveUserId() !== owner) return null;
	const keepIds = new Set(held);
	const keepCards = merged.cards.filter((card) => card.sample || keepIds.has(card.id));
	const keepCardIds = new Set(keepCards.map((card) => card.id));
	await replaceInventory({
		cards: keepCards,
		sales: merged.sales.filter((sale) => {
			const lines = Array.isArray(sale.lines) ? sale.lines : [];
			return lines.length > 0 && lines.every((line) => line.before?.sample || keepCardIds.has(line.cardId));
		}),
		trades: merged.trades.filter((trade) => trade.givenIds.every((id) => keepCardIds.has(id)) && trade.receivedIds.every((id) => keepCardIds.has(id)))
	});
	cachePhotos(remote);
	return merged;
}
async function cachePhotos(remote) {
	for (const card of remote.cards) {
		const ids = [card.photoId, card.backPhotoId].filter((id) => Boolean(id));
		for (const id of ids) {
			if (await readPhoto(id)) continue;
			try {
				const result = await pullPhoto({ data: id });
				if (!result.jpeg) continue;
				await putPhotoBlob(id, base64ToBlob(result.jpeg));
				const owner = getActiveUserId();
				if (owner) markPhotoSynced(owner, id);
			} catch {}
		}
	}
}
/** Upload photos that still live only on this phone, and store their account URL. */
async function uploadLocalPhotos(owner, cards) {
	for (const card of cards) {
		if (getActiveUserId() !== owner) return;
		const current = useCards.getState().cards.find((item) => item.id === card.id) ?? card;
		if (current.sample || staysOnPhone(current, owner)) continue;
		const snapUpdated = current.updatedAt;
		const front = await sidePayload(owner, current.photoId, current.photoUrl);
		const back = await sidePayload(owner, current.backPhotoId, current.backPhotoUrl);
		if (!front.include && !back.include) continue;
		if (getActiveUserId() !== owner) return;
		const latest = useCards.getState().cards.find((item) => item.id === card.id);
		if (!latest || latest.updatedAt !== snapUpdated || latest.sample || staysOnPhone(latest, owner)) continue;
		const next = {
			...latest,
			photoUrl: latest.photoId ? isAccountPhotoUrl(latest.photoUrl) ? latest.photoUrl : accountPhotoUrl(latest.photoId) : null,
			backPhotoUrl: latest.backPhotoId ? isAccountPhotoUrl(latest.backPhotoUrl) ? latest.backPhotoUrl : accountPhotoUrl(latest.backPhotoId) : null
		};
		const photo = front.bytes && latest.photoId && !isPhotoSynced(owner, latest.photoId) ? front.bytes : void 0;
		const backPhoto = back.bytes && latest.backPhotoId && !isPhotoSynced(owner, latest.backPhotoId) ? back.bytes : void 0;
		if (!photo && !backPhoto && next.photoUrl === latest.photoUrl && next.backPhotoUrl === latest.backPhotoUrl) continue;
		try {
			await publishAccountOp({
				kind: "card",
				card: next,
				...photo ? { photo } : {},
				...backPhoto ? { backPhoto } : {}
			});
		} catch {
			continue;
		}
		if (photo && latest.photoId) markPhotoSynced(owner, latest.photoId);
		if (backPhoto && latest.backPhotoId) markPhotoSynced(owner, latest.backPhotoId);
		if (getActiveUserId() !== owner) return;
		useCards.setState((state) => ({ cards: state.cards.map((item) => {
			if (item.id !== next.id || item.updatedAt !== snapUpdated) return item;
			return {
				...item,
				photoUrl: next.photoUrl,
				backPhotoUrl: next.backPhotoUrl
			};
		}) }));
	}
}
async function sidePayload(owner, photoId, photoUrl) {
	if (!photoId) return { include: false };
	const urlMissing = !isAccountPhotoUrl(photoUrl);
	if (isPhotoSynced(owner, photoId)) return { include: urlMissing };
	const blob = await readPhoto(photoId);
	if (!blob) return { include: urlMissing };
	return {
		include: true,
		bytes: await blobToBase64(blob)
	};
}
function startAccountSync(userId) {
	setActiveUserId(userId);
	useCards.getState().load();
	return () => {
		if (getActiveUserId() === userId) setActiveUserId(null);
	};
}
async function importPhoneCards() {
	const userId = getActiveUserId();
	if (!userId) return;
	const held = heldIds(userId);
	const { cards, sales, trades } = useCards.getState();
	const importing = cards.filter((card) => held.has(card.id) && !card.sample);
	const ids = new Set(importing.map((card) => card.id));
	for (const card of importing) {
		let photo;
		let backPhoto;
		if (card.photoId) {
			const blob = await readPhoto(card.photoId);
			if (blob) photo = await blobToBase64(blob);
		}
		if (card.backPhotoId) {
			const blob = await readPhoto(card.backPhotoId);
			if (blob) backPhoto = await blobToBase64(blob);
		}
		await publishAccountOp({
			kind: "card",
			card: {
				...card,
				sample: false,
				photoUrl: card.photoId ? accountPhotoUrl(card.photoId) : null,
				backPhotoUrl: card.backPhotoId ? accountPhotoUrl(card.backPhotoId) : null
			},
			photo,
			backPhoto
		}, true);
		if (photo && card.photoId) markPhotoSynced(userId, card.photoId);
		if (backPhoto && card.backPhotoId) markPhotoSynced(userId, card.backPhotoId);
	}
	for (const sale of sales) {
		if (sale.lines.length === 0 || sale.lines.some((line) => line.before.sample || !ids.has(line.cardId))) continue;
		await publishAccountOp({
			kind: "sale",
			sale,
			cards: cards.filter((card) => sale.lines.some((line) => line.cardId === card.id))
		}, true);
	}
	for (const trade of trades) {
		if (trade.givenIds.some((id) => !ids.has(id))) continue;
		const involved = cards.filter((card) => trade.givenIds.includes(card.id) || trade.receivedIds.includes(card.id));
		if (involved.some((card) => card.sample)) continue;
		await publishAccountOp({
			kind: "trade",
			trade,
			cards: involved
		}, true);
	}
	setHeldIds(userId, []);
	setImportDecision(userId, "done");
	useSyncStatus.setState({ offerCount: 0 });
	await useCards.getState().load(true);
}
function dismissPhoneImport() {
	const userId = getActiveUserId();
	if (!userId) return;
	setImportDecision(userId, "skip");
	useSyncStatus.setState({ offerCount: 0 });
}
function markLoadFailed() {
	noteLoadResult(false);
}
function markLoadSaved() {
	noteLoadResult(true);
}
function newestSale(sales) {
	let best = null;
	for (const sale of sales) if (!best || sale.at >= best.at) best = sale;
	return best;
}
var inflight = null;
var loadGen = 0;
var SAMPLE_CARDS = [
	{
		code: "S1",
		name: "Sample · LeBron James",
		set: "2023-24 Prizm",
		number: "1",
		grade: "Raw",
		cost: 8,
		ask: 25,
		floor: 15,
		notes: "Sample card. Not your stock."
	},
	{
		code: "S2",
		name: "Sample · Stephen Curry",
		set: "2023-24 Select",
		number: "12",
		grade: "Raw",
		cost: 6,
		ask: 18,
		floor: 12,
		notes: "Sample card. Not your stock."
	},
	{
		code: "S3",
		name: "Sample · Victor Wembanyama",
		set: "2023-24 Prizm",
		number: "1",
		grade: "PSA 10",
		cost: 40,
		ask: 80,
		floor: 60,
		notes: "Sample card. Not your stock."
	}
];
function nextPhoto(existingId, existingUrl, input, onPhone) {
	if (input === null) return {
		id: null,
		url: null,
		clearId: existingId || void 0
	};
	if (input instanceof Blob) {
		const id = crypto.randomUUID();
		return {
			id,
			url: onPhone ? null : accountPhotoUrl(id),
			fresh: {
				id,
				blob: input
			},
			clearId: existingId || void 0
		};
	}
	const id = existingId ?? null;
	if (!id) return {
		id: null,
		url: null
	};
	return {
		id,
		url: onPhone ? isAccountPhotoUrl(existingUrl) ? existingUrl : null : isAccountPhotoUrl(existingUrl) ? existingUrl : accountPhotoUrl(id)
	};
}
async function photoBytes(side, onPhone) {
	if (side.fresh) return blobToBase64(side.fresh.blob);
	if (onPhone || !side.id) return void 0;
	const userId = getActiveUserId();
	if (!userId || isPhotoSynced(userId, side.id)) return void 0;
	const blob = await readPhoto(side.id);
	if (!blob) return void 0;
	return blobToBase64(blob);
}
var useCards = create((set, get) => ({
	status: "loading",
	error: null,
	cards: [],
	sales: [],
	trades: [],
	lastSale: null,
	ownerId: null,
	load: (force = false) => {
		const owner = getActiveUserId();
		if (!owner) return Promise.resolve();
		if (!force && inflight) return inflight;
		if (!force && get().status === "ready" && get().ownerId === owner) return Promise.resolve();
		const gen = ++loadGen;
		if (get().status !== "ready" || get().ownerId !== owner) set({
			status: "loading",
			error: null,
			ownerId: owner
		});
		const run = (async () => {
			try {
				const next = await refreshAccount(owner);
				if (gen !== loadGen || getActiveUserId() !== owner || !next) return;
				set({
					cards: next.cards,
					sales: next.sales,
					trades: next.trades,
					lastSale: newestSale(next.sales),
					status: "ready",
					error: null,
					ownerId: owner
				});
				markLoadSaved();
				uploadLocalPhotos(owner, next.cards);
			} catch (error) {
				if (gen !== loadGen) return;
				set({
					status: "error",
					error: error instanceof Error ? error.message : "Could not load your cards. Check your connection."
				});
				markLoadFailed();
			} finally {
				if (gen === loadGen) inflight = null;
			}
		})();
		inflight = run;
		return run;
	},
	save: async (input) => {
		try {
			const existing = input.id ? get().cards.find((card) => card.id === input.id) : void 0;
			if (input.id && !existing) throw new Error("That card is no longer in inventory.");
			const code = input.code.trim();
			const name = input.name.trim();
			if (!code) throw new Error("Add a code.");
			if (!name) throw new Error("Add a name.");
			const owner = codeOwner(get().cards, code, existing?.id);
			if (owner) throw new Error(`Code ${code} is already used by ${owner.name}.`);
			const now = Date.now();
			const sold = input.sold;
			const id = existing?.id ?? crypto.randomUUID();
			const onPhone = staysOnPhone({
				id,
				sample: input.sample ?? existing?.sample ?? false
			});
			const front = nextPhoto(existing?.photoId, existing?.photoUrl, input.photo, onPhone);
			const back = nextPhoto(existing?.backPhotoId, existing?.backPhotoUrl, input.backPhoto, onPhone);
			const record = {
				id,
				code,
				name,
				set: input.set.trim(),
				number: input.number.trim(),
				grade: normalizeGrade(input.grade),
				cost: input.cost,
				ask: input.ask,
				comp: input.comp === void 0 ? existing?.comp ?? null : input.comp,
				compSales: input.compSales === void 0 ? existing?.compSales ?? null : input.compSales && input.compSales.length > 0 ? input.compSales : null,
				floor: input.floor,
				notes: input.notes.trim(),
				sold,
				soldAt: sold ? input.soldAt !== void 0 ? input.soldAt : existing?.soldAt ?? now : null,
				salePrice: sold ? input.salePrice !== void 0 ? input.salePrice : existing?.salePrice ?? null : null,
				payment: sold ? input.payment !== void 0 ? input.payment : existing?.payment ?? null : null,
				buyerNote: sold ? input.buyerNote !== void 0 ? input.buyerNote : existing?.buyerNote ?? "" : "",
				disposition: sold ? input.disposition !== void 0 ? input.disposition : existing?.disposition ?? "sold" : null,
				photoId: front.id,
				photoUrl: front.url,
				backPhotoId: back.id,
				backPhotoUrl: back.url,
				sample: input.sample ?? existing?.sample ?? false,
				createdAt: existing?.createdAt ?? now,
				updatedAt: now
			};
			if (onPhone) await writeCardAndPhoto(record, front.fresh, front.clearId, {
				photo: back.fresh,
				deleteId: back.clearId
			});
			else {
				if (front.fresh) await putPhotoBlob(front.fresh.id, front.fresh.blob);
				if (back.fresh) await putPhotoBlob(back.fresh.id, back.fresh.blob);
			}
			if (front.clearId) forgetPhoto(front.clearId);
			if (back.clearId) forgetPhoto(back.clearId);
			const photo = await photoBytes(front, onPhone);
			const backPhoto = await photoBytes(back, onPhone);
			if (!onPhone) {
				await publishAccountOp({
					kind: "card",
					card: record,
					photo,
					backPhoto,
					clearPhotoId: front.clearId,
					clearBackPhotoId: back.clearId
				});
				const userId = getActiveUserId();
				if (userId && front.id && photo) markPhotoSynced(userId, front.id);
				if (userId && back.id && backPhoto) markPhotoSynced(userId, back.id);
			}
			set((state) => ({ cards: existing ? state.cards.map((card) => card.id === record.id ? record : card) : [record, ...state.cards] }));
			return record;
		} catch (error) {
			throw asStorageError(error);
		}
	},
	remove: async (id) => {
		const card = get().cards.find((item) => item.id === id);
		if (!card) return;
		if (staysOnPhone(card)) try {
			await deleteCardRecord(card);
		} catch (error) {
			throw asStorageError(error);
		}
		else {
			await publishAccountOp({
				kind: "delete-card",
				cardId: id
			});
			await deleteCardRecord(card).catch(() => void 0);
		}
		forgetPhoto(card.photoId);
		forgetPhoto(card.backPhotoId);
		set((state) => ({ cards: state.cards.filter((item) => item.id !== id) }));
	},
	importCsv: async (text) => {
		const parsed = parseImport(text);
		if ("fatal" in parsed) return {
			added: 0,
			updated: 0,
			errors: [],
			fatal: parsed.fatal
		};
		const existing = get().cards;
		const now = Date.now();
		const result = applyImport(existing, parsed.rows, now);
		const previous = new Map(existing.map((card) => [card.id, card]));
		const changed = result.cards.filter((card) => {
			const prior = previous.get(card.id);
			return !prior || prior.updatedAt !== card.updatedAt || prior.createdAt !== card.createdAt;
		});
		const localCards = changed.filter((card) => staysOnPhone(card));
		const accountCards = changed.filter((card) => !staysOnPhone(card));
		if (localCards.length > 0) try {
			await writeCards(localCards);
		} catch (error) {
			throw asStorageError(error);
		}
		for (const card of accountCards) await publishAccountOp({
			kind: "card",
			card
		});
		set({
			cards: result.cards,
			status: "ready",
			error: null
		});
		return {
			added: result.added,
			updated: result.updated,
			errors: parsed.errors
		};
	},
	sell: async (input) => {
		if (input.cards.length === 0) throw new Error("Pick a card to sell.");
		const now = Date.now();
		const inventory = get().cards;
		const lines = input.cards.map((item) => {
			const card = inventory.find((entry) => entry.id === item.id);
			if (!card) throw new Error("A card in this sale is no longer in inventory.");
			if (card.sold) throw new Error(`${card.code} is already sold.`);
			return {
				card,
				price: item.price
			};
		});
		const note = input.buyerNote.trim();
		const nextCards = lines.map(({ card, price }) => ({
			...card,
			sold: true,
			soldAt: now,
			salePrice: price,
			payment: input.payment,
			buyerNote: note,
			disposition: "sold",
			updatedAt: now
		}));
		const sale = {
			id: crypto.randomUUID(),
			at: now,
			payment: input.payment,
			buyerNote: note,
			total: input.total,
			lines: lines.map(({ card, price }) => ({
				cardId: card.id,
				price,
				before: card
			}))
		};
		if (nextCards.some((card) => staysOnPhone(card))) try {
			await writeSale(sale, nextCards);
		} catch (error) {
			throw asStorageError(error);
		}
		else await publishAccountOp({
			kind: "sale",
			sale,
			cards: nextCards
		});
		const soldIds = new Set(nextCards.map((card) => card.id));
		set((state) => ({
			cards: state.cards.map((card) => soldIds.has(card.id) ? nextCards.find((item) => item.id === card.id) ?? card : card),
			sales: [sale, ...state.sales],
			lastSale: sale
		}));
		return sale;
	},
	undoLastSale: async () => {
		const sale = get().lastSale;
		if (!sale) return null;
		if (sale.lines.some((line) => staysOnPhone(line.before))) try {
			await undoSale(sale);
		} catch (error) {
			throw asStorageError(error);
		}
		else await publishAccountOp({
			kind: "delete-sale",
			saleId: sale.id,
			cards: sale.lines.map((line) => line.before)
		});
		const restored = new Map(sale.lines.map((line) => [line.cardId, line.before]));
		set((state) => {
			const cards = state.cards.map((card) => restored.get(card.id) ?? card);
			for (const card of restored.values()) if (!cards.some((item) => item.id === card.id)) cards.push(card);
			const sales = state.sales.filter((item) => item.id !== sale.id);
			return {
				cards,
				sales,
				lastSale: newestSale(sales)
			};
		});
		return sale;
	},
	trade: async (input) => {
		if (input.givenIds.length === 0 && input.received.length === 0) throw new Error("Add a card you're giving or one you're receiving.");
		const now = Date.now();
		const inventory = get().cards;
		const given = input.givenIds.map((id) => {
			const card = inventory.find((entry) => entry.id === id);
			if (!card) throw new Error("A card in this trade is no longer in inventory.");
			if (card.sold) throw new Error(`${card.code} is already out of the case.`);
			return {
				...card,
				sold: true,
				soldAt: now,
				salePrice: null,
				payment: null,
				buyerNote: "",
				disposition: "traded",
				updatedAt: now
			};
		});
		const taken = new Set(inventory.map((card) => card.code));
		const received = [];
		for (const item of input.received) {
			const name = item.name.trim();
			if (!name) throw new Error("Name the card you're receiving.");
			const code = nextCode(taken);
			taken.add(code);
			received.push({
				id: crypto.randomUUID(),
				code,
				name,
				set: "",
				number: "",
				grade: "Raw",
				cost: item.cost,
				ask: item.cost,
				floor: 0,
				notes: "",
				sold: false,
				soldAt: null,
				salePrice: null,
				payment: null,
				buyerNote: "",
				disposition: null,
				photoId: null,
				createdAt: now,
				updatedAt: now
			});
		}
		const trade = {
			id: crypto.randomUUID(),
			at: now,
			cash: input.cash,
			givenIds: given.map((card) => card.id),
			receivedIds: received.map((card) => card.id)
		};
		const involved = [...given, ...received];
		if (involved.some((card) => staysOnPhone(card))) try {
			await writeTrade(trade, involved);
		} catch (error) {
			throw asStorageError(error);
		}
		else await publishAccountOp({
			kind: "trade",
			trade,
			cards: involved
		});
		const givenIds = new Set(given.map((card) => card.id));
		set((state) => ({
			cards: [...received, ...state.cards.map((card) => givenIds.has(card.id) ? given.find((item) => item.id === card.id) ?? card : card)],
			trades: [trade, ...state.trades]
		}));
		return trade;
	},
	seedSamples: async () => {
		if (get().cards.length > 0) return;
		for (const sample of SAMPLE_CARDS) await get().save({
			...sample,
			sold: false,
			sample: true
		});
	},
	clearSamples: async () => {
		const sampleIds = new Set(get().cards.filter((card) => card.sample).map((card) => card.id));
		const sampleSales = get().sales.filter((sale) => {
			const lines = Array.isArray(sale.lines) ? sale.lines : [];
			return lines.length > 0 && lines.every((line) => sampleIds.has(line.cardId) || line.before?.sample === true);
		});
		try {
			await deleteSales(sampleSales.map((sale) => sale.id));
		} catch (error) {
			throw asStorageError(error);
		}
		if (sampleSales.length > 0) {
			const dropped = new Set(sampleSales.map((sale) => sale.id));
			set((state) => {
				const sales = state.sales.filter((sale) => !dropped.has(sale.id));
				return {
					sales,
					lastSale: newestSale(sales)
				};
			});
		}
		const samples = get().cards.filter((card) => card.sample);
		for (const card of samples) await get().remove(card.id);
	},
	applyRemote: (next, ownerId) => {
		if (!ownerId || getActiveUserId() !== ownerId || get().ownerId !== ownerId) return;
		set({
			cards: next.cards,
			sales: next.sales,
			trades: next.trades,
			lastSale: newestSale(next.sales),
			status: "ready",
			error: null,
			ownerId
		});
	}
}));
/** Drop this phone's in-memory copy before another account (or nobody) uses it. */
function switchInventoryUser(userId) {
	loadGen += 1;
	inflight = null;
	forgetAllPhotos();
	setActiveUserId(userId);
	if (userId) bindInventoryDb(userId);
	useCards.setState({
		status: "loading",
		error: null,
		cards: [],
		sales: [],
		trades: [],
		lastSale: null,
		ownerId: userId
	});
}
function useLoadInventory() {
	const load = useCards((state) => state.load);
	(0, import_react.useEffect)(() => {
		load();
	}, [load]);
}
function AccountSync({ userId }) {
	const router = useRouter();
	const seen = (0, import_react.useRef)(null);
	if (seen.current !== userId) {
		seen.current = userId;
		switchInventoryUser(userId);
	}
	(0, import_react.useEffect)(() => startAccountSync(userId), [userId]);
	(0, import_react.useEffect)(() => {
		router.preloadRoute({ to: "/add" });
		router.preloadRoute({
			to: "/booth",
			search: { start: "bundle" }
		});
		router.preloadRoute({
			to: "/booth",
			search: { start: "trade" }
		});
		router.preloadRoute({ to: "/summary" });
		router.preloadRoute({
			to: "/studio",
			search: { card: "" }
		});
		router.preloadRoute({
			to: "/cards/$id",
			params: { id: "ready" },
			search: { edit: false }
		});
	}, [router]);
	return null;
}
var CONNECTOR_TOKEN_READY_EVENT = "grok:connector-token-ready";
function isGrokEmbedderOrigin(origin) {
	try {
		const url = new URL(origin);
		if (url.protocol !== "https:" && url.protocol !== "http:") return false;
		const host = url.hostname.toLowerCase();
		if (host === "grok.com" || host.endsWith(".grok.com")) return true;
		if (host === "localhost" || host === "127.0.0.1" || host === "[::1]") return true;
		return false;
	} catch {
		return false;
	}
}
function isSandboxPreviewGuestHost(hostname) {
	const host = hostname.toLowerCase();
	return host === "grok-sandbox.com" || host.endsWith(".grok-sandbox.com");
}
function isRemintPreviewPair(guestHost, parentHost) {
	const guest = guestHost.toLowerCase();
	const parent = parentHost.toLowerCase();
	const i = guest.indexOf(".preview.");
	if (i <= 0) return false;
	const label = guest.slice(0, i);
	const rest = guest.slice(i + 9);
	if (label.includes(".") || !rest.includes(".")) return false;
	return parent === rest || parent === `grok.${rest}`;
}
function resolveParentEmbedderOrigin(parentIsSelf, referrer, ancestorOrigin, guestHostname = "") {
	if (parentIsSelf) return null;
	for (const candidate of [referrer, ancestorOrigin ?? ""].filter(Boolean)) try {
		const url = new URL(candidate.includes("://") ? candidate : `https://${candidate}`);
		if (url.protocol !== "https:" && url.protocol !== "http:") continue;
		if (isGrokEmbedderOrigin(url.origin)) return url.origin;
		if (isSandboxPreviewGuestHost(guestHostname) || isRemintPreviewPair(guestHostname, url.hostname)) return url.origin;
	} catch {}
	return null;
}
/**
* Guest side of the grok-web ↔ sandbox preview postMessage bridge.
*
* Activates only when this page is framed by an allowlisted Grok embedder.
* Top-level runs (download/export, local `npm run dev`, deployed sites) noop.
*/
var PREVIEW_BRIDGE_CHANNEL = "grok-preview-bridge";
var EnvelopeSchema = object({
	channel: literal(PREVIEW_BRIDGE_CHANNEL),
	version: number().int().positive(),
	type: string().min(1)
});
var HelloSchema = EnvelopeSchema.extend({ type: literal("hello") });
var NavigateSchema = EnvelopeSchema.extend({
	type: literal("navigate"),
	path: string().min(1)
});
var HistorySchema = EnvelopeSchema.extend({
	type: literal("history"),
	delta: union([literal(-1), literal(1)])
});
var ConnectorTokenReadySchema = EnvelopeSchema.extend({ type: literal("connector-token-ready") });
function isSafeBridgePath(path) {
	if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return false;
	try {
		return new URL(path, "https://preview.invalid").origin === "https://preview.invalid";
	} catch {
		return false;
	}
}
/**
* Origin of the Grok embedder framing this page, or null when the page runs
* top-level (download/export, local `npm run dev`, deployed sites) or under a
* non-Grok parent. Client-only; null during SSR.
*/
function resolveCurrentEmbedderOrigin() {
	if (typeof window === "undefined") return null;
	const ancestorOrigin = typeof location.ancestorOrigins !== "undefined" && location.ancestorOrigins.length > 0 ? location.ancestorOrigins[0] : null;
	return resolveParentEmbedderOrigin(window.parent === window, document.referrer, ancestorOrigin, window.location.hostname);
}
/**
* Install host↔guest messaging. Returns a dispose function.
* Noops (returns a no-op dispose) when not embedded under a Grok parent.
*/
function installPreviewHostBridge(options = {}) {
	const parentOrigin = resolveCurrentEmbedderOrigin();
	if (parentOrigin === null) return () => {};
	const ROOT_STATE_KEY = "__grokPreviewBridgeRoot";
	const originalPushState = window.history.pushState.bind(window.history);
	const originalReplaceState = window.history.replaceState.bind(window.history);
	const isAtHistoryRoot = () => {
		const state = window.history.state;
		return Boolean(state && typeof state === "object" && state[ROOT_STATE_KEY] === true);
	};
	try {
		const current = window.history.state;
		if (!(current !== null && typeof current === "object" && Object.prototype.hasOwnProperty.call(current, ROOT_STATE_KEY))) {
			const isRoot = window.history.length <= 1;
			originalReplaceState(current && typeof current === "object" ? {
				...current,
				[ROOT_STATE_KEY]: isRoot
			} : { [ROOT_STATE_KEY]: isRoot }, "", window.location.href);
		}
	} catch {}
	const post = (message) => {
		window.parent.postMessage(message, parentOrigin);
	};
	const reportLocation = () => {
		if (typeof navigator !== "undefined" && navigator.onLine === false) return;
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "location",
			path: window.location.pathname || "/",
			search: window.location.search,
			hash: window.location.hash
		});
	};
	const reportRoutes = () => {
		const paths = options.getRoutePaths?.() ?? [];
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "routes",
			paths
		});
	};
	const defaultNavigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		try {
			const url = new URL(path, window.location.origin);
			if (url.origin !== window.location.origin) return;
			const next = `${url.pathname}${url.search}${url.hash}`;
			window.history.pushState(window.history.state, "", next);
			window.dispatchEvent(new PopStateEvent("popstate", { state: window.history.state }));
		} catch {}
	};
	const navigate = (path) => {
		if (!isSafeBridgePath(path)) return;
		if (options.navigate) {
			options.navigate(path);
			return;
		}
		defaultNavigate(path);
	};
	const announce = () => {
		reportLocation();
		reportRoutes();
		post({
			channel: PREVIEW_BRIDGE_CHANNEL,
			version: 1,
			type: "ready"
		});
	};
	const onHello = (data) => {
		if (!HelloSchema.safeParse(data).success) return;
		announce();
	};
	const onNavigate = (data) => {
		const parsed = NavigateSchema.safeParse(data);
		if (!parsed.success) return;
		navigate(parsed.data.path);
		queueMicrotask(reportLocation);
	};
	const onHistory = (data) => {
		const parsed = HistorySchema.safeParse(data);
		if (!parsed.success) return;
		if (parsed.data.delta === -1 && isAtHistoryRoot()) return;
		window.history.go(parsed.data.delta);
	};
	const onConnectorTokenReady = (data) => {
		if (!ConnectorTokenReadySchema.safeParse(data).success) return;
		window.dispatchEvent(new Event(CONNECTOR_TOKEN_READY_EVENT));
	};
	const hostMessageHandlers = /* @__PURE__ */ new Map([
		["hello", onHello],
		["navigate", onNavigate],
		["history", onHistory],
		["connector-token-ready", onConnectorTokenReady]
	]);
	const onMessage = (event) => {
		if (event.source !== window.parent) return;
		if (event.origin !== parentOrigin) return;
		const envelope = EnvelopeSchema.safeParse(event.data);
		if (!envelope.success || envelope.data.version !== 1) return;
		hostMessageHandlers.get(envelope.data.type)?.(event.data);
	};
	const onPopState = () => {
		reportLocation();
	};
	const onHashChange = () => {
		reportLocation();
	};
	window.history.pushState = (data, unused, url) => {
		const next = data && typeof data === "object" ? {
			...data,
			[ROOT_STATE_KEY]: false
		} : data;
		originalPushState(next, unused, url);
		reportLocation();
	};
	window.history.replaceState = (data, unused, url) => {
		const next = isAtHistoryRoot() ? {
			...data && typeof data === "object" ? data : {},
			[ROOT_STATE_KEY]: true
		} : data;
		originalReplaceState(next, unused, url);
		reportLocation();
	};
	window.addEventListener("message", onMessage);
	window.addEventListener("popstate", onPopState);
	window.addEventListener("hashchange", onHashChange);
	announce();
	return () => {
		window.removeEventListener("message", onMessage);
		window.removeEventListener("popstate", onPopState);
		window.removeEventListener("hashchange", onHashChange);
		window.history.pushState = originalPushState;
		window.history.replaceState = originalReplaceState;
	};
}
/** Collect static path patterns from a TanStack route tree (best-effort). */
function collectRoutePathsFromTree(routeTree) {
	const paths = /* @__PURE__ */ new Set();
	const walk = (node) => {
		if (!node || typeof node !== "object") return;
		const record = node;
		const full = typeof record.fullPath === "string" ? record.fullPath : typeof record.path === "string" ? record.path : null;
		if (full !== null && full !== "") paths.add(full.startsWith("/") ? full : `/${full}`);
		else if (full === "") paths.add("/");
		const children = record.children;
		if (Array.isArray(children)) for (const child of children) walk(child);
		else if (children && typeof children === "object") for (const child of Object.values(children)) walk(child);
	};
	walk(routeTree);
	return [...paths];
}
/**
* Mount once in `__root.tsx` so the Grok preview chrome can drive navigation
* (and later receive registered routes). Noops when the app is not embedded.
*/
function PreviewHostBridge() {
	const router = useRouter();
	(0, import_react.useEffect)(() => {
		return installPreviewHostBridge({
			navigate: (path) => {
				router.history.push(path);
			},
			getRoutePaths: () => collectRoutePathsFromTree(router.routeTree)
		});
	}, [router]);
	return null;
}
/** Drop any service worker left from the old offline shell so reloads hit the network. */
function ShellCache() {
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		if ("serviceWorker" in navigator) navigator.serviceWorker.getRegistrations().then((registrations) => {
			for (const registration of registrations) registration.unregister();
		});
		if ("caches" in window) caches.keys().then((keys) => Promise.all(keys.map((key) => caches.delete(key))));
	}, []);
	return null;
}
/**
* App-wide client provider mounted once near the root (in `src/routes/__root.tsx`):
*
*   <AuthProvider><Outlet /></AuthProvider>
*
* Better Auth's React client (`@/lib/auth/client`) needs NO context provider —
* its `useSession()` works standalone — so this is a passthrough today. It's
* kept as the single, stable mount point for any future client-side providers
* (e.g. a toast or theme provider) without churning the root shell.
*/
function AuthProvider({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children });
}
/**
* Current user + loading state. Same behavior in live preview and when deployed:
*   - Auth enabled -> the real signed-in user; `user` is `null` while
*                            the session resolves (`isPending: true`) and when
*                            signed out (`isPending: false`). Session comes from
*                            Better Auth `useSession()` → `/api/auth/get-session`.
*   - Auth disabled (`VITE_AUTH_ENABLED=false`) -> `DEV_USER`, never pending.
*
* Protect a route by waiting out `isPending` before acting on `user` —
* redirecting on `user: null` alone bounces signed-in visitors to sign-in on
* every hard reload:
*
*   import { RedirectToSignIn } from "@/lib/auth/gates";
*   const { user, isPending } = useCurrentUserState();
*   if (isPending) return null;              // still resolving — don't redirect yet
*   if (!user) return <RedirectToSignIn />;  // definitely signed out
*
* `authEnabled` is a module-level constant fixed at load, so the guarded hook
* call keeps a stable hook order across every render of a given component.
*/
function useCurrentUserState() {
	return useSessionUserState((0, import_react.useSyncExternalStore)(subscribeSignedOut, readSignedOut, () => false));
}
function useSessionUserState(signedOut) {
	const { data, isPending } = authClient.useSession();
	const id = data?.user.id;
	const displayName = data?.user.name ?? null;
	const primaryEmail = data?.user.email ?? null;
	const profileImageUrl = data?.user.image ?? null;
	const user = (0, import_react.useMemo)(() => id ? {
		id,
		displayName,
		primaryEmail,
		profileImageUrl,
		isDevFallback: false
	} : null, [
		id,
		displayName,
		primaryEmail,
		profileImageUrl
	]);
	return (0, import_react.useMemo)(() => {
		if (signedOut) return {
			user: null,
			isPending: false
		};
		if (user) return {
			user,
			isPending: false
		};
		if (isPending) return {
			user: null,
			isPending: true
		};
		return {
			user: null,
			isPending: false
		};
	}, [
		signedOut,
		user,
		isPending
	]);
}
/**
* Convenience view of `useCurrentUserState().user` for display (e.g.
* `user?.displayName ?? "Guest"`). NOTE: `null` means *loading OR signed out* —
* for redirects/guards use `useCurrentUserState()` and check `isPending`.
*/
function useCurrentUser() {
	return useCurrentUserState().user;
}
var styles_default = "/assets/styles-BlmEPtCV.css";
var APP_NAME = "ShowMyCard";
var Route$10 = createRootRoute({
	head: () => ({
		meta: [
			{ charSet: "utf-8" },
			{
				name: "viewport",
				content: "width=device-width, initial-scale=1, viewport-fit=cover"
			},
			{ title: APP_NAME },
			{
				name: "description",
				content: "Booth inventory for a trading card seller. Prices in SGD, saved to your account."
			},
			{
				name: "theme-color",
				content: "#090c0b"
			}
		],
		links: [
			{
				rel: "icon",
				type: "image/svg+xml",
				href: "/favicon.svg"
			},
			{
				rel: "stylesheet",
				href: styles_default
			},
			{
				rel: "manifest",
				href: "/__grok/manifest.webmanifest"
			},
			{
				rel: "apple-touch-icon",
				href: "/__grok/icon-180.png"
			}
		]
	}),
	component: () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("html", {
		lang: "en",
		className: "antialiased",
		suppressHydrationWarning: true,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("head", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HeadContent, {}) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("body", { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewHostBridge, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShellCache, {}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthProvider, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountBoundary, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Outlet, {}) }) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Toaster, {
				theme: "dark",
				position: "top-center",
				offset: 16,
				toastOptions: { style: {
					background: "var(--color-elevated)",
					color: "var(--color-fg)",
					border: "1px solid var(--color-border)"
				} }
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Scripts, {})
		] })]
	})
});
function AccountBoundary({ children }) {
	const pathname = useRouterState({ select: (state) => state.location.pathname });
	if (pathname === "/login" || pathname.startsWith("/api/") || pathname.startsWith("/auth/")) return children;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RequireAccount, { children });
}
function RequireAccount({ children }) {
	const { user, isPending } = useCurrentUserState();
	if (isPending) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BootScreen, {});
	if (!user) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigate, {
		to: "/login",
		search: { mode: "in" }
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AccountSync, { userId: user.id }), children] });
}
function BootScreen() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "grid min-h-dvh place-items-center bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm font-semibold text-primary",
			children: "ShowMyCard"
		})
	});
}
var $$splitComponentImporter$7 = () => import("./routes-CrgWYHi2.mjs");
var Route$9 = createFileRoute("/")({
	head: () => ({ meta: [{ title: "Cards · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$7, "component")
});
var $$splitComponentImporter$6 = () => import("./add-pWCtI8VU.mjs");
var Route$8 = createFileRoute("/add")({
	head: () => ({ meta: [{ title: "New card · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$6, "component")
});
var $$splitComponentImporter$5 = () => import("./booth-BstZ8raA.mjs");
var Route$7 = createFileRoute("/booth")({
	validateSearch: (search) => ({ start: search.start === "bundle" || search.start === "trade" ? search.start : "" }),
	head: () => ({ meta: [{ title: "Cards · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$5, "component")
});
var $$splitComponentImporter$4 = () => import("./import-DAmEXOqM.mjs");
var Route$6 = createFileRoute("/import")({
	head: () => ({ meta: [{ title: "Import cards · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$4, "component")
});
var $$splitComponentImporter$3 = () => import("./login-Cb2gr-RQ.mjs");
var Route$5 = createFileRoute("/login")({
	validateSearch: (search) => ({ mode: search.mode === "up" ? "up" : "in" }),
	search: { middlewares: [stripSearchParams({ mode: "in" })] },
	head: ({ match }) => ({ meta: [{ title: match.search.mode === "up" ? "Create your account · ShowMyCard" : "Sign in · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$3, "component")
});
var $$splitComponentImporter$2 = () => import("./studio-BIua_IAR.mjs");
var Route$4 = createFileRoute("/studio")({
	validateSearch: (search) => ({ card: typeof search.card === "string" ? search.card : "" }),
	head: () => ({ meta: [{ title: "Make a photo · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$2, "component")
});
var $$splitComponentImporter$1 = () => import("./summary-DHCtjK-B.mjs");
var Route$3 = createFileRoute("/summary")({
	head: () => ({ meta: [{ title: "Summary · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter$1, "component")
});
var $$splitComponentImporter = () => import("../_id-CJhqDq9X.mjs");
var Route$2 = createFileRoute("/cards/$id")({
	validateSearch: (search) => ({ edit: search.edit === true || search.edit === "true" || search.edit === 1 || search.edit === "1" }),
	search: { middlewares: [stripSearchParams({ edit: false })] },
	head: () => ({ meta: [{ title: "Card · ShowMyCard" }] }),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var Route$1 = createFileRoute("/api/auth/$")({ server: { handlers: {
	GET: ({ request }) => auth.handler(request),
	POST: ({ request }) => auth.handler(request)
} } });
var Route = createFileRoute("/api/card-photos/$id")({ server: { handlers: { GET: async ({ params }) => {
	try {
		const userId = await requireUserId();
		const id = String(params.id ?? "").slice(0, 80);
		if (!id) return new Response(null, { status: 404 });
		const jpeg = (await (await getSql())`
            select user_id, jpeg from card_photos where id = ${id} and user_id = ${userId}
          `).find((row) => row.user_id === userId)?.jpeg;
		if (!jpeg) return new Response(null, { status: 404 });
		const payload = jpeg.includes(",") ? jpeg.slice(jpeg.indexOf(",") + 1) : jpeg;
		const bytes = Buffer.from(payload, "base64");
		return new Response(bytes, { headers: {
			"content-type": "image/jpeg",
			"cache-control": "private, max-age=86400"
		} });
	} catch (error) {
		const status = error instanceof UnauthorizedError ? 401 : 404;
		return new Response(null, { status });
	}
} } } });
var rootRouteChildren = {
	IndexRoute: Route$9.update({
		id: "/",
		path: "/",
		getParentRoute: () => Route$10
	}),
	AddRoute: Route$8.update({
		id: "/add",
		path: "/add",
		getParentRoute: () => Route$10
	}),
	BoothRoute: Route$7.update({
		id: "/booth",
		path: "/booth",
		getParentRoute: () => Route$10
	}),
	ImportRoute: Route$6.update({
		id: "/import",
		path: "/import",
		getParentRoute: () => Route$10
	}),
	LoginRoute: Route$5.update({
		id: "/login",
		path: "/login",
		getParentRoute: () => Route$10
	}),
	StudioRoute: Route$4.update({
		id: "/studio",
		path: "/studio",
		getParentRoute: () => Route$10
	}),
	SummaryRoute: Route$3.update({
		id: "/summary",
		path: "/summary",
		getParentRoute: () => Route$10
	}),
	CardsIdRoute: Route$2.update({
		id: "/cards/$id",
		path: "/cards/$id",
		getParentRoute: () => Route$10
	}),
	ApiAuthSplatRoute: Route$1.update({
		id: "/api/auth/$",
		path: "/api/auth/$",
		getParentRoute: () => Route$10
	}),
	ApiCardPhotosIdRoute: Route.update({
		id: "/api/card-photos/$id",
		path: "/api/card-photos/$id",
		getParentRoute: () => Route$10
	})
};
var routeTree = Route$10._addFileChildren(rootRouteChildren)._addFileTypes();
var router_exports = /* @__PURE__ */ __exportAll({ getRouter: () => getRouter });
function getRouter() {
	return createRouter({
		routeTree,
		rewrite: previewPathRewrite(),
		defaultPreload: "intent",
		defaultErrorComponent: AppErrorComponent,
		defaultNotFoundComponent: NotFound
	});
}
//#endregion
export { filterCards as A, sortCards as B, AppShell as C, cardGoneLabel as D, allocateSale as E, moneyToField as F, sumMoney as H, nextCode as I, normalizeGrade as L, formatSgd as M, hasFloor as N, codeOwner as O, joinGrade as P, parseCsv as R, cn as S, GRADE_COMPANIES as T, toCsv as U, splitGrade as V, loadPhotoUrl as _, Route$7 as a, Button as b, switchInventoryUser as c, dismissPhoneImport as d, importPhoneCards as f, ensurePhotoBlob as g, cachedPhotoUrl as h, Route$5 as i, formatFloor as j, ebaySoldUrl as k, useCards as l, useSyncStatus as m, Route$2 as n, useCurrentUser as o, saveLabel as p, Route$4 as r, useCurrentUserState as s, router_exports as t, useLoadInventory as u, createSsrRpc as v, PageHeader as w, buttonVariants as x, deleteInventoryDb as y, parseMoney as z };

//#region node_modules/.nitro/vite/services/ssr/assets/comps-DUcxsJnt.js
var EMPTY = {
	player: "",
	year: "",
	brand: "",
	product: "",
	subset: "",
	number: "",
	parallel: "Base",
	printRun: "",
	team: "",
	graded: false,
	company: "",
	grade: "",
	rookie: false,
	confidence: "medium",
	guessed: []
};
function emptySeenCard() {
	return {
		...EMPTY,
		guessed: []
	};
}
function clean(value, max) {
	if (typeof value !== "string") return "";
	return value.replace(/\s+/g, " ").trim().slice(0, max);
}
function flag(value) {
	return value === true || value === "true";
}
function companyName(value) {
	const match = /\b(PSA|BGS|SGC|CGC|TAG)\b/i.exec(value);
	return match ? match[1].toUpperCase() : "";
}
var GUESSED_FIELDS = [
	"year",
	"brand",
	"product",
	"subset",
	"number",
	"parallel",
	"rookie"
];
function parseGuessed(value) {
	if (!Array.isArray(value)) return [];
	const allowed = new Set(GUESSED_FIELDS);
	const seen = /* @__PURE__ */ new Set();
	for (const item of value) {
		if (typeof item !== "string" || !allowed.has(item) || seen.has(item)) continue;
		seen.add(item);
	}
	return [...seen];
}
function gradeNumber(value) {
	return /(\d{1,2}(?:\.\d)?)/.exec(value)?.[1] ?? "";
}
function asMoney(value) {
	const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value.replace(/[^0-9.]/g, "")) : NaN;
	if (!Number.isFinite(numeric) || numeric <= 0 || numeric >= 25e4) return null;
	return Math.round(numeric * 100) / 100;
}
function extractJsonObject(text) {
	const source = /```(?:json)?\s*([\s\S]*?)```/.exec(text)?.[1] ?? text;
	const start = source.indexOf("{");
	const end = source.lastIndexOf("}");
	if (start < 0 || end <= start) throw new Error("no json");
	const slice = source.slice(start, end + 1);
	try {
		return JSON.parse(slice);
	} catch {
		return JSON.parse(slice.replace(/,\s*([}\]])/g, "$1"));
	}
}
function responseText(body) {
	if (!body || typeof body !== "object") return "";
	const record = body;
	const chunks = [];
	if (typeof record.output_text === "string") chunks.push(record.output_text);
	if (Array.isArray(record.output)) for (const item of record.output) {
		if (!item || typeof item !== "object") continue;
		const content = item.content;
		if (typeof content === "string") chunks.push(content);
		if (!Array.isArray(content)) continue;
		for (const part of content) if (typeof part === "string") chunks.push(part);
		else if (part && typeof part === "object" && typeof part.text === "string") chunks.push(part.text);
	}
	const choice = record.choices?.[0]?.message?.content;
	if (typeof choice === "string") chunks.push(choice);
	return chunks.join("\n").trim();
}
function parseSeenCard(raw) {
	const record = raw && typeof raw === "object" ? raw : {};
	const player = clean(record.player, 80).replace(/\s+\(?rookie\)?$/i, "").replace(/\s+\(?RC\)?$/i, "").trim();
	const confidence = record.confidence === "high" || record.confidence === "low" ? record.confidence : "medium";
	const graded = flag(record.graded);
	const company = graded ? companyName(clean(record.company, 20)) : "";
	const grade = graded ? gradeNumber(clean(record.grade, 20)) : "";
	const parallel = clean(record.parallel, 40) || "Base";
	return {
		player,
		year: clean(record.year, 20),
		brand: clean(record.brand, 40),
		product: clean(record.product, 60),
		subset: clean(record.subset, 60),
		number: clean(record.number, 20).replace(/^#/, ""),
		parallel,
		printRun: clean(record.printRun, 12).replace(/^\//, ""),
		team: clean(record.team, 60),
		graded: graded && Boolean(grade),
		company,
		grade,
		rookie: flag(record.rookie),
		confidence,
		guessed: parseGuessed(record.guessed)
	};
}
function parseCompQuote(raw) {
	const record = raw && typeof raw === "object" ? raw : {};
	const sales = [];
	if (Array.isArray(record.salesUsd)) for (const item of record.salesUsd) {
		const money = asMoney(typeof item === "object" && item ? item.usd : item);
		if (money !== null) sales.push(money);
		if (sales.length >= 8) break;
	}
	return {
		salesUsd: sales,
		guideUsd: asMoney(record.guideUsd),
		guideLabel: clean(record.guideLabel, 80),
		sourceUrl: clean(record.sourceUrl, 300)
	};
}
function saleDate(value) {
	const text = clean(value, 20);
	return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}
function saleUrl(value) {
	const text = clean(value, 300);
	return /^https?:\/\//i.test(text) ? text : null;
}
/** Completed sales from a price search. Blank titles and bad URLs are kept so they can be shown, not counted. */
function parseCompSales(raw) {
	const record = raw && typeof raw === "object" ? raw : {};
	const list = Array.isArray(record.sales) ? record.sales : Array.isArray(record.salesUsd) ? record.salesUsd : [];
	const sales = [];
	for (const item of list) {
		if (!item || typeof item !== "object") continue;
		const row = item;
		const usd = asMoney(row.usd ?? row.price);
		if (usd === null) continue;
		sales.push({
			usd,
			date: saleDate(row.date),
			title: clean(row.title, 120),
			url: saleUrl(row.url ?? row.sourceUrl)
		});
		if (sales.length >= 8) break;
	}
	return sales;
}
function normalizeCompSales(value) {
	const sales = parseCompSales({ sales: typeof value === "string" ? safeJson(value) : value });
	return sales.length > 0 ? sales : null;
}
function safeJson(value) {
	try {
		return JSON.parse(value);
	} catch {
		return null;
	}
}
/** A sale counts toward the median only when it has a title and a source URL. */
function linkedCompSales(sales) {
	return sales.filter((sale) => sale.usd > 0 && sale.title.trim() !== "" && Boolean(sale.url?.trim()));
}
var PARALLEL_PHRASES = [
	"raywave refractor",
	"gold refractor",
	"silver prizm",
	"pink refractor",
	"green refractor",
	"orange refractor",
	"purple refractor",
	"blue refractor",
	"red refractor",
	"black refractor",
	"aqua refractor",
	"sepia refractor",
	"cracked ice",
	"printing plate",
	"x-fractor",
	"x fractor",
	"superfractor",
	"raywave",
	"refractor",
	"prizm",
	"silver",
	"gold",
	"pink",
	"green",
	"orange",
	"purple",
	"aqua",
	"teal",
	"sepia",
	"ruby",
	"sapphire",
	"violet",
	"emerald",
	"mojo",
	"disco",
	"shimmer",
	"camo",
	"hyper",
	"lava",
	"holo",
	"scope",
	"ice",
	"wave"
];
function cardNumbersInTitle(title) {
	const stripped = title.replace(/\b(?:19|20)\d{2}-\d{2}\b/g, " ").replace(/\b(?:19|20)\d{2}\b/g, " ").replace(/\b(?:PSA|BGS|SGC|CGC|TAG)\s*\d{1,2}(?:\.\d)?\b/gi, " ").replace(/(?<!#)\b\d{1,4}\s*\/\s*\d{1,4}\b/g, " ").replace(/\/\s*\d{1,4}\b/g, " ").replace(/\b(?:of|out of)\s+\d{1,4}\b/gi, " ");
	const found = /* @__PURE__ */ new Set();
	for (const match of stripped.matchAll(/#\s*(\d{1,4}[a-z]?)\b/gi)) found.add((match[1] ?? "").toLowerCase());
	for (const match of stripped.matchAll(/\b(?:no\.?|number)\s*#?\s*(\d{1,4}[a-z]?)\b/gi)) found.add((match[1] ?? "").toLowerCase());
	if (found.size === 0) for (const match of stripped.matchAll(/\b(\d{1,4})\b/g)) found.add(match[1] ?? "");
	return [...found].filter(Boolean);
}
function parallelPhrases(title) {
	const phrasesByLength = [...PARALLEL_PHRASES].sort((a, b) => b.length - a.length);
	const text = title.toLowerCase();
	const found = [];
	let index = 0;
	while (index < text.length) {
		let match = "";
		for (const phrase of phrasesByLength) {
			if (!text.startsWith(phrase, index)) continue;
			const before = index === 0 || !/[a-z0-9]/.test(text[index - 1] ?? "");
			const afterAt = index + phrase.length;
			const after = afterAt >= text.length || !/[a-z0-9]/.test(text[afterAt] ?? "");
			if (before && after) {
				match = phrase;
				break;
			}
		}
		if (match) {
			found.push(match);
			index += match.length;
		} else index += 1;
	}
	return found;
}
function parallelConflicts(formParallel, title) {
	const wanted = formParallel.trim().toLowerCase().replace(/\s+/g, " ");
	if (!wanted || wanted === "base") return false;
	const phrases = parallelPhrases(title);
	if (phrases.length === 0) return false;
	return phrases.some((phrase) => {
		if (phrase === wanted) return false;
		if (wanted.includes(phrase) && !GENERIC_FINISH.has(phrase)) return false;
		return true;
	});
}
function parallelShown(formParallel, title) {
	const wanted = formParallel.trim().toLowerCase().replace(/\s+/g, " ");
	if (!wanted || wanted === "base") return true;
	if (` ${title.toLowerCase().replace(/\s+/g, " ")} `.includes(` ${wanted} `) && !parallelConflicts(formParallel, title)) return true;
	const phrases = parallelPhrases(title);
	if (phrases.length === 0 || parallelConflicts(formParallel, title)) return false;
	return phrases.some((phrase) => phrase === wanted || wanted.includes(phrase) && !GENERIC_FINISH.has(phrase));
}
/** Drop sales that do not show this card's number and parallel, or a slab when this card is raw. */
function filterCompSales(sales, input) {
	const wanted = input.number.trim().replace(/^#/, "").toLowerCase();
	return sales.filter((sale) => {
		const title = sale.title ?? "";
		if (input.raw && /\b(PSA|BGS|SGC|CGC)\b/i.test(title)) return false;
		if (wanted) {
			const numbers = cardNumbersInTitle(title);
			if (!numbers.includes(wanted) || numbers.some((number) => number !== wanted)) return false;
		}
		if (!parallelShown(input.parallel, title)) return false;
		return true;
	});
}
function compIsEstimate(sales) {
	return linkedCompSales(sales).length < 3;
}
function compFromLinkedSales(sales, usdToSgd) {
	return medianSalesComp(linkedCompSales(sales).map((sale) => sale.usd), usdToSgd)?.compSgd ?? null;
}
/** Rate implied by the current comp, so removing a sale does not jump to a new exchange rate. */
function impliedUsdToSgd(sales, compSgd) {
	if (!(compSgd && compSgd > 0)) return null;
	const medianUsd = medianSalesComp(linkedCompSales(sales).map((sale) => sale.usd), 1)?.medianUsd;
	if (!medianUsd) return null;
	const rate = compSgd / medianUsd;
	return rate > .5 && rate < 3 ? rate : null;
}
function repriceAfterDrop(before, after, compSgd) {
	return compFromLinkedSales(after, impliedUsdToSgd(before, compSgd) ?? 1.28);
}
function slugify(value) {
	return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function titleSlug(slug) {
	const small = /* @__PURE__ */ new Set([
		"of",
		"the",
		"and",
		"in",
		"a"
	]);
	const acronym = /* @__PURE__ */ new Set([
		"nba",
		"nfl",
		"mlb",
		"nhl",
		"wnba",
		"ufc",
		"rc",
		"ssp"
	]);
	return slug.split("-").filter(Boolean).map((word, index) => {
		if (/^\d/.test(word)) return word;
		if (acronym.has(word)) return word.toUpperCase();
		if (index > 0 && small.has(word)) return word;
		return word.charAt(0).toUpperCase() + word.slice(1);
	}).join(" ");
}
/** Fill a missing set from a price-guide URL when the model only returned the price. */
function enrichFromSource(card, sourceUrl) {
	const next = { ...card };
	let decoded = sourceUrl;
	try {
		decoded = decodeURIComponent(sourceUrl);
	} catch {
		decoded = sourceUrl;
	}
	const path = (decoded.split(/[?#]/)[0] ?? decoded).replace(/\/+$/, "");
	const match = /cards-([a-z0-9-]+?)(?:\/([a-z0-9-]+))?$/i.exec(path);
	if (!match || !/sportscardspro|130point/i.test(path)) return next;
	const setSlug = match[1].toLowerCase();
	const cardSlug = (match[2] ?? "").toLowerCase();
	const subsetSlug = slugify(next.subset);
	const productSlugGuess = slugify(next.product);
	let productSlug = setSlug;
	if (subsetSlug && setSlug.endsWith(`-${subsetSlug}`)) productSlug = setSlug.slice(0, -(subsetSlug.length + 1));
	else if (!subsetSlug && productSlugGuess && setSlug.endsWith(`-${productSlugGuess}`)) {
		productSlug = setSlug.slice(0, -(productSlugGuess.length + 1));
		next.subset = next.product;
	}
	if ((!next.product || slugify(next.product) === slugify(next.subset)) && productSlug) {
		const titled = titleSlug(productSlug);
		if (titled && slugify(titled) !== slugify(next.subset)) {
			next.product = titled;
			if (next.year && titled.toLowerCase().startsWith(next.year.toLowerCase())) next.year = "";
			if (next.brand && titled.toLowerCase().includes(next.brand.toLowerCase())) next.brand = "";
		}
	}
	if (!next.number) {
		const tail = cardSlug.split("-").pop() ?? "";
		if (/\d/.test(tail)) next.number = tail;
	}
	return next;
}
var MAKERS = [
	"Upper Deck",
	"Topps",
	"Panini",
	"Bowman",
	"Donruss",
	"Fleer",
	"Leaf"
];
function escapeRegExp(value) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function preferYear(current, next) {
	if (!current) return next;
	if (current.slice(0, 4) === next.slice(0, 4)) return current.includes("-") ? current : next.includes("-") ? next : current;
	return current.length >= next.length ? current : next;
}
/** One season, the manufacturer, and the rest of the product line. Drops a repeated year like "2025" next to "2025-26". */
function normalizeIdentity(card) {
	const source = [
		card.year,
		card.brand,
		card.product
	].map((part) => part.trim()).filter(Boolean).join(" ");
	if (!source) return card;
	const years = [...source.matchAll(/\b((?:19|20)\d{2}(?:-\d{2})?)\b/g)].map((match) => match[1] ?? "");
	let year = "";
	for (const item of years) if (item) year = preferYear(year, item);
	let rest = source;
	if (year) {
		rest = rest.replace(new RegExp(`\\b${escapeRegExp(year)}\\b`, "gi"), " ");
		rest = rest.replace(new RegExp(`\\b${year.slice(0, 4)}\\b`, "g"), " ");
	}
	rest = rest.replace(/\s+/g, " ").trim();
	let brand = "";
	for (const name of MAKERS) if (new RegExp(`\\b${escapeRegExp(name)}\\b`, "i").test(rest)) {
		brand = name;
		rest = rest.replace(new RegExp(`\\b${escapeRegExp(name)}\\b`, "gi"), " ").replace(/\s+/g, " ").trim();
		break;
	}
	return {
		...card,
		year,
		brand,
		product: rest
	};
}
function cutsProduct(current, incoming) {
	const a = current.trim().toLowerCase();
	const b = incoming.trim().toLowerCase();
	if (!a || !b || a === b) return false;
	if (a.includes(b) && b.length < a.length) return true;
	return MAKERS.some((name) => name.toLowerCase() === b);
}
function preferProduct(current, incoming) {
	const a = current.trim();
	const b = incoming.trim();
	if (!b) return a;
	if (!a) return b;
	const al = a.toLowerCase();
	const bl = b.toLowerCase();
	if (al === bl || al.includes(bl)) return a;
	if (bl.includes(al)) return b;
	return a;
}
var GENERIC_FINISH = /* @__PURE__ */ new Set([
	"refractor",
	"prizm",
	"holo",
	"parallel",
	"wave",
	"wave refractor",
	"refractors"
]);
/** A specific finish the photo actually showed. A generic word such as Refractor is not one. */
function printedParallel(value) {
	const text = value.trim();
	const key = text.toLowerCase();
	if (!key || key === "base" || key === "unknown" || key === "n/a" || key === "?") return "";
	if (GENERIC_FINISH.has(key)) return "";
	return text;
}
function finishConfirmed(photo, found) {
	const seen = photo.trim().toLowerCase();
	const named = found.trim().toLowerCase();
	if (!named || named === "base") return false;
	if (!seen || seen === "base" || seen === named) return true;
	return named.includes(seen) && named.length > seen.length;
}
function setHead(card) {
	const named = normalizeIdentity(card);
	return [
		named.year,
		named.brand,
		named.product
	].map((part) => part.trim()).filter(Boolean).join(" ");
}
function formatCardSet(card) {
	const head = setHead(card);
	const subset = card.subset.trim();
	const parallel = card.parallel.trim();
	const parts = [head];
	if (subset && !head.toLowerCase().includes(subset.toLowerCase())) parts.push(subset);
	if (parallel && parallel.toLowerCase() !== "base" && !head.toLowerCase().includes(parallel.toLowerCase()) && subset.toLowerCase() !== parallel.toLowerCase()) parts.push(parallel);
	return parts.filter(Boolean).join(" · ");
}
/** Set line for the form: year, brand, product, and insert. Parallel stays in its own field. */
function formatSetField(card) {
	const head = setHead(card);
	const subset = card.subset.trim();
	if (subset && !head.toLowerCase().includes(subset.toLowerCase())) return [head, subset].filter(Boolean).join(" · ");
	return head;
}
function formatParallelField(card) {
	const parallel = card.parallel.trim();
	if (!parallel || parallel.toLowerCase() === "base") return "";
	return parallel;
}
function formatCardNumber(card) {
	const number = card.number.trim().replace(/^#/, "");
	const run = card.printRun.trim().replace(/^\//, "");
	if (!number) return run ? `/${run}` : "";
	if (!run || number.includes("/")) return number;
	return `${number}/${run}`;
}
/** One line for the photo read, e.g. "2025-26 Topps Chrome Update #154 Kon Knueppel RC Raywave Refractor · Not graded". */
function formatReadTitle(card) {
	const setName = setHead(card);
	const number = card.number.trim().replace(/^#/, "");
	const parallel = card.parallel.trim();
	const head = [
		setName,
		number ? `#${number}` : "",
		card.player.trim(),
		card.rookie ? "RC" : "",
		parallel && parallel.toLowerCase() !== "base" ? parallel : ""
	].filter(Boolean).join(" ");
	const grade = gradeLabel(card);
	const shown = grade === "Raw" ? "Not graded" : grade;
	return head ? `${head} · ${shown}` : shown;
}
var CHECKLIST_KEYS = [
	"year",
	"brand",
	"product",
	"subset"
];
/** Fill a missing year, brand, product, or insert from a checklist and mark those guessed.
* Card number and parallel stay what the photo showed. A number that was not printed stays empty.
* A generic pattern word is not a named parallel. */
function fillFromChecklist(photo, found, _parallelUnread) {
	const seen = normalizeIdentity(photo);
	const checklist = normalizeIdentity(found);
	const next = {
		...seen,
		guessed: []
	};
	const guessed = seen.guessed.filter((key) => key !== "number" && key !== "parallel");
	for (const key of CHECKLIST_KEYS) {
		const photoValue = seen[key].trim();
		const foundValue = checklist[key].trim();
		if (!foundValue) continue;
		if (!photoValue) {
			next[key] = foundValue;
			if (!guessed.includes(key)) guessed.push(key);
			continue;
		}
		if (key === "year" && seen.guessed.includes("year") && !photoValue.includes("-") && foundValue.includes("-") && foundValue.startsWith(photoValue.slice(0, 4))) next.year = foundValue;
	}
	const fuller = preferProduct(next.product, checklist.product);
	if (fuller && fuller.toLowerCase() !== next.product.trim().toLowerCase()) {
		next.product = fuller;
		if (!guessed.includes("product")) guessed.push("product");
	}
	next.number = seen.guessed.includes("number") ? "" : seen.number.trim().replace(/^#/, "");
	next.parallel = seen.guessed.includes("parallel") ? "Base" : printedParallel(seen.parallel) || "Base";
	next.rookie = seen.rookie;
	next.guessed = guessed;
	next.player = photo.player;
	next.graded = photo.graded;
	next.company = photo.company;
	next.grade = photo.grade;
	next.confidence = photo.confidence;
	return normalizeIdentity(next);
}
/** Fill blank fields, and replace a previous automatic value. Leave anything the user typed. */
function pickAutoFields(current, previous, incoming, mode) {
	const next = { ...current };
	for (const field of [
		"name",
		"set",
		"number",
		"ask",
		"comp"
	]) {
		const value = incoming[field].trim();
		if (!value) continue;
		const owned = !current[field].trim() || current[field] === previous[field];
		if (mode === "replace" || owned) next[field] = value;
	}
	return next;
}
function gradeLabel(card) {
	if (!card.graded) return "Raw";
	return [card.company, card.grade].filter(Boolean).join(" ") || "Graded";
}
/** Sold-listing query. Names the number and parallel whenever they are set. */
function priceSearchQuery(card) {
	const number = card.number.trim().replace(/^#/, "");
	const parallel = card.parallel.trim();
	const finish = parallel && parallel.toLowerCase() !== "base" ? parallel : "";
	const grade = card.graded ? gradeLabel(card) : "raw";
	return [
		card.year,
		card.brand,
		card.product,
		card.subset,
		card.player,
		number ? `#${number}` : "",
		finish,
		grade,
		"sold"
	].map((part) => part.trim()).filter(Boolean).join(" ");
}
var NO_MATCHING_SALES_NOTE = "No matching sales found. See eBay sold prices, then type the comp.";
/** Brief for the pricing search. The card number and parallel, when set, are the search. */
function buildPricePrompt(card) {
	const grade = gradeLabel(card);
	const query = priceSearchQuery(card);
	const number = card.number.trim().replace(/^#/, "");
	const parallel = card.parallel.trim();
	const namedParallel = Boolean(parallel && parallel.toLowerCase() !== "base");
	return `Find completed sold listings for this exact sports card. Use at most 4 web searches, then stop.

Search this query first, as written, and do not change it: ${query}
The first web search must use that text exactly.

${[number ? `The card number is #${number}. Every sale title must show #${number}. Do not use any other number.` : "", namedParallel ? `The parallel is ${parallel}. Every sale title must show ${parallel}. Do not use Base or any other parallel.` : "No parallel was named, so this is the base card. Do not use a color parallel or a serial price."].filter(Boolean).join(" ")}
Grade to price: ${grade}. Price ungraded cards when the grade is Raw, otherwise that exact grade. Do not price a slab when the grade is Raw.

What to price:
- Player: ${card.player || "unknown"}
- Team: ${card.team || "unknown"}
- Year: ${card.year || "unknown"}
- Brand: ${card.brand || "unknown"}
- Product: ${card.product || "unknown"}
- Insert / subset: ${card.subset || "none"}
- Number: ${number ? `#${number}` : "not set"}
- Parallel: ${namedParallel ? parallel : "Base"}${card.printRun ? ` /${card.printRun}` : ""}
- Rookie mark: ${card.rookie ? "yes" : "no"}

Return JSON only:
{"player":"","year":"","brand":"","product":"","subset":"","number":"${number}","parallel":"${namedParallel ? parallel : "Base"}","printRun":"","sales":[{"usd":0,"date":"","title":"","url":""}],"guideUsd":null,"guideLabel":"","sourceUrl":""}
sales is up to 6 completed sales you actually saw for the search query, excluding shipping. Keep a sale only when its title shows ${number ? `#${number}` : "this card"}${namedParallel ? ` and ${parallel}` : ""}. Leave out every other number and every other parallel. Each sale needs the USD price, the date as YYYY-MM-DD when the page showed one (otherwise ""), the listing title, and the listing URL.
Do not invent a sale, a date, a title, or a URL. If none of the listings match, return [] for sales.
guideUsd is a price-guide value for this exact card and grade, or null. Do not use a guide for a different number or parallel.
sourceUrl is the page you read the price from.`;
}
/** Keep the photo's grade. Fill in set details the front of the card often hides. */
function mergeIdentity(seen, found) {
	const next = { ...seen };
	for (const key of [
		"year",
		"brand",
		"product",
		"subset",
		"number",
		"team"
	]) {
		const incoming = found[key].trim();
		if (!incoming) continue;
		if (key === "number" && seen.number.trim() && !seen.guessed.includes("number")) continue;
		if (key === "product" && cutsProduct(seen.product, incoming)) continue;
		next[key] = incoming;
	}
	if (!seen.player.trim() && found.player.trim()) next.player = found.player.trim();
	if (seen.parallel.trim() && seen.parallel.trim().toLowerCase() !== "base") {
		const finish = found.parallel.trim();
		if (finish && finish.toLowerCase() !== "base" && (seen.guessed.includes("parallel") || finishConfirmed(seen.parallel, finish))) next.parallel = finish;
		if (found.printRun.trim()) next.printRun = found.printRun.trim();
	} else {
		next.parallel = "Base";
		next.printRun = seen.printRun.trim();
	}
	next.graded = seen.graded;
	next.company = seen.company;
	next.grade = seen.grade;
	return next;
}
function median(values) {
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	const value = sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
	return Math.round(value * 100) / 100;
}
/** Ask is comp plus 20%, to the nearest dollar, and never under S$1. */
function askFromComp(compSgd) {
	if (!(compSgd > 0)) return 0;
	return Math.max(1, Math.round(compSgd * 1.2));
}
/** Median recent sale in S$, plus the ask that follows from it. Null when there are no sales. */
function medianSalesComp(salesUsd, usdToSgd) {
	const sales = salesUsd.filter((value) => value > 0);
	if (sales.length === 0 || !(usdToSgd > 0)) return null;
	const medianUsd = median(sales);
	const compSgd = Math.round(medianUsd * usdToSgd * 100) / 100;
	if (!(compSgd > 0)) return null;
	return {
		medianUsd,
		compSgd,
		askSgd: askFromComp(compSgd),
		count: sales.length
	};
}
function compSalesHint(count, medianUsd) {
	return `Median of ${count} recent ${count === 1 ? "sale" : "sales"} (${formatUsd(medianUsd)}).`;
}
function formatUsd(value) {
	const rounded = Math.round(value * 100) / 100;
	return Number.isInteger(rounded) ? `US$${rounded}` : `US$${rounded.toFixed(2)}`;
}
//#endregion
export { parseCompSales as C, responseText as D, repriceAfterDrop as E, parseCompQuote as S, pickAutoFields as T, linkedCompSales as _, compSalesHint as a, normalizeCompSales as b, extractJsonObject as c, formatCardNumber as d, formatCardSet as f, formatUsd as g, formatSetField as h, compIsEstimate as i, fillFromChecklist as l, formatReadTitle as m, askFromComp as n, emptySeenCard as o, formatParallelField as p, buildPricePrompt as r, enrichFromSource as s, NO_MATCHING_SALES_NOTE as t, filterCompSales as u, medianSalesComp as v, parseSeenCard as w, normalizeIdentity as x, mergeIdentity as y };

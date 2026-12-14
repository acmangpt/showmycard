import { B as sortCards, H as sumMoney } from "./router-CGGLnscc.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/summary-CsKVMp_G.js
var PAYMENT_ORDER = [
	"cash",
	"paynow",
	"card",
	"other"
];
var PAYMENT_LABEL = {
	cash: "Cash",
	paynow: "PayNow",
	card: "Card",
	other: "Other"
};
var SALES_CSV_COLUMNS = [
	"when",
	"sale",
	"payment",
	"code",
	"name",
	"set",
	"number",
	"grade",
	"cost",
	"price",
	"profit",
	"note"
];
function paymentLabel(payment) {
	return PAYMENT_LABEL[payment] ?? "Other";
}
function startOfLocalDay(now) {
	const date = new Date(now);
	date.setHours(0, 0, 0, 0);
	return date.getTime();
}
function startOfNextLocalDay(now) {
	const date = new Date(now);
	date.setHours(0, 0, 0, 0);
	date.setDate(date.getDate() + 1);
	return date.getTime();
}
function inSummaryRange(at, range, now) {
	if (!Number.isFinite(at)) return false;
	if (range === "all") return true;
	return at >= startOfLocalDay(now) && at < startOfNextLocalDay(now);
}
function formatWhen(at) {
	const date = new Date(at);
	const pad = (value) => String(value).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function fileDay(now) {
	const date = new Date(now);
	const pad = (value) => String(value).padStart(2, "0");
	return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
function salesFileName(range, now) {
	return range === "all" ? "showmycard-sales-all.csv" : `showmycard-sales-${fileDay(now)}.csv`;
}
function summaryImageName(range, now) {
	return range === "all" ? "showmycard-summary-all.png" : `showmycard-summary-${fileDay(now)}.png`;
}
function formatMargin(margin) {
	if (margin === null) return "—";
	return `${(Math.round(margin * 1e3) / 10).toFixed(1)}%`;
}
function money(value) {
	const number = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(number)) return 0;
	return Math.round(number * 100) / 100;
}
function asPayment(value) {
	if (value === "cash" || value === "paynow" || value === "card" || value === "other") return value;
	return "other";
}
function buildSummary(cards, sales, trades, range, now) {
	const periodSales = sales.filter((sale) => inSummaryRange(sale.at, range, now));
	const buckets = /* @__PURE__ */ new Map();
	for (const payment of PAYMENT_ORDER) buckets.set(payment, {
		count: 0,
		revenue: [],
		profit: []
	});
	const revenueParts = [];
	const costParts = [];
	const sellers = [];
	for (const sale of periodSales) {
		const payment = asPayment(sale.payment);
		const bucket = buckets.get(payment);
		if (!bucket) continue;
		const lines = Array.isArray(sale.lines) ? sale.lines : [];
		const linePrices = lines.map((line) => money(line?.price));
		const total = Number.isFinite(sale.total) ? money(sale.total) : sumMoney(linePrices);
		bucket.count += 1;
		bucket.revenue.push(total);
		revenueParts.push(total);
		lines.forEach((line, index) => {
			const before = line?.before;
			const price = linePrices[index] ?? 0;
			const cost = money(before?.cost);
			const profit = sumMoney([price, -cost]);
			costParts.push(cost);
			bucket.profit.push(profit);
			sellers.push({
				cardId: line?.cardId || before?.id || "",
				code: before?.code ?? "",
				name: before?.name ?? "Card",
				grade: before?.grade ?? "",
				cost,
				price,
				profit
			});
		});
	}
	sellers.sort((a, b) => {
		if (b.profit !== a.profit) return b.profit - a.profit;
		if (b.price !== a.price) return b.price - a.price;
		return a.code.localeCompare(b.code, void 0, {
			numeric: true,
			sensitivity: "base"
		});
	});
	const periodTrades = trades.filter((trade) => inSummaryRange(trade.at, range, now));
	const cashIns = [];
	const cashOuts = [];
	const nets = [];
	for (const trade of periodTrades) {
		const cash = money(trade.cash);
		nets.push(cash);
		if (cash > 0) cashIns.push(cash);
		else if (cash < 0) cashOuts.push(-cash);
	}
	const revenue = sumMoney(revenueParts);
	const cost = sumMoney(costParts);
	const profit = sumMoney([revenue, -cost]);
	return {
		saleCount: periodSales.length,
		cardCount: sellers.length,
		revenue,
		cost,
		profit,
		margin: revenue === 0 ? null : profit / revenue,
		payments: PAYMENT_ORDER.map((payment) => {
			const bucket = buckets.get(payment);
			return {
				payment,
				label: paymentLabel(payment),
				count: bucket.count,
				revenue: sumMoney(bucket.revenue),
				profit: sumMoney(bucket.profit)
			};
		}),
		tradeCount: periodTrades.length,
		netCash: sumMoney(nets),
		cashIn: sumMoney(cashIns),
		cashOut: sumMoney(cashOuts),
		sellers,
		unsold: sortCards(cards.filter((card) => !card.sold), "code", "asc")
	};
}
function csvCell(value) {
	if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, "\"\"")}"`;
	return value;
}
function moneyCell(value) {
	return (Math.round(value * 100) / 100).toFixed(2);
}
function salesToCsv(sales, range, now) {
	const period = sales.filter((sale) => inSummaryRange(sale.at, range, now)).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));
	const lines = [SALES_CSV_COLUMNS.join(",")];
	for (const sale of period) {
		const payment = paymentLabel(asPayment(sale.payment));
		const note = sale.buyerNote ?? "";
		const rows = Array.isArray(sale.lines) ? sale.lines : [];
		for (const line of rows) {
			const before = line?.before;
			const price = money(line?.price);
			const cost = money(before?.cost);
			lines.push([
				formatWhen(sale.at),
				sale.id,
				payment,
				before?.code ?? "",
				before?.name ?? "",
				before?.set ?? "",
				before?.number ?? "",
				before?.grade ?? "",
				moneyCell(cost),
				moneyCell(price),
				moneyCell(sumMoney([price, -cost])),
				note
			].map(csvCell).join(","));
		}
	}
	return `\uFEFF${lines.join("\r\n")}\r\n`;
}
//#endregion
export { summaryImageName as a, salesToCsv as i, formatMargin as n, salesFileName as r, buildSummary as t };

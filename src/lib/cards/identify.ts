import { createServerFn } from "@tanstack/react-start";
import {
  compSalesHint,
  emptySeenCard,
  enrichFromSource,
  extractJsonObject,
  fillFromChecklist,
  formatCardSet,
  filterCompSales,
  linkedCompSales,
  medianSalesComp,
  mergeIdentity,
  normalizeIdentity,
  NO_MATCHING_SALES_NOTE,
  parseCompQuote,
  parseCompSales,
  parseSeenCard,
  buildPricePrompt,
  responseText,
  type SeenCard,
} from "@/lib/cards/comps";

const MODEL = "grok-4.5";
const MAX_IMAGE_CHARS = 700_000;

export type ReadCardResult = { ok: true; card: SeenCard } | { ok: false; error: string };

export type PriceCardResult =
  | {
      ok: true;
      card: SeenCard;
      askSgd: number | null;
      compSgd: number | null;
      compNote: string;
      summary: string;
      sourceUrl: string;
      setLabel: string;
      sales: import("@/lib/cards/types").CompSale[];
    }
  | { ok: false; error: string };

const READ_PROMPT = `Look at the sports card in this photo. Ignore any app screen around it. If the back is in the frame, read the set line and the card number from the back.
Return JSON only, no markdown:
{"player":"","year":"","brand":"","product":"","subset":"","number":"","parallel":"","printRun":"","team":"","graded":false,"company":"","grade":"","rookie":false,"confidence":"medium","guessed":[]}
Rules:
- player is the athlete printed on the card.
- year is the season exactly as printed, once, such as 2025-26 or 2024-25. Do not shorten 2025-26 to 2025, and do not write the year twice. If no season is printed, "".
- brand is only the manufacturer (Topps, Panini, Upper Deck, Bowman). Never a year. Otherwise "".
- product is the full product line without the year and without repeating the brand, such as Chrome Update, Chrome, Prizm, Court Kings, or Select. A Chrome logo plus the word Update means Chrome Update. Do not shorten the product to the brand. Otherwise "".
- subset is the insert title printed on the card, such as Works in Progress. Otherwise "".
- number is only the checklist number whose digits you can read on this photo, usually on the back. Digits only, no #. If the digits are not printed in the photo, "". Never guess a number and never take one from memory.
- parallel is a specific finish only when the name is printed or the pattern is unmistakable, such as Raywave Refractor, Silver Prizm, or Gold. If you only see a generic refractor, a wave, or you are not sure of the name, "". Do not guess.
- The product name is not the parallel. Prizm or Chrome as the product stays in product. A Silver Prizm or Raywave Refractor is the parallel.
- printRun is the serial denominator when it is printed, like 99, otherwise "".
- rookie is true only when an RC mark or Rookie Card label is visible.
- graded is true only when a slab and grade label are visible. company is PSA, BGS, SGC, CGC, or TAG. grade is the number only, like 10 or 9.5.
- Put a field in guessed when you are not sure it is printed. Leave guessed empty when every filled field is visible. Never invent a number or a parallel.`;

function checklistPrompt(card: SeenCard): string {
  const query = [card.year, card.brand, card.product, card.player, "checklist"].filter(Boolean).join(" ");
  return `Find the printed set line for this sports card. Search for: ${query}. Use at most 4 web searches, then stop.

Already seen on the photo:
- Player: ${card.player || "unknown"}
- Team: ${card.team || "unknown"}
- Year: ${card.year || "not visible"}
- Brand: ${card.brand || "not visible"}
- Product: ${card.product || "not visible"}
- Insert / subset: ${card.subset || "not visible"}
- Rookie mark: ${card.rookie ? "yes" : "not visible"}

Fill only year, brand, and product when a checklist shows them. Year is the season as printed, such as 2025-26, not a repeated year. Product is the full line, such as Chrome Update, not just the brand.
Leave number and parallel blank. Those come only from the photo.
Leave a field blank when the checklist does not show it. Do not invent a card.
Return JSON only:
{"year":"","brand":"","product":"","subset":"","number":"","parallel":"","printRun":"","rookie":false,"guessed":[]}`;
}

function parallelUnread(raw: unknown): boolean {
  if (!raw || typeof raw !== "object") return true;
  const value = (raw as { parallel?: unknown }).parallel;
  if (typeof value !== "string") return true;
  const text = value.trim().toLowerCase();
  return text === "" || text === "unknown" || text === "n/a" || text === "?";
}

function pricePrompt(card: SeenCard): string {
  return buildPricePrompt(card);
}

let rateCache: { at: number; rate: number } | null = null;

async function usdToSgd(): Promise<{ rate: number; approximate: boolean }> {
  if (rateCache && Date.now() - rateCache.at < 12 * 60 * 60 * 1000) {
    return { rate: rateCache.rate, approximate: false };
  }
  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const body = (await res.json()) as { rates?: { SGD?: unknown } };
      const rate = body.rates?.SGD;
      if (typeof rate === "number" && rate > 1 && rate < 2) {
        rateCache = { at: Date.now(), rate };
        return { rate, approximate: false };
      }
    }
  } catch {
    // The ask can still be set with a stated approximate rate.
  }
  return { rate: 1.28, approximate: true };
}

async function grokText(input: { image?: string; text: string; search: boolean }): Promise<string> {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) throw new Error("Card reading isn't available right now.");
  const image = input.image ? await prepareReaderImage(input.image) : undefined;
  let lastTimeout: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await grokOnce({
        apiKey,
        image,
        text: input.text,
        search: input.search,
        maxTokens: input.search ? (attempt === 0 ? 4000 : 8000) : attempt === 0 ? 2000 : 4000,
      });
      if (result.ok) return result.text;
      lastTimeout = null;
      console.error(`[card-read] attempt ${attempt + 1} failed: ${result.reason}`);
    } catch (error) {
      const reason = error instanceof Error ? `${error.name}: ${error.message}` : "request failed";
      console.error(`[card-read] attempt ${attempt + 1} failed: ${reason}`);
      lastTimeout = isTimeout(error) ? error : null;
    }
  }
  if (lastTimeout) throw lastTimeout;
  throw new Error("Couldn't read that card. Try another photo.");
}

async function prepareReaderImage(dataUrl: string): Promise<string> {
  try {
    const { compressReaderImage } = await import("@/lib/cards/reader-image");
    return compressReaderImage(dataUrl);
  } catch (error) {
    console.error("[card-read] could not recompress photo", error instanceof Error ? error.message : error);
    return dataUrl;
  }
}

function isTimeout(error: unknown): boolean {
  return error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError" || /aborted|timeout/i.test(error.message));
}

async function grokOnce(input: {
  apiKey: string;
  image?: string;
  text: string;
  search: boolean;
  maxTokens: number;
}): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  const content = input.image
    ? [
        { type: "input_image", image_url: input.image, detail: "high" },
        { type: "input_text", text: input.text },
      ]
    : input.text;
  const res = await fetch("https://api.x.ai/v1/responses", {
    method: "POST",
    signal: AbortSignal.timeout(input.search ? 50_000 : 25_000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      store: false,
      temperature: 0,
      max_output_tokens: input.maxTokens,
      ...(input.search ? { max_tool_calls: 4 } : {}),
      reasoning: { effort: "low" },
      ...(input.search ? { tools: [{ type: "web_search" }] } : {}),
      input: [{ role: "user", content }],
    }),
  });
  const raw = await res.text();
  let body: unknown = null;
  try {
    body = JSON.parse(raw) as unknown;
  } catch {
    body = null;
  }
  if (!res.ok) {
    const detail = apiErrorMessage(body) || raw.replace(/\s+/g, " ").slice(0, 300);
    return { ok: false, reason: `HTTP ${res.status} ${detail}`.trim() };
  }
  const text = responseText(body);
  const status = body && typeof body === "object" && "status" in body ? String((body as { status?: unknown }).status ?? "") : "";
  const incomplete =
    body && typeof body === "object" && "incomplete_details" in body
      ? JSON.stringify((body as { incomplete_details?: unknown }).incomplete_details ?? null)
      : "null";
  if (!jsonReady(text)) {
    return {
      ok: false,
      reason: `unusable answer status=${status || "unknown"} incomplete=${incomplete} chars=${text.length} text=${JSON.stringify(text.slice(0, 180))}`,
    };
  }
  return { ok: true, text };
}

function jsonReady(text: string): boolean {
  if (!text.trim()) return false;
  try {
    extractJsonObject(text);
    return true;
  } catch {
    return false;
  }
}

function apiErrorMessage(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const record = body as { error?: unknown; code?: unknown };
  if (typeof record.error === "string") return record.error.slice(0, 300);
  if (record.error && typeof record.error === "object" && "message" in record.error) {
    const message = (record.error as { message?: unknown }).message;
    if (typeof message === "string") return message.slice(0, 300);
  }
  return typeof record.code === "string" ? record.code.slice(0, 120) : "";
}

function readFailure(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;
  if (error.name === "TimeoutError" || error.name === "AbortError" || /aborted|timeout/i.test(error.message)) {
    return fallback;
  }
  return error.message || fallback;
}

function readImage(image: unknown): string {
  if (typeof image !== "string" || !image.startsWith("data:image/")) {
    throw new Error("Use a JPEG or PNG photo.");
  }
  if (image.length > MAX_IMAGE_CHARS) throw new Error("That photo is too large to read.");
  return image;
}

function readFacts(input: unknown): SeenCard {
  if (!input || typeof input !== "object") return emptySeenCard();
  return parseSeenCard(input);
}

export const readCardPhoto = createServerFn({ method: "POST" })
  .validator((input: { image?: string } | undefined) => ({ image: readImage(input?.image) }))
  .handler(async ({ data }): Promise<ReadCardResult> => {
    try {
      const text = await grokText({ image: data.image, text: READ_PROMPT, search: false });
      const raw = extractJsonObject(text);
      let card = normalizeIdentity(parseSeenCard(raw));
      if (!card.player) {
        return { ok: false, error: "Couldn't see a player name. Try a closer photo of the front." };
      }
      const unreadParallel = parallelUnread(raw);
      try {
        const promptCard =
          unreadParallel && card.parallel.trim().toLowerCase() === "base" ? { ...card, parallel: "" } : card;
        const foundText = await grokText({ text: checklistPrompt(promptCard), search: true });
        const found = parseSeenCard(extractJsonObject(foundText));
        card = fillFromChecklist(card, found, unreadParallel);
      } catch {
        card = fillFromChecklist(card, emptySeenCard(), unreadParallel);
      }
      return { ok: true, card };
    } catch (error) {
      return { ok: false, error: readFailure(error, "That photo took too long to read. Try again.") };
    }
  });

export const priceCardPhoto = createServerFn({ method: "POST" })
  .validator((input: { card: SeenCard }) => ({ card: readFacts(input?.card) }))
  .handler(async ({ data }): Promise<PriceCardResult> => {
    const seen = data.card;
    if (!seen.player) return { ok: false, error: "Couldn't see a player name." };
    try {
      const [text, fx] = await Promise.all([
        grokText({ text: pricePrompt(seen), search: true }),
        usdToSgd(),
      ]);
      const parsed = extractJsonObject(text);
      const found = parseSeenCard(parsed);
      const quote = parseCompQuote(parsed);
      const sales = filterCompSales(parseCompSales(parsed), {
        number: seen.number,
        parallel: seen.parallel,
        raw: !seen.graded,
      });
      const card = enrichFromSource(mergeIdentity(seen, found), quote.sourceUrl);
      const priced = medianSalesComp(
        linkedCompSales(sales).map((sale) => sale.usd),
        fx.rate,
      );
      return {
        ok: true,
        card,
        askSgd: priced?.askSgd ?? null,
        compSgd: priced?.compSgd ?? null,
        compNote: priced ? compSalesHint(priced.count, priced.medianUsd) : NO_MATCHING_SALES_NOTE,
        setLabel: formatCardSet(card),
        summary: "",
        sourceUrl: quote.sourceUrl,
        sales,
      };
    } catch (error) {
      return {
        ok: false,
        error: readFailure(error, "Couldn't check recent sales in time."),
      };
    }
  });

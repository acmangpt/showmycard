import type { AccountSnapshot } from "@/lib/cards/account-types";
import type { CardRecord, SaleRecord, TradeRecord } from "@/lib/cards/types";

export type MergeInput = {
  local: AccountSnapshot;
  remote: AccountSnapshot;
  pendingCardIds: Set<string>;
  pendingSaleIds: Set<string>;
  pendingTradeIds: Set<string>;
  droppedSaleIds: Set<string>;
  heldCardIds: Set<string>;
};

function isSampleSale(sale: SaleRecord, sampleIds: Set<string>): boolean {
  return sale.lines.length > 0 && sale.lines.every((line) => line.before?.sample === true || sampleIds.has(line.cardId));
}

/** Remote account data overlaid with this phone's samples, held cards, and unsynced edits. */
export function mergeAccount(input: MergeInput): AccountSnapshot {
  const sampleIds = new Set(input.local.cards.filter((card) => card.sample).map((card) => card.id));
  const localById = new Map(input.local.cards.map((card) => [card.id, card]));
  const cards: CardRecord[] = [];
  const seen = new Set<string>();

  for (const card of input.local.cards) {
    if (!card.sample) continue;
    cards.push(card);
    seen.add(card.id);
  }

  for (const card of input.remote.cards) {
    if (seen.has(card.id) || card.sample) continue;
    const keepLocal = input.pendingCardIds.has(card.id) || input.heldCardIds.has(card.id);
    const local = localById.get(card.id);
    cards.push(keepLocal && local ? local : { ...card, sample: false });
    seen.add(card.id);
  }

  for (const card of input.local.cards) {
    if (seen.has(card.id)) continue;
    if (input.pendingCardIds.has(card.id) || input.heldCardIds.has(card.id)) {
      cards.push(card);
      seen.add(card.id);
    }
  }

  const sales: SaleRecord[] = [];
  const seenSales = new Set<string>();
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

  const trades: TradeRecord[] = [];
  const seenTrades = new Set<string>();
  for (const trade of input.remote.trades) {
    if (input.pendingTradeIds.has(trade.id)) {
      const local = input.local.trades.find((item) => item.id === trade.id);
      trades.push(local ?? trade);
    } else {
      trades.push(trade);
    }
    seenTrades.add(trade.id);
  }
  for (const trade of input.local.trades) {
    if (seenTrades.has(trade.id)) continue;
    if (input.pendingTradeIds.has(trade.id)) trades.push(trade);
  }

  return { cards, sales, trades };
}

import type { CardRecord, SaleRecord, TradeRecord } from "@/lib/cards/types";

/** One change to apply on the signed-in user's account. No user id — the server adds that. */
export type AccountOp =
  | {
      kind: "card";
      card: CardRecord;
      photo?: string | null;
      backPhoto?: string | null;
      clearPhotoId?: string;
      clearBackPhotoId?: string;
    }
  | { kind: "delete-card"; cardId: string }
  | { kind: "sale"; sale: SaleRecord; cards: CardRecord[] }
  | { kind: "delete-sale"; saleId: string; cards: CardRecord[] }
  | { kind: "trade"; trade: TradeRecord; cards: CardRecord[] };

export type AccountSnapshot = {
  cards: CardRecord[];
  sales: SaleRecord[];
  trades: TradeRecord[];
};

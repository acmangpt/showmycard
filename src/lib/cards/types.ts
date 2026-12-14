export type PaymentMethod = "cash" | "paynow" | "card" | "other";
export type CardDisposition = "sold" | "traded";

/** One completed sale behind a comp. USD, not SGD. */
export type CompSale = {
  usd: number;
  /** YYYY-MM-DD when the listing showed a date. */
  date: string | null;
  title: string;
  url: string | null;
};

export type CardRecord = {
  id: string;
  code: string;
  name: string;
  set: string;
  number: string;
  grade: string;
  cost: number;
  ask: number;
  /** Median recent sale in S$. Missing or null when the card has no comp. */
  comp?: number | null;
  /** Sales behind the comp. Null when none were saved. */
  compSales?: CompSale[] | null;
  floor: number;
  notes: string;
  sold: boolean;
  /** Set when the card leaves the case, either sold or traded. */
  soldAt?: number | null;
  salePrice?: number | null;
  payment?: PaymentMethod | null;
  buyerNote?: string;
  disposition?: CardDisposition | null;
  photoId: string | null;
  /** Permanent account URL for the front photo. Local blob: addresses are not stored. */
  photoUrl?: string | null;
  backPhotoId?: string | null;
  /** Permanent account URL for the back photo. */
  backPhotoUrl?: string | null;
  /** Demo card the seller can remove in one step. */
  sample?: boolean;
  createdAt: number;
  updatedAt: number;
};

export type SaleLine = {
  cardId: string;
  price: number;
  before: CardRecord;
};

export type SaleRecord = {
  id: string;
  at: number;
  payment: PaymentMethod;
  buyerNote: string;
  total: number;
  lines: SaleLine[];
};

export type TradeRecord = {
  id: string;
  at: number;
  /** Positive when cash comes in, negative when cash goes out. */
  cash: number;
  givenIds: string[];
  receivedIds: string[];
};

export type ImportRow = {
  code: string;
  name: string;
  set: string;
  number: string;
  grade: string;
  cost: number;
  ask: number;
  /** Set when the file has a comp_price column. Null if that cell is blank. */
  comp?: number | null;
  floor: number;
  notes: string;
};

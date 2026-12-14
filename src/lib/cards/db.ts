import type { CardRecord, SaleRecord, TradeRecord } from "@/lib/cards/types";

const DB_VERSION = 3;

let boundName = "";
let databasePromise: Promise<IDBDatabase> | null = null;

export function inventoryDbName(userId: string): string {
  return `showmycard-u-${userId}`;
}

export function bindInventoryDb(userId: string): void {
  const name = inventoryDbName(userId);
  if (name === boundName) return;
  boundName = name;
  void databasePromise?.then((database) => database.close()).catch(() => undefined);
  databasePromise = null;
}

export async function deleteInventoryDb(userId: string): Promise<void> {
  if (typeof indexedDB === "undefined") return;
  const name = inventoryDbName(userId);
  if (boundName === name) {
    const open = databasePromise;
    databasePromise = null;
    boundName = "";
    if (open) {
      try {
        const database = await open;
        database.close();
      } catch {
        /* already closed */
      }
    }
  }
  await deleteDatabase(name);
}

function deleteDatabase(name: string): Promise<void> {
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

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Storage request failed"));
  });
}

function transactionDone(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error ?? new Error("Could not save on this device."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Save was interrupted."));
  });
}

export function openDb(): Promise<IDBDatabase> {
  if (typeof indexedDB === "undefined") {
    return Promise.reject(new Error("This browser cannot store inventory on the device."));
  }
  if (!boundName) {
    return Promise.reject(new Error("Sign in to save cards on this phone."));
  }
  if (!databasePromise) {
    const name = boundName;
    databasePromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(name, DB_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains("cards")) {
          database.createObjectStore("cards", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("photos")) {
          database.createObjectStore("photos");
        }
        if (!database.objectStoreNames.contains("sales")) {
          database.createObjectStore("sales", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("trades")) {
          database.createObjectStore("trades", { keyPath: "id" });
        }
        if (!database.objectStoreNames.contains("outbox")) {
          database.createObjectStore("outbox", { keyPath: "id" });
        }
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
        reject(request.error ?? new Error("Could not open inventory storage."));
      };
      request.onblocked = () => {
        databasePromise = null;
        reject(new Error("Inventory storage is busy in another tab. Close it and try again."));
      };
    });
  }
  return databasePromise;
}

export async function readAllCards(): Promise<CardRecord[]> {
  const database = await openDb();
  const transaction = database.transaction("cards", "readonly");
  const cards = await requestToPromise(transaction.objectStore("cards").getAll());
  return Array.isArray(cards) ? (cards as CardRecord[]) : [];
}

export async function putPhotoBlob(id: string, blob: Blob): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction("photos", "readwrite");
  transaction.objectStore("photos").put(blob, id);
  await transactionDone(transaction);
}

export async function readPhoto(photoId: string): Promise<Blob | null> {
  const database = await openDb();
  const transaction = database.transaction("photos", "readonly");
  const result = await requestToPromise(transaction.objectStore("photos").get(photoId));
  return result instanceof Blob ? result : null;
}

export async function writeCardAndPhoto(
  record: CardRecord,
  photo?: { id: string; blob: Blob },
  deletePhotoId?: string | null,
  back?: { photo?: { id: string; blob: Blob }; deleteId?: string | null },
): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "photos"], "readwrite");
  const photos = transaction.objectStore("photos");
  if (photo) photos.put(photo.blob, photo.id);
  if (deletePhotoId) photos.delete(deletePhotoId);
  if (back?.photo) photos.put(back.photo.blob, back.photo.id);
  if (back?.deleteId) photos.delete(back.deleteId);
  transaction.objectStore("cards").put(record);
  await transactionDone(transaction);
}

export async function deleteCardRecord(card: CardRecord): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "photos"], "readwrite");
  transaction.objectStore("cards").delete(card.id);
  if (card.photoId) transaction.objectStore("photos").delete(card.photoId);
  if (card.backPhotoId) transaction.objectStore("photos").delete(card.backPhotoId);
  await transactionDone(transaction);
}

export async function writeCards(cards: CardRecord[]): Promise<void> {
  if (cards.length === 0) return;
  const database = await openDb();
  const transaction = database.transaction("cards", "readwrite");
  const store = transaction.objectStore("cards");
  for (const card of cards) store.put(card);
  await transactionDone(transaction);
}

/** Replace this phone's copy with the account's cards, sales, and trades. */
export async function replaceInventory(snapshot: {
  cards: CardRecord[];
  sales: SaleRecord[];
  trades: TradeRecord[];
}): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "sales", "trades"], "readwrite");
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

export async function readAllSales(): Promise<SaleRecord[]> {
  const database = await openDb();
  const transaction = database.transaction("sales", "readonly");
  const sales = await requestToPromise(transaction.objectStore("sales").getAll());
  return Array.isArray(sales) ? (sales as SaleRecord[]) : [];
}

export async function readAllTrades(): Promise<TradeRecord[]> {
  const database = await openDb();
  const transaction = database.transaction("trades", "readonly");
  const trades = await requestToPromise(transaction.objectStore("trades").getAll());
  return Array.isArray(trades) ? (trades as TradeRecord[]) : [];
}

export async function readLastSale(): Promise<SaleRecord | null> {
  const database = await openDb();
  const transaction = database.transaction("sales", "readonly");
  const sales = await requestToPromise(transaction.objectStore("sales").getAll());
  if (!Array.isArray(sales) || sales.length === 0) return null;
  const sorted = (sales as SaleRecord[]).sort((a, b) => b.at - a.at);
  return sorted[0] ?? null;
}

export async function writeSale(sale: SaleRecord, cards: CardRecord[]): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "sales"], "readwrite");
  const cardStore = transaction.objectStore("cards");
  for (const card of cards) cardStore.put(card);
  transaction.objectStore("sales").put(sale);
  await transactionDone(transaction);
}

export async function deleteSales(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const database = await openDb();
  const transaction = database.transaction("sales", "readwrite");
  const store = transaction.objectStore("sales");
  for (const id of ids) store.delete(id);
  await transactionDone(transaction);
}

export async function undoSale(sale: SaleRecord): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "sales"], "readwrite");
  const cardStore = transaction.objectStore("cards");
  for (const line of sale.lines) cardStore.put(line.before);
  transaction.objectStore("sales").delete(sale.id);
  await transactionDone(transaction);
}

export async function writeTrade(trade: TradeRecord, cards: CardRecord[]): Promise<void> {
  const database = await openDb();
  const transaction = database.transaction(["cards", "trades"], "readwrite");
  const cardStore = transaction.objectStore("cards");
  for (const card of cards) cardStore.put(card);
  transaction.objectStore("trades").put(trade);
  await transactionDone(transaction);
}

export function asStorageError(error: unknown): Error {
  if (error instanceof DOMException && error.name === "QuotaExceededError") {
    return new Error("This device is out of room for more photos.");
  }
  if (error instanceof Error && error.message) return error;
  return new Error("Could not save on this device.");
}

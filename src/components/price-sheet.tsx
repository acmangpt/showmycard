import { Link } from "@tanstack/react-router";
import { ChevronDown, ChevronUp, Maximize2, Printer, RectangleVertical, X } from "lucide-react";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useCardImage } from "@/components/card-thumb";
import { Button } from "@/components/ui/button";
import { cardGoneLabel, sortCards, sumMoney } from "@/lib/cards/logic";
import { useCards } from "@/lib/cards/store";
import type { CardRecord } from "@/lib/cards/types";
import { useInventoryUi, type SheetColumns, type SheetSortKey } from "@/lib/inventory-ui";
import { cn } from "@/lib/utils";

const COLUMNS: SheetColumns[] = [2, 3, 4];
const SORTS: { id: SheetSortKey; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "price", label: "Your price" },
];

export function printPriceSheet() {
  document.body.classList.add("printing-sheet");
  document.body.dataset.sheetPrint = "1";
  const media = window.matchMedia("print");
  let settled = false;
  let sawPrint = false;
  let timer = 0;
  const done = () => {
    if (settled) return;
    settled = true;
    document.body.classList.remove("printing-sheet");
    delete document.body.dataset.sheetPrint;
    window.removeEventListener("afterprint", done);
    media.removeEventListener("change", onMedia);
    window.clearTimeout(timer);
  };
  const onMedia = () => {
    if (media.matches) sawPrint = true;
    else if (sawPrint) done();
  };
  window.addEventListener("afterprint", done);
  media.addEventListener("change", onMedia);
  timer = window.setTimeout(done, 90_000);
  window.print();
}

export function useSheetCards(): CardRecord[] {
  const cards = useCards((state) => state.cards);
  const hideSold = useInventoryUi((state) => state.sheetHideSold);
  const sortKey = useInventoryUi((state) => state.sheetSortKey);
  const sortDir = useInventoryUi((state) => state.sheetSortDir);
  const pool = hideSold ? cards.filter((card) => !card.sold) : cards;
  return sortCards(pool, sortKey, sortDir);
}

export function PriceSheet({
  ready,
  onDisplay,
}: {
  ready: boolean;
  onDisplay: () => void;
}) {
  const columns = useInventoryUi((state) => state.sheetColumns);
  const hideSold = useInventoryUi((state) => state.sheetHideSold);
  const sortKey = useInventoryUi((state) => state.sheetSortKey);
  const sortDir = useInventoryUi((state) => state.sheetSortDir);
  const setColumns = useInventoryUi((state) => state.setSheetColumns);
  const setHideSold = useInventoryUi((state) => state.setSheetHideSold);
  const setSortKey = useInventoryUi((state) => state.setSheetSortKey);
  const toggleDir = useInventoryUi((state) => state.toggleSheetDir);
  const cards = useSheetCards();
  const inventoryCount = useCards((state) => state.cards.length);
  const ask = sumMoney(cards.map((card) => card.ask));
  const canPublish = ready && cards.length > 0;

  return (
    <>
      <div className="no-print flex flex-col gap-2 px-4 py-3">
        <InventoryViewSwitch />
        <div className="flex items-center gap-1">
          <ColumnSwitch columns={columns} onChange={setColumns} className="w-36 shrink-0" />
          <SortSwitch sortKey={sortKey} sortDir={sortDir} onSort={setSortKey} onToggleDir={toggleDir} />
          <button
            type="button"
            aria-pressed={hideSold}
            aria-label={hideSold ? "Sold cards hidden. Include sold cards." : "Sold cards shown. Hide sold cards."}
            onClick={() => setHideSold(!hideSold)}
            className={cn(
              "flex h-11 shrink-0 items-center justify-center rounded-md px-3 text-sm font-medium",
              hideSold ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
            )}
          >
            {hideSold ? "Not sold yet" : "All"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={!canPublish} onClick={printPriceSheet}>
            <Printer className="size-5" aria-hidden="true" />
            Print
          </Button>
          <Button disabled={!canPublish} onClick={onDisplay}>
            <Maximize2 className="size-5" aria-hidden="true" />
            Display
          </Button>
        </div>
        <p className="text-center text-xs text-subtle" aria-live="polite">
          {ready
            ? `${cards.length} ${cards.length === 1 ? "card" : "cards"} · ${formatAsk(ask)}`
            : "Opening inventory…"}
        </p>
      </div>
      <SheetHead count={cards.length} />
      {ready && cards.length === 0 ? (
        <SheetEmpty hideSold={hideSold && inventoryCount > 0} onShow={() => setHideSold(false)} />
      ) : null}
      {cards.length > 0 ? <PriceGrid cards={cards} columns={columns} interactive /> : null}
    </>
  );
}

export function PriceDisplay({ onClose }: { onClose: () => void }) {
  const columns = useInventoryUi((state) => state.sheetColumns);
  const sortKey = useInventoryUi((state) => state.sheetSortKey);
  const sortDir = useInventoryUi((state) => state.sheetSortDir);
  const setColumns = useInventoryUi((state) => state.setSheetColumns);
  const setSortKey = useInventoryUi((state) => state.setSheetSortKey);
  const toggleDir = useInventoryUi((state) => state.toggleSheetDir);
  const cards = useSheetCards();
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    closeRef.current?.focus();
    const root = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => void;
    };
    let acquired = false;
    let lock: { release: () => Promise<void> } | null = null;
    let cancelled = false;
    const close = () => onCloseRef.current();

    const enter = root.requestFullscreen?.bind(root);
    if (enter) {
      void enter()
        .then(() => {
          acquired = true;
        })
        .catch(() => {});
    } else {
      root.webkitRequestFullscreen?.();
    }

    const markAcquired = window.setTimeout(() => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      if (document.fullscreenElement || doc.webkitFullscreenElement) acquired = true;
    }, 400);

    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> };
    };
    void nav.wakeLock
      ?.request("screen")
      .then((sentinel) => {
        if (cancelled) void sentinel.release();
        else lock = sentinel;
      })
      .catch(() => {});

    const onFullscreen = () => {
      if (document.body.dataset.sheetPrint === "1") return;
      const doc = document as Document & { webkitFullscreenElement?: Element | null };
      const active = document.fullscreenElement ?? doc.webkitFullscreenElement;
      if (acquired && !active) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    document.addEventListener("webkitfullscreenchange", onFullscreen);
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      window.clearTimeout(markAcquired);
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.removeEventListener("webkitfullscreenchange", onFullscreen);
      window.removeEventListener("keydown", onKey);
      void lock?.release();
      const doc = document as Document & { webkitExitFullscreen?: () => void };
      if (document.fullscreenElement) void document.exitFullscreen?.();
      else doc.webkitExitFullscreen?.();
    };
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Price display"
      className="price-display overlay-fade fixed inset-0 z-50 flex flex-col bg-bg text-fg"
    >
      <div className="no-print shrink-0 border-b border-border bg-bg pt-header">
        <div className="flex items-center gap-2 px-4 pt-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-primary">ShowMyCard</p>
            <h1 className="truncate text-lg font-semibold tracking-tight">Prices</h1>
          </div>
          <p className="ml-auto shrink-0 font-mono text-xs text-muted tabular-nums">
            {cards.length} {cards.length === 1 ? "card" : "cards"}
          </p>
          <Button variant="ghost" size="icon" aria-label="Print price sheet" onClick={printPriceSheet}>
            <Printer className="size-5" aria-hidden="true" />
          </Button>
          <Button ref={closeRef} variant="secondary" size="sm" onClick={onClose}>
            <X className="size-4" aria-hidden="true" />
            Close
          </Button>
        </div>
        <div className="mt-2 flex items-center gap-2 px-4 pb-3">
          <ColumnSwitch columns={columns} onChange={setColumns} className="w-36 shrink-0" />
          <SortSwitch sortKey={sortKey} sortDir={sortDir} onSort={setSortKey} onToggleDir={toggleDir} />
        </div>
      </div>
      <div className="price-display-scroll min-h-0 flex-1 overflow-y-auto pb-safe">
        <SheetHead count={cards.length} />
        {cards.length > 0 ? (
          <PriceGrid cards={cards} columns={columns} interactive={false} />
        ) : (
          <p className="px-6 py-16 text-center text-sm text-muted">No cards on this sheet.</p>
        )}
      </div>
    </div>
  );
}

function SortSwitch({
  sortKey,
  sortDir,
  onSort,
  onToggleDir,
}: {
  sortKey: SheetSortKey;
  sortDir: "asc" | "desc";
  onSort: (key: SheetSortKey) => void;
  onToggleDir: () => void;
}) {
  return (
    <div className="grid flex-1 grid-cols-2 gap-1" role="group" aria-label="Sort">
      {SORTS.map((item) => {
        const active = sortKey === item.id;
        return (
          <button
            key={item.id}
            type="button"
            aria-pressed={active}
            aria-label={
              active
                ? `${item.label}, ${sortDir === "asc" ? "low to high" : "high to low"}. Reverse sort.`
                : `Sort by ${item.label}`
            }
            onClick={() => {
              if (active) onToggleDir();
              else onSort(item.id);
            }}
            className={cn(
              "flex h-11 items-center justify-center gap-1 rounded-md text-sm font-medium",
              active ? "bg-elevated text-fg shadow-card" : "text-muted",
            )}
          >
            {item.label}
            {active ? (
              sortDir === "asc" ? (
                <ChevronUp className="size-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4" aria-hidden="true" />
              )
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function ColumnSwitch({
  columns,
  onChange,
  className,
}: {
  columns: SheetColumns;
  onChange: (columns: SheetColumns) => void;
  className?: string;
}) {
  return (
    <div className={cn("grid grid-cols-3 gap-1", className)} role="group" aria-label="Columns">
      {COLUMNS.map((count) => {
        const active = columns === count;
        return (
          <button
            key={count}
            type="button"
            aria-pressed={active}
            aria-label={`${count} columns`}
            onClick={() => onChange(count)}
            className={cn(
              "flex h-11 min-w-11 items-center justify-center rounded-md text-sm font-medium",
              active ? "bg-elevated text-fg shadow-card" : "text-muted",
            )}
          >
            {count}
          </button>
        );
      })}
    </div>
  );
}

function SheetHead({ count }: { count: number }) {
  const hideSold = useInventoryUi((state) => state.sheetHideSold);
  const sortKey = useInventoryUi((state) => state.sheetSortKey);
  const sortDir = useInventoryUi((state) => state.sheetSortDir);
  const printed = new Date().toLocaleDateString("en-SG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const order = `${sortKey === "price" ? "Your price" : "Code"}, ${sortDir === "asc" ? "low to high" : "high to low"}`;
  return (
    <div className="price-print-head">
      <div className="price-print-brand">
        <p className="price-print-kicker">ShowMyCard</p>
        <h1 className="price-print-title">Prices</h1>
        <p className="price-print-sub">
          {hideSold ? "Unsold cards" : "All cards, including sold"} · {order}
        </p>
      </div>
      <div className="price-print-meta">
        <p>
          {count} {count === 1 ? "card" : "cards"}
        </p>
        <p>SGD</p>
        <p>{printed}</p>
      </div>
    </div>
  );
}

function SheetEmpty({ hideSold, onShow }: { hideSold: boolean; onShow: () => void }) {
  return (
    <div className="no-print flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
      <h2 className="text-lg font-semibold">{hideSold ? "No unsold cards" : "No cards yet"}</h2>
      <p className="mt-2 max-w-xs text-sm text-pretty text-muted">
        {hideSold ? "Sold and traded cards are hidden. Show them, or add a card to the sheet." : "Add a card to build the price sheet."}
      </p>
      {hideSold ? (
        <Button variant="secondary" className="mt-6" onClick={onShow}>
          Include sold cards
        </Button>
      ) : (
        <Button asChild className="mt-6">
          <Link to="/add">Add card</Link>
        </Button>
      )}
    </div>
  );
}

function PriceGrid({
  cards,
  columns,
  interactive,
}: {
  cards: CardRecord[];
  columns: SheetColumns;
  interactive: boolean;
}) {
  return (
    <ul
      className={cn(
        "price-grid grid px-4 pb-8",
        columns === 2 ? "grid-cols-2 gap-3" : columns === 3 ? "grid-cols-3 gap-2" : "grid-cols-4 gap-2",
      )}
      data-cols={columns}
    >
      {cards.map((card) => (
        <li key={card.id} className="min-w-0">
          <PriceTile card={card} columns={columns} interactive={interactive} />
        </li>
      ))}
    </ul>
  );
}

function PriceTile({
  card,
  columns,
  interactive,
}: {
  card: CardRecord;
  columns: SheetColumns;
  interactive: boolean;
}) {
  const gone = cardGoneLabel(card);
  const askLabel = formatAsk(card.ask);
  const tight = columns === 4;
  const body = (
    <>
      <PricePhoto photoId={card.photoId} photoUrl={card.photoUrl} flag={gone} />
      <div className={cn("flex flex-1 flex-col", tight ? "gap-0.5 p-1.5" : "gap-1 p-2.5")}>
        <p className="price-figure" style={{ "--chars": String(askLabel.length) } as CSSProperties}>
          <span
            className={cn(
              "price-ask block font-mono font-semibold tracking-tight tabular-nums",
              gone ? "text-subtle line-through" : "text-primary",
            )}
          >
            {askLabel}
          </span>
        </p>
        <p className="truncate text-xs">
          <span className="price-code font-mono font-medium text-primary">{card.code}</span>
          <span className="price-grade text-muted"> · {card.grade === "Raw" ? "Not graded" : card.grade}</span>
        </p>
        <p className={cn("price-name line-clamp-2 font-medium leading-snug", tight ? "text-xs" : "text-sm")}>
          {card.name}
        </p>
      </div>
    </>
  );
  const className = "price-tile flex h-full w-full flex-col overflow-hidden rounded-lg bg-surface text-left shadow-card";
  if (!interactive) return <article className={className}>{body}</article>;
  return (
    <Link to="/cards/$id" params={{ id: card.id }} search={{ edit: false }} className={className}>
      {body}
    </Link>
  );
}

function PricePhoto({ photoId, photoUrl, flag }: { photoId: string | null; photoUrl?: string | null; flag: string | null }) {
  const image = useCardImage(photoUrl, photoId);
  return (
    <div className="price-photo relative flex aspect-[5/7] items-center justify-center bg-bg">
      {image.src ? (
        <img src={image.src} alt="" draggable={false} decoding="async" onError={image.onError} className="h-full w-full object-contain" />
      ) : (
        <RectangleVertical className="size-6 text-subtle" aria-hidden="true" />
      )}
      {flag ? <span className="price-flag absolute top-1.5 left-1.5 rounded-sm bg-bg/80 px-1.5 py-0.5 text-xs font-medium text-fg">{flag}</span> : null}
    </div>
  );
}

function formatAsk(value: number): string {
  const cents = Math.round(value * 100);
  const whole = cents % 100 === 0;
  const amount = new Intl.NumberFormat("en-SG", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
  const sign = cents < 0 ? "-" : "";
  return `${sign}S$${amount.replace("-", "")}`;
}

export function InventoryViewSwitch(): ReactNode {
  const view = useInventoryUi((state) => state.view);
  const setView = useInventoryUi((state) => state.setView);
  return (
    <div className="no-print grid grid-cols-2 gap-1 rounded-lg bg-elevated p-1" role="group" aria-label="Inventory view">
      <button
        type="button"
        aria-pressed={view === "list"}
        onClick={() => setView("list")}
        className={cn("h-11 rounded-md text-sm font-medium", view === "list" ? "bg-primary text-primary-fg" : "text-muted")}
      >
        List
      </button>
      <button
        type="button"
        aria-pressed={view === "sheet"}
        onClick={() => setView("sheet")}
        className={cn(
          "h-11 rounded-md text-sm font-medium",
          view === "sheet" ? "bg-primary text-primary-fg" : "text-muted",
        )}
      >
        Price sheet
      </button>
    </div>
  );
}

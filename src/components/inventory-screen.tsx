import { Link, useNavigate } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronUp, Ellipsis, Plus, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CardThumb } from "@/components/card-thumb";
import { ConfirmDialog, deleteConfirmCopy } from "@/components/confirm-dialog";
import { ExportSheet } from "@/components/export-sheet";
import { ImportOffer } from "@/components/import-offer";
import { AccountMark, MoreMenu } from "@/components/more-menu";
import { PriceDisplay, PriceSheet } from "@/components/price-sheet";
import { SyncStatus } from "@/components/sync-status";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { filterCards, formatSgd, sortCards, sumMoney, toCsv, cardGoneLabel, type SortKey, type StatusFilter } from "@/lib/cards/logic";
import { buildSummary } from "@/lib/cards/summary";
import { useCards, useLoadInventory, type ImportSummary } from "@/lib/cards/store";
import type { CardRecord } from "@/lib/cards/types";
import { downloadBlob, textFile } from "@/lib/download";
import { useInventoryUi } from "@/lib/inventory-ui";
import { useBoothUi } from "@/lib/booth-ui";
import { cn } from "@/lib/utils";

const FILTERS: { id: StatusFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "raw", label: "Not graded" },
  { id: "graded", label: "Graded" },
  { id: "sold", label: "Sold" },
  { id: "unsold", label: "For sale" },
];

const SORTS: { id: SortKey; label: string }[] = [
  { id: "code", label: "Code" },
  { id: "price", label: "Your price" },
  { id: "name", label: "Name" },
];

export function InventoryScreen() {
  useLoadInventory();
  const status = useCards((state) => state.status);
  const error = useCards((state) => state.error);
  const cards = useCards((state) => state.cards);
  const sales = useCards((state) => state.sales);
  const trades = useCards((state) => state.trades);
  const load = useCards((state) => state.load);
  const importCsv = useCards((state) => state.importCsv);
  const seedSamples = useCards((state) => state.seedSamples);
  const clearSamples = useCards((state) => state.clearSamples);
  const remove = useCards((state) => state.remove);
  const query = useInventoryUi((state) => state.query);
  const filter = useInventoryUi((state) => state.filter);
  const sortKey = useInventoryUi((state) => state.sortKey);
  const sortDir = useInventoryUi((state) => state.sortDir);
  const setQuery = useInventoryUi((state) => state.setQuery);
  const setFilter = useInventoryUi((state) => state.setFilter);
  const setSortKey = useInventoryUi((state) => state.setSortKey);
  const toggleDir = useInventoryUi((state) => state.toggleDir);
  const clearFilters = useInventoryUi((state) => state.clearFilters);
  const view = useInventoryUi((state) => state.view);
  const setView = useInventoryUi((state) => state.setView);
  const fileRef = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<ImportSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportText, setExportText] = useState("");
  const [display, setDisplay] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [picked, setPicked] = useState<string[] | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const navigate = useNavigate();
  const setCart = useBoothUi((state) => state.setCart);
  const setBundleFromList = useBoothUi((state) => state.setBundleFromList);
  const selecting = picked !== null;
  const deleteCount = picked?.length ?? 0;
  const deleteCopy = deleteConfirmCopy(deleteCount);

  async function onDeleteSelected() {
    const ids = picked ?? [];
    if (ids.length === 0 || deleting) return;
    setDeleting(true);
    const gone: string[] = [];
    try {
      for (const id of ids) {
        await remove(id);
        gone.push(id);
      }
      setDeleteOpen(false);
      setPicked(null);
      toast.success(`Deleted ${gone.length} ${gone.length === 1 ? "card" : "cards"}`);
    } catch (error) {
      const removed = new Set(gone);
      setPicked((current) => current?.filter((id) => !removed.has(id)) ?? current);
      toast.error(error instanceof Error ? error.message : "Could not delete those cards.");
    } finally {
      setDeleting(false);
    }
  }

  const visible = sortCards(filterCards(cards, query, filter), sortKey, sortDir);
  const ready = status === "ready";
  const filtering = query.trim() !== "" || filter !== "all";
  const hasSamples = cards.some((card) => card.sample);
  const today = buildSummary(cards, sales, trades, "today", Date.now());

  async function onImport(file: File | undefined) {
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const summary = await importCsv(text);
      setReport(summary);
    } catch (importError) {
      setReport({
        added: 0,
        updated: 0,
        errors: [],
        fatal: importError instanceof Error ? importError.message : "Could not import that file.",
      });
    } finally {
      setImporting(false);
    }
  }

  function onExport() {
    const csv = toCsv(cards);
    const file = textFile("showmycard-inventory.csv", csv);
    const outcome = downloadBlob(file.filename, file.blob);
    if (outcome === "blocked") {
      setExportText(csv);
      setExportOpen(true);
      return;
    }
    toast.success("Spreadsheet downloaded.");
  }

  async function onSeed() {
    setSeeding(true);
    try {
      await seedSamples();
    } catch (seedError) {
      toast.error(seedError instanceof Error ? seedError.message : "Could not add sample cards.");
    } finally {
      setSeeding(false);
    }
  }

  async function onClearSamples() {
    try {
      await clearSamples();
      toast.success("Sample data cleared.");
    } catch (clearError) {
      toast.error(clearError instanceof Error ? clearError.message : "Could not clear sample data.");
    }
  }

  if (view === "sheet" && display) {
    return <PriceDisplay onClose={() => setDisplay(false)} />;
  }

  return (
    <AppShell
      header={
        <PageHeader
          title={view === "sheet" ? "Price sheet" : "Cards"}
          actions={
            <Button variant="ghost" size="sm" disabled={!ready} onClick={() => setMoreOpen(true)}>
              <AccountMark />
              <Ellipsis className="size-5" aria-hidden="true" />
              More
            </Button>
          }
        >
          <Link
            to="/summary"
            className="inline-flex h-9 w-fit items-center rounded-full bg-elevated px-3 text-sm font-medium text-fg shadow-card"
          >
            Sold today: {today.cardCount} · {formatSgd(today.revenue)}
          </Link>
          <SyncStatus />
          <ImportOffer />
          {view === "list" ? (
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Find a card by code or name"
                aria-label="Find a card by code or name"
                className="h-14 pr-12 pl-11 text-base"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-1 flex size-12 -translate-y-1/2 items-center justify-center text-muted"
                >
                  <X className="size-5" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          ) : null}
        </PageHeader>
      }
    >
      {report ? <ImportReport report={report} onDismiss={() => setReport(null)} /> : null}
      {status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">Inventory did not open</h2>
          <p className="mt-2 max-w-xs text-sm text-pretty text-muted">{error}</p>
          <Button className="mt-6" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : null}
      {view === "sheet" && status !== "error" ? (
        <PriceSheet ready={ready} onDisplay={() => setDisplay(true)} />
      ) : null}
      {view === "list" ? (
        <>
      {hasSamples && ready ? (
        <p className="border-b border-border bg-elevated px-4 py-3 text-sm text-muted">
          Sample cards are labelled. Remove them from More when you want them gone.
        </p>
      ) : null}
      {cards.length > 0 ? (
      <div className="flex flex-col gap-3 px-4 py-3">
        <div className="flex h-11 items-center gap-2">
          <button
            type="button"
            aria-expanded={filtersOpen}
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex h-11 min-w-0 flex-1 items-center text-sm font-medium text-muted"
          >
            Filter
          </button>
          <button
            type="button"
            aria-pressed={selecting}
            onClick={() => setPicked((current) => current ?? [])}
            className="h-9 shrink-0 rounded-full bg-elevated px-4 text-sm font-medium text-fg shadow-card"
          >
            Select cards
          </button>
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-label={filtersOpen ? "Hide filters" : "Show filters"}
            onClick={() => setFiltersOpen((open) => !open)}
            className="flex size-11 shrink-0 items-center justify-center text-muted"
          >
            {filtersOpen ? <ChevronUp className="size-5" aria-hidden="true" /> : <ChevronDown className="size-5" aria-hidden="true" />}
          </button>
        </div>
        {filtersOpen ? (
          <>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(item.id)}
                className={cn(
                  "h-11 shrink-0 rounded-full px-4 text-sm font-medium",
                  active ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-subtle">Sort</span>
          <div className="grid flex-1 grid-cols-3 gap-1">
            {SORTS.map((item) => {
              const active = sortKey === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSortKey(item.id)}
                  className={cn(
                    "h-11 rounded-md text-sm font-medium",
                    active ? "bg-elevated text-fg shadow-card" : "text-muted",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={toggleDir}
            aria-label={sortDir === "asc" ? "Sorted ascending. Switch to descending." : "Sorted descending. Switch to ascending."}
            className="flex size-11 items-center justify-center rounded-md bg-elevated text-fg shadow-card"
          >
            {sortDir === "asc" ? (
              <ChevronUp className="size-5" aria-hidden="true" />
            ) : (
              <ChevronDown className="size-5" aria-hidden="true" />
            )}
          </button>
        </div>
        <Totals
          count={ready ? visible.length : null}
          cost={ready ? sumMoney(visible.map((card) => card.cost)) : null}
          ask={ready ? sumMoney(visible.map((card) => card.ask)) : null}
        />
          </>
        ) : null}
      </div>
      ) : null}
      {status === "loading" ? <ListSkeleton /> : null}
      {ready && cards.length === 0 ? <EmptyInventory seeding={seeding} onSeed={() => void onSeed()} /> : null}
      {ready && cards.length > 0 && visible.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">No cards match</h2>
          <p className="mt-2 text-sm text-muted">Try another code, name, or filter.</p>
          {filtering ? (
            <Button variant="secondary" className="mt-6" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      ) : null}
      {ready && visible.length > 0 ? (
        <ul className="divide-y divide-border">
          {visible.map((card) => (
            <InventoryRow
              key={card.id}
              card={card}
              selecting={selecting}
              selected={picked?.includes(card.id) ?? false}
              onOpen={() => {
                void navigate({ to: "/cards/$id", params: { id: card.id }, search: { edit: false } });
              }}
              onToggle={() => {
                if (card.sold) return;
                setPicked((current) => {
                  const ids = current ?? [];
                  return ids.includes(card.id) ? ids.filter((id) => id !== card.id) : [...ids, card.id];
                });
              }}
              onLongPress={() => {
                if (card.sold) return;
                setPicked((current) => (current?.includes(card.id) ? current : [...(current ?? []), card.id]));
              }}
            />
          ))}
        </ul>
      ) : null}
      {ready && cards.length > 0 ? (
        <p className="px-4 pt-6 pb-24 text-center text-xs text-subtle">Saved to your account.</p>
      ) : null}
        </>
      ) : null}
      {ready && view === "list" && cards.length > 0 && !selecting ? (
        <Link
          to="/add"
          className="absolute right-4 bottom-4 z-30 flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-fg shadow-card"
        >
          <Plus className="size-5" aria-hidden="true" />
          Add card
        </Link>
      ) : null}
      {selecting && view === "list" ? (
        <div className="absolute inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-bg px-4 pt-3 pb-bar">
          <button
            type="button"
            onClick={() => setPicked(null)}
            className="h-12 px-2 text-sm font-medium text-muted"
          >
            Cancel
          </button>
          <p className="min-w-0 flex-1 truncate text-sm font-medium">{picked?.length ?? 0} selected</p>
          <Button
            variant="danger"
            className="h-12 shrink-0"
            disabled={!picked || picked.length === 0 || deleting}
            onClick={() => setDeleteOpen(true)}
          >
            Delete
          </Button>
          <Button
            className="h-12 shrink-0"
            disabled={!picked || picked.length === 0}
            onClick={() => {
              if (!picked || picked.length === 0) return;
              setBundleFromList(true);
              setCart(picked);
              setPicked(null);
              void navigate({ to: "/booth", search: { start: "bundle" } });
            }}
          >
            Sell together
          </Button>
        </div>
      ) : null}
      <ConfirmDialog
        open={deleteOpen}
        title={deleteCopy.title}
        body={deleteCopy.body}
        confirmLabel="Delete"
        pending={deleting}
        onConfirm={() => void onDeleteSelected()}
        onOpenChange={(open) => {
          if (!deleting) setDeleteOpen(open);
        }}
      />
      <input
        ref={fileRef}
        type="file"
        accept=".csv,text/csv"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void onImport(file);
        }}
      />
      <MoreMenu
        open={moreOpen}
        onOpenChange={setMoreOpen}
        hasSamples={hasSamples}
        onPriceSheet={() => setView("sheet")}
        onImport={() => fileRef.current?.click()}
        onExport={onExport}
        onClearSamples={() => void onClearSamples()}
      />
      <ExportSheet
        open={exportOpen}
        title="Export CSV"
        description="Download was blocked in this view. Copy the inventory CSV from here."
        text={exportText}
        copyLabel="Copy CSV"
        textLabel="Inventory CSV"
        onOpenChange={setExportOpen}
      />
    </AppShell>
  );
}

function InventoryRow({
  card,
  selecting,
  selected,
  onOpen,
  onToggle,
  onLongPress,
}: {
  card: CardRecord;
  selecting: boolean;
  selected: boolean;
  onOpen: () => void;
  onToggle: () => void;
  onLongPress: () => void;
}) {
  const hold = useRef(0);
  const held = useRef(false);

  function clearHold() {
    window.clearTimeout(hold.current);
  }

  return (
    <li>
      <button
        type="button"
        aria-pressed={selecting ? selected : undefined}
        onPointerDown={() => {
          if (card.sold) return;
          held.current = false;
          clearHold();
          hold.current = window.setTimeout(() => {
            held.current = true;
            onLongPress();
          }, 450);
        }}
        onPointerUp={clearHold}
        onPointerLeave={clearHold}
        onPointerCancel={clearHold}
        onContextMenu={(event) => {
          if (card.sold) return;
          event.preventDefault();
          held.current = true;
          onLongPress();
        }}
        onClick={() => {
          if (held.current) {
            held.current = false;
            return;
          }
          if (selecting) {
            onToggle();
            return;
          }
          onOpen();
        }}
        className="flex w-full items-center gap-3 px-4 py-3 text-left select-none hover:bg-elevated active:bg-elevated"
      >
        {selecting ? (
          <span
            className={cn(
              "flex size-6 shrink-0 items-center justify-center rounded-md border",
              selected ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface",
              card.sold && "opacity-40",
            )}
            aria-hidden="true"
          >
            {selected ? <Check className="size-4" /> : null}
          </span>
        ) : null}
        <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              <p className="truncate font-medium text-fg">{card.name}</p>
              {card.sample ? <span className="shrink-0 text-xs font-medium text-primary">Sample</span> : null}
            </div>
            <p className={cn("shrink-0 font-mono text-sm tabular-nums", card.sold ? "text-subtle line-through" : "text-fg")}>
              {formatSgd(card.ask)}
            </p>
          </div>
          <p className="mt-1 truncate text-sm text-muted">
            <span className="font-mono text-primary">{card.code}</span>
            <span> · {card.grade === "Raw" ? "Not graded" : card.grade}</span>
            {cardGoneLabel(card) ? <span> · {cardGoneLabel(card)}</span> : null}
          </p>
        </div>
      </button>
    </li>
  );
}

function Totals({
  count,
  cost,
  ask,
}: {
  count: number | null;
  cost: number | null;
  ask: number | null;
}) {
  return (
    <div className="grid grid-cols-3 border-t border-border pt-3" aria-live="polite">
      <Total label="Cards" value={count === null ? "—" : String(count)} />
      <Total label="Cost" value={cost === null ? "—" : formatSgd(cost)} border />
      <Total label="Your prices (total)" value={ask === null ? "—" : formatSgd(ask)} border emphasis />
    </div>
  );
}

function Total({
  label,
  value,
  border,
  emphasis,
}: {
  label: string;
  value: string;
  border?: boolean;
  emphasis?: boolean;
}) {
  return (
    <div className={cn("px-1 text-center", border && "border-l border-border")}>
      <p className={cn("font-mono text-sm font-medium tabular-nums", emphasis ? "text-primary" : "text-fg")}>
        {value}
      </p>
      <p className="text-xs text-subtle">{label}</p>
    </div>
  );
}

function ImportReport({ report, onDismiss }: { report: ImportSummary; onDismiss: () => void }) {
  return (
    <div role="status" className="border-b border-border bg-elevated px-4 py-3 text-sm">
      {report.fatal ? (
        <p className="text-danger">{report.fatal}</p>
      ) : (
        <>
          <p className="text-fg">
            Added {report.added}, updated {report.updated}.
            {report.added + report.updated > 0
              ? " Rows match by code. Photos and sold status stay as they were."
              : ""}
          </p>
          {report.errors.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-danger">
              {report.errors.slice(0, 4).map((message, index) => (
                <li key={`${message}-${index}`}>{message}</li>
              ))}
            </ul>
          ) : null}
          {report.errors.length > 4 ? (
            <p className="mt-1 text-danger">{report.errors.length - 4} more rows skipped.</p>
          ) : null}
        </>
      )}
      <button type="button" onClick={onDismiss} className="mt-1 h-11 text-sm font-medium text-primary">
        Dismiss
      </button>
    </div>
  );
}

function EmptyInventory({ seeding, onSeed }: { seeding: boolean; onSeed: () => void }) {
  return (
    <div className="flex flex-1 flex-col px-5 py-8">
      <h2 className="text-xl font-semibold tracking-tight text-balance">Start with your first card</h2>
      <ol className="mt-5 flex flex-col gap-3">
        <Step n="1" title="Add your cards" body="A photo, a name, and a price is enough." />
        <Step n="2" title="Tap a card to sell" body="Take cash, PayNow, or card, then confirm." />
        <Step n="3" title="See today's total" body="The chip at the top shows what you sold." />
      </ol>
      <Link
        to="/add"
        className="mt-6 flex h-14 items-center justify-center rounded-md bg-primary text-base font-semibold text-primary-fg"
      >
        Add my first card
      </Link>
      <button
        type="button"
        disabled={seeding}
        onClick={onSeed}
        className="mt-2 h-14 rounded-md bg-elevated text-base font-medium text-fg shadow-card disabled:opacity-40"
      >
        {seeding ? "Adding..." : "Try with sample cards"}
      </button>
    </div>
  );
}

function Step({ n, title, body }: { n: string; title: string; body: string }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-fg">
        {n}
      </span>
      <span>
        <span className="block text-base font-medium text-fg">{title}</span>
        <span className="block text-sm text-muted">{body}</span>
      </span>
    </li>
  );
}

function ListSkeleton() {
  return (
    <div aria-hidden="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-border px-4 py-3">
          <div className="h-20 w-14 animate-pulse rounded-md bg-elevated" />
          <div className="flex-1">
            <div className="h-4 w-2/3 animate-pulse rounded-sm bg-elevated" />
            <div className="mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-elevated" />
          </div>
        </div>
      ))}
    </div>
  );
}

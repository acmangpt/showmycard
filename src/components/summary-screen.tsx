import { Link } from "@tanstack/react-router";
import { Download, ImageDown } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ExportSheet, ImageExportSheet } from "@/components/export-sheet";
import { Button } from "@/components/ui/button";
import { downloadBlob, textFile } from "@/lib/download";
import { formatSgd, sumMoney } from "@/lib/cards/logic";
import {
  buildSummary,
  formatMargin,
  salesFileName,
  salesToCsv,
  summaryImageName,
  type SummaryRange,
} from "@/lib/cards/summary";
import { useCards, useLoadInventory } from "@/lib/cards/store";
import { elementToPng } from "@/lib/summary-image";
import { useSummaryUi } from "@/lib/summary-ui";
import { cn } from "@/lib/utils";

const RANGES: { id: SummaryRange; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "all", label: "All" },
];

const dayFormat = new Intl.DateTimeFormat("en-SG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

export function SummaryScreen() {
  useLoadInventory();
  const status = useCards((state) => state.status);
  const error = useCards((state) => state.error);
  const cards = useCards((state) => state.cards);
  const sales = useCards((state) => state.sales);
  const trades = useCards((state) => state.trades);
  const load = useCards((state) => state.load);
  const range = useSummaryUi((state) => state.range);
  const setRange = useSummaryUi((state) => state.setRange);
  const reportRef = useRef<HTMLElement>(null);
  const [saving, setSaving] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);

  const now = Date.now();
  const ready = status === "ready";
  const summary = ready ? buildSummary(cards, sales, trades, range, now) : null;
  const csv = ready ? salesToCsv(sales, range, now) : "";

  function openCsvFallback(text: string) {
    setCsvText(text);
    setCsvOpen(true);
  }

  function onExportCsv() {
    const file = textFile(salesFileName(range, now), csv);
    const outcome = downloadBlob(file.filename, file.blob);
    if (outcome === "blocked") {
      openCsvFallback(csv);
      return;
    }
    toast.success("Sales CSV downloaded.");
  }

  function rememberImage(blob: Blob) {
    setImageBlob(blob);
    setImageUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(blob);
    });
    setImageOpen(true);
  }

  async function onSaveImage() {
    const node = reportRef.current;
    if (!node || saving) return;
    setSaving(true);
    try {
      const blob = await elementToPng(node);
      const outcome = downloadBlob(summaryImageName(range, now), blob);
      if (outcome === "blocked") {
        rememberImage(blob);
        return;
      }
      toast.success("Summary image downloaded.");
    } catch (imageError) {
      toast.error(imageError instanceof Error ? imageError.message : "Could not make the image.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      header={
        <PageHeader
          back
          title="Sales summary"
          actions={
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Save summary as image"
                disabled={!ready || saving}
                aria-busy={saving}
                onClick={() => void onSaveImage()}
              >
                <ImageDown className="size-5" aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" aria-label="Export sales CSV" disabled={!ready} onClick={onExportCsv}>
                <Download className="size-5" aria-hidden="true" />
              </Button>
            </>
          }
        >
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Date range">
            {RANGES.map((item) => {
              const active = range === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRange(item.id)}
                  className={cn(
                    "h-11 rounded-full text-sm font-medium",
                    active ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </PageHeader>
      }
    >
      {status === "loading" ? <SummarySkeleton /> : null}
      {status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">Summary did not open</h2>
          <p className="mt-2 max-w-xs text-sm text-pretty text-muted">{error}</p>
          <Button className="mt-6" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : null}
      {summary ? (
        <article ref={reportRef} className="flex flex-col gap-3 bg-bg px-4 py-4" aria-live="polite">
          <header>
            <p className="text-sm font-semibold text-primary">ShowMyCard</p>
            <h2 className="text-lg font-semibold tracking-tight">{range === "today" ? "Today" : "All dates"}</h2>
            <p className="text-sm text-muted">
              {range === "today" ? dayFormat.format(now) : "Every sale and trade on your account"}
            </p>
          </header>

          <section className="rounded-xl bg-surface px-4 py-4 shadow-card">
            <p className="text-sm text-subtle">Profit</p>
            <p className={cn("font-mono text-3xl font-semibold tabular-nums", moneyTone(summary.profit))}>
              {formatSgd(summary.profit)}
            </p>
            <p className="mt-1 text-sm text-muted">
              {summary.margin === null ? "No sales in this period." : `${formatMargin(summary.margin)} profit`}
            </p>
          </section>

          <div className="grid grid-cols-2 gap-2">
            <Stat label="Sales" value={String(summary.saleCount)} hint={cardHint(summary.cardCount)} />
            <Stat label="Revenue" value={formatSgd(summary.revenue)} />
            <Stat label="Cost" value={formatSgd(summary.cost)} />
            <Stat label="Profit %" value={formatMargin(summary.margin)} tone={summary.margin !== null && summary.margin < 0 ? "bad" : "plain"} />
          </div>

          <section className="rounded-xl bg-surface px-4 py-4 shadow-card">
            <h2 className="text-sm font-medium">By payment</h2>
            <ul className="mt-3 flex flex-col gap-3">
              {summary.payments.map((row) => {
                const share = summary.revenue > 0 ? Math.max(0, Math.min(100, (row.revenue / summary.revenue) * 100)) : 0;
                return (
                  <li key={row.payment}>
                    <div className="flex items-baseline justify-between gap-3">
                      <p className={cn("text-sm font-medium", row.count ? "text-fg" : "text-subtle")}>{row.label}</p>
                      <p className="font-mono text-sm tabular-nums">{formatSgd(row.revenue)}</p>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-elevated" aria-hidden="true">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${share}%` }} />
                    </div>
                    <p className="mt-1 text-xs text-subtle">
                      {row.count} {row.count === 1 ? "sale" : "sales"} · {formatSgd(row.profit)} profit
                    </p>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="rounded-xl bg-surface px-4 py-4 shadow-card">
            <h2 className="text-sm font-medium">Trades</h2>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div>
                <p className="font-mono text-lg font-semibold tabular-nums">{summary.tradeCount}</p>
                <p className="text-xs text-subtle">Trades</p>
              </div>
              <div className="border-l border-border pl-3">
                <p className={cn("font-mono text-lg font-semibold tabular-nums", moneyTone(summary.netCash))}>
                  {formatSgd(summary.netCash)}
                </p>
                <p className="text-xs text-subtle">Cash overall</p>
              </div>
            </div>
            <p className="mt-3 text-sm text-muted">{tradeCaption(summary.tradeCount, summary.cashIn, summary.cashOut)}</p>
          </section>

          <section>
            <h2 className="text-sm font-medium">Best sellers</h2>
            <p className="text-xs text-subtle">By profit</p>
            {summary.sellers.length === 0 ? (
              <p className="mt-3 text-sm text-muted">No cards sold in this period.</p>
            ) : (
              <ol className="mt-1 divide-y divide-border">
                {summary.sellers.map((seller, index) => (
                  <li key={`${seller.cardId}-${index}`} className="flex items-baseline gap-3 py-3">
                    <span className="w-5 shrink-0 font-mono text-xs text-subtle">{index + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{seller.name}</p>
                      <p className="mt-0.5 truncate text-sm text-muted">
                        <span className="font-mono text-primary">{seller.code}</span>
                        {seller.grade === "Raw" ? " · Not graded" : seller.grade ? ` · ${seller.grade}` : ""}
                        {` · ${formatSgd(seller.price)}`}
                      </p>
                    </div>
                    <p className={cn("shrink-0 font-mono text-sm tabular-nums", moneyTone(seller.profit))}>
                      {formatSgd(seller.profit)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-sm font-medium">Unsold</h2>
              <p className="font-mono text-xs text-subtle tabular-nums">
                {summary.unsold.length} · Your prices add up to {formatSgd(sumMoney(summary.unsold.map((card) => card.ask)))}
              </p>
            </div>
            {summary.unsold.length === 0 ? (
              <p className="mt-3 text-sm text-muted">Nothing left in the case.</p>
            ) : (
              <ul className="mt-1 divide-y divide-border">
                {summary.unsold.map((card) => (
                  <li key={card.id}>
                    <Link
                      to="/cards/$id"
                      params={{ id: card.id }}
                      search={{ edit: false }}
                      className="flex items-baseline justify-between gap-3 py-3"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">{card.name}</span>
                        <span className="mt-0.5 block truncate text-sm text-muted">
                          <span className="font-mono text-primary">{card.code}</span>
                          {card.grade === "Raw" ? " · Not graded" : card.grade ? ` · ${card.grade}` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-sm tabular-nums">{formatSgd(card.ask)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </article>
      ) : null}
      {ready ? <p className="px-4 py-6 text-center text-xs text-subtle">Saved to your account.</p> : null}
      <ExportSheet
        open={csvOpen}
        title="Sales CSV"
        description="Download was blocked in this view. Copy the sales CSV from here."
        text={csvText}
        copyLabel="Copy CSV"
        textLabel="Sales CSV"
        onOpenChange={setCsvOpen}
      />
      <ImageExportSheet
        open={imageOpen}
        imageUrl={imageUrl}
        blob={imageBlob}
        onOpenChange={(open) => {
          setImageOpen(open);
          if (!open) {
            setImageUrl((current) => {
              if (current) URL.revokeObjectURL(current);
              return "";
            });
            setImageBlob(null);
          }
        }}
      />
    </AppShell>
  );
}

function cardHint(count: number): string {
  return `${count} ${count === 1 ? "card" : "cards"}`;
}

function tradeCaption(count: number, cashIn: number, cashOut: number): string {
  if (count === 0) return "No trades in this period.";
  if (cashIn === 0 && cashOut === 0) return "No cash on these trades.";
  return `In ${formatSgd(cashIn)} · out ${formatSgd(cashOut)}`;
}

function moneyTone(value: number): string {
  if (value < 0) return "text-danger";
  if (value > 0) return "text-primary";
  return "text-fg";
}

function Stat({
  label,
  value,
  hint,
  tone = "plain",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "bad" | "plain";
}) {
  return (
    <div className="rounded-xl bg-surface px-3 py-3 shadow-card">
      <p className={cn("font-mono text-lg font-semibold tabular-nums", tone === "bad" ? "text-danger" : "text-fg")}>{value}</p>
      <p className="text-xs text-subtle">{label}</p>
      <p className="min-h-4 text-xs text-muted">{hint ?? ""}</p>
    </div>
  );
}

function SummarySkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-3 px-4 py-4">
      <div className="h-16 animate-pulse rounded-md bg-elevated" />
      <div className="h-28 animate-pulse rounded-xl bg-elevated" />
      <div className="grid grid-cols-2 gap-2">
        <div className="h-20 animate-pulse rounded-xl bg-elevated" />
        <div className="h-20 animate-pulse rounded-xl bg-elevated" />
        <div className="h-20 animate-pulse rounded-xl bg-elevated" />
        <div className="h-20 animate-pulse rounded-xl bg-elevated" />
      </div>
    </div>
  );
}

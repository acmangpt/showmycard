import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, Eye, EyeOff, Plus, Search, X } from "lucide-react";
import { useEffect, useId, useState, type ReactNode } from "react";
import { useNavigate, useRouter } from "@tanstack/react-router";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CardThumb } from "@/components/card-thumb";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SyncStatus } from "@/components/sync-status";
import { Textarea } from "@/components/ui/textarea";
import { useBoothUi } from "@/lib/booth-ui";
import {
  allocateSale,
  cardGoneLabel,
  formatFloor,
  formatSgd,
  hasFloor,
  parseMoney,
  sortCards,
  sumMoney,
} from "@/lib/cards/logic";
import { useCards, useLoadInventory, type TradeReceivedInput } from "@/lib/cards/store";
import type { CardRecord, PaymentMethod } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

const PAYMENTS: { id: PaymentMethod; label: string }[] = [
  { id: "cash", label: "Cash" },
  { id: "paynow", label: "PayNow" },
  { id: "card", label: "Card" },
  { id: "other", label: "Other" },
];

const whenFormat = new Intl.DateTimeFormat("en-SG", {
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
});

export function BoothScreen({ start = null }: { start?: "bundle" | "trade" | null }) {
  useLoadInventory();
  const status = useCards((state) => state.status);
  const error = useCards((state) => state.error);
  const cards = useCards((state) => state.cards);
  const lastSale = useCards((state) => state.lastSale);
  const load = useCards((state) => state.load);
  const undoLastSale = useCards((state) => state.undoLastSale);
  const query = useBoothUi((state) => state.query);
  const showSold = useBoothUi((state) => state.showSold);
  const cartIds = useBoothUi((state) => state.cartIds);
  const setQuery = useBoothUi((state) => state.setQuery);
  const setShowSold = useBoothUi((state) => state.setShowSold);
  const addToCart = useBoothUi((state) => state.addToCart);
  const removeFromCart = useBoothUi((state) => state.removeFromCart);
  const clearCart = useBoothUi((state) => state.clearCart);
  const navigate = useNavigate();
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<"sell" | "bundle" | "trade" | "undo" | null>(null);
  const [undoing, setUndoing] = useState(false);

  useEffect(() => {
    if (start === "bundle" || start === "trade") setSheet(start);
  }, [start]);

  const ready = status === "ready";
  const needle = query.trim().toLowerCase();
  const selected = cards.find((card) => card.id === selectedId) ?? null;
  const cartCards = cartIds
    .map((id) => cards.find((card) => card.id === id))
    .filter((card): card is CardRecord => Boolean(card && !card.sold));
  const visible = sortCards(
    cards.filter((card) => {
      if (!showSold && card.sold) return false;
      if (!needle) return true;
      return `${card.code} ${card.name}`.toLowerCase().includes(needle);
    }),
    "code",
    "asc",
  );
  const soldHidden =
    ready &&
    visible.length === 0 &&
    cards.some((card) => {
      if (!card.sold) return false;
      if (!needle) return true;
      return `${card.code} ${card.name}`.toLowerCase().includes(needle);
    });

  function openBundleFromBooth() {
    useBoothUi.getState().setBundleFromList(false);
    setSheet("bundle");
  }

  function closeBundle() {
    const goBack = useBoothUi.getState().bundleFromList;
    useBoothUi.getState().setBundleFromList(false);
    setSheet(null);
    if (!goBack) return;
    if (window.history.length > 1) router.history.back();
    else void navigate({ to: "/" });
  }

  async function undo() {
    setUndoing(true);
    try {
      const sale = await undoLastSale();
      if (!sale) return;
      toast.success(`Undid the sale of ${formatSgd(sale.total)}`);
      setSheet(null);
    } catch (undoError) {
      toast.error(undoError instanceof Error ? undoError.message : "Could not undo that sale.");
    } finally {
      setUndoing(false);
    }
  }

  return (
    <AppShell
      header={
        selected ? (
          <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-bg px-2 pt-header">
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="flex h-12 items-center gap-1 px-2 text-sm font-medium text-primary"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
              Search
            </button>
            <button
              type="button"
              onClick={openBundleFromBooth}
              className="h-11 rounded-md px-3 text-sm font-medium text-fg"
            >
              Bundle{cartCards.length > 0 ? ` ${cartCards.length}` : ""}
            </button>
          </header>
        ) : (
          <PageHeader
            back
            title={start === "trade" ? "Trade" : "Sell together"}
            actions={
              lastSale ? (
                <Button variant="ghost" size="sm" onClick={() => setSheet("undo")}>
                  Undo
                </Button>
              ) : null
            }
          >
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Code or name"
                aria-label="Search by code or name"
                autoComplete="off"
                className="h-14 pr-12 pl-11 text-lg"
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
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-pressed={showSold}
                onClick={() => setShowSold(!showSold)}
                className={cn(
                  "h-11 shrink-0 rounded-full px-4 text-sm font-medium",
                  showSold ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
                )}
              >
                Include sold cards
              </button>
              <Button variant="secondary" size="sm" className="h-11 flex-1" onClick={openBundleFromBooth}>
                Bundle{cartCards.length > 0 ? ` ${cartCards.length}` : ""}
              </Button>
              <Button variant="secondary" size="sm" className="h-11 flex-1" onClick={() => setSheet("trade")}>
                Trade
              </Button>
            </div>
            <SyncStatus />
          </PageHeader>
        )
      }
    >
      {status === "loading" ? <BoothSkeleton /> : null}
      {status === "error" ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">Booth did not open</h2>
          <p className="mt-2 max-w-xs text-sm text-pretty text-muted">{error}</p>
          <Button className="mt-6" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      ) : null}
      {ready && !selected && cards.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">Nothing in the case</h2>
          <p className="mt-2 max-w-xs text-sm text-pretty text-muted">Add a card first, then come back here.</p>
        </div>
      ) : null}
      {ready && !selected && cards.length > 0 && visible.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-16 text-center">
          <h2 className="text-lg font-semibold">{soldHidden && !showSold ? "Sold cards are hidden" : "No cards match"}</h2>
          <p className="mt-2 text-sm text-muted">
            {soldHidden && !showSold ? "Turn on Sold to see them." : "Try another code or name."}
          </p>
          {soldHidden && !showSold ? (
            <Button variant="secondary" className="mt-6" onClick={() => setShowSold(true)}>
              Include sold cards
            </Button>
          ) : null}
        </div>
      ) : null}
      {ready && !selected && visible.length > 0 ? (
        <ul className="divide-y divide-border">
          {visible.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                onClick={() => setSelectedId(card.id)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-elevated active:bg-elevated"
              >
                <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} className="h-28 w-20" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium text-fg">{card.name}</span>
                    <span
                      className={cn(
                        "shrink-0 font-mono text-lg tabular-nums",
                        card.sold ? "text-subtle line-through" : "text-fg",
                      )}
                    >
                      {formatSgd(card.ask)}
                    </span>
                  </span>
                  <span className="mt-1 flex items-baseline justify-between gap-3 text-sm text-muted">
                    <span className="truncate">
                      <span className="font-mono text-base text-primary">{card.code}</span>
                      <span> · {card.grade === "Raw" ? "Not graded" : card.grade}</span>
                      {cardGoneLabel(card) ? <span> · {cardGoneLabel(card)}</span> : null}
                    </span>
                    <span className="shrink-0">{hasFloor(card.floor) ? `Lowest ${formatSgd(card.floor)}` : ""}</span>
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {ready && selected ? (
        <CardFocus
          card={selected}
          inCart={cartCards.some((card) => card.id === selected.id)}
          onSell={() => setSheet("sell")}
          onToggleCart={() => {
            if (cartCards.some((card) => card.id === selected.id)) {
              removeFromCart(selected.id);
              return;
            }
            addToCart(selected.id);
            toast.success(`Added ${selected.code} to the bundle`);
          }}
        />
      ) : null}
      {sheet === "sell" && selected && !selected.sold ? (
        <SellSheet
          card={selected}
          onClose={() => setSheet(null)}
          onSold={() => {
            removeFromCart(selected.id);
            setSelectedId(null);
            setSheet(null);
          }}
          onBundle={() => {
            addToCart(selected.id);
            openBundleFromBooth();
          }}
        />
      ) : null}
      {sheet === "bundle" ? (
        <BundleSheet
          cards={cartCards}
          available={cards.filter((card) => !card.sold)}
          onAdd={addToCart}
          onRemove={removeFromCart}
          onClose={closeBundle}
          onSold={() => {
            clearCart();
            setSelectedId(null);
            setSheet(null);
            useBoothUi.getState().setBundleFromList(false);
          }}
        />
      ) : null}
      {sheet === "trade" ? (
        <TradeSheet
          cards={cards.filter((card) => !card.sold)}
          onClose={() => setSheet(null)}
          onDone={(givenIds) => {
            for (const id of givenIds) removeFromCart(id);
            setSheet(null);
          }}
        />
      ) : null}
      {sheet === "undo" && lastSale ? (
        <BoothSheet
          title="Undo last sale"
          description={`${lastSale.lines.map((line) => line.before.code).join(", ")} · ${formatSgd(lastSale.total)} · ${paymentLabel(lastSale.payment)}`}
          onClose={() => {
            if (!undoing) setSheet(null);
          }}
          footer={
            <div className="flex flex-col gap-2">
              <Button disabled={undoing} onClick={() => void undo()}>
                {undoing ? "Undoing..." : "Undo sale"}
              </Button>
              <Button variant="secondary" disabled={undoing} onClick={() => setSheet(null)}>
                Close
              </Button>
            </div>
          }
        >
          <p className="text-sm leading-normal text-pretty text-muted">
            Puts {lastSale.lines.length === 1 ? "that card" : "those cards"} back in the case. The sale is removed from your account.
          </p>
        </BoothSheet>
      ) : null}
    </AppShell>
  );
}

function CardFocus({
  card,
  inCart,
  onSell,
  onToggleCart,
}: {
  card: CardRecord;
  inCart: boolean;
  onSell: () => void;
  onToggleCart: () => void;
}) {
  const [showFloor, setShowFloor] = useState(false);
  const gone = cardGoneLabel(card);
  const meta = [card.set, card.number ? `#${card.number}` : ""].filter(Boolean).join(" · ");

  return (
    <div className="flex flex-1 flex-col px-4 py-5">
      <div className="flex items-center gap-4">
        <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} className="h-36 w-24" />
        <div className="min-w-0">
          <p className="font-mono text-base font-medium text-primary">{card.code}</p>
          <h2 className="mt-1 text-xl font-semibold tracking-tight text-balance">{card.name}</h2>
          <p className="mt-1 text-sm text-muted">{card.grade === "Raw" ? "Not graded" : card.grade}{meta ? ` · ${meta}` : ""}</p>
        </div>
      </div>
      <p
        className={cn(
          "mt-6 font-mono text-4xl font-semibold tracking-tight tabular-nums",
          card.sold ? "text-subtle line-through" : "text-primary",
        )}
      >
        {formatSgd(card.ask)}
      </p>
      {gone ? (
        <p className="mt-2 text-sm text-muted">
          {gone}
          {card.salePrice != null ? ` for ${formatSgd(card.salePrice)}` : ""}
          {card.payment ? ` · ${paymentLabel(card.payment)}` : ""}
          {card.soldAt ? ` · ${whenFormat.format(card.soldAt)}` : ""}
        </p>
      ) : null}
      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          aria-pressed={showFloor}
          aria-label={showFloor ? "Hide the lowest you'll accept" : "Show the lowest you'll accept"}
          onClick={() => setShowFloor((value) => !value)}
          className="flex h-11 items-center gap-2 rounded-full bg-elevated px-3 text-sm font-medium text-muted shadow-card"
        >
          {showFloor ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
          {showFloor ? `Lowest you'll accept ${formatFloor(card.floor)}` : "Lowest you'll accept"}
        </button>
      </div>
      {card.buyerNote ? <p className="mt-3 text-sm text-muted">{card.buyerNote}</p> : null}
      {!card.sold ? (
        <div className="mt-auto flex flex-col gap-2 pt-6">
          <Button onClick={onSell}>Sell</Button>
          <Button variant="secondary" onClick={onToggleCart}>
            {inCart ? "Remove from bundle" : "Add to bundle"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export function SellSheet({
  card,
  onClose,
  onSold,
  onBundle,
}: {
  card: CardRecord;
  onClose: () => void;
  onSold: () => void;
  onBundle?: () => void;
}) {
  const sell = useCards((state) => state.sell);
  const uid = useId();
  const [raw, setRaw] = useState(() => (card.ask ? formatPlain(card.ask) : "0"));
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const price = parseMoney(raw);
  const belowFloor = price !== null && card.floor > 0 && price < card.floor;

  async function onConfirm() {
    if (price === null || busy) return;
    setBusy(true);
    try {
      await sell({
        cards: [{ id: card.id, price }],
        payment,
        buyerNote: note,
        total: price,
      });
      toast.success(`Sold ${card.code} for ${formatSgd(price)}`);
      onSold();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record that sale.");
      setBusy(false);
    }
  }

  return (
    <BoothSheet
      title={`Sell ${card.name}`}
      description={card.code}
      onClose={() => { if (!busy) onClose(); }}
      footer={
        <div className="flex flex-col gap-2">
          <Button className="h-14 w-full text-base" disabled={busy || price === null} onClick={() => void onConfirm()}>
            {busy ? "Saving..." : "Confirm"}
          </Button>
          {onBundle ? (
            <Button variant="secondary" className="h-12" disabled={busy} onClick={onBundle}>
              Sell together
            </Button>
          ) : null}
        </div>
      }
    >
      <MoneyField
        id={`${uid}-price`}
        label="Your price"
        value={raw}
        onChange={setRaw}
        hint={
          price === null ? (
            <p className="mt-2 text-sm text-danger">Enter a price.</p>
          ) : belowFloor ? (
            <p className="mt-2 text-sm font-medium text-warn">Below the lowest you'll accept ({formatSgd(card.floor)}).</p>
          ) : null
        }
      />
      <p className="mt-4 text-sm font-medium text-fg">Payment</p>
      <div className="mt-2">
        <PaymentPicker value={payment} onChange={setPayment} />
      </div>
      <label htmlFor={`${uid}-note`} className="mt-4 block text-sm font-medium text-fg">
        Note
      </label>
      <Textarea
        id={`${uid}-note`}
        value={note}
        onChange={(event) => setNote(event.target.value)}
        placeholder="Optional"
        className="mt-2 min-h-20"
      />
    </BoothSheet>
  );
}

function BundleSheet({
  cards,
  available,
  onAdd,
  onRemove,
  onClose,
  onSold,
}: {
  cards: CardRecord[];
  available: CardRecord[];
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
  onClose: () => void;
  onSold: () => void;
}) {
  const sell = useCards((state) => state.sell);
  const uid = useId();
  const [query, setQuery] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [busy, setBusy] = useState(false);
  const [priceTouched, setPriceTouched] = useState(false);
  const askSum = sumMoney(cards.map((card) => card.ask));
  const [raw, setRaw] = useState(() => formatPlain(askSum));
  const price = raw.trim() === "" ? null : parseMoney(raw);
  const prices = price === null ? [] : allocateSale(cards.map((card) => card.ask), price);
  const belowFloor = cards.some((card, index) => card.floor > 0 && (prices[index] ?? 0) < card.floor);
  const included = new Set(cards.map((card) => card.id));
  const needle = query.trim().toLowerCase();
  const others = sortCards(
    available.filter((card) => {
      if (included.has(card.id) || card.sold) return false;
      if (!needle) return true;
      return `${card.code} ${card.name}`.toLowerCase().includes(needle);
    }),
    "code",
    "asc",
  );

  useEffect(() => {
    if (!priceTouched) setRaw(formatPlain(askSum));
  }, [askSum, priceTouched]);

  async function onConfirm() {
    if (price === null || cards.length === 0 || busy) return;
    setBusy(true);
    try {
      await sell({
        cards: cards.map((card, index) => ({ id: card.id, price: prices[index] ?? 0 })),
        payment,
        buyerNote: "",
        total: price,
      });
      toast.success(`Sold ${cards.length} ${cards.length === 1 ? "card" : "cards"} for ${formatSgd(price)}`);
      onSold();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record that bundle.");
      setBusy(false);
    }
  }

  return (
    <BoothSheet
      title="Bundle"
      description={`${cards.length} ${cards.length === 1 ? "card" : "cards"} · Your prices add up to ${formatSgd(askSum)}`}
      onClose={() => { if (!busy) onClose(); }}
      footer={
        <div className="flex flex-col gap-3">
          {belowFloor ? (
            <p className="text-sm font-medium text-warn">A price is below the lowest you'll accept.</p>
          ) : null}
          <div>
            <p className="text-sm font-medium text-fg">Payment</p>
            <div className="mt-2">
              <PaymentPicker value={payment} onChange={setPayment} />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Button disabled={busy || price === null || cards.length === 0} onClick={() => void onConfirm()}>
              {busy ? "Saving..." : "Confirm"}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      {cards.length === 0 ? (
        <p className="text-sm text-muted">No cards in this bundle yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {cards.map((card, index) => (
            <li key={card.id} className="flex items-center gap-3 py-1.5">
              <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} className="h-12 w-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{card.name}</p>
                <p className="font-mono text-sm text-primary">{card.code}</p>
              </div>
              <p className="font-mono text-sm tabular-nums">{formatSgd(prices[index] ?? card.ask)}</p>
              <button
                type="button"
                aria-label={`Remove ${card.code}`}
                onClick={() => onRemove(card.id)}
                className="flex size-11 items-center justify-center text-muted"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex items-baseline justify-between">
        <p className="text-sm text-muted">{cards.length} {cards.length === 1 ? "card" : "cards"}</p>
        <p className="font-mono text-base tabular-nums">Your prices add up to {formatSgd(askSum)}</p>
      </div>
      <div className="mt-4">
        <MoneyField
          id={`${uid}-bundle`}
          label="Bundle price"
          value={raw}
          onChange={(value) => {
            setPriceTouched(true);
            setRaw(value);
          }}
          hint={price === null ? <p className="mt-2 text-sm text-danger">Enter a bundle price.</p> : null}
        />
      </div>
      <p className="mt-3 text-sm text-muted">Confirm marks each card sold at its share of the bundle price.</p>
      <h3 className="mt-5 text-sm font-medium text-fg">+ Add card</h3>
      <div className="relative mt-2">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle" aria-hidden="true" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Code or name"
          aria-label="Find a card to add"
          autoComplete="off"
          className="pl-11"
        />
      </div>
      {others.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{needle ? "No cards match." : "No other cards for sale."}</p>
      ) : (
        <ul className="mt-2 divide-y divide-border">
          {others.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                onClick={() => onAdd(card.id)}
                className="flex w-full items-center gap-3 py-2 text-left"
              >
                <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} className="h-12 w-9" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{card.name}</span>
                  <span className="font-mono text-sm text-primary">{card.code}</span>
                </span>
                <span className="font-mono text-sm tabular-nums">{formatSgd(card.ask)}</span>
                <Plus className="size-5 shrink-0 text-primary" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </BoothSheet>
  );
}

function TradeSheet({
  cards,
  onClose,
  onDone,
}: {
  cards: CardRecord[];
  onClose: () => void;
  onDone: (givenIds: string[]) => void;
}) {
  const trade = useCards((state) => state.trade);
  const uid = useId();
  const [givenIds, setGivenIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [received, setReceived] = useState<TradeReceivedInput[]>([]);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [formError, setFormError] = useState("");
  const [cashDir, setCashDir] = useState<"in" | "out" | null>(null);
  const [cashRaw, setCashRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? sortCards(
        cards.filter(
          (card) => !givenIds.includes(card.id) && `${card.code} ${card.name}`.toLowerCase().includes(needle),
        ),
        "code",
        "asc",
      ).slice(0, 8)
    : [];
  const given = givenIds
    .map((id) => cards.find((card) => card.id === id))
    .filter((card): card is CardRecord => Boolean(card));
  const cashAmount = cashRaw.trim() === "" ? 0 : parseMoney(cashRaw);
  const cashInvalid = cashDir !== null && cashAmount === null;
  const cash = !cashDir || !cashAmount ? 0 : cashDir === "in" ? cashAmount : -cashAmount;

  function addReceived() {
    const nextName = name.trim();
    const cost = parseMoney(value);
    if (!nextName) {
      setFormError("Name the card you're receiving.");
      return;
    }
    if (cost === null) {
      setFormError("Enter the agreed value.");
      return;
    }
    setReceived((items) => [...items, { name: nextName, cost }]);
    setName("");
    setValue("");
    setFormError("");
  }

  function draftReceived(): { item: TradeReceivedInput | null; error: string } {
    const nextName = name.trim();
    const rawValue = value.trim();
    if (!nextName && !rawValue) return { item: null, error: "" };
    if (!nextName) return { item: null, error: "Name the card you're receiving." };
    const cost = parseMoney(rawValue);
    if (rawValue === "" || cost === null) return { item: null, error: "Enter the agreed price." };
    return { item: { name: nextName, cost }, error: "" };
  }

  async function onConfirm() {
    if (busy || cashInvalid) return;
    const draft = draftReceived();
    if (draft.error) {
      setFormError(draft.error);
      return;
    }
    const nextReceived = draft.item ? [...received, draft.item] : received;
    if (given.length === 0 && nextReceived.length === 0) {
      setFormError("Add a card you're giving or one you're receiving.");
      return;
    }
    setBusy(true);
    try {
      await trade({ givenIds: given.map((card) => card.id), received: nextReceived, cash });
      const cashText =
        cash > 0 ? ` Cash received ${formatSgd(cash)}.` : cash < 0 ? ` Cash paid out ${formatSgd(Math.abs(cash))}.` : "";
      toast.success(`Trade saved.${cashText}`);
      onDone(given.map((card) => card.id));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not record that trade.");
      setBusy(false);
    }
  }

  return (
    <BoothSheet
      title="Trade"
      description="Cards you give leave the case. Cards you get are added at the agreed cost."
      onClose={() => {
        if (!busy) onClose();
      }}
      footer={
        <div className="flex flex-col gap-3">
          <div>
            <p className="text-sm font-medium text-fg">Cash</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(["in", "out"] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  aria-pressed={cashDir === dir}
                  onClick={() => setCashDir((current) => (current === dir ? null : dir))}
                  className={cn(
                    "h-12 rounded-md text-sm font-medium",
                    cashDir === dir ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
                  )}
                >
                  {dir === "in" ? "Cash received" : "Cash paid out"}
                </button>
              ))}
            </div>
            {cashDir ? (
              <div className="mt-3">
                <MoneyField id={`${uid}-cash`} label={cashDir === "in" ? "Amount in" : "Amount out"} value={cashRaw} onChange={setCashRaw} />
              </div>
            ) : null}
            {cashInvalid ? <p className="mt-2 text-sm text-danger">Enter the cash amount.</p> : null}
          </div>
          {formError ? <p className="text-sm text-danger">{formError}</p> : null}
          <div className="flex flex-col gap-2">
            <Button disabled={busy || cashInvalid} onClick={() => void onConfirm()}>
              {busy ? "Saving..." : "Confirm"}
            </Button>
            <Button variant="secondary" disabled={busy} onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <h3 className="text-sm font-medium text-fg">Giving</h3>
      {given.length > 0 ? (
        <ul className="mt-2 divide-y divide-border">
          {given.map((card) => (
            <li key={card.id} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{card.name}</p>
                <p className="font-mono text-sm text-primary">{card.code}</p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${card.code}`}
                onClick={() => setGivenIds((ids) => ids.filter((id) => id !== card.id))}
                className="flex size-11 items-center justify-center text-muted"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">None yet.</p>
      )}
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search inventory to add"
        aria-label="Search cards to give"
        autoComplete="off"
        className="mt-2"
      />
      {matches.length > 0 ? (
        <ul className="mt-2 overflow-hidden rounded-md shadow-card">
          {matches.map((card) => (
            <li key={card.id}>
              <button
                type="button"
                onClick={() => {
                  setGivenIds((ids) => [...ids, card.id]);
                  setQuery("");
                }}
                className="flex h-12 w-full items-center justify-between gap-3 bg-elevated px-3 text-left text-sm"
              >
                <span className="truncate">
                  <span className="font-mono text-primary">{card.code}</span> {card.name}
                </span>
                <Plus className="size-4 shrink-0" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <h3 className="mt-5 text-sm font-medium text-fg">Receiving</h3>
      {received.length > 0 ? (
        <ul className="mt-2 divide-y divide-border">
          {received.map((item, index) => (
            <li key={`${item.name}-${index}`} className="flex items-center gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{item.name}</p>
                <p className="text-sm text-muted">Cost {formatSgd(item.cost)}</p>
              </div>
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                onClick={() => setReceived((items) => items.filter((_, itemIndex) => itemIndex !== index))}
                className="flex size-11 items-center justify-center text-muted"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">None yet. Cost is the agreed price.</p>
      )}
      <label htmlFor={`${uid}-name`} className="mt-3 block text-sm font-medium text-fg">
        Name
      </label>
      <Input id={`${uid}-name`} value={name} onChange={(event) => setName(event.target.value)} autoComplete="off" className="mt-2" />
      <div className="mt-3">
        <MoneyField id={`${uid}-value`} label="Agreed price" value={value} onChange={setValue} />
      </div>
      <Button variant="secondary" className="mt-3" onClick={addReceived}>
        Add received card
      </Button>
    </BoothSheet>
  );
}

function BoothSheet({
  title,
  description,
  onClose,
  footer,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content
          className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none"
        >
          <div className="shrink-0 px-4 pt-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Title className="text-lg font-semibold tracking-tight text-fg">{title}</Dialog.Title>
            <Dialog.Description className={cn("mt-1 text-sm text-muted", !description && "sr-only")}>
              {description ?? title}
            </Dialog.Description>
          </div>
          <div className="mt-4 min-h-0 flex-1 overflow-y-auto px-4 pb-1">{children}</div>
          {footer ? <div className="shrink-0 border-t border-border bg-surface px-4 pt-4 pb-bar">{footer}</div> : <div className="pb-bar" />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PaymentPicker({ value, onChange }: { value: PaymentMethod; onChange: (value: PaymentMethod) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Payment type">
      {PAYMENTS.map((item) => {
        const active = value === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(item.id)}
            className={cn(
              "h-14 rounded-md text-base font-medium",
              active ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card",
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

function MoneyField({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-fg">
        {label}
      </label>
      <div className="relative mt-2">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle">S$</span>
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          className="pl-10 font-mono text-lg tabular-nums"
        />
      </div>
      {hint}
    </div>
  );
}

function paymentLabel(payment: PaymentMethod): string {
  return PAYMENTS.find((item) => item.id === payment)?.label ?? payment;
}

function formatPlain(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

function BoothSkeleton() {
  return (
    <div aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-border px-4 py-3">
          <div className="h-28 w-20 animate-pulse rounded-md bg-elevated" />
          <div className="flex-1">
            <div className="h-4 w-2/3 animate-pulse rounded-sm bg-elevated" />
            <div className="mt-2 h-3 w-1/3 animate-pulse rounded-sm bg-elevated" />
          </div>
        </div>
      ))}
    </div>
  );
}

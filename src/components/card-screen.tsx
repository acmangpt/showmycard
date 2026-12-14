import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { SellSheet } from "@/components/booth-screen";
import { useCardImage } from "@/components/card-thumb";
import { CardForm, CompSalesList } from "@/components/card-form";
import { ConfirmDialog, deleteConfirmCopy } from "@/components/confirm-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { askFromComp, compIsEstimate, repriceAfterDrop } from "@/lib/cards/comps";
import { compressCardPhoto } from "@/lib/cards/image";
import { cardGoneLabel, ebaySoldUrl, formatSgd, hasFloor } from "@/lib/cards/logic";
import { useCards, useLoadInventory } from "@/lib/cards/store";
import { useBoothUi } from "@/lib/booth-ui";
import type { CardRecord } from "@/lib/cards/types";
import { cn } from "@/lib/utils";

export function CardScreen({ id, edit }: { id: string; edit: boolean }) {
  useLoadInventory();
  const navigate = useNavigate();
  const status = useCards((state) => state.status);
  const cards = useCards((state) => state.cards);
  const card = cards.find((item) => item.id === id);

  if (status !== "ready") {
    return edit ? <FormPlaceholder title="Edit card" /> : <DetailPlaceholder />;
  }
  if (!card) return <MissingCard />;
  if (edit) {
    return (
      <CardForm
        cardId={card.id}
        existingPhotoId={card.photoId}
        existingPhotoUrl={card.photoUrl}
        existingBackPhotoId={card.backPhotoId ?? null}
        existingBackPhotoUrl={card.backPhotoUrl}
        title="Edit card"
        submitLabel="Save changes"
        initial={card}
        onCancel={() => {
          void navigate({ to: "/cards/$id", params: { id: card.id }, search: { edit: false } });
        }}
        onSaved={() => {
          void navigate({ to: "/cards/$id", params: { id: card.id }, search: { edit: false }, replace: true });
        }}
      />
    );
  }
  return <CardDetail card={card} />;
}

function CardDetail({ card }: { card: CardRecord }) {
  const navigate = useNavigate();
  const addToCart = useBoothUi((state) => state.addToCart);
  const save = useCards((state) => state.save);
  const remove = useCards((state) => state.remove);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sellOpen, setSellOpen] = useState(false);
  const [busy, setBusy] = useState<"sold" | "delete" | null>(null);
  const [replacing, setReplacing] = useState<"front" | "back" | null>(null);
  const [dropping, setDropping] = useState(false);
  const droppingRef = useRef(false);
  const meta = [card.set, card.number ? `#${card.number}` : ""].filter(Boolean).join(" · ");
  const sales = card.compSales ?? [];
  const compEstimate = Boolean(card.comp && card.comp > 0 && sales.length > 0 && compIsEstimate(sales));
  const deleteCopy = deleteConfirmCopy(1);

  async function toggleSold() {
    setBusy("sold");
    try {
      await save({
        id: card.id,
        code: card.code,
        name: card.name,
        set: card.set,
        number: card.number,
        grade: card.grade,
        cost: card.cost,
        ask: card.ask,
        floor: card.floor,
        notes: card.notes,
        sold: !card.sold,
      });
      toast.success(card.sold ? `Marked ${card.code} unsold` : `Marked ${card.code} sold`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update that card.");
    } finally {
      setBusy(null);
    }
  }

  async function removeSale(index: number) {
    const before = card.compSales ?? [];
    if (droppingRef.current || index < 0 || index >= before.length) return;
    const after = before.filter((_, item) => item !== index);
    const nextComp = repriceAfterDrop(before, after, card.comp ?? null);
    const askFollows = Boolean(card.comp && card.comp > 0 && askFromComp(card.comp) === Math.round(card.ask));
    const ask = askFollows && nextComp && nextComp > 0 ? askFromComp(nextComp) : card.ask;
    droppingRef.current = true;
    setDropping(true);
    try {
      await save({
        id: card.id,
        code: card.code,
        name: card.name,
        set: card.set,
        number: card.number,
        grade: card.grade,
        cost: card.cost,
        ask,
        comp: nextComp,
        compSales: after.length > 0 ? after : null,
        floor: card.floor,
        notes: card.notes,
        sold: card.sold,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update that comp.");
    } finally {
      droppingRef.current = false;
      setDropping(false);
    }
  }

  async function onDelete() {
    setBusy("delete");
    try {
      await remove(card.id);
      toast.success(`Deleted ${card.code}`);
      void navigate({ to: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete that card.");
      setBusy(null);
    }
  }

  async function replacePhoto(side: "front" | "back", file: File) {
    setReplacing(side);
    try {
      const blob = await compressCardPhoto(file);
      await save({
        id: card.id,
        code: card.code,
        name: card.name,
        set: card.set,
        number: card.number,
        grade: card.grade,
        cost: card.cost,
        ask: card.ask,
        floor: card.floor,
        notes: card.notes,
        sold: card.sold,
        photo: side === "front" ? blob : undefined,
        backPhoto: side === "back" ? blob : undefined,
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save that photo.");
    } finally {
      setReplacing(null);
    }
  }

  return (
    <AppShell
      header={
        <header className="flex shrink-0 items-center justify-between border-b border-border bg-bg px-2 pt-header">
          <Link to="/" className="flex h-12 items-center gap-1 px-2 text-sm font-medium text-primary">
            <ChevronLeft className="size-5" aria-hidden="true" />
            Cards
          </Link>
          <Link
            to="/cards/$id"
            params={{ id: card.id }}
            search={{ edit: true }}
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            Edit
          </Link>
        </header>
      }
    >
      {cardGoneLabel(card) ? (
        <p className="bg-elevated py-2 text-center text-sm font-medium text-muted">{cardGoneLabel(card)}</p>
      ) : null}
      <div className="flex flex-col px-4 py-5">
        <div className="mx-auto flex w-full max-w-xs flex-col gap-6">
          <AccountPhoto
            label="Front"
            photoUrl={card.photoUrl}
            photoId={card.photoId}
            disabled={replacing !== null || busy !== null}
            onFile={(file) => void replacePhoto("front", file)}
          />
          <AccountPhoto
            label="Back"
            photoUrl={card.backPhotoUrl}
            photoId={card.backPhotoId ?? null}
            disabled={replacing !== null || busy !== null}
            onFile={(file) => void replacePhoto("back", file)}
          />
        </div>
        <p className="mt-5 font-mono text-sm font-medium text-primary">{card.code}</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-balance">{card.name}</h1>
        {meta ? <p className="mt-1 text-sm text-muted">{meta}</p> : null}
        <p className="mt-3 inline-flex w-fit rounded-full bg-elevated px-3 py-1 text-sm font-medium text-fg shadow-card">
          {card.grade === "Raw" ? "Not graded" : card.grade}
        </p>
        {card.comp ? (
          <div className="mt-5 grid grid-cols-2 gap-2">
            <PriceTile
              label={
                sales.length === 0 ? "Your comp" : compEstimate ? "Comp price · estimate" : "Comp price"
              }
              value={card.comp}
            />
            <PriceTile label="Your price" value={card.ask} emphasis />
            <PriceTile label="Cost" value={card.cost} />
            <PriceTile label="Lowest you'll accept" value={card.floor} empty={!hasFloor(card.floor)} />
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-3 gap-2">
            <PriceTile label="Cost" value={card.cost} />
            <PriceTile label="Your price" value={card.ask} emphasis />
            <PriceTile label="Lowest you'll accept" value={card.floor} empty={!hasFloor(card.floor)} />
          </div>
        )}
        <CompSalesList sales={sales} onRemove={(index) => void removeSale(index)} disabled={dropping || busy !== null} />
        <a
          href={ebaySoldUrl({
            set: card.set,
            player: card.name,
            number: card.number,
            grade: card.grade,
            parallelInSet: true,
          })}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex h-11 items-center text-sm font-medium text-primary"
        >
          See eBay sold prices
        </a>
        {hasFloor(card.floor) && card.floor > card.ask ? (
          <p className="mt-3 text-sm text-danger">The lowest you'll accept is above your price.</p>
        ) : null}
        {card.notes ? (
          <div className="mt-5 border-t border-border pt-4">
            <h2 className="text-sm font-medium text-subtle">Notes</h2>
            <p className="mt-2 text-sm leading-normal whitespace-pre-wrap text-pretty text-fg">{card.notes}</p>
          </div>
        ) : null}
        <div className="mt-6 flex flex-col gap-2">
          {!card.sold ? (
            <Button className="h-14 text-base" onClick={() => setSellOpen(true)}>
              Sell
            </Button>
          ) : (
            <Button className="h-14 text-base" variant="secondary" onClick={() => void toggleSold()} disabled={busy !== null}>
              {busy === "sold" ? "Saving..." : "Put back for sale"}
            </Button>
          )}
          <Link
            to="/studio"
            search={{ card: card.id }}
            className={cn(buttonVariants({ variant: "secondary" }), "h-14 text-base")}
          >
            Make photo
          </Link>
          <Button
            variant="danger"
            className="h-14 w-full text-base"
            disabled={busy !== null}
            onClick={() => setConfirmOpen(true)}
          >
            Delete card
          </Button>
        </div>
      </div>
      {sellOpen && !card.sold ? (
        <SellSheet
          card={card}
          onClose={() => setSellOpen(false)}
          onSold={() => setSellOpen(false)}
          onBundle={() => {
            addToCart(card.id);
            void navigate({ to: "/booth", search: { start: "bundle" } });
          }}
        />
      ) : null}
      <ConfirmDialog
        open={confirmOpen}
        title={deleteCopy.title}
        body={deleteCopy.body}
        confirmLabel="Delete"
        pending={busy === "delete"}
        onConfirm={() => void onDelete()}
        onOpenChange={(open) => {
          if (busy !== "delete") setConfirmOpen(open);
        }}
      />
    </AppShell>
  );
}

function AccountPhoto({
  label,
  photoUrl,
  photoId,
  disabled,
  onFile,
}: {
  label: string;
  photoUrl?: string | null;
  photoId: string | null;
  disabled: boolean;
  onFile: (file: File) => void;
}) {
  const image = useCardImage(photoUrl, photoId);
  const inputId = useId();
  return (
    <div>
      <p className="mb-2 text-center text-sm font-medium text-fg">{label}</p>
      {image.src ? (
        <div className="aspect-card overflow-hidden rounded-xl bg-surface shadow-card">
          <img src={image.src} alt="" onError={image.onError} className="h-full w-full object-contain" />
        </div>
      ) : (
        <div className="aspect-card flex items-center justify-center rounded-xl bg-surface text-sm text-subtle shadow-card">
          No photo
        </div>
      )}
      <input
        id={inputId}
        type="file"
        accept="image/*"
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onFile(file);
        }}
      />
      <label
        htmlFor={inputId}
        className={cn(
          "mt-2 flex h-11 cursor-pointer items-center justify-center text-sm font-medium text-primary",
          disabled && "pointer-events-none opacity-40",
        )}
      >
        Replace photo
      </label>
    </div>
  );
}

function PriceTile({ label, value, emphasis, empty }: { label: string; value: number; emphasis?: boolean; empty?: boolean }) {
  return (
    <div className={cn("rounded-lg px-1 py-3 text-center shadow-card", emphasis ? "bg-primary/10" : "bg-elevated")}>
      <p className="text-xs text-subtle">{label}</p>
      <p className={cn("mt-1 font-mono text-sm font-medium tabular-nums", empty ? "text-subtle" : emphasis ? "text-primary" : "text-fg")}>
        {empty ? "—" : formatSgd(value)}
      </p>
    </div>
  );
}

function MissingCard() {
  return (
    <AppShell
      header={
        <header className="border-b border-border bg-bg px-4 pt-header pb-4">
          <p className="text-sm font-semibold text-primary">ShowMyCard</p>
          <h1 className="text-lg font-semibold">Card</h1>
        </header>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <h2 className="text-lg font-semibold">Card not found</h2>
        <p className="mt-2 text-sm text-muted">It may have been deleted from your account.</p>
        <Link to="/" className={cn(buttonVariants(), "mt-6")}>
          Back to cards
        </Link>
      </div>
    </AppShell>
  );
}

function DetailPlaceholder() {
  return (
    <AppShell
      header={
        <header className="border-b border-border bg-bg px-4 pt-header pb-4">
          <p className="text-sm font-semibold text-primary">ShowMyCard</p>
          <h1 className="text-lg font-semibold">Card</h1>
        </header>
      }
    >
      <div className="px-4 py-6">
        <div className="mx-auto aspect-card animate-pulse rounded-xl bg-elevated" />
      </div>
    </AppShell>
  );
}

function FormPlaceholder({ title }: { title: string }) {
  return (
    <div className="h-dvh bg-bg text-fg">
      <div className="mx-auto h-dvh w-full max-w-3xl">
        <header className="border-b border-border px-4 pt-header pb-4">
          <h1 className="text-base font-semibold">{title}</h1>
        </header>
        <div className="px-4 py-6">
          <div className="mx-auto aspect-card animate-pulse rounded-xl bg-elevated" />
        </div>
      </div>
    </div>
  );
}

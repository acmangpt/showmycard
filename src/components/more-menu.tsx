import * as Dialog from "@radix-ui/react-dialog";
import { Link } from "@tanstack/react-router";
import {
  ArrowLeftRight,
  ChartPie,
  Download,
  Images,
  Layers,
  LayoutGrid,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import { signOut } from "@/lib/auth/client";
import { hasGateSessionMarker } from "@/lib/auth/gate-session-marker";
import { useCurrentUser } from "@/lib/auth/use-current-user";
import { deleteInventoryDb } from "@/lib/cards/db";
import { switchInventoryUser } from "@/lib/cards/store";
import { markSignedOut } from "@/lib/signed-out";

export function MoreMenu({
  open,
  onOpenChange,
  hasSamples,
  onPriceSheet,
  onImport,
  onExport,
  onClearSamples,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hasSamples: boolean;
  onPriceSheet: () => void;
  onImport: () => void;
  onExport: () => void;
  onClearSamples: () => void;
}) {
  function close() {
    onOpenChange(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none">
          <div className="px-4 pt-3">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" aria-hidden="true" />
            <div className="flex items-center justify-between">
              <Dialog.Title className="text-lg font-semibold tracking-tight">More</Dialog.Title>
              <Dialog.Close className="flex size-11 items-center justify-center text-muted" aria-label="Close">
                <X className="size-5" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">Other things you can do with your cards.</Dialog.Description>
          </div>
          <AccountRow />
          <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-bar">
            <MenuLink to="/booth" search={{ start: "bundle" }} icon={<Layers className="size-5" />} label="Sell cards together" onClick={close} />
            <MenuLink to="/booth" search={{ start: "trade" }} icon={<ArrowLeftRight className="size-5" />} label="Trade cards" onClick={close} />
            <MenuButton icon={<LayoutGrid className="size-5" />} label="Price sheet" onClick={() => { close(); onPriceSheet(); }} />
            <MenuLink to="/import" icon={<Images className="size-5" />} label="Import cards" onClick={close} />
            <MenuLink to="/summary" icon={<ChartPie className="size-5" />} label="Sales summary" onClick={close} />
            <MenuButton icon={<Upload className="size-5" />} label="Import a spreadsheet" onClick={() => { close(); onImport(); }} />
            <MenuButton icon={<Download className="size-5" />} label="Export a spreadsheet" onClick={() => { close(); onExport(); }} />
            {hasSamples ? (
              <MenuButton icon={<Trash2 className="size-5" />} label="Remove sample cards" onClick={() => { close(); onClearSamples(); }} />
            ) : null}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function AccountMark() {
  const user = useCurrentUser();
  if (!user) return null;
  const label = user.displayName ?? user.primaryEmail ?? "Account";
  if (user.profileImageUrl) {
    return <img src={user.profileImageUrl} alt="" className="size-7 rounded-full object-cover" />;
  }
  return (
    <span className="grid size-7 place-items-center rounded-full bg-elevated text-xs font-semibold text-primary">
      {label.charAt(0).toUpperCase()}
    </span>
  );
}

function AccountRow() {
  const user = useCurrentUser();
  const [signingOut, setSigningOut] = useState(false);
  const gateSession = useSyncExternalStore(subscribeNothing, hasGateSessionMarker, () => false);
  if (!user) return null;
  const label = user.displayName ?? user.primaryEmail ?? "Account";
  return (
    <div className="mx-4 mb-2 flex items-center gap-3 border-b border-border pb-3">
      {user.profileImageUrl ? (
        <img src={user.profileImageUrl} alt="" className="size-10 rounded-full object-cover" />
      ) : (
        <span className="grid size-10 place-items-center rounded-full bg-elevated text-sm font-semibold text-primary">
          {label.charAt(0).toUpperCase()}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{label}</p>
        {user.primaryEmail && user.displayName ? <p className="truncate text-xs text-subtle">{user.primaryEmail}</p> : null}
      </div>
      {gateSession ? null : (
        <button
          type="button"
          disabled={signingOut}
          onClick={() => {
            setSigningOut(true);
            const userId = user.id;
            void (async () => {
              markSignedOut();
              switchInventoryUser(null);
              await deleteInventoryDb(userId);
              await signOut("/login");
            })().catch(() => setSigningOut(false));
          }}
          className="shrink-0 text-sm font-medium text-primary disabled:opacity-40"
        >
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
      )}
    </div>
  );
}

function subscribeNothing() {
  return () => undefined;
}

function MenuLink({
  to,
  search,
  icon,
  label,
  onClick,
}: {
  to: "/booth" | "/summary" | "/import";
  search?: { start: "bundle" | "trade" };
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <li>
      <Link
        to={to}
        search={search}
        onClick={onClick}
        className="flex h-14 items-center gap-3 rounded-lg px-3 text-base font-medium text-fg hover:bg-elevated"
      >
        <span className="text-primary" aria-hidden="true">{icon}</span>
        {label}
      </Link>
    </li>
  );
}

function MenuButton({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="flex h-14 w-full items-center gap-3 rounded-lg px-3 text-left text-base font-medium text-fg hover:bg-elevated"
      >
        <span className="text-primary" aria-hidden="true">{icon}</span>
        {label}
      </button>
    </li>
  );
}

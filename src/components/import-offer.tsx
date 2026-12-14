import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { dismissPhoneImport, importPhoneCards, useSyncStatus } from "@/lib/cards/sync";

export function ImportOffer() {
  const count = useSyncStatus((state) => state.offerCount);
  const [busy, setBusy] = useState(false);
  if (count < 1) return null;
  return (
    <section className="rounded-xl bg-surface px-4 py-4 shadow-card">
      <p className="text-sm font-medium">Import {count} {count === 1 ? "card" : "cards"} from this phone to your account</p>
      <p className="mt-1 text-sm text-muted">They stay on this phone either way. Sample cards are not included.</p>
      <div className="mt-3 flex gap-2">
        <Button
          className="h-11 flex-1"
          disabled={busy}
          onClick={() => {
            setBusy(true);
            void importPhoneCards()
              .catch((error: unknown) => {
                toast.error(error instanceof Error ? error.message : "Could not import those cards.");
              })
              .finally(() => setBusy(false));
          }}
        >
          {busy ? "Importing…" : "Import"}
        </Button>
        <Button variant="secondary" className="h-11 flex-1" disabled={busy} onClick={dismissPhoneImport}>
          Not now
        </Button>
      </div>
    </section>
  );
}

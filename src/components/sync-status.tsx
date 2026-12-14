import { saveLabel, useSyncStatus } from "@/lib/cards/sync";

export function SyncStatus() {
  const phase = useSyncStatus((state) => state.phase);
  return (
    <p className="text-xs text-subtle" aria-live="polite">
      {saveLabel(phase)}
    </p>
  );
}

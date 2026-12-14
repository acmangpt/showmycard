import * as AlertDialog from "@radix-ui/react-alert-dialog";
import { Button } from "@/components/ui/button";

export function deleteConfirmCopy(count: number): { title: string; body: string } {
  const noun = count === 1 ? "card" : "cards";
  return {
    title: `Delete ${count} ${noun}?`,
    body: "This can't be undone.",
  };
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  pending,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  pending?: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <AlertDialog.Content className="dialog-pop dialog-panel fixed top-1/2 left-1/2 z-50 rounded-2xl bg-surface p-5 shadow-card">
          <AlertDialog.Title className="text-lg font-semibold tracking-tight text-balance text-fg">
            {title}
          </AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-sm leading-normal text-pretty text-muted">
            {body}
          </AlertDialog.Description>
          <div className="mt-5 flex flex-col gap-2">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary" disabled={pending}>
                Cancel
              </Button>
            </AlertDialog.Cancel>
            <Button variant="danger" disabled={pending} onClick={onConfirm}>
              {pending ? "Deleting..." : confirmLabel}
            </Button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
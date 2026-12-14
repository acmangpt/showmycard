import * as Dialog from "@radix-ui/react-dialog";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ExportSheet({
  open,
  title,
  description,
  text,
  copyLabel,
  textLabel,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  description: string;
  text: string;
  copyLabel: string;
  textLabel: string;
  onOpenChange: (open: boolean) => void;
}) {
  const areaRef = useRef<HTMLTextAreaElement>(null);
  const [notice, setNotice] = useState("");
  const rowCount = Math.min(12, Math.max(6, text.split(/\r?\n/).filter((line) => line.length > 0).length));

  async function onCopy() {
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied) {
      const area = areaRef.current;
      if (area) {
        area.focus();
        area.select();
        try {
          copied = document.execCommand("copy");
        } catch {
          copied = false;
        }
      }
    }
    setNotice(copied ? "Copied." : "Select the text above and copy it from here.");
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setNotice("");
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none">
          <div className="flex min-h-0 flex-col px-4 pt-3 pb-bar">
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Title className="text-lg font-semibold tracking-tight text-fg">{title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
            <Textarea
              ref={areaRef}
              readOnly
              rows={rowCount}
              wrap="off"
              value={text}
              spellCheck={false}
              aria-label={textLabel}
              className="mt-3 resize-none overflow-auto bg-bg font-mono text-sm"
            />
            <p role="status" className={cn("mt-2 min-h-5 text-sm", notice === "Copied." ? "text-primary" : "text-danger")}>
              {notice}
            </p>
            <div className="mt-2 flex flex-col gap-2">
              <Button className="w-full" onClick={() => void onCopy()}>
                {copyLabel}
              </Button>
              <Dialog.Close asChild>
                <Button variant="secondary" className="w-full">
                  Close
                </Button>
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ImageExportSheet({
  open,
  imageUrl,
  blob,
  onOpenChange,
  title = "Summary image",
  description = "Download was blocked in this view. Long-press the image to save it.",
  alt = "Summary of sales, profit, and unsold cards",
}: {
  open: boolean;
  imageUrl: string;
  blob: Blob | null;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  alt?: string;
}) {
  const [notice, setNotice] = useState("");

  async function onCopy() {
    if (!blob) {
      setNotice("Long-press the image to save it.");
      return;
    }
    try {
      if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        setNotice("Long-press the image to save it.");
        return;
      }
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      setNotice("Copied.");
    } catch {
      setNotice("Long-press the image to save it.");
    }
  }

  const failed = notice !== "" && notice !== "Copied.";

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setNotice("");
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none">
          <div className="flex min-h-0 flex-col px-4 pt-3 pb-bar">
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Title className="text-lg font-semibold tracking-tight text-fg">{title}</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted">{description}</Dialog.Description>
            {imageUrl ? (
              <div className="mt-3 max-h-96 overflow-auto rounded-md bg-bg">
                <img src={imageUrl} alt={alt} className="w-full" />
              </div>
            ) : null}
            <p role="status" className={cn("mt-2 min-h-5 text-sm", notice === "Copied." ? "text-primary" : failed ? "text-muted" : "")}>
              {notice}
            </p>
            <div className="mt-2 flex flex-col gap-2">
              <Button className="w-full" onClick={() => void onCopy()}>
                Copy image
              </Button>
              <Dialog.Close asChild>
                <Button variant="secondary" className="w-full">
                  Close
                </Button>
              </Dialog.Close>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

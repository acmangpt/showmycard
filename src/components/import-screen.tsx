import { useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ExportSheet } from "@/components/export-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import { fetchCardImage } from "@/lib/cards/fetch-image.functions";
import { readCardPhoto } from "@/lib/cards/identify";
import { compressCardPhoto, photoDataUrl } from "@/lib/cards/image";
import {
  BULK_TEMPLATE,
  bulkSetLine,
  fallbackPhotoName,
  importBulkRows,
  parseBulkCsv,
  type BulkRow,
} from "@/lib/cards/bulk-import";
import { formatSgd, nextCode } from "@/lib/cards/logic";
import { useCards, useLoadInventory } from "@/lib/cards/store";
import { downloadBlob, textFile } from "@/lib/download";
import { cn } from "@/lib/utils";

const MAX_PHOTOS = 100;

type Skipped = string[];

function base64Image(image: string, type: string): Blob {
  const binary = atob(image);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return new Blob([bytes], { type: type || "image/jpeg" });
}

function previewLine(row: BulkRow): string {
  const grade = row.grade === "Raw" ? "Not graded" : row.grade;
  const price = row.price > 0 ? formatSgd(row.price) : "Price blank";
  const photos = [row.frontUrl ? "Front photo" : "", row.backUrl ? "Back photo" : ""].filter(Boolean).join(", ");
  return [bulkSetLine(row.year, row.set, row.variant), row.number ? `#${row.number}` : "", grade, price, photos || "No photos"]
    .filter(Boolean)
    .join(" · ");
}

function SkipList({ lines }: { lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <div>
      <h3 className="text-sm font-medium text-fg">Skipped</h3>
      <ul className="mt-2 flex flex-col gap-1">
        {lines.map((line, index) => (
          <li key={`${index}-${line}`} className="text-sm text-danger">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ImportScreen() {
  useLoadInventory();
  const status = useCards((state) => state.status);
  const loadError = useCards((state) => state.error);
  const save = useCards((state) => state.save);
  const photoRef = useRef<HTMLInputElement>(null);
  const csvRef = useRef<HTMLInputElement>(null);
  const running = useRef(false);
  const [photoProgress, setPhotoProgress] = useState<{ current: number; total: number } | null>(null);
  const [photoResult, setPhotoResult] = useState<{ added: number; skipped: Skipped } | null>(null);
  const [csvProgress, setCsvProgress] = useState<{ current: number; total: number } | null>(null);
  const [preview, setPreview] = useState<{ rows: BulkRow[]; skipped: Skipped } | { fatal: string } | null>(null);
  const [csvResult, setCsvResult] = useState<{ added: number; skipped: Skipped } | null>(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const busy = photoProgress !== null || csvProgress !== null;

  async function onPhotos(list: FileList | null) {
    const files = list ? [...list] : [];
    if (photoRef.current) photoRef.current.value = "";
    if (files.length === 0 || running.current) return;
    if (files.length > MAX_PHOTOS) {
      setPhotoResult({ added: 0, skipped: [`Choose ${MAX_PHOTOS} photos or fewer at a time.`] });
      return;
    }
    running.current = true;
    setPhotoResult(null);
    const skipped: string[] = [];
    let added = 0;
    try {
      for (let index = 0; index < files.length; index += 1) {
        const file = files[index];
        setPhotoProgress({ current: index + 1, total: files.length });
        try {
          const blob = await compressCardPhoto(file);
          let name = fallbackPhotoName(file.name);
          try {
            const image = await photoDataUrl(file);
            const read = await readCardPhoto({ data: { image } });
            const player = read.ok ? read.card.player.trim() : "";
            if (player) name = player.slice(0, 200);
          } catch {
            /* The photo still becomes a card. The name can be edited later. */
          }
          const code = nextCode(useCards.getState().cards.map((card) => card.code));
          await save({
            code,
            name,
            set: "",
            number: "",
            grade: "Raw",
            cost: 0,
            ask: 0,
            floor: 0,
            notes: "",
            sold: false,
            photo: blob,
          });
          added += 1;
        } catch (error) {
          const message = error instanceof Error ? error.message : "Could not use that photo.";
          skipped.push(`${file.name}: ${message}`);
        }
      }
    } finally {
      running.current = false;
      setPhotoProgress(null);
      setPhotoResult({ added, skipped });
    }
  }

  function onTemplate() {
    const file = textFile("showmycard-import-template.csv", BULK_TEMPLATE);
    const outcome = downloadBlob(file.filename, file.blob);
    if (outcome === "blocked") setTemplateOpen(true);
  }

  async function onCsvFile(file: File | undefined) {
    if (!file || running.current) return;
    setCsvResult(null);
    try {
      const text = await file.text();
      setPreview(parseBulkCsv(text));
    } catch (error) {
      setPreview({ fatal: error instanceof Error ? error.message : "Could not read that file." });
    }
  }

  async function imageBlob(url: string): Promise<Blob> {
    const nonce = crypto.randomUUID();
    const requested = url;
    const result = await fetchCardImage({ data: { url: requested, nonce } });
    if (result.nonce !== nonce || result.url !== requested) {
      throw new Error("Couldn't download that image.");
    }
    const blob = await compressCardPhoto(base64Image(result.image, result.type));
    return blob.slice(0, blob.size, blob.type || "image/jpeg");
  }

  async function onImportCsv(rows: BulkRow[], alreadySkipped: Skipped) {
    if (running.current || rows.length === 0) return;
    running.current = true;
    setCsvResult(null);
    const skipped = [...alreadySkipped];
    let added = 0;
    try {
      const outcome = await importBulkRows(
        rows,
        (url) => imageBlob(url),
        async (item) => {
          const code = nextCode(useCards.getState().cards.map((card) => card.code));
          await save({
            code,
            name: item.name,
            set: item.set,
            number: item.number,
            grade: item.grade,
            cost: 0,
            ask: item.price,
            floor: 0,
            notes: "",
            sold: false,
            photo: item.photo,
            backPhoto: item.backPhoto,
          });
        },
        (index, total) => setCsvProgress({ current: index + 1, total }),
      );
      added = outcome.added;
      skipped.push(...outcome.skipped);
    } finally {
      running.current = false;
      setCsvProgress(null);
      setPreview(null);
      setCsvResult({ added, skipped });
    }
  }

  const ready = status === "ready";

  return (
    <AppShell header={<PageHeader title="Import cards" back />}>
      <div className="flex flex-col gap-8 px-4 py-5">
        {status === "loading" ? <p className="text-sm text-muted">Opening inventory...</p> : null}
        {status === "error" ? <p className="text-sm text-danger">{loadError ?? "Could not open inventory."}</p> : null}

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">Upload photos</h2>
          <p className="text-sm text-muted">
            Pick many photos. Each one becomes a card. The name is read from the photo, and the price stays blank.
          </p>
          <input
            ref={photoRef}
            id="import-photos"
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={!ready || busy}
            onChange={(event) => void onPhotos(event.target.files)}
          />
          <label
            htmlFor="import-photos"
            className={cn(buttonVariants({ variant: "secondary" }), "w-full", (!ready || busy) && "pointer-events-none opacity-40")}
          >
            Choose photos
          </label>
          {photoProgress ? (
            <p role="status" aria-live="polite" className="text-sm font-medium text-fg">
              Uploading {photoProgress.current} of {photoProgress.total}
            </p>
          ) : null}
          {photoResult ? (
            <div className="flex flex-col gap-3">
              <p role="status" className="text-sm text-fg">
                Added {photoResult.added} {photoResult.added === 1 ? "card" : "cards"}.
              </p>
              <SkipList lines={photoResult.skipped} />
            </div>
          ) : null}
        </section>

        <section className="flex flex-col gap-3">
          <h2 className="text-base font-semibold">CSV file</h2>
          <p className="text-sm text-muted">
            Columns: name, set, year, number, variant, grade, price, front_image_url, back_image_url. You'll see the rows before anything is saved.
          </p>
          <Button type="button" variant="secondary" disabled={!ready || busy} onClick={onTemplate}>
            Download template
          </Button>
          <input
            ref={csvRef}
            id="import-csv"
            type="file"
            accept=".csv,text/csv"
            className="sr-only"
            disabled={!ready || busy}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void onCsvFile(file);
            }}
          />
          <label
            htmlFor="import-csv"
            className={cn(buttonVariants({ variant: "secondary" }), "w-full", (!ready || busy) && "pointer-events-none opacity-40")}
          >
            Choose CSV file
          </label>
          {preview && "fatal" in preview ? (
            <p role="alert" className="text-sm text-danger">
              {preview.fatal}
            </p>
          ) : null}
          {preview && "rows" in preview ? (
            <div className="flex flex-col gap-3">
              {preview.rows.length === 0 ? <p className="text-sm text-muted">No cards to import.</p> : null}
              {preview.rows.length > 0 ? (
                <ul className="divide-y divide-border rounded-lg bg-surface px-3 shadow-card">
                  {preview.rows.map((row) => (
                    <li key={row.row} className="py-3">
                      <p className="font-medium text-fg">{row.name}</p>
                      <p className="mt-1 text-sm text-muted">{previewLine(row)}</p>
                    </li>
                  ))}
                </ul>
              ) : null}
              <SkipList lines={preview.skipped} />
              {csvProgress ? (
                <p role="status" aria-live="polite" className="text-sm font-medium text-fg">
                  Importing {csvProgress.current} of {csvProgress.total}
                </p>
              ) : null}
              <Button
                type="button"
                disabled={!ready || busy || preview.rows.length === 0}
                onClick={() => void onImportCsv(preview.rows, preview.skipped)}
              >
                Import {preview.rows.length} {preview.rows.length === 1 ? "card" : "cards"}
              </Button>
            </div>
          ) : null}
          {csvResult ? (
            <div className="flex flex-col gap-3">
              <p role="status" className="text-sm text-fg">
                Added {csvResult.added} {csvResult.added === 1 ? "card" : "cards"}.
              </p>
              <SkipList lines={csvResult.skipped} />
            </div>
          ) : null}
        </section>
      </div>
      <ExportSheet
        open={templateOpen}
        title="CSV template"
        description="Download was blocked in this view. Copy the template and save it as a .csv file."
        text={BULK_TEMPLATE}
        copyLabel="Copy template"
        textLabel="CSV template"
        onOpenChange={setTemplateOpen}
      />
    </AppShell>
  );
}

import * as Dialog from "@radix-ui/react-dialog";
import { Crop, Download, RotateCcw, RotateCw, Search } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { AppShell, PageHeader } from "@/components/app-shell";
import { CardThumb } from "@/components/card-thumb";
import { ImageExportSheet } from "@/components/export-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ensurePhotoBlob } from "@/lib/cards/photos";
import { compressCardPhoto } from "@/lib/cards/image";
import { cardGoneLabel, formatSgd, sortCards } from "@/lib/cards/logic";
import { useCards, useLoadInventory } from "@/lib/cards/store";
import type { CardRecord } from "@/lib/cards/types";
import { downloadBlob } from "@/lib/download";
import {
  clamp,
  defaultCorners,
  detectCardCorners,
  fullFrameCorners,
  type Point,
} from "@/lib/studio/geometry";
import type { PosterBackground, PosterSize } from "@/lib/studio/layout";
import { drawPoster, renderCleanCard, type PosterPhoto } from "@/lib/studio/render";
import { cn } from "@/lib/utils";

const MARK_KEY = "showmycard-watermark";
const DEFAULT_MARK = "@acmanssportscard";

type Side = "front" | "back";
type PickerIntent = "front" | "back" | "link";

type PhotoEdit = {
  bitmap: ImageBitmap;
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  corners: [Point, Point, Point, Point];
  brightness: number;
  contrast: number;
  detected: boolean;
};

const SIZES: { id: PosterSize; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "portrait", label: "Portrait" },
  { id: "story", label: "Story" },
];

const BACKGROUNDS: { id: PosterBackground; label: string }[] = [
  { id: "dark", label: "Dark" },
  { id: "white", label: "White" },
  { id: "teal", label: "Teal" },
];

const CORNER_LABELS = ["Top left", "Top right", "Bottom right", "Bottom left"];

export function StudioScreen({ initialCardId = null }: { initialCardId?: string | null }) {
  useLoadInventory();
  const cards = useCards((state) => state.cards);
  const status = useCards((state) => state.status);
  const save = useCards((state) => state.save);
  const fileRef = useRef<HTMLInputElement>(null);
  const intentRef = useRef<PickerIntent>("front");
  const previewRef = useRef<HTMLCanvasElement>(null);
  const renderGen = useRef(0);
  const closedBitmaps = useRef(new WeakSet<ImageBitmap>());
  const liveBitmaps = useRef<ImageBitmap[]>([]);
  const [front, setFront] = useState<PhotoEdit | null>(null);
  const [back, setBack] = useState<PhotoEdit | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);
  const [size, setSize] = useState<PosterSize>("square");
  const [background, setBackground] = useState<PosterBackground>("dark");
  const [layout, setLayout] = useState<"single" | "pair">("single");
  const [showPrice, setShowPrice] = useState(true);
  const [showCaption, setShowCaption] = useState(true);
  const [showMark, setShowMark] = useState(true);
  const [watermark, setWatermark] = useState(DEFAULT_MARK);
  const [priceText, setPriceText] = useState("");
  const [nameText, setNameText] = useState("");
  const [gradeText, setGradeText] = useState("");
  const [activeSide, setActiveSide] = useState<Side>("front");
  const [cropOpen, setCropOpen] = useState(false);
  const [picker, setPicker] = useState<PickerIntent | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"export" | "save" | null>(null);
  const [imageOpen, setImageOpen] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [imageBlob, setImageBlob] = useState<Blob | null>(null);

  const card = cards.find((item) => item.id === cardId) ?? null;
  const active = activeSide === "back" && back ? back : front;

  useEffect(() => {
    try {
      const stored = localStorage.getItem(MARK_KEY);
      if (stored) setWatermark(stored);
    } catch {
      /* private mode */
    }
  }, []);

  useEffect(() => {
    const canvas = previewRef.current;
    if (!canvas || !front) return;
    const gen = ++renderGen.current;
    const spec = posterSpec({
      front,
      back: layout === "pair" ? back : null,
      size,
      background,
      layout,
      price: showPrice && priceText.trim() ? priceText.trim() : null,
      name: showCaption && nameText.trim() ? nameText.trim() : null,
      grade: showCaption && gradeText.trim() ? gradeText.trim() : null,
      watermark: showMark && watermark.trim() ? watermark.trim() : null,
      scale: size === "story" ? 0.28 : 0.34,
    });
    let cancelled = false;
    void (async () => {
      const scratch = document.createElement("canvas");
      try {
        await drawPoster(scratch, spec);
      } catch (error: unknown) {
        if (cancelled || gen !== renderGen.current) return;
        toast.error(error instanceof Error ? error.message : "Could not draw the preview.");
        return;
      }
      if (cancelled || gen !== renderGen.current) return;
      const target = previewRef.current;
      if (!target) return;
      target.width = scratch.width;
      target.height = scratch.height;
      const ctx = target.getContext("2d");
      ctx?.drawImage(scratch, 0, 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [front, back, size, background, layout, showPrice, showCaption, showMark, priceText, nameText, gradeText, watermark]);

  useEffect(() => {
    return () => {
      for (const bitmap of liveBitmaps.current) {
        if (closedBitmaps.current.has(bitmap)) continue;
        closedBitmaps.current.add(bitmap);
        try {
          bitmap.close();
        } catch {
          /* already closed */
        }
      }
      liveBitmaps.current = [];
    };
  }, []);

  function retire(bitmap: ImageBitmap | undefined) {
    if (!bitmap || closedBitmaps.current.has(bitmap)) return;
    closedBitmaps.current.add(bitmap);
    liveBitmaps.current = liveBitmaps.current.filter((item) => item !== bitmap);
    try {
      bitmap.close();
    } catch {
      /* already closed */
    }
  }

  function track(bitmap: ImageBitmap) {
    if (closedBitmaps.current.has(bitmap)) return;
    if (!liveBitmaps.current.includes(bitmap)) liveBitmaps.current.push(bitmap);
  }

  function remember(edit: PhotoEdit, side: Side) {
    track(edit.bitmap);
    if (side === "front") {
      setFront((current) => {
        if (current && current.bitmap !== edit.bitmap) retire(current.bitmap);
        return edit;
      });
      setActiveSide("front");
      return;
    }
    setBack((current) => {
      if (current && current.bitmap !== edit.bitmap) retire(current.bitmap);
      return edit;
    });
    setLayout("pair");
    setActiveSide("back");
  }

  function applyCard(next: CardRecord) {
    setCardId(next.id);
    setNameText(next.name);
    setGradeText(next.grade === "Raw" ? "Not graded" : next.grade);
    setPriceText(next.ask > 0 ? formatSgd(next.ask) : "");
  }

  const openedCard = useRef<string | null>(null);

  async function onPickCard(next: CardRecord, intent: PickerIntent) {
    setPicker(null);
    if (intent === "link") {
      applyCard(next);
      if (front) void onSave(next);
      return;
    }
    if (intent === "front") applyCard(next);
    if (!next.photoId) {
      toast.error(`${next.code} has no photo yet.`);
      return;
    }
    try {
      const blob = await ensurePhotoBlob(next.photoId);
      if (!blob) throw new Error("That photo is missing on this device.");
      const edit = await editFromBlob(blob);
      remember(edit, intent);
      setNote(edit.detected ? "Edges found. Crop if a corner is off." : "Drag the corners around the card.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open that photo.");
    }
  }

  useEffect(() => {
    if (!initialCardId || status !== "ready" || openedCard.current === initialCardId) return;
    const next = cards.find((item) => item.id === initialCardId);
    if (!next) return;
    openedCard.current = initialCardId;
    void onPickCard(next, "front");
  }, [cards, initialCardId, status]);

  function openFile(intent: PickerIntent) {
    intentRef.current = intent;
    fileRef.current?.click();
  }

  async function onFile(file: File | undefined) {
    const intent = intentRef.current;
    if (!file || intent === "link") return;
    try {
      const edit = await editFromBlob(file);
      remember(edit, intent);
      setNote(edit.detected ? "Edges found. Crop if a corner is off." : "Drag the corners around the card.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not open that photo.");
    }
  }

  function patchActive(partial: Partial<PhotoEdit>) {
    const apply = (current: PhotoEdit | null) => (current ? { ...current, ...partial } : current);
    if (activeSide === "back" && back) setBack(apply);
    else setFront(apply);
  }

  async function rotateActive(direction: 1 | -1) {
    if (!active) return;
    try {
      const bitmap = await rotateBitmap(active.bitmap, direction);
      const pixels = pixelsOf(bitmap);
      const found = detectCardCorners(pixels, bitmap.width, bitmap.height);
      const corners = found ? toNorm(found, bitmap.width, bitmap.height) : defaultCorners();
      const next: PhotoEdit = {
        ...active,
        bitmap,
        pixels,
        width: bitmap.width,
        height: bitmap.height,
        corners,
        detected: Boolean(found),
      };
      retire(active.bitmap);
      track(bitmap);
      if (activeSide === "back" && back) setBack(next);
      else setFront(next);
      setNote(found ? "Edges found after rotating." : "Drag the corners around the card.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not rotate that photo.");
    }
  }

  async function onExport() {
    if (!front || busy) return;
    setBusy("export");
    try {
      const canvas = document.createElement("canvas");
      await drawPoster(
        canvas,
        posterSpec({
          front,
          back: layout === "pair" ? back : null,
          size,
          background,
          layout,
          price: showPrice && priceText.trim() ? priceText.trim() : null,
          name: showCaption && nameText.trim() ? nameText.trim() : null,
          grade: showCaption && gradeText.trim() ? gradeText.trim() : null,
          watermark: showMark && watermark.trim() ? watermark.trim() : null,
          scale: 1,
        }),
      );
      const blob = await canvasBlob(canvas, "image/png");
      const name = `showmycard-${size}.png`;
      const outcome = downloadBlob(name, blob);
      if (outcome === "blocked") {
        setImageBlob(blob);
        setImageUrl((current) => {
          if (current) URL.revokeObjectURL(current);
          return URL.createObjectURL(blob);
        });
        setImageOpen(true);
        return;
      }
      toast.success("Studio image downloaded.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not export the image.");
    } finally {
      setBusy(null);
    }
  }

  async function onSave(target = card) {
    if (!front || busy) return;
    if (!target) {
      setPicker("link");
      return;
    }
    setBusy("save");
    try {
      const clean = renderCleanCard(toPosterPhoto(front));
      if (!clean) throw new Error("Crop the card before saving it.");
      const jpeg = await canvasBlob(clean, "image/jpeg", 0.92);
      const photo = await compressCardPhoto(jpeg);
      await save({
        id: target.id,
        code: target.code,
        name: target.name,
        set: target.set,
        number: target.number,
        grade: target.grade,
        cost: target.cost,
        ask: target.ask,
        floor: target.floor,
        notes: target.notes,
        sold: target.sold,
        photo,
      });
      toast.success(`Saved the photo on ${target.code}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the photo.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <AppShell
      header={
        <PageHeader
          back
          title="Make a photo"
          actions={
            <Button variant="ghost" size="icon" aria-label="Export PNG" disabled={!front || busy !== null} onClick={() => void onExport()}>
              <Download className="size-5" aria-hidden="true" />
            </Button>
          }
        />
      }
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          void onFile(file);
        }}
      />
      {!front ? (
        <div className="flex flex-1 flex-col items-center justify-center px-8 py-12 text-center">
          <h2 className="text-xl font-semibold tracking-tight text-balance">Make a post</h2>
          <p className="mt-2 max-w-xs text-sm leading-normal text-pretty text-muted">
            Crop a card, pick a background, and export a square, portrait, or story.
          </p>
          <Button className="mt-6 w-full max-w-xs" disabled={status !== "ready"} onClick={() => setPicker("front")}>
            From inventory
          </Button>
          <Button variant="secondary" className="mt-2 w-full max-w-xs" onClick={() => openFile("front")}>
            Camera or library
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 py-4">
          <canvas ref={previewRef} aria-label="Studio preview" className="mx-auto block h-auto max-h-96 w-auto max-w-full rounded-lg shadow-card" />
          {note ? <p className="text-center text-sm text-muted">{note}</p> : null}
          {card ? (
            <p className="text-center text-sm text-muted">
              For card <span className="font-mono text-primary">{card.code}</span>
            </p>
          ) : null}

          <ChipRow label="Size">
            {SIZES.map((item) => (
              <Chip key={item.id} pressed={size === item.id} onClick={() => setSize(item.id)}>
                {item.label}
              </Chip>
            ))}
          </ChipRow>
          <ChipRow label="Background">
            {BACKGROUNDS.map((item) => (
              <Chip key={item.id} pressed={background === item.id} onClick={() => setBackground(item.id)}>
                {item.label}
              </Chip>
            ))}
          </ChipRow>
          <ChipRow label="Layout">
            <Chip pressed={layout === "single"} onClick={() => setLayout("single")}>
              Single
            </Chip>
            <Chip
              pressed={layout === "pair"}
              onClick={() => {
                setLayout("pair");
                if (!back) setNote("Add a back photo to place them side by side.");
              }}
            >
              Front + back
            </Chip>
          </ChipRow>

          {layout === "pair" ? (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => openFile("back")}>
                {back ? "Replace back" : "Back photo"}
              </Button>
              <Button variant="secondary" onClick={() => setPicker("back")}>
                Back from inventory
              </Button>
            </div>
          ) : null}

          {back ? (
            <ChipRow label="Adjust">
              <Chip pressed={activeSide === "front"} onClick={() => setActiveSide("front")}>
                Front
              </Chip>
              <Chip pressed={activeSide === "back"} onClick={() => setActiveSide("back")}>
                Back
              </Chip>
            </ChipRow>
          ) : null}

          <Slider
            label="Brightness"
            value={active?.brightness ?? 0}
            min={-40}
            max={40}
            onChange={(value) => patchActive({ brightness: value })}
          />
          <Slider
            label="Contrast"
            value={active?.contrast ?? 0}
            min={-40}
            max={40}
            onChange={(value) => patchActive({ contrast: value })}
          />

          <Button variant="secondary" onClick={() => setCropOpen(true)}>
            <Crop className="size-4" aria-hidden="true" />
            {activeSide === "back" && back ? "Crop back" : "Crop the card"}
          </Button>

          <ChipRow label="Show on photo">
            <Chip pressed={showPrice} onClick={() => setShowPrice((value) => !value)}>
              Your price
            </Chip>
            <Chip pressed={showCaption} onClick={() => setShowCaption((value) => !value)}>
              Caption
            </Chip>
            <Chip pressed={showMark} onClick={() => setShowMark((value) => !value)}>
              Mark
            </Chip>
          </ChipRow>

          {showPrice ? <Field label="Your price" value={priceText} onChange={setPriceText} /> : null}
          {showCaption ? (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Name" value={nameText} onChange={setNameText} />
              <Field label="Grade" value={gradeText} onChange={setGradeText} />
            </div>
          ) : null}
          {showMark ? (
            <Field
              label="Watermark"
              value={watermark}
              onChange={(value) => {
                setWatermark(value);
                try {
                  localStorage.setItem(MARK_KEY, value);
                } catch {
                  /* ignore */
                }
              }}
            />
          ) : null}

          <Button disabled={busy !== null} onClick={() => void onExport()}>
            {busy === "export" ? "Exporting..." : "Export PNG"}
          </Button>
          <Button variant="secondary" disabled={busy !== null} onClick={() => void onSave()}>
            {busy === "save" ? "Saving..." : card ? `Use this photo for ${card.code}` : "Use this photo for a card"}
          </Button>
          <p className="text-center text-xs text-subtle">Saves the cropped front onto the card. Background and caption stay on the PNG.</p>
          <div className="grid grid-cols-2 gap-2 pb-4">
            <Button variant="ghost" onClick={() => setPicker("front")}>
              Inventory
            </Button>
            <Button variant="ghost" onClick={() => openFile("front")}>
              New photo
            </Button>
          </div>
        </div>
      )}

      <PickerSheet
        open={picker !== null}
        cards={cards}
        ready={status === "ready"}
        onClose={() => setPicker(null)}
        onPick={(next) => {
          if (picker) void onPickCard(next, picker);
        }}
      />
      {active ? (
        <CropSheet
          open={cropOpen}
          photo={active}
          onClose={() => setCropOpen(false)}
          onCorners={(corners) => patchActive({ corners, detected: false })}
          onDetect={() => {
            const found = detectCardCorners(active.pixels, active.width, active.height);
            if (!found) {
              setNote("Couldn't find the card. Drag the corners.");
              return;
            }
            patchActive({ corners: toNorm(found, active.width, active.height), detected: true });
            setNote("Edges found.");
          }}
          onFull={() => patchActive({ corners: fullFrameCorners(), detected: false })}
          onRotate={(direction) => void rotateActive(direction)}
        />
      ) : null}
      <ImageExportSheet
        open={imageOpen}
        imageUrl={imageUrl}
        blob={imageBlob}
        title="Studio image"
        description="Download was blocked in this view. Long-press the image to save it."
        alt="Card post"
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

function posterSpec(input: {
  front: PhotoEdit;
  back: PhotoEdit | null;
  size: PosterSize;
  background: PosterBackground;
  layout: "single" | "pair";
  price: string | null;
  name: string | null;
  grade: string | null;
  watermark: string | null;
  scale: number;
}) {
  return {
    size: input.size,
    background: input.background,
    layout: input.layout,
    front: toPosterPhoto(input.front),
    back: input.back ? toPosterPhoto(input.back) : null,
    price: input.price,
    name: input.name,
    grade: input.grade,
    watermark: input.watermark,
    scale: input.scale,
  };
}

function toPosterPhoto(photo: PhotoEdit): PosterPhoto {
  return {
    pixels: photo.pixels,
    width: photo.width,
    height: photo.height,
    corners: photo.corners,
    brightness: photo.brightness,
    contrast: photo.contrast,
  };
}

function ChipRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-medium text-subtle">{label}</p>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

function Chip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={cn(
        "h-11 min-w-0 flex-1 rounded-full px-2 text-sm font-medium",
        pressed ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
      )}
    >
      {children}
    </button>
  );
}

function Field({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1 block text-xs font-medium text-subtle">{label}</span>
      <Input id={id} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <label htmlFor={id} className="block">
      <span className="flex items-center justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="font-mono text-xs text-subtle">{value}</span>
      </span>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="mt-1 h-11 w-full accent-primary"
      />
    </label>
  );
}

function PickerSheet({
  open,
  cards,
  ready,
  onClose,
  onPick,
}: {
  open: boolean;
  cards: CardRecord[];
  ready: boolean;
  onClose: () => void;
  onPick: (card: CardRecord) => void;
}) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const visible = sortCards(
    cards.filter((card) => !needle || `${card.code} ${card.name}`.toLowerCase().includes(needle)),
    "code",
    "asc",
  );
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 pb-bar">
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Title className="text-lg font-semibold tracking-tight">Choose a card</Dialog.Title>
            <div className="relative mt-3">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-subtle" aria-hidden="true" />
              <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search code or name" aria-label="Search cards" className="pl-11" />
            </div>
            <div className="mt-3 max-h-80 min-h-0 flex-1 overflow-y-auto">
              {!ready ? <p className="py-6 text-sm text-muted">Opening inventory...</p> : null}
              {ready && visible.length === 0 ? <p className="py-6 text-sm text-muted">No cards match.</p> : null}
              <ul className="divide-y divide-border">
                {visible.map((card) => (
                  <li key={card.id}>
                    <button type="button" onClick={() => onPick(card)} className="flex w-full items-center gap-3 py-3 text-left">
                      <CardThumb photoId={card.photoId} photoUrl={card.photoUrl} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{card.name}</span>
                        <span className="mt-1 block truncate text-sm text-muted">
                          <span className="font-mono text-primary">{card.code}</span>
                          {card.grade === "Raw" ? " · Not graded" : card.grade ? ` · ${card.grade}` : ""}
                          {cardGoneLabel(card) ? ` · ${cardGoneLabel(card)}` : ""}
                          {card.photoId ? "" : " · No photo"}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <Button variant="secondary" className="mt-3 w-full" onClick={onClose}>
              Close
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function CropSheet({
  open,
  photo,
  onClose,
  onCorners,
  onDetect,
  onFull,
  onRotate,
}: {
  open: boolean;
  photo: PhotoEdit;
  onClose: () => void;
  onCorners: (corners: [Point, Point, Point, Point]) => void;
  onDetect: () => void;
  onFull: () => void;
  onRotate: (direction: 1 | -1) => void;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const sourceRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<number | null>(null);
  const [box, setBox] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const photoRef = useRef(photo);
  photoRef.current = photo;

  const measureFrame = useCallback((node: HTMLElement) => {
    const current = photoRef.current;
    const rect = node.getBoundingClientRect();
    if (rect.width < 1 || rect.height < 1 || current.width < 1) return;
    const scale = Math.min(rect.width / current.width, rect.height / current.height);
    const w = current.width * scale;
    const h = current.height * scale;
    const x = (rect.width - w) / 2;
    const y = (rect.height - h) / 2;
    setBox((previous) => {
      if (
        Math.abs(previous.x - x) < 0.5 &&
        Math.abs(previous.y - y) < 0.5 &&
        Math.abs(previous.w - w) < 0.5 &&
        Math.abs(previous.h - h) < 0.5
      ) {
        return previous;
      }
      return { x, y, w, h };
    });
  }, []);

  const setFrame = useCallback((node: HTMLDivElement | null) => {
    frameRef.current = node;
    if (!node) return;
    measureFrame(node);
  }, [measureFrame]);

  useEffect(() => {
    const frame = frameRef.current;
    if (!open || !frame) return;
    measureFrame(frame);
    const observer = new ResizeObserver(() => measureFrame(frame));
    observer.observe(frame);
    const retry = window.requestAnimationFrame(() => measureFrame(frame));
    return () => {
      window.cancelAnimationFrame(retry);
      observer.disconnect();
    };
  }, [open, photo.width, photo.height]);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const paint = () => {
      const canvas = sourceRef.current;
      if (!canvas || cancelled) return false;
      const ctx = canvas.getContext("2d");
      if (!ctx) return false;
      ctx.drawImage(photo.bitmap, 0, 0, photo.width, photo.height);
      return true;
    };
    if (!paint()) {
      const retry = window.requestAnimationFrame(() => {
        paint();
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(retry);
      };
    }
    return () => {
      cancelled = true;
    };
  }, [open, photo.bitmap, photo.width, photo.height]);

  function pointFrom(event: ReactPointerEvent): Point {
    const frame = frameRef.current;
    if (!frame || box.w < 1) return { x: 0, y: 0 };
    const rect = frame.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left - box.x) / box.w, 0, 1),
      y: clamp((event.clientY - rect.top - box.y) / box.h, 0, 1),
    };
  }

  function move(event: ReactPointerEvent) {
    if (drag.current === null) return;
    const point = pointFrom(event);
    const corners = photo.corners.map((corner, index) => (index === drag.current ? point : corner)) as PhotoEdit["corners"];
    onCorners(corners);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-fade fixed inset-0 z-50 bg-bg/80" />
        <Dialog.Content className="sheet-pop sheet-panel fixed inset-x-0 bottom-0 z-50 mx-auto flex flex-col overflow-hidden rounded-t-2xl bg-surface shadow-card outline-none">
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 pt-3 pb-bar">
            <div className="mx-auto mb-3 h-1 w-10 shrink-0 rounded-full bg-border" aria-hidden="true" />
            <Dialog.Title className="text-lg font-semibold tracking-tight">Crop</Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-muted">Drag the corners around the card.</Dialog.Description>
            <div className="mt-3 flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={() => onRotate(-1)} aria-label="Rotate left">
                <RotateCcw className="size-4" aria-hidden="true" />
                Left
              </Button>
              <Button variant="secondary" className="flex-1" onClick={onDetect}>
                Detect
              </Button>
              <Button variant="secondary" className="flex-1" onClick={() => onRotate(1)} aria-label="Rotate right">
                <RotateCw className="size-4" aria-hidden="true" />
                Right
              </Button>
            </div>
            <div ref={setFrame} className="relative mt-3 h-80 overflow-hidden rounded-xl bg-bg">
              <canvas
                ref={sourceRef}
                width={photo.width}
                height={photo.height}
                className="absolute"
                style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
              />
              {box.w > 0 ? (
                <svg
                  className="pointer-events-none absolute text-primary"
                  style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
                  viewBox="0 0 1 1"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polygon
                    points={photo.corners.map((corner) => `${corner.x},${corner.y}`).join(" ")}
                    fill="currentColor"
                    fillOpacity="0.18"
                    stroke="currentColor"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              ) : null}
              {photo.corners.map((corner, index) => (
                <button
                  key={CORNER_LABELS[index]}
                  type="button"
                  aria-label={CORNER_LABELS[index]}
                  className="absolute z-10 flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center"
                  style={{ left: box.x + corner.x * box.w, top: box.y + corner.y * box.h }}
                  onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = index;
                  }}
                  onPointerMove={move}
                  onPointerUp={() => {
                    drag.current = null;
                  }}
                  onPointerCancel={() => {
                    drag.current = null;
                  }}
                >
                  <span className="size-4 rounded-full border-2 border-bg bg-primary shadow-card" />
                </button>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={onFull}>
                Full photo
              </Button>
              <Button onClick={onClose}>Done</Button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

async function editFromBlob(blob: Blob): Promise<PhotoEdit> {
  if (typeof createImageBitmap !== "function") throw new Error("This browser cannot prepare photos.");
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    throw new Error("Could not read that photo. Use a JPEG or PNG.");
  }
  const scaled = await limitBitmap(bitmap, 1600);
  if (scaled !== bitmap) bitmap.close();
  const pixels = pixelsOf(scaled);
  const found = detectCardCorners(pixels, scaled.width, scaled.height);
  return {
    bitmap: scaled,
    pixels,
    width: scaled.width,
    height: scaled.height,
    corners: found ? toNorm(found, scaled.width, scaled.height) : defaultCorners(),
    brightness: 0,
    contrast: 0,
    detected: Boolean(found),
  };
}

function pixelsOf(bitmap: ImageBitmap): Uint8ClampedArray {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Could not read that photo.");
  ctx.drawImage(bitmap, 0, 0);
  return ctx.getImageData(0, 0, bitmap.width, bitmap.height).data;
}

async function limitBitmap(bitmap: ImageBitmap, maxEdge: number): Promise<ImageBitmap> {
  const edge = Math.max(bitmap.width, bitmap.height);
  if (edge <= maxEdge) return bitmap;
  const scale = maxEdge / edge;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return bitmap;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return createImageBitmap(canvas);
}

async function rotateBitmap(bitmap: ImageBitmap, direction: 1 | -1): Promise<ImageBitmap> {
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.height;
  canvas.height = bitmap.width;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not rotate that photo.");
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((direction * Math.PI) / 2);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  return createImageBitmap(canvas);
}

function toNorm(points: Point[], width: number, height: number): [Point, Point, Point, Point] {
  return points.map((point) => ({
    x: clamp(point.x / width, 0, 1),
    y: clamp(point.y / height, 0, 1),
  })) as [Point, Point, Point, Point];
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not make the image."));
    }, type, quality);
  });
}

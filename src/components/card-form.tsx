import { ChevronDown, ChevronLeft, Camera, ImagePlus, RectangleVertical, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { CardThumb } from "@/components/card-thumb";
import { ConfirmDialog, deleteConfirmCopy } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { compressCardPhoto, photoDataUrl } from "@/lib/cards/image";
import { askFromComp, compIsEstimate, compSalesHint, formatCardNumber, formatParallelField, formatReadTitle, formatSetField, formatUsd, linkedCompSales, medianSalesComp, NO_MATCHING_SALES_NOTE, normalizeIdentity, pickAutoFields, repriceAfterDrop, type SeenCard } from "@/lib/cards/comps";
import { priceCardPhoto, readCardPhoto } from "@/lib/cards/identify";
import {
  GRADE_COMPANIES,
  codeOwner,
  ebaySoldUrl,
  joinGrade,
  moneyToField,
  parseMoney,
  splitGrade,
  type GradeCompany,
  type GradeKind,
} from "@/lib/cards/logic";
import { useCards, type SaveCardInput } from "@/lib/cards/store";
import type { CardRecord, CompSale } from "@/lib/cards/types";
import { cn } from "@/lib/utils";
import * as Switch from "@radix-ui/react-switch";

const QUICK_GRADES = ["10", "9.5", "9", "8.5", "8"];

type PhotoChoice =
  | { kind: "keep" }
  | { kind: "new"; blob: Blob; preview: string }
  | { kind: "clear" };

type FormValues = {
  code: string;
  name: string;
  set: string;
  number: string;
  cost: string;
  comp: string;
  ask: string;
  floor: string;
  notes: string;
  sold: boolean;
};

export function CardForm({
  cardId,
  initial,
  existingPhotoId,
  existingPhotoUrl,
  existingBackPhotoId,
  existingBackPhotoUrl,
  title,
  submitLabel,
  autoIdentify = false,
  onCancel,
  onSaved,
}: {
  cardId?: string;
  initial: {
    code: string;
    name: string;
    set: string;
    number: string;
    grade: string;
    cost: number;
    ask: number;
    comp?: number | null;
    compSales?: CompSale[] | null;
    floor: number;
    notes: string;
    sold: boolean;
  };
  existingPhotoId: string | null;
  existingPhotoUrl?: string | null;
  existingBackPhotoId?: string | null;
  existingBackPhotoUrl?: string | null;
  title: string;
  submitLabel: string;
  /** New cards: read the photo and fill the card. Cost is never filled. */
  autoIdentify?: boolean;
  onCancel: () => void;
  onSaved: (card: CardRecord) => void;
}) {
  const cards = useCards((state) => state.cards);
  const save = useCards((state) => state.save);
  const remove = useCards((state) => state.remove);
  const navigate = useNavigate();
  const uid = useId();
  const parsedGrade = splitGrade(initial.grade);
  const [values, setValues] = useState<FormValues>({
    code: initial.code,
    name: initial.name,
    set: initial.set,
    number: initial.number,
    cost: moneyToField(initial.cost),
    comp: initial.comp ? (Math.round(initial.comp * 100) / 100).toFixed(2) : "",
    ask: moneyToField(initial.ask),
    floor: moneyToField(initial.floor),
    notes: initial.notes,
    sold: initial.sold,
  });
  const [kind, setKind] = useState<GradeKind>(parsedGrade.kind);
  const [company, setCompany] = useState<GradeCompany>(parsedGrade.company);
  const [gradeValue, setGradeValue] = useState(parsedGrade.value);
  const [photo, setPhoto] = useState<PhotoChoice>({ kind: "keep" });
  const [backPhoto, setBackPhoto] = useState<PhotoChoice>({ kind: "keep" });
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(
      initial.set ||
        initial.number ||
        initial.notes ||
        initial.cost ||
        initial.floor ||
        initial.sold ||
        (initial.grade && initial.grade !== "Raw"),
    ),
  );
  const [preparing, setPreparing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [readPhase, setReadPhase] = useState<"idle" | "reading" | "pricing" | "done" | "error">("idle");
  const [readTitle, setReadTitle] = useState("");
  const [readSummary, setReadSummary] = useState("");
  const [readError, setReadError] = useState("");
  const [readSoft, setReadSoft] = useState(false);
  const [compNote, setCompNote] = useState("");
  const [numberOnBack, setNumberOnBack] = useState(false);
  const [updatingComp, setUpdatingComp] = useState(false);
  const [compSales, setCompSales] = useState<CompSale[]>(() =>
    Array.isArray(initial.compSales) ? initial.compSales : [],
  );
  const [parallel, setParallel] = useState("");
  const [guessed, setGuessed] = useState<string[]>([]);
  const requestId = useRef(0);
  const alive = useRef(true);
  const kindRef = useRef(kind);
  const gradeValueRef = useRef(gradeValue);
  const valuesRef = useRef(values);
  const filled = useRef({ name: "", set: "", number: "", ask: "", comp: "" });
  const filledParallel = useRef("");
  const parallelRef = useRef("");
  const askEdited = useRef(
    initial.ask > 0 && !(initial.comp && initial.comp > 0 && askFromComp(initial.comp) === Math.round(initial.ask)),
  );
  const filledGrade = useRef("");
  const photoData = useRef("");
  kindRef.current = kind;
  gradeValueRef.current = gradeValue;
  valuesRef.current = values;
  parallelRef.current = parallel;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (photo.kind === "new") URL.revokeObjectURL(photo.preview);
    };
  }, [photo]);

  const askNumber = parseMoney(values.ask);
  const floorNumber = parseMoney(values.floor);
  const compAmount = parseMoney(values.comp);
  const compEstimate = Boolean(compAmount && compAmount > 0 && compSales.length > 0 && compIsEstimate(compSales));
  const manualComp = Boolean(compAmount && compAmount > 0 && compSales.length === 0);
  const noMatch = compNote === NO_MATCHING_SALES_NOTE && !(compAmount && compAmount > 0);
  const floorAboveAsk =
    askNumber !== null && floorNumber !== null && floorNumber > askNumber;

  function focusComp() {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (!alive.current) return;
        document.getElementById(`${uid}-comp`)?.focus();
      });
    });
  }

  function update(field: keyof FormValues, value: string | boolean) {
    setValues((current) => ({ ...current, [field]: value }));
    if (field === "name" || field === "set" || field === "number" || field === "ask" || field === "comp") {
      valuesRef.current = { ...valuesRef.current, [field]: value };
    }
  }

  function onAskChange(value: string) {
    askEdited.current = true;
    update("ask", value);
  }

  function onCompChange(value: string) {
    setCompNote("");
    setCompSales([]);
    const parsed = parseMoney(value);
    setValues((current) => {
      let ask = current.ask;
      if (!askEdited.current && parsed !== null && parsed > 0) {
        ask = moneyToField(askFromComp(parsed));
        filled.current = { ...filled.current, ask };
      }
      const next = { ...current, comp: value, ask };
      valuesRef.current = next;
      return next;
    });
  }

  function removeSale(index: number) {
    const before = compSales;
    if (index < 0 || index >= before.length) return;
    const after = before.filter((_, item) => item !== index);
    const currentComp = parseMoney(valuesRef.current.comp);
    const nextComp = repriceAfterDrop(before, after, currentComp && currentComp > 0 ? currentComp : null);
    const compText = nextComp && nextComp > 0 ? nextComp.toFixed(2) : "";
    const updateAsk = !askEdited.current && Boolean(nextComp && nextComp > 0);
    const askText = updateAsk && nextComp ? moneyToField(askFromComp(nextComp)) : valuesRef.current.ask;
    filled.current = { ...filled.current, comp: compText, ...(updateAsk ? { ask: askText } : {}) };
    const nextValues = { ...valuesRef.current, comp: compText, ask: askText };
    valuesRef.current = nextValues;
    setValues(nextValues);
    setCompSales(after);
    const median = medianSalesComp(
      linkedCompSales(after).map((sale) => sale.usd),
      1,
    );
    setCompNote(nextComp && median ? compSalesHint(median.count, median.medianUsd) : "");
  }

  async function updateComp() {
    const head = valuesRef.current.set.split("·")[0]?.trim() ?? "";
    const subset = valuesRef.current.set
      .split("·")
      .slice(1)
      .map((part) => part.trim())
      .filter(Boolean)
      .join(" · ");
    const named = normalizeIdentity({ year: "", brand: "", product: head });
    const graded = kind === "graded";
    const card: SeenCard = {
      player: valuesRef.current.name.trim(),
      year: named.year,
      brand: named.brand,
      product: named.product,
      subset,
      number: valuesRef.current.number.trim().replace(/^#/, ""),
      parallel: parallelRef.current.trim() || "Base",
      printRun: "",
      team: "",
      graded,
      company: graded ? company : "",
      grade: graded ? gradeValue.trim() : "",
      rookie: false,
      confidence: "medium",
      guessed: [],
    };
    if (!card.player) {
      toast.error("Add a name before updating the comp.");
      return;
    }
    setUpdatingComp(true);
    try {
      const priced = await withTimeout(
        priceCardPhoto({ data: { card } }),
        55_000,
        "Couldn't check recent sales in time.",
      );
      if (!alive.current) return;
      if (!priced.ok) {
        toast.error(priced.error);
        return;
      }
      const compText = priced.compSgd && priced.compSgd > 0 ? priced.compSgd.toFixed(2) : "";
      if (!compText) {
        const askText = askEdited.current ? valuesRef.current.ask : "";
        filled.current = { ...filled.current, comp: "", ...(askEdited.current ? {} : { ask: "" }) };
        const nextValues = { ...valuesRef.current, comp: "", ask: askText };
        valuesRef.current = nextValues;
        setValues(nextValues);
        setCompSales([]);
        setCompNote(NO_MATCHING_SALES_NOTE);
        focusComp();
        return;
      }
      const updateAsk = !askEdited.current;
      const askText = updateAsk && priced.askSgd ? moneyToField(priced.askSgd) : valuesRef.current.ask;
      filled.current = { ...filled.current, comp: compText, ...(updateAsk ? { ask: askText } : {}) };
      const nextValues = { ...valuesRef.current, comp: compText, ask: askText };
      valuesRef.current = nextValues;
      setValues(nextValues);
      setCompSales(priced.sales);
      setCompNote(priced.compNote);
    } catch (error) {
      if (!alive.current) return;
      toast.error(error instanceof Error ? error.message : "Couldn't check recent sales in time.");
    } finally {
      if (alive.current) setUpdatingComp(false);
    }
  }

  function applyCard(
    card: SeenCard,
    mode: "fill" | "replace",
    pricing: { ask: string; comp: string; note: string; sales: CompSale[] } | null,
  ) {
    const incoming = {
      name: card.player,
      set: formatSetField(card),
      number: formatCardNumber(card),
      ask: pricing?.ask ?? "",
      comp: pricing?.comp ?? "",
    };
    const current = valuesRef.current;
    const picked = pickAutoFields(
      { name: current.name, set: current.set, number: current.number, ask: current.ask, comp: current.comp },
      filled.current,
      incoming,
      mode,
    );
    if (askEdited.current && mode !== "replace") picked.ask = current.ask;
    const unmatched = Boolean(pricing && !pricing.comp.trim());
    if (unmatched) {
      picked.comp = "";
      if (!askEdited.current) picked.ask = "";
    }
    filled.current = {
      name: picked.name === incoming.name.trim() ? picked.name : filled.current.name,
      set: picked.set === incoming.set.trim() ? picked.set : filled.current.set,
      number: picked.number === incoming.number.trim() ? picked.number : filled.current.number,
      ask: picked.ask === incoming.ask.trim() ? picked.ask : filled.current.ask,
      comp: picked.comp === incoming.comp.trim() ? picked.comp : filled.current.comp,
    };
    if (mode === "replace" && incoming.ask.trim() && picked.ask === incoming.ask.trim()) {
      askEdited.current = false;
    }
    valuesRef.current = { ...current, ...picked };
    setValues((prev) => ({ ...prev, ...picked }));
    const incomingParallel = formatParallelField(card);
    const parallelOwned = !parallelRef.current.trim() || parallelRef.current === filledParallel.current;
    if (mode === "replace" || parallelOwned) {
      if (incomingParallel || mode === "replace") {
        parallelRef.current = incomingParallel;
        filledParallel.current = incomingParallel;
        setParallel(incomingParallel);
      }
    }
    if (!pricing) {
      setGuessed(card.guessed);
      setNumberOnBack(!card.number.trim());
    }
    if (pricing && !unmatched && incoming.comp.trim() && picked.comp === incoming.comp.trim()) {
      setCompNote(pricing.note);
      setCompSales(pricing.sales);
    } else if (unmatched) {
      setCompNote(NO_MATCHING_SALES_NOTE);
      setCompSales([]);
      focusComp();
    }
    if (incoming.set || incoming.number || incomingParallel || card.graded || (!pricing && !card.number.trim())) {
      setDetailsOpen(true);
    }
    const untouched = kindRef.current === "raw" || gradeValueRef.current === filledGrade.current;
    if (mode === "replace" || untouched) {
      if (card.graded && card.grade) {
        const companyMatch = GRADE_COMPANIES.find((item) => item.toLowerCase() === card.company.toLowerCase());
        setKind("graded");
        if (companyMatch) setCompany(companyMatch);
        setGradeValue(card.grade);
        filledGrade.current = card.grade;
      } else if (mode === "replace") {
        setKind("raw");
        setGradeValue("");
        filledGrade.current = "";
      }
    }
  }

  function resetRead() {
    requestId.current += 1;
    setReadPhase("idle");
    setReadTitle("");
    setReadSummary("");
    setReadError("");
    setReadSoft(false);
  }

  async function readPhoto(image: string, mode: "fill" | "replace") {
    const id = ++requestId.current;
    setReadPhase("reading");
    setReadError("");
    setReadSummary("");
    setReadSoft(false);
    let stage: "read" | "price" = "read";
    try {
      if (!image) throw new Error("Add a photo first.");
      if (id !== requestId.current || !alive.current) return;
      setReadSummary(`Reading the card...`);
      const read = await withTimeout(
        readCardPhoto({ data: { image } }),
        80_000,
        "That photo took too long to read. Try again.",
      );
      if (id !== requestId.current || !alive.current) return;
      if (!read.ok) {
        setReadPhase("error");
        setReadError(read.error);
        return;
      }
      applyCard(read.card, mode, null);
      setReadTitle(formatReadTitle(read.card));
      setReadSoft(read.card.confidence === "low");
      stage = "price";
      setReadPhase("pricing");
      const priced = await withTimeout(
        priceCardPhoto({ data: { card: read.card } }),
        55_000,
        "Couldn't check recent sales in time. The name is filled in, and cost stays empty.",
      );
      if (id !== requestId.current || !alive.current) return;
      if (!priced.ok) {
        setReadPhase("error");
        setReadError(`${priced.error} The name is filled in. Cost stays empty.`);
        return;
      }
      const identity = {
        ...priced.card,
        number: read.card.number,
        parallel: read.card.parallel,
      };
      applyCard(
        identity,
        mode,
        {
          ask: priced.askSgd && priced.askSgd > 0 ? moneyToField(priced.askSgd) : "",
          comp: priced.compSgd && priced.compSgd > 0 ? priced.compSgd.toFixed(2) : "",
          note: priced.compNote,
          sales: priced.sales,
        },
      );
      setReadTitle(formatReadTitle(identity));
      setReadSummary(priced.summary);
      setReadSoft(priced.card.confidence === "low" || read.card.confidence === "low");
      setReadPhase("done");
    } catch (error) {
      if (id !== requestId.current || !alive.current) return;
      const raw = error instanceof Error ? error.message : "";
      const timedOut = /aborted|timeout/i.test(raw);
      setReadPhase("error");
      setReadError(
        timedOut
          ? stage === "price"
            ? "Couldn't check recent sales in time. The name is filled in, and cost stays empty."
            : "That photo took too long to read. Try again."
          : raw || "Couldn't read that card.",
      );
    }
  }

  async function onPick(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    setPreparing(true);
    try {
      const blob = await compressCardPhoto(file);
      const preview = URL.createObjectURL(blob);
      const encoded = autoIdentify ? await photoDataUrl(file) : "";
      photoData.current = encoded;
      setPhoto({ kind: "new", blob, preview });
      if (autoIdentify && encoded) void readPhoto(encoded, "fill");
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not use that photo.");
    } finally {
      setPreparing(false);
    }
  }

  async function onPickBack(file: File | undefined) {
    if (!file) return;
    setPhotoError(null);
    setPreparing(true);
    try {
      const blob = await compressCardPhoto(file);
      const preview = URL.createObjectURL(blob);
      setBackPhoto({ kind: "new", blob, preview });
    } catch (error) {
      setPhotoError(error instanceof Error ? error.message : "Could not use that photo.");
    } finally {
      setPreparing(false);
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!values.code.trim()) nextErrors.code = "Add a code.";
    else if (codeOwner(cards, values.code, cardId)) nextErrors.code = `Code ${values.code.trim()} is already used.`;
    if (!values.name.trim()) nextErrors.name = "Add a name.";
    if (!cardId && photo.kind !== "new") {
      nextErrors.photo = "Add a photo.";
      setPhotoError("Add a photo.");
    }
    const cost = parseMoney(values.cost);
    const ask = parseMoney(values.ask);
    const floor = parseMoney(values.floor);
    const compText = values.comp.trim();
    let comp: number | null = null;
    if (compText) {
      const parsedComp = parseMoney(compText);
      if (parsedComp === null) nextErrors.comp = "Enter a price like 25, or leave it blank.";
      else if (parsedComp > 0) comp = parsedComp;
    }
    if (cost === null) nextErrors.cost = "Enter what you paid, or leave it blank.";
    if (!cardId && !values.ask.trim()) nextErrors.ask = "Add a price.";
    else if (ask === null) nextErrors.ask = "Enter a price like 25.";
    if (floor === null) nextErrors.floor = "Enter the lowest you'll accept, or leave it blank.";
    if (kind === "graded" && !gradeValue.trim()) nextErrors.grade = "Add the grade, like 10 or 9.5.";
    if (nextErrors.code || nextErrors.cost || nextErrors.floor || nextErrors.grade) setDetailsOpen(true);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || cost === null || ask === null || floor === null) return;

    const input: SaveCardInput = {
      id: cardId,
      code: values.code,
      name: values.name,
      set: composeSet(values.set, parallel),
      number: values.number,
      grade: joinGrade(kind, company, gradeValue),
      cost,
      comp,
      ask,
      floor,
      notes: values.notes,
      sold: values.sold,
      compSales: compSales.length > 0 ? compSales : null,
      photo: photo.kind === "new" ? photo.blob : photo.kind === "clear" ? null : undefined,
      backPhoto: cardId ? (backPhoto.kind === "new" ? backPhoto.blob : backPhoto.kind === "clear" ? null : undefined) : undefined,
    };

    setSaving(true);
    try {
      const saved = await save(input);
      toast.success(`Saved ${saved.code}`);
      onSaved(saved);
    } catch (error) {
      setErrors({
        form: error instanceof Error ? error.message : "Could not save.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!cardId || deleting) return;
    setDeleting(true);
    try {
      await remove(cardId);
      toast.success(`Deleted ${values.code}`);
      void navigate({ to: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete that card.");
      setDeleting(false);
    }
  }

  const busy = saving || preparing || deleting;

  return (
    <div className="h-dvh bg-bg text-fg">
      <form id="card-form" onSubmit={onSubmit} className="mx-auto flex h-dvh w-full max-w-3xl flex-col" noValidate>
        <header className="shrink-0 border-b border-border bg-bg pt-header">
          <div className="grid grid-cols-3 items-center px-2 py-1">
            <button
              type="button"
              onClick={onCancel}
              className="flex h-11 items-center gap-1 justify-self-start px-2 text-sm font-medium text-primary"
            >
              <ChevronLeft className="size-5" aria-hidden="true" />
              Back
            </button>
            <h1 className="truncate text-center text-base font-semibold">{title}</h1>
            <button
              type="submit"
              disabled={busy}
              className="h-11 justify-self-end px-3 text-sm font-semibold text-primary disabled:opacity-40"
            >
              {saving ? "Saving" : "Save"}
            </button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-5">
          {errors.form ? (
            <p role="alert" className="rounded-md bg-danger/10 px-3 py-3 text-sm text-danger">
              {errors.form}
            </p>
          ) : null}

          <PhotoField
            uid={uid}
            label={cardId ? "Front" : "Photo"}
            photo={photo}
            existingPhotoId={existingPhotoId}
            existingPhotoUrl={existingPhotoUrl}
            preparing={preparing}
            error={photoError}
            showReplace={Boolean(cardId)}
            onPick={onPick}
            onClear={() => {
              setPhotoError(null);
              resetRead();
              setPhoto({ kind: "clear" });
            }}
          />
          {cardId ? (
            <PhotoField
              uid={`${uid}-back`}
              label="Back"
              photo={backPhoto}
              existingPhotoId={existingBackPhotoId ?? null}
              existingPhotoUrl={existingBackPhotoUrl}
              preparing={preparing}
              error={null}
              showReplace
              onPick={onPickBack}
              onClear={() => setBackPhoto({ kind: "clear" })}
            />
          ) : null}

          {autoIdentify && photo.kind === "new" && readPhase !== "idle" ? (
            <div role="status" aria-live="polite" className="flex flex-col gap-2">
              {readPhase === "reading" || readPhase === "pricing" ? (
                <p className="text-sm text-subtle">
                  {readPhase === "reading" ? readSummary || "Reading the card..." : "Checking recent sales..."}
                </p>
              ) : null}
              {readPhase === "error" ? <p className="text-sm text-danger">{readError}</p> : null}
              {readPhase === "done" ? (
                <div className="rounded-md bg-elevated px-3 py-3 shadow-card">
                  <p className="text-sm font-medium text-fg">{readTitle}</p>
                  <p className="mt-1 text-sm text-subtle">
                    {readSoft ? "Check this. " : ""}
                    Filled from the photo. Cost left empty.
                    {guessed.length > 0 ? " Checklist fields are marked guessed." : ""}
                  </p>
                </div>
              ) : null}
              {readPhase === "done" || readPhase === "error" ? (
                <button
                  type="button"
                  onClick={() => void readPhoto(photoData.current, "replace")}
                  className="h-11 text-sm font-medium text-primary"
                >
                  Read again
                </button>
              ) : null}
            </div>
          ) : null}

          <Field id={`${uid}-name`} label="Name" error={errors.name}>
            <Input
              id={`${uid}-name`}
              value={values.name}
              onChange={(event) => update("name", event.target.value)}
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
            />
          </Field>

          <div className="flex flex-col">
            <MoneyField
              id={`${uid}-comp`}
              label={manualComp ? "Your comp" : compEstimate ? "Comp price · estimate" : "Comp price"}
              value={values.comp}
              error={errors.comp}
              hint={noMatch ? undefined : compNote || undefined}
              onChange={onCompChange}
              aside={
                <button
                  type="button"
                  onClick={() => void updateComp()}
                  disabled={updatingComp || readPhase === "reading" || readPhase === "pricing"}
                  className="h-11 shrink-0 text-sm font-medium text-primary disabled:opacity-40"
                >
                  {updatingComp ? "Updating..." : "Update comp"}
                </button>
              }
            />
            {noMatch ? (
              <div className="flex flex-col">
                <p className="text-sm text-subtle">{NO_MATCHING_SALES_NOTE}</p>
                <a
                  href={ebaySoldUrl({
                    set: values.set,
                    player: values.name,
                    number: values.number,
                    parallel,
                    grade: kind === "graded" ? joinGrade(kind, company, gradeValue) : "",
                  })}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-11 items-center text-sm font-medium text-primary"
                >
                  See eBay sold prices
                </a>
              </div>
            ) : (
              <CompSalesList sales={compSales} onRemove={removeSale} />
            )}
          </div>
          {noMatch ? null : (
          <a
            href={ebaySoldUrl({
              set: values.set,
              player: values.name,
              number: values.number,
              parallel,
              grade: kind === "graded" ? joinGrade(kind, company, gradeValue) : "",
            })}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-11 items-center text-sm font-medium text-primary"
          >
            See eBay sold prices
          </a>
          )}

          <MoneyField
            id={`${uid}-ask`}
            label="Your price"
            value={values.ask}
            error={errors.ask}
            hint={
              !askEdited.current && parseMoney(values.comp) ? "Comp + 20%. Change it if you want." : undefined
            }
            onChange={onAskChange}
          />

          <button
            type="button"
            aria-expanded={detailsOpen}
            onClick={() => setDetailsOpen((open) => !open)}
            className="flex h-12 items-center justify-between text-sm font-medium text-fg"
          >
            More details
            <ChevronDown className={cn("size-5 text-muted", detailsOpen && "rotate-180")} aria-hidden="true" />
          </button>

          {detailsOpen ? (
            <>
          <Field id={`${uid}-code`} label="Code" error={errors.code} hint="Filled in for you. Change it if you want.">
            <Input
              id={`${uid}-code`}
              value={values.code}
              onChange={(event) => update("code", event.target.value)}
              autoCapitalize="characters"
              autoCorrect="off"
              spellCheck={false}
              maxLength={16}
              aria-invalid={Boolean(errors.code)}
              className="font-mono"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field id={`${uid}-set`} label="Set" hint={guessedHint(guessed, ["year", "brand", "product", "subset"])}>
              <Input
                id={`${uid}-set`}
                value={values.set}
                onChange={(event) => {
                  update("set", event.target.value);
                  setGuessed((current) => current.filter((item) => !["year", "brand", "product", "subset"].includes(item)));
                }}
                autoComplete="off"
              />
            </Field>
            <Field
              id={`${uid}-number`}
              label="Card number"
              hint={
                !values.number.trim() && numberOnBack
                  ? "Number is on the back. Add a back photo or type it."
                  : guessedHint(guessed, ["number"])
              }
            >
              <Input
                id={`${uid}-number`}
                value={values.number}
                onChange={(event) => {
                  update("number", event.target.value);
                  if (event.target.value.trim()) setNumberOnBack(false);
                  setGuessed((current) => current.filter((item) => item !== "number"));
                }}
                autoComplete="off"
                spellCheck={false}
              />
            </Field>
          </div>
          <Field id={`${uid}-parallel`} label="Variant (e.g. Silver, Holo)" hint={guessedHint(guessed, ["parallel"])}>
            <Input
              id={`${uid}-parallel`}
              value={parallel}
              onChange={(event) => {
                parallelRef.current = event.target.value;
                filledParallel.current = "";
                setParallel(event.target.value);
                setGuessed((current) => current.filter((item) => item !== "parallel"));
              }}
              autoComplete="off"
              placeholder="Base"
            />
          </Field>

          <fieldset className="flex flex-col gap-3">
            <legend className="text-sm font-medium text-fg">Grade</legend>
            <div className="grid grid-cols-2 gap-2">
              {(["raw", "graded"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={kind === option}
                  onClick={() => setKind(option)}
                  className={cn(
                    "h-12 rounded-md text-base font-medium",
                    kind === option ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card",
                  )}
                >
                  {option === "raw" ? "Not graded" : "Graded"}
                </button>
              ))}
            </div>
            {kind === "graded" ? (
              <>
                <div className="grid grid-cols-5 gap-2" role="group" aria-label="Grading company">
                  {GRADE_COMPANIES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={company === item}
                      onClick={() => setCompany(item)}
                      className={cn(
                        "h-11 rounded-md text-sm font-medium",
                        company === item ? "bg-primary text-primary-fg" : "bg-elevated text-muted shadow-card",
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  {QUICK_GRADES.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={gradeValue === item}
                      onClick={() => setGradeValue(item)}
                      className={cn(
                        "h-11 min-w-11 rounded-full px-3 font-mono text-sm",
                        gradeValue === item ? "bg-primary text-primary-fg" : "bg-elevated text-fg shadow-card",
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
                <Field id={`${uid}-grade`} label="Grade" error={errors.grade}>
                  <Input
                    id={`${uid}-grade`}
                    value={gradeValue}
                    onChange={(event) => setGradeValue(event.target.value)}
                    inputMode="decimal"
                    placeholder="10"
                    aria-invalid={Boolean(errors.grade)}
                    className="font-mono"
                  />
                </Field>
              </>
            ) : null}
          </fieldset>

          <MoneyField
            id={`${uid}-cost`}
            label="Cost"
            value={values.cost}
            error={errors.cost}
            onChange={(value) => update("cost", value)}
          />
          <MoneyField
            id={`${uid}-floor`}
            label="Lowest you'll accept"
            value={values.floor}
            error={errors.floor}
            hint={floorAboveAsk ? "That's higher than your price." : "Optional. We'll warn you if you sell below this."}
            hintTone={floorAboveAsk ? "danger" : "muted"}
            onChange={(value) => update("floor", value)}
          />

          <div className="flex min-h-12 items-center justify-between gap-4">
            <label htmlFor={`${uid}-sold`} className="text-sm font-medium text-fg">
              Sold
            </label>
            <Switch.Root
              id={`${uid}-sold`}
              checked={values.sold}
              onCheckedChange={(checked) => update("sold", checked)}
              className="relative inline-flex h-8 w-14 shrink-0 items-center rounded-full bg-border outline-none focus-visible:ring-2 focus-visible:ring-primary/70 data-[state=checked]:bg-primary"
            >
              <Switch.Thumb className="block size-6 translate-x-1 rounded-full bg-fg transition-transform duration-150 data-[state=checked]:translate-x-7 data-[state=checked]:bg-primary-fg" />
            </Switch.Root>
          </div>

          <Field id={`${uid}-notes`} label="Notes">
            <Textarea
              id={`${uid}-notes`}
              value={values.notes}
              onChange={(event) => update("notes", event.target.value)}
              placeholder="Anything you want to remember"
            />
          </Field>
            </>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t border-border bg-bg px-4 pt-3 pb-bar">
          <Button type="submit" className="w-full" disabled={busy}>
            {saving ? "Saving..." : submitLabel}
          </Button>
          {cardId ? (
            <Button
              type="button"
              variant="danger"
              className="w-full"
              disabled={busy}
              onClick={() => setDeleteOpen(true)}
            >
              Delete card
            </Button>
          ) : null}
        </div>
      </form>
      {cardId ? (
        <ConfirmDialog
          open={deleteOpen}
          title={deleteConfirmCopy(1).title}
          body={deleteConfirmCopy(1).body}
          confirmLabel="Delete"
          pending={deleting}
          onConfirm={() => void onDelete()}
          onOpenChange={(open) => {
            if (!deleting) setDeleteOpen(open);
          }}
        />
      ) : null}
    </div>
  );
}

export function CompSalesList({
  sales,
  onRemove,
  disabled = false,
}: {
  sales: CompSale[];
  onRemove: (index: number) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  if (sales.length === 0) return null;
  const noun = sales.length === 1 ? "sale" : "sales";
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 w-full items-center justify-between text-sm font-medium text-fg"
      >
        Based on {sales.length} {noun}
        <ChevronDown className={cn("size-4 text-muted", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open ? (
        <ul className="flex flex-col">
          {sales.map((sale, index) => {
            const price = formatUsd(sale.usd);
            return (
              <li key={`${sale.url ?? "sale"}-${sale.usd}-${index}`} className="flex items-start gap-2 border-t border-border">
                <div className="min-w-0 flex-1 py-2">
                  <p className="font-mono text-sm tabular-nums text-fg">
                    {price}
                    {sale.date ? ` · ${sale.date}` : ""}
                  </p>
                  {sale.title || sale.url ? (
                    <p className="mt-0.5 flex min-w-0 items-baseline gap-2 text-sm">
                      {sale.title ? <span className="min-w-0 truncate text-fg">{sale.title}</span> : null}
                      {sale.url ? (
                        <a href={sale.url} target="_blank" rel="noreferrer" className="shrink-0 py-2 text-primary">
                          Source
                        </a>
                      ) : null}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${price} sale`}
                  disabled={disabled}
                  onClick={() => onRemove(index)}
                  className="flex size-11 shrink-0 items-center justify-center text-muted disabled:opacity-40"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function composeSet(set: string, parallel: string): string {
  const base = set.trim();
  const finish = parallel.trim();
  if (!finish || finish.toLowerCase() === "base") return base;
  if (base.toLowerCase().includes(finish.toLowerCase())) return base;
  return base ? `${base} · ${finish}` : finish;
}

function guessedHint(guessed: string[], keys: string[]): string | undefined {
  return keys.some((key) => guessed.includes(key)) ? "guessed" : undefined;
}

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function Field({
  id,
  label,
  error,
  hint,
  hintTone = "muted",
  aside,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  hintTone?: "muted" | "danger";
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-fg">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p className="text-sm text-danger">{error}</p>
      ) : hint ? (
        <p className={hintTone === "danger" ? "text-sm text-danger" : "text-sm text-subtle"}>{hint}</p>
      ) : null}
    </div>
  );
}

function MoneyField({
  id,
  label,
  value,
  error,
  hint,
  hintTone,
  aside,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  hintTone?: "muted" | "danger";
  aside?: ReactNode;
  onChange: (value: string) => void;
}) {
  return (
    <Field id={id} label={label} error={error} hint={hint} hintTone={hintTone} aside={aside}>
      <div className="relative">
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-sm text-subtle">
          S$
        </span>
        <Input
          id={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode="decimal"
          placeholder="0.00"
          aria-invalid={Boolean(error)}
          className="pl-10 font-mono tabular-nums"
        />
      </div>
    </Field>
  );
}

function PhotoField({
  uid,
  label,
  photo,
  existingPhotoId,
  existingPhotoUrl,
  preparing,
  error,
  showReplace,
  onPick,
  onClear,
}: {
  uid: string;
  label: string;
  photo: PhotoChoice;
  existingPhotoId: string | null;
  existingPhotoUrl?: string | null;
  preparing: boolean;
  error: string | null;
  showReplace?: boolean;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
}) {
  const showExisting = photo.kind === "keep" && Boolean(existingPhotoId || existingPhotoUrl);
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-fg">{label}</p>
      <div className="flex justify-center">
        {photo.kind === "new" ? (
          <div className="aspect-card overflow-hidden rounded-xl bg-surface shadow-card">
            <img src={photo.preview} alt="" className="h-full w-full object-contain" />
          </div>
        ) : showExisting ? (
          <div className="aspect-card overflow-hidden rounded-xl bg-surface shadow-card">
            <ExistingPhoto photoId={existingPhotoId} photoUrl={existingPhotoUrl} />
          </div>
        ) : (
          <div className="aspect-card flex flex-col items-center justify-center gap-2 rounded-xl bg-surface text-subtle shadow-card">
            <RectangleVertical className="size-8" aria-hidden="true" />
            <p className="text-sm">No photo</p>
          </div>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input
          id={`${uid}-camera`}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            onPick(file);
          }}
        />
        <input
          id={`${uid}-library`}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            onPick(file);
          }}
        />
        <label
          htmlFor={`${uid}-camera`}
          className={cn(
            "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-elevated text-sm font-medium text-fg shadow-card",
            preparing && "pointer-events-none opacity-40",
          )}
        >
          <Camera className="size-5" aria-hidden="true" />
          Camera
        </label>
        <label
          htmlFor={`${uid}-library`}
          className={cn(
            "flex h-12 cursor-pointer items-center justify-center gap-2 rounded-md bg-elevated text-sm font-medium text-fg shadow-card",
            preparing && "pointer-events-none opacity-40",
          )}
        >
          <ImagePlus className="size-5" aria-hidden="true" />
          Library
        </label>
      </div>
      {showReplace ? (
        <>
          <input
            id={`${uid}-replace`}
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={preparing}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              onPick(file);
            }}
          />
          <label
            htmlFor={`${uid}-replace`}
            className={cn(
              "flex h-11 cursor-pointer items-center justify-center text-sm font-medium text-primary",
              preparing && "pointer-events-none opacity-40",
            )}
          >
            Replace photo
          </label>
        </>
      ) : null}
      {photo.kind !== "clear" && (photo.kind === "new" || existingPhotoId || existingPhotoUrl) ? (
        <button type="button" onClick={onClear} className="h-11 text-sm font-medium text-danger">
          Remove photo
        </button>
      ) : null}
      {preparing ? <p className="text-sm text-subtle">Preparing photo...</p> : null}
      {error ? <p className="text-sm text-danger">{error}</p> : null}
    </div>
  );
}

function ExistingPhoto({ photoId, photoUrl }: { photoId: string | null; photoUrl?: string | null }) {
  return (
    <CardThumb photoId={photoId} photoUrl={photoUrl} className="h-full w-full rounded-none shadow-none" />
  );
}

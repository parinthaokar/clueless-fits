"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
import { Button, Card, ConfidenceBar, Kicker, Note, Pill, Swatch, Tag, Warn } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { API_ERRORS, ApiError, LOW_CONFIDENCE, predictCategory, topCategories } from "@/lib/api";
import { colorNames, defaultKind, type ColorName } from "@/lib/colors";
import { categories, MOCK_TODAY } from "@/lib/mockData";
import { colorIn, patternFor } from "@/lib/recommend";
import type { Category, ClothingItem, Pattern, PredictResponse, Rise, Tuck } from "@/lib/types";

interface Props {
  onClose: () => void;
  onAdd: (item: ClothingItem) => void;
}

const patterns: Pattern[] = ["solid", "plaid", "stripe"];
const rises: { value: Rise; label: string }[] = [
  { value: "high", label: "High" },
  { value: "mid", label: "Mid" },
];
const tucks: { value: Tuck; label: string }[] = [
  { value: "tucked", label: "Tucked" },
  { value: "untucked", label: "Untucked" },
  { value: "cropped", label: "Cropped" },
];
const NAME_MAX = 200; // contract: 1–200 characters, not blank
const DESCRIPTION_MAX = 2000;

export default function AddPieceDrawer({ onClose, onAdd }: Props) {
  // The photo is the item's picture only; tagging uses the name.
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<Category | "">("");
  const [color, setColor] = useState<ColorName>("white");
  const [pattern, setPattern] = useState<Pattern>("solid");
  // Bottoms only: where the waistband sits on the model (most jeans, chinos and skirts are mid).
  const [rise, setRise] = useState<Rise>("mid");
  // Tops only: how the top meets the waistband on the model.
  const [tuck, setTuck] = useState<Tuck>("tucked");
  // Once the user picks a colour or pattern, tagging stops filling it from the name.
  const [colorPicked, setColorPicked] = useState(false);
  const [patternPicked, setPatternPicked] = useState(false);

  const [prediction, setPrediction] = useState<PredictResponse | null>(null);
  const [tagging, setTagging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef<AbortController | null>(null);

  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // Focus the dialog on open, close on Escape, cancel any request on close.
  useEffect(() => {
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      requestRef.current?.abort();
    };
  }, [onClose]);

  function setPhoto(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(URL.createObjectURL(file));
  }

  function removePhoto() {
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    setPhotoUrl(null);
  }

  // Editing the text makes an earlier prediction stale, so drop it (the chosen category stays).
  function editText(update: () => void) {
    update();
    setPrediction(null);
    setError(null);
  }

  async function tagIt() {
    const trimmed = name.trim();
    if (!trimmed) {
      setError(API_ERRORS.invalid);
      return;
    }
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;

    // The model only tags the category; colour and pattern come from words in the name.
    const text = trimmed.toLowerCase();
    const named = colorIn(text);
    if (!colorPicked && named) setColor(named);
    if (!patternPicked) setPattern(patternFor(text));

    setTagging(true);
    setError(null);
    setPrediction(null);
    try {
      const result = await predictCategory(
        { name: trimmed, description: description.trim() || undefined },
        controller.signal,
      );
      setPrediction(result);
      setCategory(result.app_category);
    } catch (err) {
      if (controller.signal.aborted) return; // superseded or closed
      setError(err instanceof ApiError ? err.message : API_ERRORS.unknown);
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setTagging(false);
      }
    }
  }

  async function handleSave() {
    if (!name.trim() || !category || saving) return;
    setSaving(true);
    // A blob: URL wouldn't survive a reload, so keep a small JPEG copy of the photo instead
    // (stored in localStorage, or uploaded to Supabase when signed in).
    const storedPhoto = photoUrl ? await shrinkPhoto(photoUrl) : undefined;
    onAdd({
      id: `new-${Date.now()}`,
      name: name.trim(),
      category,
      kind: defaultKind[category],
      color,
      pattern,
      ...(category === "Bottoms" && { rise }),
      ...(category === "Tops" && { tuck }),
      description: description.trim() || undefined,
      photoUrl: storedPhoto,
      addedAt: MOCK_TODAY,
    });
    if (photoUrl) URL.revokeObjectURL(photoUrl);
    onClose();
  }

  const unsure = prediction !== null && prediction.confidence < LOW_CONFIDENCE;
  const choices = prediction ? topCategories(prediction.top_3) : [];

  // Portal to <body>: the page's fade-in wrapper is transformed, which would trap a fixed overlay inside it.
  return createPortal(
    <div className="fixed inset-0 z-40">
      <div onClick={onClose} className="absolute inset-0 bg-ink/40" aria-hidden="true" />

      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="slide-in absolute top-0 right-0 h-full w-full max-w-[1200px] overflow-y-auto bg-paper px-5 pt-6 pb-12 outline-none sm:px-12 sm:pt-7"
      >
        <button
          type="button"
          onClick={onClose}
          className="text-[13px] font-bold tracking-[0.1em] text-muted uppercase hover:text-ink"
        >
          <span aria-hidden="true">← </span>Back to closet
        </button>

        <div className="mt-[18px] flex flex-wrap items-start gap-x-12 gap-y-8">
          {/* Photo: the item's picture only */}
          <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3.5">
            <h2 id={titleId} className="font-serif text-[40px] leading-none font-normal sm:text-[52px]">
              Add a <em>piece</em>
            </h2>
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                setPhoto(e.dataTransfer.files[0]);
              }}
              className={cx(
                "relative flex h-[340px] items-center justify-center overflow-hidden rounded-t-full border-[1.5px] border-dashed bg-white transition-colors sm:h-[440px]",
                dragging ? "border-raspberry" : "border-ink",
              )}
            >
              {photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photoUrl} alt="Your photo of this piece" className="mt-[12%] h-[70%] w-[70%] object-contain" />
              ) : (
                <label className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 px-8 pt-[15%] text-center focus-within:outline-2 focus-within:outline-offset-[-6px] focus-within:outline-raspberry">
                  <span className="font-serif text-2xl">Add a photo</span>
                  <span className="text-sm text-muted">Optional. Drop it here or click to browse</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => setPhoto(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {photoUrl && (
                <>
                  <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border-[1.5px] border-ink px-[22px] text-sm font-bold hover:bg-ink/5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-raspberry">
                    Change photo
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => setPhoto(e.target.files?.[0])}
                    />
                  </label>
                  <Button variant="text" onClick={removePhoto} className="text-sm">
                    Remove photo
                  </Button>
                </>
              )}
              <span className="text-[13px] text-muted">Used as the picture only. Tagging reads the name.</span>
            </div>
          </div>

          {/* Name → tags */}
          <form
            className="flex min-w-0 flex-[1_1_460px] flex-col gap-[18px]"
            onSubmit={(e) => {
              e.preventDefault();
              handleSave();
            }}
          >
            <Field label="Name (required)">
              <input
                required
                maxLength={NAME_MAX}
                value={name}
                onChange={(e) => editText(() => setName(e.target.value))}
                placeholder="e.g. Yellow plaid blazer"
                className="w-full border-0 border-b-[1.5px] border-ink bg-transparent py-2.5 font-serif text-[22px] text-ink placeholder:text-muted/70 sm:text-[26px]"
              />
            </Field>
            <Field label="Description (optional)">
              <textarea
                rows={2}
                maxLength={DESCRIPTION_MAX}
                value={description}
                onChange={(e) => editText(() => setDescription(e.target.value))}
                placeholder="e.g. Wool blend, single-breasted, cropped fit"
                className="w-full resize-y border-0 border-b border-rule bg-transparent py-2.5 text-base text-ink placeholder:text-muted/70"
              />
            </Field>

            <Button className="self-start" onClick={tagIt} loading={tagging} disabled={!name.trim()}>
              {tagging ? "Tagging…" : "Tag it"}
            </Button>

            {/* Announce tagging results and errors to screen readers */}
            <div aria-live="polite" className="flex flex-col gap-2 empty:hidden">
              {error && <Warn>{error}</Warn>}
              {prediction && (
                <Card accent as="section" aria-label="Suggested category" className="flex flex-col gap-3 px-[22px] py-5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Kicker as="h3">Tagged from the name</Kicker>
                    {!unsure && <Tag tone="mustard">auto</Tag>}
                  </div>
                  {unsure && <p className="font-serif text-xl">Not sure, pick one</p>}
                  <p className="text-[13.5px] text-muted">How sure the model is about the category:</p>
                  <div className="flex flex-col gap-2.5">
                    {choices.map((c, i) => (
                      <ConfidenceBar
                        key={c.category}
                        label={c.category}
                        percent={c.probability * 100}
                        top={i === 0}
                      />
                    ))}
                  </div>
                  {unsure && (
                    <div role="group" aria-label="Pick a category" className="mt-1 flex flex-wrap gap-2">
                      {choices.map((c) => (
                        <Pill
                          key={c.category}
                          size="sm"
                          selected={category === c.category}
                          onClick={() => setCategory(c.category)}
                        >
                          {c.category}
                        </Pill>
                      ))}
                    </div>
                  )}
                </Card>
              )}
            </div>

            <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-4">
              <Field label="Category">
                <Select>
                  <select
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className={control}
                  >
                    <option value="" disabled>
                      Tag it, or pick one
                    </option>
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Select>
              </Field>
              <Field label="Color">
                <Select swatch={color}>
                  <select
                    value={color}
                    onChange={(e) => {
                      setColor(e.target.value as ColorName);
                      setColorPicked(true);
                    }}
                    className={cx(control, "pl-9")}
                  >
                    {colorNames.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Select>
              </Field>
              <Field label="Pattern">
                <Select>
                  <select
                    value={pattern}
                    onChange={(e) => {
                      setPattern(e.target.value as Pattern);
                      setPatternPicked(true);
                    }}
                    className={control}
                  >
                    {patterns.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </Select>
              </Field>
              {category === "Tops" && (
                <Field label="Fit">
                  <Select>
                    <select value={tuck} onChange={(e) => setTuck(e.target.value as Tuck)} className={control}>
                      {tucks.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </Select>
                </Field>
              )}
              {category === "Bottoms" && (
                <Field label="Rise">
                  <Select>
                    <select value={rise} onChange={(e) => setRise(e.target.value as Rise)} className={control}>
                      {rises.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.label}
                        </option>
                      ))}
                    </select>
                  </Select>
                </Field>
              )}
            </div>

            <Note>
              We tag from the item&apos;s name: every catalog item had one, while about 70% had no title or
              description.
            </Note>

            <div className="flex flex-wrap gap-3">
              <Button type="submit" variant="save" disabled={!name.trim() || !category} loading={saving}>
                Save to closet
              </Button>
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// Downscale a photo to a JPEG data URL (longest side 480px) small enough for localStorage.
// Resolves undefined if the image can't be read; the item then shows its drawing.
function shrinkPhoto(src: string, maxSide = 480): Promise<string | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(undefined);
        ctx.fillStyle = "#fff"; // transparent PNGs would turn black in a JPEG
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      } catch {
        resolve(undefined);
      }
    };
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}


// Pill-shaped select, as in the mockup, with a chevron on the right.
const control =
  "min-h-11 w-full appearance-none rounded-full border-[1.5px] border-ink bg-white py-2 pr-9 pl-4 text-[15px] text-ink";

function Select({ swatch, children }: { swatch?: ColorName; children: React.ReactNode }) {
  return (
    <span className="relative block">
      {swatch && <Swatch color={swatch} className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2" />}
      {children}
      <ChevronDown
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink"
      />
    </span>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-bold tracking-[0.14em] text-muted uppercase">{label}</span>
      {children}
    </label>
  );
}

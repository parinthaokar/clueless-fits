"use client";

import { useState } from "react";
import GarmentImage from "@/components/GarmentImage";
import Model, { HAIR_COLORS, SKIN_TONES, layerOfKind } from "@/components/Model";
import { HAIRSTYLES, hairstyleFor } from "@/components/hairstyles";
import { Arch, Button, Kicker, Note, PageTitle, Pill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { defaultLooks, getOutfitById, wardrobeItems, weather } from "@/lib/mockData";
import {
  MAX_ACCESSORIES,
  appearanceFromQuery,
  isAccessory,
  isDress,
  lookFromQuery,
  lookToQuery,
  slotFor,
  toModelOutfit,
} from "@/lib/outfit";
import { useAdoptAppearance, useStore } from "@/lib/store";
import type { ClothingItem, ModelStyle, OutfitItem, OutfitSuggestion } from "@/lib/types";

// design/lookbook/B-FittingRoom.dc.html.
// Rows: Top, Outerwear, Bottom (or Dress), Shoes, then up to three accessories. Swaps cycle
// through closet items that fit the row, including pieces added in the Wardrobe; the optional
// rows (Top, Outerwear, each accessory) have a "None" step. Model style, skin tone and hair colour are shared with the
// Stylist and Saved via the store, and also travel in the URL (?skin=…&hair=…).

export type FittingRoomParams = {
  outfit?: string;
  items?: string;
  occasion?: string;
  model?: string;
  saved?: string;
  skin?: string;
  hair?: string;
  hairstyle?: string;
};

const styles: { value: ModelStyle; label: string }[] = [
  { value: "feminine", label: "Feminine" },
  { value: "masculine", label: "Masculine" },
];

const controlLabel = "mb-2.5 text-[11px] font-bold tracking-[0.14em] text-muted uppercase";
const swatch = "h-8 w-8 rounded-full border-[1.5px] border-ink";
const swatchSelected = "outline-2 outline-offset-[3px] outline-raspberry";
// Focus on an unselected swatch is a dashed ink ring, so it never looks selected.
const swatchFocus = "focus-visible:outline-dashed focus-visible:outline-offset-[3px] focus-visible:outline-ink";

const asModelStyle = (v: string | undefined): ModelStyle | undefined =>
  v === "feminine" || v === "masculine" ? v : undefined;

export default function FittingRoomView({ params }: { params: FittingRoomParams }) {
  const { closet, saved, modelStyle, ready } = useStore();
  useAdoptAppearance(appearanceFromQuery(params.skin, params.hair, params.hairstyle));

  // Pieces the Stylist suggests come from the demo closet, so look ids up there too.
  const known = [...closet, ...wardrobeItems];
  // Only an explicit look in the URL (or a saved look it names) overrides the default outfit.
  const savedLook = params.saved ? saved.find((l) => l.id === params.saved) : undefined;
  const urlLook =
    savedLook ??
    (params.items ? lookFromQuery(params.items, known, params.occasion) : undefined) ??
    getOutfitById(params.outfit);
  const initialModel = asModelStyle(params.model) ?? savedLook?.model ?? modelStyle ?? urlLook?.model ?? "feminine";

  // key: a new URL (or the stored closet arriving after hydration) starts a fresh fitting.
  return (
    <Fitting
      key={`${ready}|${JSON.stringify(params)}`}
      look={urlLook ?? defaultLooks[initialModel]}
      isDefault={!urlLook}
      initialModel={initialModel}
      savedId={savedLook?.id ?? null}
    />
  );
}

interface FittingProps {
  look: OutfitSuggestion;
  /** true when the URL named no look, so the model wears its body's default outfit */
  isDefault: boolean;
  initialModel: ModelStyle;
  savedId: string | null;
}

// The look as rows. `lower` is the bottom or a dress; a top chosen with a dress is set aside.
type Piece = ClothingItem | null;
interface Rows {
  top: Piece;
  outer: Piece;
  lower: Piece;
  shoes: Piece;
  /** up to three; `key` keeps a row's identity while its item changes */
  acc: { key: number; item: Piece }[];
}
type RowId = "top" | "outer" | "lower" | "shoes" | `acc-${number}`;

let accKeys = 0;
function rowsOf(items: OutfitItem[]): Rows {
  const find = (slot: OutfitItem["slot"]) => items.find((i) => i.slot === slot)?.item ?? null;
  const top = find("Top");
  const dress = top && isDress(top) ? top : null;
  return {
    top: dress ? null : top,
    outer: find("Outerwear"),
    lower: dress ?? find("Bottom"),
    shoes: find("Shoes"),
    acc: items
      .filter((i) => isAccessory(i.item))
      .slice(0, MAX_ACCESSORIES)
      .map((i) => ({ key: ++accKeys, item: i.item })),
  };
}

/** What's worn, in row order (a top set aside under a dress and empty rows are left out). */
function wornOf(rows: Rows): OutfitItem[] {
  const dress = !!rows.lower && isDress(rows.lower);
  const pieces = [dress ? null : rows.top, rows.outer, rows.lower, rows.shoes, ...rows.acc.map((a) => a.item)];
  return pieces.filter((p): p is ClothingItem => !!p).map((item) => ({ slot: slotFor(item), item }));
}

/** Next/previous in a cycle; `null` is the "None" step. A piece not in the cycle (e.g. from the
 *  demo closet): › goes to the first, ‹ to the last. */
function step(cycle: Piece[], current: Piece, dir: 1 | -1): Piece {
  const at = cycle.findIndex((p) => p?.id === current?.id);
  if (at < 0) return cycle[dir > 0 ? 0 : cycle.length - 1];
  return cycle[(at + dir + cycle.length) % cycle.length];
}

function Fitting({ look: initialLook, isDefault, initialModel, savedId: initialSavedId }: FittingProps) {
  const store = useStore();
  const { closet, skinTone: skin, hairColor: hair, hairstyles } = store;
  const [style, setStyle] = useState<ModelStyle>(initialModel);
  const [look, setLook] = useState<OutfitSuggestion>(initialLook);
  const [rows, setRows] = useState<Rows>(() => rowsOf(initialLook.items));
  // Still wearing an untouched default outfit: switching body switches to that body's default.
  const [onDefault, setOnDefault] = useState(isDefault);
  const [hideOuterwear, setHideOuterwear] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(initialSavedId);
  const [announcement, setAnnouncement] = useState("");

  const wearingDress = !!rows.lower && isDress(rows.lower);
  const worn = wornOf(rows);
  const onModel = worn.filter((i) => !(hideOuterwear && i.item === rows.outer));

  const of = (...cats: ClothingItem["category"][]) => closet.filter((i) => cats.includes(i.category));
  /** An accessory row cycles through accessories no other row wears, nor one drawn in the same
   *  place (two pairs of glasses, two shoulder bags). */
  function accessoryCycle(key: number): Piece[] {
    const others = rows.acc.filter((a) => a.key !== key && a.item).map((a) => a.item!);
    const free = closet.filter(
      (i) =>
        isAccessory(i) &&
        !others.some((o) => o.id === i.id || layerOfKind(o.kind) === layerOfKind(i.kind)),
    );
    return [null, ...free];
  }
  /** Each row's cycle; the optional rows start with a "None" step. */
  const cycleOf = (row: RowId): Piece[] => {
    if (row === "top") return [null, ...of("Tops")];
    if (row === "outer") return [null, ...of("Outerwear")];
    if (row === "lower") return of("Bottoms", "Dresses");
    if (row === "shoes") return of("Shoes");
    return accessoryCycle(Number(row.slice(4)));
  };

  function changed(next: Rows, message: string) {
    setRows(next);
    setOnDefault(false);
    setSavedId(null);
    setAnnouncement(message);
  }

  function setRow(row: RowId, item: Piece, label: string) {
    const next = row.startsWith("acc-")
      ? { ...rows, acc: rows.acc.map((a) => (`acc-${a.key}` === row ? { ...a, item } : a)) }
      : { ...rows, [row]: item };
    changed(next, `${label}: ${item?.name ?? "None"}`);
  }

  function addAccessory() {
    const key = ++accKeys;
    const first = accessoryCycle(key)[1] ?? null;
    changed({ ...rows, acc: [...rows.acc, { key, item: first }] }, `Accessory ${rows.acc.length + 1} added: ${first?.name ?? "None"}`);
  }

  function removeAccessory(key: number, label: string) {
    changed({ ...rows, acc: rows.acc.filter((a) => a.key !== key) }, `${label} removed`);
  }

  function pickStyle(value: ModelStyle) {
    setStyle(value);
    store.setModelStyle(value);
    if (onDefault && value !== style) {
      const next = defaultLooks[value];
      setLook(next);
      setRows(rowsOf(next.items));
      setHideOuterwear(false);
      setSavedId(null);
      setAnnouncement(`Showing the ${value} default look`);
    }
  }

  function toggleSave() {
    if (savedId) {
      store.deleteLook(savedId);
      setSavedId(null);
      setAnnouncement("Look removed from Saved");
    } else {
      setSavedId(store.saveLook({ ...look, items: worn, model: style }));
      setAnnouncement("Look saved");
    }
  }

  // The rows as shown: Top, Outerwear, Bottom (or Dress), Shoes, then the accessories.
  const shown: { row: RowId; label: string; item: Piece; optional: boolean; note?: string; dim?: boolean; accKey?: number }[] = [
    {
      row: "top",
      label: "Top",
      item: rows.top,
      optional: true,
      // No top: the plain white tee, except in the feminine model's open blazer or coat V (bare skin).
      note: rows.top
        ? wearingDress
          ? "Not worn with a dress"
          : undefined
        : wearingDress || (style === "feminine" && rows.outer && !hideOuterwear)
          ? undefined
          : "A plain white tee on the model",
      dim: !!rows.top && wearingDress,
    },
    {
      row: "outer",
      label: "Outerwear",
      item: rows.outer,
      optional: true,
      note: rows.outer && hideOuterwear ? "Hidden on the model" : undefined,
      dim: !!rows.outer && hideOuterwear,
    },
    { row: "lower", label: wearingDress ? "Dress" : "Bottom", item: rows.lower, optional: false },
    { row: "shoes", label: "Shoes", item: rows.shoes, optional: false },
    ...rows.acc.map((a, n) => ({ row: `acc-${a.key}` as RowId, label: `Accessory ${n + 1}`, item: a.item, optional: true, accKey: a.key })),
  ];
  const canAddAccessory = rows.acc.length < MAX_ACCESSORIES && accessoryCycle(-1).length > 1;

  const hairName = HAIR_COLORS.find((h) => h.id === hair)?.name;

  return (
    // Phones: arch, then the pieces, then the controls. lg: pieces | arch | controls.
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)_minmax(0,260px)]">
      {/* The pieces */}
      <section aria-labelledby="look-title" className="order-2 min-w-0 lg:order-1">
        <Kicker>
          Fitting room · {look.occasion} · <span aria-hidden="true">{weather.icon} </span>
          {weather.tempF}°F
        </Kicker>
        <PageTitle id="look-title" className="mt-2 mb-[22px]">
          The <em>{look.occasion}</em> look
        </PageTitle>

        <ol className="border-t border-ink">
          {shown.map(({ row, label, item, note, dim, accKey }, n) => {
            const cycle = cycleOf(row);
            const canSwap = cycle.some((p) => p?.id !== item?.id);
            return (
              <li key={row} className="flex items-center gap-3 border-b border-rule py-3 sm:gap-3.5">
                <span aria-hidden="true" className="hidden w-7 shrink-0 font-serif text-[22px] text-raspberry sm:block">
                  {String(n + 1).padStart(2, "0")}
                </span>
                <div
                  className={cx(
                    "h-[54px] w-[54px] shrink-0 overflow-hidden rounded-full p-1.5",
                    item ? "bg-white" : "border-[1.5px] border-dashed border-rule",
                    dim && "opacity-40",
                  )}
                >
                  {item && <GarmentImage item={item} />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold tracking-[0.12em] whitespace-nowrap text-muted uppercase">{label}</p>
                  <p className={cx("mt-0.5 font-medium sm:text-base", (dim || !item) && "text-muted")}>
                    {item?.name ?? "None"}
                  </p>
                  {note && <p className="text-[12.5px] text-muted">{note}</p>}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  {canSwap &&
                    ([-1, 1] as const).map((dir) => (
                      <button
                        key={dir}
                        type="button"
                        onClick={() => setRow(row, step(cycle, item, dir), label)}
                        aria-label={`${dir < 0 ? "Previous" : "Next"} ${label.toLowerCase()}`}
                        className="grid h-11 w-11 place-items-center rounded-full border-[1.5px] border-ink text-xl leading-none font-bold transition-colors hover:bg-ink hover:text-paper"
                      >
                        <span aria-hidden="true">{dir < 0 ? "‹" : "›"}</span>
                      </button>
                    ))}
                  {accKey !== undefined && (
                    <button
                      type="button"
                      onClick={() => removeAccessory(accKey, label)}
                      aria-label={`Remove ${label.toLowerCase()}`}
                      className="grid h-11 w-8 place-items-center rounded-full text-lg leading-none text-muted transition-colors hover:text-raspberry"
                    >
                      <span aria-hidden="true">×</span>
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        {canAddAccessory && (
          <Button variant="secondary" className="mt-3" onClick={addAccessory}>
            + Add accessory
          </Button>
        )}
        <p className="sr-only" aria-live="polite">
          {announcement}
        </p>

        <Note className="mt-4">
          Swapping a piece re-checks the outfit rules: one top and bottom or a dress, one pair of shoes, up to three
          accessories.
        </Note>
      </section>

      {/* The model */}
      <figure className="order-1 m-0 flex min-w-0 flex-col items-center gap-2.5 lg:order-2">
        <Arch className="aspect-[38/64] w-full max-w-[380px]">
          <Model
            style={style}
            skinTone={skin}
            hairColor={hair}
            hairstyles={hairstyles}
            outfit={toModelOutfit(onModel)}
            className="block h-auto w-[96%]"
          />
        </Arch>
        <figcaption className="text-[13px] text-muted">A drawing, not a photo of you</figcaption>
      </figure>

      {/* Model controls and actions */}
      <aside aria-label="Model and actions" className="order-3 flex min-w-0 flex-col gap-[26px] lg:pt-1.5">
        <div>
          <p className={controlLabel} id="model-style-label">
            Model
          </p>
          <div
            role="group"
            aria-labelledby="model-style-label"
            className="flex overflow-hidden rounded-full border-[1.5px] border-ink"
          >
            {styles.map((s) => (
              <button
                key={s.value}
                type="button"
                aria-pressed={style === s.value}
                onClick={() => pickStyle(s.value)}
                className={cx(
                  "min-h-11 flex-1 font-bold transition-colors",
                  style === s.value ? "bg-ink text-paper" : "hover:bg-ink/5",
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
          {rows.outer && (
            <Pill size="sm" className="mt-3" selected={hideOuterwear} onClick={() => setHideOuterwear(!hideOuterwear)}>
              Hide outerwear
            </Pill>
          )}
        </div>

        <div>
          <p className={controlLabel} aria-hidden="true">
            Skin tone
          </p>
          <div role="radiogroup" aria-label="Skin tone" className="flex flex-wrap gap-2.5">
            {SKIN_TONES.map((tone, n) => (
              <button
                key={tone}
                type="button"
                role="radio"
                aria-checked={skin === tone}
                aria-label={`Skin tone ${n + 1} of ${SKIN_TONES.length}`}
                onClick={() => store.setSkinTone(tone)}
                className={cx(swatch, skin === tone ? swatchSelected : swatchFocus)}
                style={{ background: tone }}
              />
            ))}
          </div>
        </div>

        <div>
          <p className={controlLabel} aria-hidden="true">
            Hair · {hairName}
          </p>
          <div role="radiogroup" aria-label="Hair colour" className="flex flex-wrap gap-2.5">
            {HAIR_COLORS.map((h) => (
              <button
                key={h.id}
                type="button"
                role="radio"
                aria-checked={hair === h.id}
                aria-label={`${h.name} hair`}
                onClick={() => store.setHairColor(h.id)}
                className={cx(swatch, hair === h.id ? swatchSelected : swatchFocus)}
                // Brown's swatch shows its root-to-ends balayage; the others are plain.
                style={{
                  background:
                    "ends" in h ? `linear-gradient(160deg, ${h.hair} 45%, ${h.ends})` : h.hair,
                }}
              />
            ))}
          </div>
        </div>

        <div>
          <p className={controlLabel} aria-hidden="true">
            Hairstyle
          </p>
          {/* Only the chosen body's styles; each body keeps its own choice. */}
          <div role="group" aria-label={`Hairstyle for the ${style} model`} className="flex flex-wrap gap-2">
            {HAIRSTYLES[style].map((h) => (
              <Pill
                key={h.id}
                size="sm"
                selected={hairstyleFor(style, hairstyles) === h.id}
                onClick={() => store.setHairstyle(style, h.id)}
                aria-label={`${h.name} hairstyle`}
              >
                {h.name}
              </Pill>
            ))}
          </div>
        </div>

        {/* A look handed over by URL can arrive without a why: no empty quote then. */}
        {look.why && (
          <p className="border-t border-ink pt-4 font-serif text-[19px] leading-[1.4] italic">
            <span className="sr-only">Why it works: </span>“{look.why}”
          </p>
        )}

        <div className="flex flex-col gap-2.5">
          <Button variant="save" onClick={toggleSave} aria-pressed={savedId !== null}>
            {savedId ? "Saved ✓" : "Save look"}
          </Button>
          <Button variant="secondary" href={`/stylist?${lookToQuery({ ...look, items: worn }, style, { skin, hair, hairstyles })}`}>
            Ask the stylist
          </Button>
        </div>
      </aside>
    </div>
  );
}

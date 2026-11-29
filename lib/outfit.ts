// Helpers shared by the Stylist and Fitting Room: slots, closet pools and passing a look in the URL.
import { HAIR_COLORS, SKIN_TONES, type HairColor, type SkinTone } from "@/components/Model";
import { bodyOfHairstyle, currentHairstyleId, type Hairstyle, type Hairstyles } from "@/components/hairstyles";
import { lookSlots, type ClothingItem, type LookSlot, type ModelStyle, type OutfitItem, type OutfitSuggestion } from "./types";

/** The slot an item fills. Dresses fill Top (a dress replaces top + bottom). */
export function slotFor(item: ClothingItem): LookSlot {
  switch (item.category) {
    case "Tops":
    case "Dresses":
      return "Top";
    case "Bottoms":
      return "Bottom";
    case "Outerwear":
      return "Outerwear";
    case "Shoes":
      return "Shoes";
    case "Bags":
      return "Bag";
    case "Accessories":
      return item.kind === "belt" ? "Belt" : "Accessory";
  }
}

/** Closet items that can be swapped into a slot (‹ › in the Fitting Room). */
export const closetFor = (slot: LookSlot, closet: ClothingItem[]) => closet.filter((i) => slotFor(i) === slot);

/** Belts, bags and other accessories: a look can wear up to three of them. */
export const ACCESSORY_SLOTS: readonly LookSlot[] = ["Belt", "Bag", "Accessory"];
export const MAX_ACCESSORIES = 3;
export const isAccessory = (item: ClothingItem) => ACCESSORY_SLOTS.includes(slotFor(item));

/** Items in display order: Top, Bottom, Outerwear, Shoes, Belt, Bag, Accessory. */
export const sortBySlot = (items: OutfitItem[]) =>
  [...items].sort((a, b) => lookSlots.indexOf(a.slot) - lookSlots.indexOf(b.slot));

/** The pieces worn, in order: the shape components/Model.tsx takes. */
export function toModelOutfit(items: OutfitItem[]): ClothingItem[] {
  return items.map(({ item }) => item);
}

export const isDress = (item: ClothingItem | undefined) => item?.category === "Dresses";

// A look in the URL: /fitting-room?items=i9,i10,i1&occasion=Work&model=feminine
// (and back: /stylist?items=…). Item ids rather than a look id, so a shuffled or swapped look
// carries over exactly. Ids are looked up in the user's closet from lib/store.tsx.
export function lookToQuery(
  look: Pick<OutfitSuggestion, "items" | "occasion">,
  model?: ModelStyle | null,
  appearance?: Appearance,
) {
  const params = new URLSearchParams({ items: look.items.map((i) => i.item.id).join(","), occasion: look.occasion });
  if (model) params.set("model", model);
  return withAppearance(params, appearance);
}

// Skin tone, hair colour and each body's hairstyle travel with every hand-off:
// ?skin=c98e6b&hair=brown&hairstyle=ponytail,sidepart (style ids are unique across bodies).
export type Appearance = { skin?: SkinTone; hair?: HairColor; hairstyles?: Partial<Hairstyles> };

export function withAppearance(params: URLSearchParams, appearance?: Appearance) {
  if (appearance?.skin) params.set("skin", appearance.skin.slice(1));
  if (appearance?.hair) params.set("hair", appearance.hair);
  const styles = Object.values(appearance?.hairstyles ?? {}).filter(Boolean);
  if (styles.length) params.set("hairstyle", styles.join(","));
  return params.toString();
}

/** Valid skin tone / hair colour / hairstyles from the URL; anything unknown is left out. */
export function appearanceFromQuery(skin?: string, hair?: string, hairstyle?: string): Appearance {
  const tone = SKIN_TONES.find((t) => t === `#${skin}`);
  const color = HAIR_COLORS.find((h) => h.id === hair)?.id;
  let hairstyles: Partial<Hairstyles> | undefined;
  for (const id of hairstyle?.split(",") ?? []) {
    // An old link's retired style (e.g. blowout) is read as its replacement (curtain).
    const current = currentHairstyleId(id.trim()) as string;
    const body = bodyOfHairstyle(current);
    if (body) hairstyles = { ...hairstyles, [body]: current as Hairstyle };
  }
  return { skin: tone, hair: color, hairstyles };
}

export function lookFromQuery(
  items: string,
  closet: ClothingItem[],
  occasion = "Styled for you",
): OutfitSuggestion | undefined {
  const picked: OutfitItem[] = [];
  for (const id of items.split(",")) {
    const item = closet.find((i) => i.id === id.trim());
    if (!item || picked.some((p) => p.item.id === item.id)) continue;
    // One per slot, except accessories (belts, bags and the rest): up to three of those.
    const taken = isAccessory(item)
      ? picked.filter((p) => isAccessory(p.item)).length >= MAX_ACCESSORIES
      : picked.some((p) => p.slot === slotFor(item));
    if (!taken) picked.push({ slot: slotFor(item), item });
  }
  if (picked.length === 0) return undefined;
  return { id: "from-url", occasion, items: sortBySlot(picked), why: "" };
}

// Types shaped like what a real API would return.
import type { ColorName } from "./colors";
import type { Landmark } from "@/components/landmarks";

export type Category =
  | "Tops"
  | "Bottoms"
  | "Dresses"
  | "Outerwear"
  | "Shoes"
  | "Bags"
  | "Accessories";

// Slots the /predict API returns for an item.
export type Slot = "Top" | "Bottom" | "Shoes" | "Accessory";

// Slots a look can fill: the API slots plus the ones the Stylist and Fitting Room show.
export type LookSlot = Slot | "Outerwear" | "Belt" | "Bag";
export const lookSlots: LookSlot[] = ["Top", "Bottom", "Outerwear", "Shoes", "Belt", "Bag", "Accessory"];

// The two drawn model bodies (components/Model.tsx).
export type ModelStyle = "feminine" | "masculine";

// The drawing used for an item when there's no photo (see components/GarmentArt.tsx).
export type GarmentKind =
  | "blazer"
  | "jacket"
  | "leather" // leather jacket
  | "bomber" // bomber: rib collar, centre zip, rib cuffs and waistband
  | "peacoat" // hip-length double-breasted wool coat
  | "tee"
  | "shell"
  | "shirt" // button-up, long sleeves
  | "shortshirt" // button-up, short sleeves
  | "skirt"
  | "dress" // slip dress: spaghetti straps, bias cut
  | "shiftdress" // sleeveless shift dress with a waist seam
  | "trousers"
  | "wideleg" // wide-leg trousers
  | "jeans"
  | "drawstring" // soft wide-leg trousers with a drawstring waist
  | "belt"
  | "sash" // wide fabric belt, tied
  | "sneakers"
  | "platforms" // platform sneakers
  | "tallboots" // over-the-knee boots
  | "boots"
  | "pumps"
  | "loafers"
  | "oxfords" // lace-ups
  | "bag" // shoulder bag on a short strap, tucked under the arm
  | "crossbody" // bucket bag on a long strap, worn across the body
  | "tophandle" // top-handle bag
  | "sunglasses" // oversized rounded-square frames
  | "heartsunglasses" // heart-shaped frames
  | "dbblazer" // double-breasted blazer (v6)
  | "denim" // cropped denim jacket
  | "overcoat" // knee-length single-breasted coat
  | "suitpants" // pressed wide-leg suit trousers (v6)
  | "glasses" // tortoiseshell glasses (v6)
  | "tortoiseshades"; // tortoiseshell sunglasses, brown lenses

/** Where a bottom's waistband sits: at the natural waist, or lower, at the top of the hips. */
export type Rise = "high" | "mid";
const HIGH_BY_DEFAULT: GarmentKind[] = ["wideleg", "suitpants", "drawstring"];
/** A bottom's rise: as tagged, else high for wide-leg cuts and mid for everything else. */
export const riseOf = (item: Pick<ClothingItem, "kind" | "rise">): Rise =>
  item.rise ?? (HIGH_BY_DEFAULT.includes(item.kind) ? "high" : "mid");

/** How a top meets the bottom: tucked into the waistband, hanging a little past it, or ending
 *  above it (a strip of skin shows). */
export type Tuck = "tucked" | "untucked" | "cropped";
export const tuckOf = (item: Pick<ClothingItem, "tuck">): Tuck => item.tuck ?? "tucked";
/** An untucked top's hem: straight, or a curved shirt tail. */
export type Hem = "straight" | "curved";

export type Pattern = "solid" | "plaid" | "stripe";

export interface ClothingItem {
  id: string;
  name: string;
  category: Category;
  kind: GarmentKind;
  color: ColorName; // see lib/colors.ts
  pattern: Pattern;
  description?: string;
  rise?: Rise; // bottoms only (see riseOf)
  tuck?: Tuck; // tops only (see tuckOf)
  hem?: Hem; // drawing detail: an untucked top's hem (default: its template's)
  length?: Landmark; // drawing detail: where the hem ends (default: its template's)
  photoUrl?: string; // the picture: the user's own photo, or a catalog photo for model picks (Supabase item-images)
  addedAt: string; // ISO date
}

// POST /predict (contract: api/CONTRACT.md on the backend-api branch)
export interface PredictRequest {
  name: string;
  description?: string;
}

export interface PredictResponse {
  category: string; // raw model label (11 values)
  app_category: Category; // use this one in the UI
  slots: Slot[];
  confidence: number; // 0–1
  top_3: { category: string; probability: number }[];
}

export interface OutfitItem {
  slot: LookSlot;
  item: ClothingItem;
}

// What the AI stylist returns: structured data, not plain text.
export interface OutfitSuggestion {
  id: string;
  occasion: string;
  items: OutfitItem[];
  why: string;
  closetGap?: string; // something the closet is missing for this occasion
  model?: ModelStyle; // body the look was styled on; the user can switch it in the Fitting Room
}

export interface SavedOutfit extends OutfitSuggestion {
  savedAt: string; // ISO date
  rating: number; // 1-5
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestion?: OutfitSuggestion; // assistant messages can carry a look
}

// Turns what the recommendation model returns (a catalog item name + dataset category) into the
// app's ClothingItem: a garment drawing (kind, colour, pattern) guessed from the name.
// The catalog photo (Supabase item-images bucket) is the picture; the drawing is only the fallback.
import type { ColorName } from "./colors";
import type { Category, ClothingItem, GarmentKind, Pattern } from "./types";


const has = (s: string, words: string[]) => words.some((w) => s.includes(w));

function kindFor(category: Category, n: string): GarmentKind {
  switch (category) {
    case "Tops":
      if (has(n, ["tank", "cami", "shell", "sleeveless", "camisole"])) return "shell";
      if (has(n, ["shirt", "blouse", "button", "oxford"]) && !has(n, ["t-shirt", "tee"])) return has(n, ["short-sleeve", "short sleeve", "short-sleeved"]) ? "shortshirt" : "shirt";
      return "tee";
    case "Bottoms":
      return has(n, ["skirt"]) ? "skirt" : has(n, ["jean", "denim"]) ? "jeans" : has(n, ["drawstring", "jogger"]) ? "drawstring" : has(n, ["wide"]) ? "wideleg" : "trousers";
    case "Outerwear":
      return has(n, ["bomber", "flight jacket"]) ? "bomber" : has(n, ["leather", "biker", "moto"]) ? "leather" : has(n, ["denim", "jean jacket"]) ? "denim" : has(n, ["peacoat", "pea coat"]) ? "peacoat" : has(n, ["overcoat", "coat", "trench"]) ? "overcoat" : has(n, ["double-breasted", "double breasted"]) ? "dbblazer" : has(n, ["blazer", "suit"]) ? "blazer" : "jacket";
    case "Shoes":
      return has(n, ["over-the-knee", "thigh-high", "thigh high"]) ? "tallboots" : has(n, ["boot"]) ? "boots" : has(n, ["loafer", "moccasin"]) ? "loafers" : has(n, ["oxford", "brogue", "derby", "lace-up"]) ? "oxfords" : has(n, ["pump", "heel", "stiletto", "sandal", "wedge", "slingback"]) ? "pumps" : has(n, ["platform"]) ? "platforms" : "sneakers";
    case "Bags":
      return has(n, ["tote", "top handle", "satchel", "handle"]) ? "tophandle" : has(n, ["crossbody", "cross-body", "bucket", "messenger"]) ? "crossbody" : "bag";
    case "Dresses":
      return has(n, ["slip", "cami", "satin", "spaghetti"]) ? "dress" : "shiftdress";
    case "Accessories":
      if (has(n, ["sash", "tie belt", "obi"])) return "sash";
      if (has(n, ["belt"])) return "belt";
      if (has(n, ["sunglass", "shades"])) return has(n, ["heart"]) ? "heartsunglasses" : has(n, ["tortoise"]) ? "tortoiseshades" : "sunglasses";
      return "glasses";
  }
}

// Word -> drawn colour. First match wins, so put the specific words first.
const COLOR_WORDS: [string[], ColorName][] = [
  [["navy"], "navy"], [["black"], "black"], [["white", "ivory"], "white"], [["cream", "beige", "off-white"], "cream"],
  [["raspberry", "fuchsia", "magenta", "burgundy", "wine"], "raspberry"], [["red", "scarlet"], "red"],
  [["dusty pink", "dusty rose"], "rose"], [["pink", "blush", "rose"], "pink"], [["lavender", "lilac", "purple", "violet"], "lavender"],
  [["denim", "light wash", "indigo"], "denim"], [["light blue", "sky blue", "powder blue"], "lightblue"], [["blue", "cobalt", "teal", "turquoise"], "blue"],
  [["green", "olive", "khaki", "sage", "mint"], "green"], [["brown", "chocolate", "espresso", "cognac"], "brown"],
  [["camel"], "camel"], [["burgundy", "maroon", "wine", "oxblood"], "burgundy"], [["tan", "nude", "sand"], "tan"], [["yellow", "mustard", "gold", "orange"], "mustard"],
  [["charcoal"], "charcoal"], [["grey", "gray", "silver"], "grey"], [["stone", "taupe", "oatmeal"], "stone"],
];

// The colour named in a lowercase item name, or null if it names none.
export function colorIn(n: string): ColorName | null {
  const words = n.split(/[^a-z-]+/);
  for (const [keys, color] of COLOR_WORDS) {
    if (keys.some((k) => (k.includes(" ") ? n.includes(k) : words.includes(k)))) return color;
  }
  return null;
}

const colorFor = (n: string): ColorName => colorIn(n) ?? "stone";

export const patternFor = (n: string): Pattern => (has(n, ["plaid", "check", "tartan", "gingham"]) ? "plaid" : has(n, ["stripe", "striped"]) ? "stripe" : "solid");

const titleCase = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** `hit.name` is the catalog's short product name, e.g. "vetements black leather ankle boots". */
export function toClothingItem(hit: { item_id: string; name: string; image_url?: string }, category: Category): ClothingItem {
  const n = hit.name.toLowerCase();
  return {
    id: `rec-${hit.item_id}`,
    name: titleCase(hit.name),
    photoUrl: hit.image_url,
    category,
    kind: kindFor(category, n),
    color: colorFor(n),
    pattern: patternFor(n),
    // Only a name that says so is high-waisted; otherwise riseOf decides from the cut.
    ...(category === "Bottoms" && has(n, ["high-waisted", "high waisted", "high-rise", "high rise", "high waist"]) && { rise: "high" as const }),
    addedAt: new Date().toISOString().slice(0, 10),
  };
}

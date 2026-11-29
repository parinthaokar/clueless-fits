import type { Category, GarmentKind } from "./types";

// Tag colors a garment can have, and the fill used to draw it.
export const garmentColors = {
  white: "#ffffff",
  cream: "#fffaf0",
  black: "#2b2724",
  grey: "#b9b4ab",
  slate: "#9a9da2", // the v6 grey suit
  charcoal: "#58585b", // the charcoal peacoat
  tortoise: "#bdb79c", // tortoiseshell frames (drawn with their mottled pattern)
  mustard: "#f6c544",
  pink: "#f6a5c0",
  rose: "#d4a5a8", // dusty rose (the slip dress)
  mauve: "#8e8290", // the mauve-grey pleated skirt
  raspberry: "#c2185b",
  red: "#c84641",
  lavender: "#c9b3f0",
  denim: "#a3b6cc", // light wash
  blue: "#6f9fdc",
  lightblue: "#c9d9ea", // pale oxford blue
  navy: "#2f3e63",
  green: "#7fb069",
  brown: "#8a5a3c",
  burgundy: "#6b2f35",
  tan: "#d8b98c",
  camel: "#d09a62",
  stone: "#d9ccb6",
} as const;

export type ColorName = keyof typeof garmentColors;

// Belt buckle: silver on near-black belts, gold on everything else (design/model_v5/notes.md).
export function buckleColor(fill: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.25 ? "#c9cdd2" : "#c9a35c";
}
export const colorNames = Object.keys(garmentColors) as ColorName[];

// Drawing to use when the category changes and we don't have a better guess.
export const defaultKind: Record<Category, GarmentKind> = {
  Tops: "tee",
  Bottoms: "trousers",
  Dresses: "shiftdress", // a plain sleeveless dress until the name says otherwise
  Outerwear: "blazer",
  Shoes: "sneakers",
  Bags: "bag",
  Accessories: "sunglasses",
};

// All mock data lives here. Swap these exports for real API calls later.
import { DEMO_PHOTOS } from "./demoPhotos";
import type {
  Category,
  ChatMessage,
  ClothingItem,
  ModelStyle,
  OutfitItem,
  OutfitSuggestion,
  SavedOutfit,
} from "./types";

// The mock "today", so "added this week" stays stable between server and client renders.
export const MOCK_TODAY = "2026-11-09";

// Placeholder user and today's weather, shown in the navbar.
// TODO: replace currentUser with the logged-in user once auth exists.
export const currentUser = { name: "Guest", initial: "G" };
export const weather = { tempF: 58, city: "Charlotte", icon: "☀", summary: "sunny" };

export const categories: Category[] = [
  "Tops",
  "Bottoms",
  "Dresses",
  "Outerwear",
  "Shoes",
  "Bags",
  "Accessories",
];

export const occasions = ["Class", "Work", "Dinner", "Interview", "Party", "Weekend"];

// The demo closet: the pieces drawn in design/screens (wardrobe, stylist, fitting room)
// plus the v5 model pieces from design/model_v5.
const piece = (
  id: string,
  name: string,
  category: Category,
  kind: ClothingItem["kind"],
  color: ClothingItem["color"],
  addedAt: string,
  pattern: ClothingItem["pattern"] = "solid",
): ClothingItem => ({
  id,
  name,
  category,
  kind,
  color,
  pattern,
  addedAt,
  photoUrl: DEMO_PHOTOS[id],
  ...(category === "Bottoms" && { rise: HIGH_RISE.has(id) ? "high" : "mid" }),
  ...(category === "Tops" && { tuck: TUCK[id] ?? "tucked" }),
  ...(HEM[id] && { hem: HEM[id] }),
});

// Each bottom's rise, from its photo and name: the wide-leg trousers sit at the natural waist;
// the jeans, chinos, slim trousers and the pleated skirt sit lower, at the top of the hips.
const HIGH_RISE = new Set(["i16", "i22", "i26", "i42"]);
// How each top is worn, from its photo: the cropped baby tee ends above the waistband; the silk
// shell, the oxford and the short-sleeve shirts hang loose; the crew tee and the dress shirts are
// tucked in. Untucked shirts have a curved shirt tail unless the photo shows a straight hem.
const TUCK: Record<string, ClothingItem["tuck"]> = { i3: "cropped", i9: "untucked", i14: "untucked", i29: "untucked", i30: "untucked" };
const HEM: Record<string, ClothingItem["hem"]> = { i30: "straight" };

export const wardrobeItems: ClothingItem[] = [
  piece("i1", "Navy Plaid Blazer", "Outerwear", "dbblazer", "navy", "2026-11-08", "plaid"),
  piece("i2", "Mauve-Grey Pleated Skirt", "Bottoms", "skirt", "mauve", "2026-11-07"),
  piece("i3", "White Baby Tee", "Tops", "tee", "white", "2026-11-05"),
  piece("i4", "Rose Slip Dress", "Dresses", "dress", "rose", "2026-10-28"),
  piece("i5", "Light-Wash Jeans", "Bottoms", "jeans", "denim", "2026-10-21"),
  piece("i6", "Black Platform Sneakers", "Shoes", "platforms", "black", "2026-10-18"),
  piece("i7", "Black Over-the-Knee Boots", "Shoes", "tallboots", "black", "2026-10-12"),
  piece("i8", "Slate Bucket Bag", "Bags", "crossbody", "slate", "2026-10-09"),
  piece("i9", "White Silk Shell", "Tops", "shell", "white", "2026-10-02"),
  // Its photo is a wine-brown plaid with lilac and cream lines, so it is drawn in that tartan.
  piece("i10", "Burgundy Plaid Trousers", "Bottoms", "trousers", "burgundy", "2026-09-30", "plaid"),
  piece("i11", "Raspberry Pumps", "Shoes", "pumps", "raspberry", "2026-09-24"),
  piece("i12", "Light-Wash Denim Jacket", "Outerwear", "denim", "denim", "2026-09-15"),
  piece("i13", "Tinted Sunglasses", "Accessories", "sunglasses", "black", "2026-09-10"),
  // v5 pieces (design/model_v5/notes.md)
  piece("i14", "White Short-Sleeve Shirt", "Tops", "shortshirt", "white", "2026-09-06"),
  piece("i15", "Brown Leather Belt", "Accessories", "belt", "brown", "2026-09-06"),
  piece("i16", "Black Wide-Leg Trousers", "Bottoms", "wideleg", "black", "2026-09-03"),
  piece("i17", "Black Pointed Pumps", "Shoes", "pumps", "black", "2026-08-30"),
  piece("i18", "Tan Top-Handle Bag", "Bags", "tophandle", "camel", "2026-08-27"),
  piece("i19", "Black Leather Jacket", "Outerwear", "leather", "black", "2026-08-22"),
  piece("i20", "White Crew Tee", "Tops", "tee", "white", "2026-08-18"),
  piece("i21", "Black Sash Belt", "Accessories", "sash", "black", "2026-08-18"),
  piece("i22", "Stone Wide-Leg Trousers", "Bottoms", "wideleg", "stone", "2026-08-14"),
  piece("i23", "Black Loafers", "Shoes", "loafers", "black", "2026-08-10"),
  piece("i24", "Black Sunglasses", "Accessories", "heartsunglasses", "black", "2026-08-06"),
  // v6 pieces (design/model_v6/notes.md)
  piece("i25", "Charcoal Double-Breasted Peacoat", "Outerwear", "peacoat", "charcoal", "2026-08-02"),
  piece("i26", "Grey Drawstring Wide-Leg Trousers", "Bottoms", "drawstring", "slate", "2026-08-02"),
  piece("i27", "Tortoiseshell Sunglasses", "Accessories", "tortoiseshades", "tortoise", "2026-07-29"),
  // Menswear from the catalog, so the closet isn't women's clothes only
  piece("i28", "Navy Slim-Fit Dress Shirt", "Tops", "shirt", "navy", "2026-11-20"),
  piece("i29", "Light Blue Oxford Shirt", "Tops", "shirt", "lightblue", "2026-11-19"),
  piece("i30", "White Short-Sleeve Button-Up", "Tops", "shortshirt", "white", "2026-11-18"),
  piece("i31", "White Oxford Shirt", "Tops", "shirt", "white", "2026-11-17"),
  piece("i32", "Stone Chinos", "Bottoms", "trousers", "stone", "2026-11-16"),
  piece("i33", "Light-Wash Slim Jeans", "Bottoms", "jeans", "denim", "2026-11-15"),
  piece("i34", "Black Straight Jeans", "Bottoms", "jeans", "black", "2026-11-14"),
  piece("i35", "Grey Overcoat", "Outerwear", "overcoat", "slate", "2026-11-13"),
  piece("i36", "Black Overcoat", "Outerwear", "overcoat", "black", "2026-11-12"),
  piece("i37", "Red Bomber Jacket", "Outerwear", "bomber", "red", "2026-11-11"),
  piece("i38", "Black Oxford Shoes", "Shoes", "oxfords", "black", "2026-11-10"),
  // The navy plaid blazer's matching trousers (no photo: the navy tartan drawing is its picture).
  piece("i40", "Navy Plaid Trousers", "Bottoms", "trousers", "navy", "2026-11-14", "plaid"),
  // The v6 grey suit (design/model_v6) and its tortoiseshell glasses: drawings, no photos.
  piece("i41", "Grey Double-Breasted Blazer", "Outerwear", "dbblazer", "slate", "2026-08-02"),
  piece("i42", "Grey Wide-Leg Suit Trousers", "Bottoms", "suitpants", "slate", "2026-08-02"),
  piece("i43", "Tortoiseshell Glasses", "Accessories", "glasses", "tortoise", "2026-07-29"),
  piece("i39", "Black Leather Sneakers", "Shoes", "sneakers", "black", "2026-11-09"),
];

export const byId = (id: string) => wardrobeItems.find((i) => i.id === id);
const get = (id: string) => byId(id)!;

// Looks -------------------------------------------------------------------------------------

// design/screens/5_fitting_room
export const classLook: OutfitSuggestion = {
  id: "o1",
  occasion: "Class",
  items: [
    { slot: "Top", item: get("i3") },
    { slot: "Bottom", item: get("i2") },
    { slot: "Outerwear", item: get("i1") },
    { slot: "Shoes", item: get("i7") },
    { slot: "Accessory", item: get("i13") },
  ],
  why: "a baby tee and the mauve-grey pleated skirt under the navy plaid blazer keep it easy for a long day; over-the-knee boots and tinted shades make it a look.",
};

export const alternateLook: OutfitSuggestion = {
  id: "o5",
  occasion: "Class",
  items: [
    { slot: "Top", item: get("i9") },
    { slot: "Bottom", item: get("i5") },
    { slot: "Shoes", item: get("i6") },
    { slot: "Bag", item: get("i8") },
  ],
  why: "softer and more relaxed: a silk shell with light-wash denim, black platform sneakers, and a slate bucket bag worn across the body.",
};

// design/screens/4_stylist
export const workLook: OutfitSuggestion = {
  id: "o6",
  occasion: "Work",
  items: [
    { slot: "Top", item: get("i9") },
    { slot: "Bottom", item: get("i16") },
    { slot: "Outerwear", item: get("i1") },
    { slot: "Shoes", item: get("i11") },
    { slot: "Bag", item: get("i8") },
  ],
  why: "the navy plaid blazer over black wide-leg trousers reads polished, the white silk shell keeps it crisp, raspberry pumps add color, and a slate bucket bag keeps it easy.",
  closetGap: "you have no rain jacket. If it rains this week, consider adding one.",
};

// design/model_v6: the feminine model's default Work look (no bag)
const tailoredLook: OutfitSuggestion = {
  id: "o7",
  occasion: "Work",
  items: [
    { slot: "Bottom", item: get("i42") },
    { slot: "Outerwear", item: get("i41") },
    { slot: "Shoes", item: get("i17") },
    { slot: "Accessory", item: get("i43") },
  ],
  why: "a grey double-breasted suit is sharp on its own: a deep V under the blazer keeps it modern, pointed black pumps lengthen the wide legs, and tortoiseshell glasses add warmth.",
  closetGap: "you have no rain jacket. If it rains this week, consider adding one.",
};

// design/screens/6_fitting_room_masc
const weekendLook: OutfitSuggestion = {
  id: "o8",
  occasion: "Weekend",
  model: "masculine",
  items: [
    { slot: "Top", item: get("i20") },
    { slot: "Bottom", item: get("i5") },
    { slot: "Outerwear", item: get("i12") },
    { slot: "Shoes", item: get("i6") },
    { slot: "Accessory", item: get("i13") },
  ],
  why: "a crew tee, light-wash jeans and a denim jacket are an easy uniform; black platform sneakers and tinted shades keep it fun.",
};

// design/model_v5 masculine reference (v6: the black sunglasses are no longer part of it)
const leatherLook: OutfitSuggestion = {
  id: "o9",
  occasion: "Dinner",
  model: "masculine",
  items: [
    { slot: "Top", item: get("i20") },
    { slot: "Bottom", item: get("i22") },
    { slot: "Outerwear", item: get("i19") },
    { slot: "Shoes", item: get("i23") },
    { slot: "Belt", item: get("i21") },
  ],
  why: "a black leather jacket over a white tee is a classic; stone wide-leg trousers and loafers dress it up for dinner.",
};

const partyLook: OutfitSuggestion = {
  id: "o10",
  occasion: "Party",
  items: [
    { slot: "Top", item: get("i4") },
    { slot: "Outerwear", item: get("i19") },
    { slot: "Shoes", item: get("i7") },
    { slot: "Accessory", item: get("i24") },
  ],
  why: "the rose slip dress is the star; the leather jacket and over-the-knee boots give it an edge.",
};

// What the Fitting Room's model wears when the URL names no look (no ?outfit, ?items or ?saved):
// the v6 default for each body (design/model_v6/notes.md). The plaid Class look stays a Class
// suggestion and a saved look.
export const defaultLooks: Record<ModelStyle, OutfitSuggestion> = {
  feminine: tailoredLook,
  masculine: leatherLook,
};

export const savedOutfits: SavedOutfit[] = [
  { ...classLook, savedAt: "2026-10-20", rating: 5 },
  {
    id: "o2",
    occasion: "Dinner",
    items: [
      { slot: "Top", item: get("i9") },
      { slot: "Bottom", item: get("i2") },
      { slot: "Shoes", item: get("i11") },
      { slot: "Bag", item: get("i8") },
    ],
    why: "a white silk shell over the mauve-grey pleated skirt, with raspberry pumps and the slate bucket bag.",
    savedAt: "2026-10-14",
    rating: 4,
  },
  {
    id: "o3",
    occasion: "Interview",
    items: [
      { slot: "Top", item: get("i9") },
      { slot: "Bottom", item: get("i40") },
      { slot: "Outerwear", item: get("i1") },
      { slot: "Shoes", item: get("i11") },
      { slot: "Bag", item: get("i8") },
    ],
    why: "the navy plaid blazer and trousers worn together as a suit, a white silk shell to keep it crisp, and raspberry pumps for confidence.",
    savedAt: "2026-10-02",
    rating: 3,
  },
  {
    id: "o4",
    occasion: "Weekend",
    items: [
      { slot: "Top", item: get("i3") },
      { slot: "Bottom", item: get("i5") },
      { slot: "Shoes", item: get("i6") },
      { slot: "Accessory", item: get("i13") },
    ],
    why: "a white tee and light-wash jeans, worn the way they should be.",
    savedAt: "2026-09-27",
    rating: 4,
  },
];

const saved = (id: string) => savedOutfits.find((o) => o.id === id)!;

// The masculine model's own looks, from the menswear in the closet.
const masc = (id: string, occasion: string, items: [OutfitItem["slot"], string][], why: string): OutfitSuggestion => ({
  id,
  occasion,
  model: "masculine",
  items: items.map(([slot, itemId]) => ({ slot, item: get(itemId) })),
  why,
});

const mascLooks = {
  work: masc(
    "m1",
    "Work",
    [["Top", "i29"], ["Bottom", "i32"], ["Outerwear", "i1"], ["Shoes", "i38"], ["Belt", "i15"]],
    "a light blue oxford under the navy plaid blazer, stone chinos and black oxfords: polished without a tie.",
  ),
  class: masc(
    "m2",
    "Class",
    [["Top", "i20"], ["Bottom", "i33"], ["Outerwear", "i37"], ["Shoes", "i39"]],
    "a white tee and slim jeans under the red bomber, with black leather sneakers for a long day on campus.",
  ),
  class2: masc(
    "m3",
    "Class",
    [["Top", "i30"], ["Bottom", "i32"], ["Shoes", "i39"], ["Accessory", "i27"]],
    "a short-sleeve button-up with stone chinos keeps it easy; tortoiseshell frames add character.",
  ),
  dinner: masc(
    "m4",
    "Dinner",
    [["Top", "i28"], ["Bottom", "i34"], ["Outerwear", "i36"], ["Shoes", "i38"]],
    "a navy shirt and black jeans under the black overcoat, finished with oxfords: dark, sharp and warm enough for the walk home.",
  ),
  interview: masc(
    "m5",
    "Interview",
    [["Top", "i31"], ["Bottom", "i42"], ["Outerwear", "i41"], ["Shoes", "i38"]],
    "a white oxford shirt under the grey double-breasted suit, with black oxfords: the safest strong first impression.",
  ),
  interview2: masc(
    "m6",
    "Interview",
    [["Top", "i29"], ["Bottom", "i16"], ["Outerwear", "i35"], ["Shoes", "i23"]],
    "a light blue oxford and black trousers under the grey overcoat, with loafers: calm and put together.",
  ),
  party: masc(
    "m7",
    "Party",
    [["Top", "i20"], ["Bottom", "i34"], ["Outerwear", "i19"], ["Shoes", "i39"], ["Accessory", "i24"]],
    "all black with a white tee: the leather jacket, black jeans and sneakers, and sunglasses for the way in.",
  ),
  party2: masc(
    "m8",
    "Party",
    [["Top", "i28"], ["Bottom", "i22"], ["Outerwear", "i1"], ["Shoes", "i23"]],
    "the navy plaid blazer over a navy shirt, stone wide-leg trousers and loafers: dressed up but relaxed.",
  ),
  weekend2: masc(
    "m9",
    "Weekend",
    [["Top", "i30"], ["Bottom", "i33"], ["Shoes", "i39"], ["Accessory", "i24"]],
    "a short-sleeve button-up, slim jeans and leather sneakers: weekend easy.",
  ),
};

// What the mock stylist suggests for each occasion pill, for each body; Shuffle cycles through
// the list. Each body only gets its own looks: feminine Work starts with o7, masculine Work with o9.
export const looksByOccasion: Record<ModelStyle, Record<string, OutfitSuggestion[]>> = {
  feminine: {
    Class: [classLook, alternateLook],
    Work: [tailoredLook, workLook],
    Dinner: [saved("o2"), partyLook],
    Interview: [saved("o3"), tailoredLook],
    Party: [partyLook, saved("o2")],
    Weekend: [saved("o4"), alternateLook],
  },
  masculine: {
    Class: [mascLooks.class, mascLooks.class2],
    Work: [leatherLook, mascLooks.work],
    Dinner: [mascLooks.dinner, leatherLook],
    Interview: [mascLooks.interview, mascLooks.interview2],
    Party: [mascLooks.party, mascLooks.party2],
    Weekend: [weekendLook, mascLooks.weekend2],
  },
};

// design/screens/4_stylist: the conversation shown when the page opens.
export const mockConversation: ChatMessage[] = [
  { id: "m1", role: "user", text: "Big presentation at work today. Polished but still fun?" },
  {
    id: "m2",
    role: "assistant",
    text: `It's ${weather.tempF}°F and ${weather.summary}, so a full suit works. Here's your look →`,
    suggestion: tailoredLook,
  },
];

const allLooks = [
  classLook,
  alternateLook,
  workLook,
  tailoredLook,
  weekendLook,
  leatherLook,
  partyLook,
  ...Object.values(mascLooks),
  ...savedOutfits,
];

export function getOutfitById(id: string | undefined) {
  return allLooks.find((o) => o.id === id);
}

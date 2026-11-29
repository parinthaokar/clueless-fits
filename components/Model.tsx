import { useId } from "react";
import { buckleColor as buckle, garmentColors } from "@/lib/colors";
import type { ClothingItem, GarmentKind, ModelStyle, Pattern } from "@/lib/types";
import { DEFAULT_HAIRSTYLES, Ears, hairLayers, hairstyleFor, hairstyleInfo, type Hairstyles } from "./hairstyles";

// The Fitting Room / Stylist model: a flat SVG drawing (never a photo), 200×330 canvas.
// Paths are copied from design/model_v6/model_reference.html (v6: feminine hair, grey
// double-breasted suit, tortoiseshell glasses) and design/model_v5/model_reference.html (v5),
// falling back to design/html/model_styles.html and the fitting-room mockups.
// Layers, back to front (v5 tucks tops into bottoms, so the bottom is drawn before the top):
//   hair (back), arms + legs, shoes, bottom, top, belt, outerwear, shoulder bag, hands,
//   bag in hand, ears + head + neck, collars, face, sunglasses, hair (front)

export type { ModelStyle };

export const SKIN_TONES = ["#f3d4bf", "#e2b08c", "#c98e6b", "#9a6646", "#5e3b28"] as const;
export type SkinTone = (typeof SKIN_TONES)[number];

// Hair colour is its own setting (design/model_v6/notes.md). Only Brown, the default, has
// lighter ends (on Curtain bangs and Long waves); the others are a plain fill with lighter strand
// lines. Brows use the root colour.
export const HAIR_COLORS = [
  { id: "black", name: "Black", hair: "#141010", strand: "#3a302c" },
  { id: "darkBrown", name: "Dark brown", hair: "#33231a", strand: "#5e4434" },
  { id: "brown", name: "Brown", hair: "#4a2c1d", strand: "#7a5038", ends: "#a87a4e" },
  { id: "lightBrown", name: "Light brown", hair: "#6b4430", strand: "#9a6a4c" },
  { id: "blonde", name: "Blonde", hair: "#b8894a", strand: "#dcb87c" },
  { id: "auburn", name: "Auburn", hair: "#7a3220", strand: "#a8573a" },
] as const;
export type HairColor = (typeof HAIR_COLORS)[number]["id"];
export const DEFAULT_HAIR: HairColor = "brown";
type HairSpec = { hair: string; strand: string; ends?: string };
const hairSpec = (id: HairColor): HairSpec => HAIR_COLORS.find((h) => h.id === id) ?? HAIR_COLORS[2];

// The pieces worn, in outfit order (lib/outfit.ts toModelOutfit). One is drawn per layer.
export type ModelOutfit = readonly ClothingItem[];

const INK = "#1d1a16";
const BASE = "#f4eee2"; // plain tank / shorts drawn when a slot is empty
const GOLD = "#c9a35c";
const WHITE = "#ffffff";

// ---------------------------------------------------------------------------------------------
// Colour helpers: crease lines, collar edges etc. are a lighter/darker shade of the item colour.

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, toward: number, t: number) =>
  "#" + rgb(hex).map((c) => Math.round(c + (toward - c) * t).toString(16).padStart(2, "0")).join("");
const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};
/** Lighter shade on dark fabric, darker shade on light fabric. */
const accentOf = (hex: string) => (luminance(hex) < 0.5 ? mix(hex, 255, 0.24) : mix(hex, 0, 0.18));
/** Darker and lighter shades; the v6 grey suit's exact ones come from the reference. */
const EXACT_SHADES: Record<string, { dark: string; light: string }> = {
  "#9a9da2": { dark: "#7a7d82", light: "#b4b7bb" },
};
const shadesOf = (hex: string) => EXACT_SHADES[hex] ?? { dark: mix(hex, 0, 0.2), light: mix(hex, 255, 0.2) };

// ---------------------------------------------------------------------------------------------
// Garment shapes

// fill: item colour; accent: one derived shade; dark/light: the two shades v6 uses for seams,
// creases and lapel edges; id: unique per garment per Model, for <pattern> ids.
// paint: what the parts are filled with when it isn't the plain fill (the navy tartan <pattern>).
// inner: the top worn under an outerwear piece, shown in its V (none: bare skin).
type Ctx = {
  fill: string;
  accent: string;
  dark: string;
  light: string;
  skin: string;
  id: string;
  paint?: string;
  tartan?: TartanSpec; // the tartan `paint` points at
  inner?: { fill: string; kind: GarmentKind };
  masc?: boolean;
};
type Draw = React.ReactNode | ((c: Ctx) => React.ReactNode);
const render = (d: Draw, c: Ctx) => (typeof d === "function" ? d(c) : d);

type Piece = {
  under?: Draw; // drawn behind the parts (bag handle, skin in an open collar)
  parts: string[]; // filled with the item colour, pattern clipped inside, then outlined
  skin?: string[]; // bare skin drawn on top of the parts (forearms below rolled sleeves)
  details?: Draw; // drawn on top
};

type Shape = Piece & {
  over?: Piece; // a second piece drawn completely on top of the first (v6 blazer sleeves)
  collar?: Piece; // drawn after the neck, so it sits over it
  scaleX?: number; // horizontal scale around x=100, to fit a shape drawn for the other body
  // Fitted outerwear (nipped waist): while it's worn, the layers under it are clipped to its body
  // and to everything below `hem` (the side hem's y), so the top never shows at the waist beside
  // the sleeves; that gap shows the background, as on a person standing with arms down.
  fitted?: { hem: number };
  shift?: [number, number]; // move a shape drawn for the other body (e.g. a bag to the other hand)
};

const stroke = {
  stroke: INK,
  strokeWidth: 2,
  strokeLinejoin: "round",
  strokeLinecap: "round",
} as const;

const line = (d: string, width = 1.4, opacity?: number, color = INK) => (
  <path d={d} stroke={color} strokeWidth={width} strokeOpacity={opacity} strokeLinecap="round" fill="none" />
);

// Body measurements that differ between the two styles.
const body = {
  feminine: {
    legs: ["M84 160 L98 160 L97 300 L88 300 Z", "M102 160 L116 160 L112 300 L103 300 Z"],
    arms: [
      "M70 86 Q61 91 60.5 110 L59.5 186 L66 186 L69 122 Z",
      "M130 86 Q139 91 139.5 110 L140.5 186 L134 186 L131 122 Z",
    ],
    hands: [
      { cx: 62.6, cy: 191, rx: 4.8, ry: 7.2 },
      { cx: 137.4, cy: 191, rx: 4.8, ry: 7.2 },
    ],
    neck: { fill: "M94 70.8 Q100 72.8 106 70.8 L106 84 Q100 88 94 84 Z", sides: "M94 72.3 L94 84 M106 72.3 L106 84", shadow: "M95 76 Q100 79 105 76" },
  },
  masculine: {
    legs: ["M80 158 H99 L98 300 H85 Z", "M101 158 H120 L115 300 H102 Z"],
    arms: [
      "M68 86 Q58 91 57.5 110 L56.5 186 L64 186 L67 122 Z",
      "M132 86 Q142 91 142.5 110 L143.5 186 L136 186 L133 122 Z",
    ],
    hands: [
      { cx: 59, cy: 188, rx: 5.4, ry: 8 },
      { cx: 141, cy: 188, rx: 5.4, ry: 8 },
    ],
    neck: { fill: "M92 69.7 Q100 71.7 108 69.7 L108 84 Q100 88 92 84 Z", sides: "M92 71.2 L92 84 M108 71.2 L108 84", shadow: "M93 76 Q100 79 107 76" },
  },
};

// Shared pieces of geometry

// Tops and dresses join the arms. The arms are drawn first; each top's sides then follow the
// arm's inner edge (from the arm paths in `body`), overlapping it by ARM_OVERLAP from the armpit
// to just above the waist, so arm and torso always touch. Under a sleeve, a side follows the
// sleeve's inner seam instead, so no extra outline shows on the sleeve. At the waist the side
// steps in a little to the tucked hem (or the dress's waist seam).
const ARM_INNER: Record<ModelStyle, [number, number][]> = {
  feminine: [[70, 86], [69, 122], [66, 186]],
  masculine: [[68, 86], [67, 122], [64, 186]],
};
const ARM_OVERLAP = 1.2;
const armX = (style: ModelStyle, y: number) => {
  const [[x0, y0], [x1, y1], [x2, y2]] = ARM_INNER[style];
  return y <= y1 ? x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) : x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
};
const r1 = (n: number) => Math.round(n * 10) / 10;
type Pt = [number, number];

/**
 * A top's (or dress's) body. `top` runs from the left shoulder across the neckline to the right
 * shoulder. `under` is the left side from the shoulder down to where it meets the arm (the
 * armhole, or a sleeve's inner seam). The side then hugs the arm to `waist - 6` and steps in to
 * the waist corner; `bottom(lx)` closes the shape from the right waist corner to the left one.
 */
function torso(style: ModelStyle, top: string, under: Pt[], waist: number, bottom: (lx: number) => string) {
  const lastY = under.at(-1)?.[1] ?? 84;
  const hugYs = [lastY + 4, 122, waist - 6].filter((y, i, a) => y > lastY && y <= waist - 6 && a.indexOf(y) === i);
  const left: Pt[] = [...under, ...hugYs.map((y): Pt => [r1(armX(style, y) - ARM_OVERLAP), y])];
  const lx = r1(armX(style, waist) - ARM_OVERLAP + 2.5);
  const down = left.map(([x, y]) => `L${r1(200 - x)} ${y}`).join(" ");
  const up = [...left].reverse().map(([x, y]) => `L${x} ${y}`).join(" ");
  return `${top} ${down} L${r1(200 - lx)} ${waist} ${bottom(lx)} ${up} Z`;
}
// Sleeveless armhole: from the shoulder seam curving down to the arm.
const armhole = (style: ModelStyle): Pt[] => [[72.6, 89], [71.4, 94], [r1(armX(style, 99) - ARM_OVERLAP), 99]];

/**
 * A fitted top's body (tee, shell, button-up). Like `torso`, but the side follows the figure:
 * from the armhole (or a sleeve's inner seam) it overlaps the arm's inner edge down the chest to
 * `fit.hugTo`, then curves in (`fit.ctrl`) to the waist corner `fit.waist`, so the tucked hem is
 * the width of the trousers or skirt instead of a box as wide as the arms. `armholeCtrl` curves
 * the seam from the shoulder to the first side point.
 */
interface Fit {
  hugTo: number;
  ctrl: Pt;
  waist: Pt;
  /** closes the hem from the right waist corner to the left one */
  hem: string;
}
function fitted(style: ModelStyle, top: string, under: Pt[], fit: Fit, armholeCtrl?: Pt) {
  const lastY = under.at(-1)![1];
  const hugYs = [lastY + 4, 112, 118, fit.hugTo].filter((y, i, a) => y > lastY && y <= fit.hugTo && a.indexOf(y) === i);
  const side: Pt[] = [...under, ...hugYs.map((y): Pt => [r1(armX(style, y) - ARM_OVERLAP), y])];
  const m = ([x, y]: Pt) => `${r1(200 - x)} ${y}`;
  const at = ([x, y]: Pt) => `${x} ${y}`;
  const start = top.slice(1).split(" ").slice(0, 2).map(Number) as Pt;
  const last = side.at(-1)!;
  const down = side.map((pt, i) => (i === 0 && armholeCtrl ? `Q${m(armholeCtrl)} ${m(pt)}` : `L${m(pt)}`)).join(" ");
  const up = side.slice(0, -1).reverse().map((pt) => `L${at(pt)}`).join(" ");
  const close = armholeCtrl ? `Q${at(armholeCtrl)} ${at(start)}` : `L${at(start)}`;
  return `${top} ${down} Q${m(fit.ctrl)} ${m(fit.waist)} ${fit.hem} Q${at(fit.ctrl)} ${at(last)} ${up} ${close} Z`;
}
const FIT: Record<ModelStyle, Fit> = {
  // feminine: a slight curve in at the waist, tucked into the waistband (78-122 at y138)
  feminine: { hugTo: 112, ctrl: [71.4, 128], waist: [78, 138.6], hem: "Q100 142.6 78 138.6" },
  // masculine: straighter, tucked into the waistband (79-121 at y148), never wider than his shoulders
  masculine: { hugTo: 116, ctrl: [70.6, 134], waist: [79, 150], hem: "H79" },
};

// Shoulders: a gentle slope from the neck down to the shoulder seam (over the arm's top), like
// the blazer's shoulder line. Crew neckline: follows the base of the neck.
const TEE_TOP = {
  feminine: "M71 86 Q82 84 93.4 84.2 Q100 89.4 106.6 84.2 Q118 84 129 86",
  masculine: "M69 86 Q80 84 91.4 84.2 Q100 89.4 108.6 84.2 Q120 84 131 86",
};
// The crew's rib: a thin line in a darker shade of the tee, just inside the neckline.
const CREW_RIB = { feminine: "M92.6 85.6 Q100 92.2 107.4 85.6", masculine: "M90.6 85.6 Q100 92.2 109.4 85.6" };
const crewRib = (style: ModelStyle) => (ctx: Ctx) => line(CREW_RIB[style], 0.8, 1, mix(ctx.fill, 0, 0.13));
// Short sleeves: from the shoulder seam over the arm's cap, angled a little outward along the
// arm and narrowing to the hem; the arm carries on out of the sleeve. The inner seam runs from
// the armpit to the hem, where the body's side then overlaps the arm.
const TEE_UNDER: Record<ModelStyle, Pt[]> = {
  feminine: [[71.8, 97], [69.2, 106.8]],
  masculine: [[69.8, 97], [67.2, 107]],
};
// The armhole seam curves from the shoulder down to the armpit (drawn over the sleeve).
const ARMHOLE_CTRL: Record<ModelStyle, Pt> = { feminine: [73.2, 92], masculine: [71.2, 92] };
const mirrorPath = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${r1(200 - Number(x))} ${y}`);
const sleevePair = (d: string) => [d, mirrorPath(d)];

const FEM_TEE_SLEEVES = sleevePair("M71 86 Q61 87.6 59.4 104.6 L69.2 106.8 L71.8 97 Q73.2 92 71 86 Z");
const MASC_TEE_SLEEVES = sleevePair("M69 86 Q58.6 87.4 56.6 104.4 L67.2 107 L69.8 97 Q71.2 92 69 86 Z");
const FEM_TEE = fitted("feminine", TEE_TOP.feminine, TEE_UNDER.feminine, FIT.feminine, ARMHOLE_CTRL.feminine);
const MASC_TEE = fitted("masculine", TEE_TOP.masculine, TEE_UNDER.masculine, FIT.masculine, ARMHOLE_CTRL.masculine);
const FEM_SHELL = fitted("feminine", "M73 84 Q100 92 127 84", armhole("feminine"), FIT.feminine);
const MASC_SHELL = fitted("masculine", "M73 84 Q100 94 127 84", armhole("masculine"), FIT.masculine);

/** Skin under the tops, from shoulder to shoulder: a scoop, V or armhole shows the body, and
 *  the neck always meets it. Kept just under the shoulder line so it never shows above a top. */
const CHEST: Record<ModelStyle, string> = {
  feminine: "M75 87.4 L93 84.4 L107 84.4 L125 87.4 L130 112 L70 112 Z",
  masculine: "M73 87.4 L91 84.4 L109 84.4 L127 87.4 L132 112 L68 112 Z",
};
const FEM_PANTS = "M78 138 Q100 142 122 138 L121 150 L117 300 H102.5 L100 168 L97.5 300 H83 L79 150 Z";
const MASC_PANTS = ["M79 148 H99.5 L98 302 H84 Z", "M100.5 148 H121 L116 302 H102 Z", "M79 148 H121 V158 H79 Z"];
const FEM_COAT = [
  "M70 84 L93 90 L90 112 Q92 140 95 174 L77 174 Q72 156 77 136 Q72 112 70 84 Z",
  "M130 84 L107 90 L110 112 Q108 140 105 174 L123 174 Q128 156 123 136 Q128 112 130 84 Z",
  "M70 84 Q60 89 59.5 108 L58.5 184 L66.5 184 L69.5 120 Z",
  "M130 84 Q140 89 140.5 108 L141.5 184 L133.5 184 L130.5 120 Z",
];
const MASC_COAT = [
  "M66 84 Q56 90 55.5 110 L54.5 186 L65 186 L68 120 Z",
  "M134 84 Q144 90 144.5 110 L145.5 186 L135 186 L132 120 Z",
  "M66 84 L93 91 L91 112 L94 168 L74 168 Q71 128 66 84 Z",
  "M134 84 L107 91 L109 112 L106 168 L126 168 Q129 128 134 84 Z",
];

const pleats = (xsTop: number[], xsBottom: number[], yTop: number, yBottom: number) =>
  xsTop.map((x, i) => (
    <path key={x} d={`M${x} ${yTop} L${xsBottom[i]} ${yBottom}`} stroke={INK} strokeOpacity={0.3} strokeWidth={1.6} />
  ));

const tuckFolds = (d: string) => line(d, 1.3, 0.28);

// Shoes -----------------------------------------------------------------------------------------

// Side-on pumps with a visible heel (model_styles.html), used under short hems.
const PUMPS: Shape = {
  parts: [
    "M85 296 H98 L98.5 304 Q97 311 90 311.5 L79 312 Q75.5 311.5 78 308 L85 303 Z",
    "M102 296 H115 V303 L122 308 Q124.5 311.5 121 312 L110 311.5 Q103 311 101.5 304 Z",
  ],
  details: (
    <>
      <path d="M97 304 L97.5 313" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M103 304 L102.5 313" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
    </>
  ),
};

// v5: pointed toes, front view, peeking under a long hem.
const POINTED_PUMPS: Shape = {
  parts: ["M77 300 H95 L92.5 309 Q88 315 84 309 Z", "M105 300 H123 L116 309 Q112 315 107.5 309 Z"],
};

const BOOTS: Shape = {
  parts: [
    "M85 238 L99 238 L98 300 Q99 310 95 312 L80 312 Q76 312 78 307 L86 298 Z",
    "M101 238 L115 238 L113 298 L121 307 Q123 312 119 312 L104 312 Q100 310 101 300 Z",
  ],
  details: line("M85.5 246 H98.8 M101.2 246 H114.7", 1.2, 0.35),
};

const SNEAKERS: Shape = {
  parts: [
    "M83 298 H99 V308 Q99 314 93 314 H75 Q70 314 73 308 Q78 304 83 302 Z",
    "M101 298 H117 V302 Q122 304 127 308 Q130 314 125 314 H107 Q101 314 101 308 Z",
  ],
  details: <path d="M73 311 H99 M101 311 H127" stroke={INK} strokeWidth={2.4} />,
};

// Loafers and oxfords from design/shoes_snippet.txt: a pair turned slightly outward, the left shoe
// drawn first and the right one mirrored. Paths are exact; only the upper (#1b1919 in the file)
// takes the item's colour.
const SHOE_UPPER = "M86.5 300 H97.6 L98.2 310.4 Q98.3 313.7 95.2 313.9 L78.6 313.9 Q71.6 313.7 71.9 310.9 Q72.3 308.4 77.6 306.9 Q83 305.4 86.5 300 Z";

function OneDressShoe({ kind, upper }: { kind: "loafers" | "oxfords"; upper: string }) {
  return (
    <>
      <path d={SHOE_UPPER} fill={upper} stroke="#1d1a16" strokeWidth={1.4} strokeLinejoin="round" />
      {kind === "loafers" ? (
        <>
          <path d="M78.6 308.6 Q81 306.2 85.6 305.6 Q90 305.4 92.8 306.4" fill="none" stroke="#3a3636" strokeWidth={0.8} />
          <path d="M84.4 308.2 L93.6 307.6" fill="none" stroke="#3a3636" strokeWidth={1.6} strokeLinecap="round" />
          <path d="M87.6 307.9 L90.2 307.8" stroke="#0b0a0a" strokeWidth={0.8} strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d="M79.2 306.9 Q81.4 310 80 313.6" fill="none" stroke="#3a3636" strokeWidth={0.8} />
          <path d="M87.4 302.4 L95.4 302.1 L94.6 306.8 L86.6 307.2 Z" fill="#2a2727" stroke="#3a3636" strokeWidth={0.6} />
          <path d="M87.6 303.4 L95.0 303.1" stroke="#5a5654" strokeWidth={0.55} strokeLinecap="round" />
          <path d="M87.35 304.59999999999997 L94.75 304.3" stroke="#5a5654" strokeWidth={0.55} strokeLinecap="round" />
          <path d="M87.1 305.79999999999995 L94.5 305.5" stroke="#5a5654" strokeWidth={0.55} strokeLinecap="round" />
        </>
      )}
      <path d="M72.2 311.9 Q73.2 314.9 78.6 314.9 L95.2 314.9 Q98.6 314.6 98.6 310.8" fill="none" stroke="#0b0a0a" strokeWidth={1.9} strokeLinecap="round" />
      <path d="M94.8 314.9 H98.6 V312.4" fill="none" stroke="#0b0a0a" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M74.6 310.2 Q76.6 308.6 80.2 308" fill="none" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.9} strokeLinecap="round" />
    </>
  );
}

/** The pair in the model's 200 x 330 space. Also used by GarmentArt for the thumbnails. */
export function DressShoes({ kind, upper }: { kind: "loafers" | "oxfords"; upper: string }) {
  return (
    <>
      <OneDressShoe kind={kind} upper={upper} />
      <g transform="translate(200 0) scale(-1 1)">
        <OneDressShoe kind={kind} upper={upper} />
      </g>
    </>
  );
}

const dressShoes = (kind: "loafers" | "oxfords"): Shape => ({
  parts: [],
  details: ({ fill }) => <DressShoes kind={kind} upper={fill} />,
});

// Bags ------------------------------------------------------------------------------------------

// Shoulder bag hanging at the viewer's left (model_styles.html)
const BAG: Shape = {
  under: <path d="M54 199 Q62.5 184 71 199" fill="none" stroke={INK} strokeWidth={2.2} />,
  parts: ["M54 198 H71 A5 5 0 0 1 76 203 V214 A5 5 0 0 1 71 219 H54 A5 5 0 0 1 49 214 V203 A5 5 0 0 1 54 198 Z"],
  details: (
    <>
      <path d="M49 206 H76" stroke={INK} strokeWidth={1.6} />
      <circle cx="62.5" cy="206" r="2" fill="#f6c544" stroke={INK} strokeWidth={1} />
    </>
  ),
};

// v5: structured top-handle bag held in the model's left hand (viewer's right)
const TOP_HANDLE: Shape = {
  under: <path d="M130 199 Q137.5 183 145 199" fill="none" stroke={INK} strokeWidth={2.2} />,
  parts: ["M124 199 H151 L153 223 Q153 226 150 226 H125 Q122 226 122 223 Z"],
  details: (
    <>
      <path d="M123 207 H152" stroke={INK} strokeWidth={1.4} strokeOpacity={0.6} />
      <rect x="135" y="204.5" width="5" height="4.5" rx="1" fill={GOLD} stroke={INK} strokeWidth={1} />
    </>
  ),
};

// v5 leather jacket (masculine reference; scaled in for the feminine shoulders)
const LEATHER: Shape = {
  parts: [
    "M66 84 Q53 90 52.5 112 L51.5 180 L66.5 180 L69 122 Z",
    "M134 84 Q147 90 147.5 112 L148.5 180 L133.5 180 L131 122 Z",
    "M66 84 L93 89 L92 160 L73 161 Q69 124 66 84 Z",
    "M134 84 L107 89 L108 160 L127 161 Q131 124 134 84 Z",
  ],
  details: ({ accent }) => (
    <>
      <path d="M73 156 H92 M108 156 H127" stroke={accent} strokeWidth={1.2} />
      <path d="M91 92 L90.5 158 M109 92 L109.5 158" stroke={accent} strokeWidth={1} strokeDasharray="2 1.6" />
      <path
        d="M52 168 Q59 165 66.5 168 M52 174 Q59 171 66.5 174 M133.5 168 Q141 165 148.5 168 M133.5 174 Q141 171 148.5 174"
        stroke={accent}
        strokeWidth={1.2}
        fill="none"
      />
      <path
        d="M57 98 Q55.5 122 56.5 152 M143 98 Q144.5 122 143.5 152 M72 100 Q73 120 76 146 M128 100 Q127 120 124 146"
        stroke="#ffffff"
        strokeOpacity={0.22}
        strokeWidth={2.2}
        fill="none"
        strokeLinecap="round"
      />
      <path d="M78 120 Q83 118 88 121 M112 121 Q117 118 122 120" stroke={accent} strokeWidth={1.1} fill="none" />
    </>
  ),
  collar: {
    parts: ["M93 86 L76 83.5 L73.5 99 L88 104 Z", "M107 86 L124 83.5 L126.5 99 L112 104 Z"],
    details: ({ accent }) => (
      <>
        <path d="M92 87.5 L87.5 102.5 M108 87.5 L112.5 102.5" stroke={accent} strokeWidth={1.6} strokeLinecap="round" />
        <path
          d="M77 87 L75.2 98.5 L87 102.5 M123 87 L124.8 98.5 L113 102.5"
          stroke={accent}
          strokeWidth={1.2}
          fill="none"
          strokeLinejoin="round"
        />
      </>
    ),
  },
};

// Denim jacket: the leather jacket's cropped cut, with a point collar, chest flap pockets,
// shank buttons, yokes, waistband and cuffs, top-stitched in copper.
const STITCH = "#c9893a";
const DENIM: Shape = {
  parts: LEATHER.parts,
  details: ({ dark, light }) => (
    <>
      {/* yokes and front panel seams */}
      <path d="M68 104 Q80 100.5 92 103 M132 104 Q120 100.5 108 103" stroke={dark} strokeWidth={1.1} fill="none" />
      <path d="M81 117 L82.5 151 M119 117 L117.5 151" stroke={dark} strokeWidth={1} fill="none" />
      {/* waistband and cuffs */}
      <path d="M72.6 151 L92.1 150.6 M127.4 151 L107.9 150.6" stroke={dark} strokeWidth={1.2} />
      <path d="M51.8 170 H66.7 M133.3 170 H148.2" stroke={dark} strokeWidth={1.2} />
      {/* copper top-stitching */}
      <path
        d="M90.6 92 L90.2 158 M109.4 92 L109.8 158 M69 106 Q80 102.5 91 105 M131 106 Q120 102.5 109 105 M73.5 153 H91 M126.5 153 H109"
        stroke={STITCH}
        strokeWidth={0.7}
        strokeDasharray="1.6 1.2"
        fill="none"
      />
      {/* chest flap pockets */}
      <path d="M75 108 H88 L87.6 114 L81.5 116.2 L75.4 114 Z M125 108 H112 L112.4 114 L118.5 116.2 L124.6 114 Z" fill="none" stroke={INK} strokeWidth={1.1} strokeLinejoin="round" />
      {/* shank buttons */}
      {[[81.5, 113.4], [118.5, 113.4], [89.4, 110], [89.4, 125], [89.4, 140], [110.6, 110], [110.6, 125], [110.6, 140]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#b9bcc0" stroke={INK} strokeWidth={0.6} />
      ))}
      {/* fade on the panels */}
      <path d="M57 100 Q55.5 122 56.5 150 M143 100 Q144.5 122 143.5 150 M74 120 Q76 134 78 146 M126 120 Q124 134 122 146" stroke={light} strokeWidth={2.2} strokeOpacity={0.55} fill="none" strokeLinecap="round" />
    </>
  ),
  collar: {
    parts: ["M93 86 L79.5 84 L77 96.5 L89 100 Z", "M107 86 L120.5 84 L123 96.5 L111 100 Z"],
    details: ({ dark }) => (
      <path d="M80.5 87 L78.6 95.4 L88.3 98.2 M119.5 87 L121.4 95.4 L111.7 98.2" stroke={dark} strokeWidth={0.8} fill="none" />
    ),
  },
};

// v6 ------------------------------------------------------------------------------------------
// design/model_v6/model_reference.html. Fixed colours: buttons and the gold chain.
const BUTTON = "#2b2b2e";

/** The open V of a blazer or coat: the top worn under it, else skin. The fine gold chain is only
 *  drawn on bare skin, and never on the masculine model. */
function OpenV({ ctx, tip, chain }: { ctx: Ctx; tip: number; chain: boolean }) {
  const v = `M93.5 83.5 L106.5 83.5 L100 ${tip} Z`;
  const { inner, skin } = ctx;
  if (inner) {
    return (
      <>
        <path d={v} fill={inner.fill} />
        {inner.kind === "shirt" ? (
          <>
            <path d="M95.6 83.5 L100 93 L104.4 83.5 Z" fill={skin} />
            <path d="M95 83.5 L97.6 92.5 L100 93 M105 83.5 L102.4 92.5 L100 93" {...THIN} fill="none" />
          </>
        ) : (
          <>
            <path d="M95 83.5 Q100 89.5 105 83.5 Z" fill={skin} />
            <path d="M95 84 Q100 89.5 105 84" {...THIN} fill="none" />
          </>
        )}
      </>
    );
  }
  return (
    <>
      <path d={v} fill={skin} />
      {chain && !ctx.masc && (
        <>
          <path d="M95.6 86 Q100 98 104.4 86" stroke={GOLD} strokeWidth={0.7} fill="none" />
          <circle cx="100" cy="97.6" r="1" fill={GOLD} />
        </>
      )}
    </>
  );
}
const THIN = { stroke: INK, strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

// Fitted double-breasted blazer: structured shoulders, nipped waist, hip-length, sleeves on top.
const DB_BLAZER: Shape = {
  fitted: { hem: 175 },
  parts: [
    "M70 84 Q84 88 94 84.5 L106 84.5 Q116 88 130 84 L128.5 101 Q121 118 119.5 133 Q123.5 152 124.5 175 Q112 178 100 178 Q88 178 75.5 175 Q76.5 152 80.5 133 Q79 118 71.5 101 Z",
  ],
  // princess seams, front edge of the overlap, flap pockets, breast welt
  details: ({ fill, paint, dark }) => (
    <>
      <path
        d="M84 104 Q82.5 120 86 134 Q87.5 152 86.5 176 M116 104 Q117.5 120 114 134 Q112.5 152 113.5 176"
        stroke={dark}
        strokeWidth={1}
        fill="none"
      />
      <path d="M100 121 Q101.5 150 102.5 178" stroke={INK} strokeWidth={1.2} fill="none" />
      <path
        d="M78.5 156 L91 157 L90.6 162 L78.4 161.2 Z M121.5 156 L109 157 L109.4 162 L121.6 161.2 Z"
        fill={paint ?? fill}
        {...THIN}
      />
      <path d="M109.5 111 L119 108.5" stroke={INK} strokeWidth={1.4} strokeLinecap="round" />
    </>
  ),
  over: {
    parts: [
      "M70 84 Q59.5 88 59 106 L58 184 L67.5 184 L69.5 128 Q70.5 110 71.5 101 Z",
      "M130 84 Q140.5 88 141 106 L142 184 L132.5 184 L130.5 128 Q129.5 110 128.5 101 Z",
    ],
    details: ({ dark }) => (
      <>
        <path d="M64 120 Q63.5 140 63 160 M136 120 Q136.5 140 137 160" stroke={dark} strokeWidth={0.9} fill="none" />
        <path d="M58.4 178 H67.4 M132.6 178 H141.6" stroke={dark} strokeWidth={1} />
        <circle cx="60.6" cy="181" r=".8" fill={BUTTON} />
        <circle cx="139.4" cy="181" r=".8" fill={BUTTON} />
      </>
    ),
  },
  // Deep V (skin and a fine gold chain, or the top worn under it), then peak lapels and six buttons.
  collar: {
    under: (ctx) => <OpenV ctx={ctx} tip={121.5} chain />,
    parts: [
      "M93.5 83 L100 121.5 L86 104 L79.5 93 L77.5 88 L84.5 91.8 L89 85.6 Z",
      "M106.5 83 L100 121.5 L114 104 L120.5 93 L122.5 88 L115.5 91.8 L111 85.6 Z",
    ],
    details: ({ light }) => (
      <>
        <path d="M91.5 89 L98 116 M108.5 89 L102 116" stroke={light} strokeWidth={0.9} />
        {DB_BUTTONS.map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="1.7" fill={BUTTON} />
            <circle cx={x - 0.5} cy={y - 0.5} r=".5" fill="#ffffff" fillOpacity={0.5} />
          </g>
        ))}
      </>
    ),
  },
};

export const DB_BUTTONS = [
  [91.5, 127],
  [108.5, 127],
  [93, 139],
  [107, 139],
  [93, 151],
  [107, 151],
] as const;

// Knee-length single-breasted overcoat (the grey and black overcoats' photos): the blazer's
// shoulders, a straight body to the knee, notch lapels, three buttons, flap pockets, long sleeves.
const OVERCOAT: Shape = {
  fitted: { hem: 234 },
  parts: [
    "M70 84 Q84 88 94 84.5 L106 84.5 Q116 88 130 84 L128.5 101 Q125.5 120 125.2 140 Q125.6 190 128 234 Q100 238 72 234 Q74.4 190 74.8 140 Q74.5 120 71.5 101 Z",
  ],
  details: ({ fill, paint, dark }) => (
    <>
      <path d="M100.5 118 Q101.5 176 102 236.5" stroke={INK} strokeWidth={1.2} fill="none" />
      <path d="M86 106 Q84.5 140 86.5 235 M114 106 Q115.5 140 113.5 235" stroke={dark} strokeWidth={0.9} fill="none" />
      <path
        d="M77 180 L91 181 L90.6 186.5 L76.8 185.7 Z M123 180 L109 181 L109.4 186.5 L123.2 185.7 Z"
        fill={paint ?? fill}
        {...THIN}
      />
      <path d="M108.5 116 L118 113.5" stroke={INK} strokeWidth={1.3} strokeLinecap="round" />
      {[130, 152, 174].map((y) => (
        <g key={y}>
          <circle cx="104.2" cy={y} r="1.8" fill={BUTTON} />
          <circle cx="103.7" cy={y - 0.5} r=".5" fill="#ffffff" fillOpacity={0.5} />
        </g>
      ))}
    </>
  ),
  over: {
    parts: [
      "M70 84 Q59.5 88 59 106 L58 185 L68 185 L69.5 128 Q70.5 110 71.5 101 Z",
      "M130 84 Q140.5 88 141 106 L142 185 L132 185 L130.5 128 Q129.5 110 128.5 101 Z",
    ],
    details: ({ dark }) => (
      <path d="M64 120 Q63.5 140 63 160 M136 120 Q136.5 140 137 160 M58.4 179 H67.8 M132.2 179 H141.6" stroke={dark} strokeWidth={0.9} fill="none" />
    ),
  },
  collar: {
    under: (ctx) => <OpenV ctx={ctx} tip={118} chain={false} />,
    parts: [
      "M93.5 83 L100 118 L84.5 99 L82 92.5 L86.6 94.2 L85.4 89 L89.5 85.2 Z",
      "M106.5 83 L100 118 L115.5 99 L118 92.5 L113.4 94.2 L114.6 89 L110.5 85.2 Z",
    ],
    details: ({ light }) => <path d="M90.5 90 L98.5 114 M109.5 90 L101.5 114" stroke={light} strokeWidth={0.8} />,
  },
};

// Matching wide-leg trousers, full length, pressed creases. The reference path starts at y=158,
// under the hip-length blazer. The waistband part above it is hidden by the blazer and joins the
// trousers to a tucked top when they're worn without it.
const SUIT_PANTS: Shape = {
  parts: [
    "M78 158 Q100 162 122 158 L130 304 H102 L100 182 L98 304 H70 Z",
    "M77 140 Q100 144 123 140 L122 158 Q100 162 78 158 Z",
  ],
  details: ({ dark, light }) => (
    <>
      <path d="M88.5 178 L85 302 M111.5 178 L115 302" stroke={dark} strokeWidth={1.3} />
      <path d="M89.5 178 L86.5 302 M110.5 178 L113.5 302" stroke={light} strokeWidth={0.8} />
    </>
  ),
};

// Tortoiseshell glasses: soft rectangles with lifted outer corners, greige/brown/mint mottling,
// white lenses at 14% with a shine line.
const TORT_OUTER = "M83.8 43.2 Q92 43.4 99.6 45.1 L99.3 51.4 Q98.9 55.6 94.4 55.6 H89 Q85.6 55.4 85.2 51.6 Z";
const TORT_INNER = "M85.7 45.2 Q92 45.1 98.2 46.4 L98 51.2 Q97.7 54.1 94.2 54.1 H89.3 Q87 54 86.7 51.3 Z";

/** Both lenses and the bridge, with their own tortoise <pattern> (`id` must be unique). Also used by GarmentArt. */
export function TortoiseFrames({ id }: { id: string }) {
  const lens = (mirror: boolean) => (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
      <path d={`${TORT_OUTER} ${TORT_INNER}`} fill={`url(#${id})`} fillRule="evenodd" />
      <path d={TORT_INNER} fill="#ffffff" fillOpacity={0.14} />
      <path d={TORT_OUTER} fill="none" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <path d={TORT_INNER} fill="none" stroke={INK} strokeWidth={0.7} strokeOpacity={0.7} />
      <path d="M88.5 52 L91.5 47.5" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.9} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="7" height="6">
          <rect width="7" height="6" fill="#bdb79c" />
          <ellipse cx="1.5" cy="1.5" rx="1.6" ry="1.1" fill="#4e3b2c" />
          <ellipse cx="5" cy="4" rx="1.4" ry="1" fill="#4e3b2c" />
          <ellipse cx="4.6" cy="1.2" rx="1.1" ry=".8" fill="#86ab9c" />
          <ellipse cx="1.6" cy="4.6" rx="1.2" ry=".8" fill="#86ab9c" />
          <ellipse cx="6.4" cy="2.6" rx=".7" ry=".6" fill="#7a5a40" />
        </pattern>
      </defs>
      {lens(false)}
      {lens(true)}
      <path d="M99.4 47.4 Q100 45.8 100.6 47.4" fill="none" stroke={`url(#${id})`} strokeWidth={2} />
      <path d="M99.2 46.4 Q100 45 100.8 46.4" fill="none" stroke={INK} strokeWidth={0.7} />
    </>
  );
}

// Sunglasses, each matched to its photo (same face geometry on both bodies; drawn under the front
// hair). The frame takes the item's colour; the lenses are a vertical grey gradient. Also used by
// GarmentArt, so the thumbnails are the same drawings. `id` must be unique (gradient ids).

/** Oversized rounded-square sunglasses (the Tinted Sunglasses): thick glossy acetate, a solid
 *  bridge with a keyhole underneath, and a see-through gradient tint (dark at the top, almost
 *  clear at the bottom), so the eyes show faintly through it. */
export function SquareShades({ id, frame }: { id: string; frame: string }) {
  const outer = "M84.6 42.8 H96 Q98.4 42.8 98.4 45.2 V52.4 Q98.4 56.4 94.4 56.4 H85.8 Q81.6 56.4 81.6 52.2 V45.6 Q81.6 42.8 84.6 42.8 Z";
  const inner = "M85.4 44.6 H95.6 Q96.6 44.6 96.6 45.6 V52 Q96.6 54.6 94 54.6 H86.2 Q83.4 54.6 83.4 51.8 V46 Q83.4 44.6 85.4 44.6 Z";
  const lens = (mirror: boolean) => (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
      <path d={inner} fill={`url(#${id})`} />
      <path d={`${outer} ${inner}`} fill={frame} fillRule="evenodd" />
      <path d={outer} fill="none" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <path d={inner} fill="none" stroke={INK} strokeWidth={0.6} strokeOpacity={0.6} />
      {/* gloss along the top of the frame, and a small shine on the lens */}
      <path d="M85.2 43.7 H95.4" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.6} strokeLinecap="round" />
      <path d="M85.6 49.8 L88.2 45.8" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.9} strokeLinecap="round" />
      {/* temple hinge at the top outer corner */}
      <path d="M81.8 44.6 L79.8 45.6" stroke={frame} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="44.6" x2="0" y2="54.6">
          <stop offset="0" stopColor="#1a171a" stopOpacity={0.92} />
          <stop offset="0.45" stopColor="#1a171a" stopOpacity={0.7} />
          <stop offset="1" stopColor="#1a171a" stopOpacity={0.18} />
        </linearGradient>
      </defs>
      {lens(false)}
      {lens(true)}
      <path d="M98.4 44.2 Q100 43.2 101.6 44.2 L101.6 46.8 Q100 45.4 98.4 46.8 Z" fill={frame} stroke={INK} strokeWidth={0.8} strokeLinejoin="round" />
    </>
  );
}

/** A heart in model space: lobes on top, point at the bottom, centred on (cx, cy). */
const heart = (cx: number, cy: number, w: number, h: number) => {
  const P = (x: number, y: number) => `${r1(cx + x * w)} ${r1(cy + y * h)}`;
  return `M${P(0, -0.18)} C${P(-0.06, -0.5)} ${P(-0.5, -0.56)} ${P(-0.5, -0.16)} C${P(-0.5, 0.16)} ${P(-0.2, 0.34)} ${P(0, 0.56)} C${P(0.2, 0.34)} ${P(0.5, 0.16)} ${P(0.5, -0.16)} C${P(0.5, -0.56)} ${P(0.06, -0.5)} ${P(0, -0.18)} Z`;
};

/** Heart-shaped sunglasses (the Black Sunglasses): thick glossy frames, a short solid bridge and
 *  dark gradient lenses, dark enough that the eyes don't show. */
export function HeartShades({ id, frame }: { id: string; frame: string }) {
  const outer = heart(90.8, 49.6, 17, 14);
  const inner = heart(90.8, 49.9, 13.2, 10.8);
  const lens = (mirror: boolean) => (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
      <path d={inner} fill={`url(#${id})`} />
      <path d={`${outer} ${inner}`} fill={frame} fillRule="evenodd" />
      <path d={outer} fill="none" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <path d={inner} fill="none" stroke={INK} strokeWidth={0.6} strokeOpacity={0.6} />
      <path d="M84.6 45.2 Q86.6 43.6 89 44.6" stroke="#ffffff" strokeOpacity={0.35} strokeWidth={0.6} strokeLinecap="round" fill="none" />
      <path d="M86.4 50.6 Q86.6 48 88.8 46.8" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={0.9} strokeLinecap="round" fill="none" />
      <path d="M82.6 46.6 L80.2 47.4" stroke={frame} strokeWidth={1.6} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1="45" x2="0" y2="55.8">
          <stop offset="0" stopColor="#141214" stopOpacity={0.98} />
          <stop offset="1" stopColor="#141214" stopOpacity={0.9} />
        </linearGradient>
      </defs>
      {lens(false)}
      {lens(true)}
      <path d="M98.8 46.4 Q100 45.2 101.2 46.4" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      <path d="M98.8 46.4 Q100 45.2 101.2 46.4" fill="none" stroke={frame} strokeWidth={1.6} strokeLinecap="round" />
    </>
  );
}

const SUNGLASSES: Shape = { parts: [], details: ({ id, fill }) => <SquareShades id={`${id}-lens`} frame={fill} /> };
const HEART_SUNGLASSES: Shape = { parts: [], details: ({ id, fill }) => <HeartShades id={`${id}-lens`} frame={fill} /> };

// The frames are always tortoiseshell, whatever colour the item is tagged.
const TORTOISE_GLASSES: Shape = { parts: [], details: ({ id }) => <TortoiseFrames id={`${id}-tort`} /> };

const shirtDetails = (placketEnd: number, buttons: number[], folds: string, elbows: string) => (
  <>
    {line(`M100 100 V${placketEnd}`, 1.3, 0.5)}
    {buttons.map((y) => (
      <circle key={y} cx="100" cy={y} r="1.3" fill={INK} fillOpacity={0.55} />
    ))}
    {tuckFolds(folds)}
    {line(elbows, 1.3, 0.25)}
  </>
);

const shapes: Record<ModelStyle, Record<GarmentKind, Shape>> = {
  feminine: {
    shell: { parts: [FEM_SHELL] },
    tee: { parts: [...FEM_TEE_SLEEVES, FEM_TEE], details: crewRib("feminine") },
    // v5 button-up: tucked, open collar with a skin V, 3 buttons, sleeves rolled to the forearm
    shirt: {
      parts: [
        fitted("feminine", "M72 84 Q86 88 94 86 L100 100 L106 86 Q114 88 128 84", [[70, 118]], { ...FIT.feminine, hugTo: 118 }),
        "M72 84 Q61 89 60 108 L58.8 147 L68.4 147 L70 118 Z",
        "M128 84 Q139 89 140 108 L141.2 147 L131.6 147 L130 118 Z",
        "M57.3 145 H69.5 L69.2 156 H57.7 Z",
        "M130.5 145 H142.7 L142.3 156 H130.8 Z",
      ],
      skin: ["M58.5 156 L59.5 186 L66 186 L68.5 156 Z", "M141.5 156 L140.5 186 L134 186 L131.5 156 Z"],
      details: shirtDetails(
        140,
        [110, 121, 132],
        "M80 130 Q84 136 82 140 M120 130 Q116 136 118 140 M90 132 Q92 137 91 141",
        "M62 100 Q63 120 63 140 M138 100 Q137 120 137 140",
      ),
      collar: {
        under: ({ skin }) => <path d="M94 84 L100 99 L106 84 Z" fill={skin} />,
        parts: ["M93.5 82 L85.5 97 L97.5 94 L100 99 Z", "M106.5 82 L114.5 97 L102.5 94 L100 99 Z"],
      },
    },
    dress: {
      parts: [torso("feminine", "M73 84 Q100 92 127 84", armhole("feminine"), 140, (lx) => `L133 216 Q100 222 67 216 L${lx} 140`)],
      details: line(`M${r1(armX("feminine", 140) + 1.3)} 140 Q100 144 ${r1(200 - armX("feminine", 140) - 1.3)} 140`, 1.4, 0.5),
    },
    // Knee-length pleated skirt (the mauve-grey skirt's photo): a slight A-line to just below the knee.
    skirt: {
      parts: ["M78 138 Q100 142 122 138 L130.5 236 Q100 242 69.5 236 Z"],
      details: (
        <>
          {line("M78.6 145 Q100 149 121.4 145", 1.2, 0.45)}
          {pleats([82, 86.5, 91, 95.5, 100, 104.5, 109, 113.5, 118], [73.5, 80.1, 86.8, 93.4, 100, 106.6, 113.2, 119.9, 126.5], 148, 237)}
        </>
      ),
    },
    trousers: {
      parts: [FEM_PANTS],
      // Slim, tapered leg (as in the navy plaid trousers' photo). A tartan pair gets a pressed
      // front crease down each leg, drawn over the pattern so the shape stays crisp.
      details: ({ paint, dark, light }) => (
        <>
          {line("M100 172 V298", 1.2, 0.35)}
          {paint && <Creases d="M89.6 152 L90.3 298 M110.4 152 L109.7 298" dark={dark} light={light} />}
        </>
      ),
    },
    // v5 high-waisted wide-leg trousers to the floor, creases in a shade of the item colour
    wideleg: {
      parts: ["M77 140 Q100 144 123 140 L129 304 H102 L100 170 L98 304 H71 Z"],
      details: ({ accent }) => (
        <>
          <path d="M88 150 L85 302 M112 150 L115 302" stroke={accent} strokeWidth={1.3} />
          <path d="M93 146 L92 160 M107 146 L108 160" stroke={accent} strokeWidth={1.1} />
        </>
      ),
    },
    jeans: {
      parts: [FEM_PANTS],
      details: (
        <>
          {line("M78.6 147 Q100 151 121.4 147", 1.4)}
          {line("M100 150 V166", 1.4, 0.6)}
          {line("M90 170 L90.5 298 M110 170 L109.5 298", 1.2, 0.3)}
        </>
      ),
    },
    belt: {
      parts: ["M76.5 138 Q100 142 123.5 138 L123.8 145 Q100 149 76.2 145 Z"],
      details: ({ fill }) => (
        <rect x="95.5" y="138.8" width="9" height="8" rx="1.5" fill="none" stroke={buckle(fill)} strokeWidth={1.6} />
      ),
    },
    blazer: {
      parts: FEM_COAT,
      details: (
        <>
          {line("M93 90 L86 110 L91 114")}
          {line("M107 90 L114 110 L109 114")}
          <circle cx="92.5" cy="150" r="1.8" fill={INK} />
        </>
      ),
    },
    jacket: {
      parts: FEM_COAT,
      details: (
        <>
          {line("M93 90 L84 99 L89 111 M107 90 L116 99 L111 111")}
          <rect x="76" y="108" width="11" height="8" rx="1.5" fill="none" stroke={INK} strokeWidth={1.4} />
          <rect x="113" y="108" width="11" height="8" rx="1.5" fill="none" stroke={INK} strokeWidth={1.4} />
          {line("M76.5 166 H94.6 M105.4 166 H123.5", 1.6)}
          {line("M58.6 178 H66.8 M133.2 178 H141.4", 1.6)}
        </>
      ),
    },
    leather: { ...LEATHER, scaleX: 0.88 },
    pumps: PUMPS,
    boots: BOOTS,
    sneakers: { ...SNEAKERS, scaleX: 0.9 },
    loafers: dressShoes("loafers"),
    oxfords: dressShoes("oxfords"),
    denim: { ...DENIM, scaleX: 0.88 },
    overcoat: OVERCOAT,
    bag: BAG,
    tophandle: TOP_HANDLE,
    sunglasses: SUNGLASSES,
    heartsunglasses: HEART_SUNGLASSES,
    dbblazer: DB_BLAZER,
    suitpants: SUIT_PANTS,
    glasses: TORTOISE_GLASSES,
  },
  masculine: {
    shell: { parts: [MASC_SHELL] },
    tee: {
      parts: [...MASC_TEE_SLEEVES, MASC_TEE],
      details: (ctx) => (
        <>
          {crewRib("masculine")(ctx)}
          {tuckFolds("M86 141 Q88.4 146 87 149.4 M114 141 Q111.6 146 113 149.4")}
        </>
      ),
    },
    // Button-up on the masculine body: v5 feminine shirt widened to his shoulders and waist
    shirt: {
      parts: [
        fitted("masculine", "M73 84 Q86 88.5 93 86.5 L100 100 L107 86.5 Q114 88.5 127 84", [[69, 118]], { ...FIT.masculine, hugTo: 118 }),
        "M73 84 Q59 89 58 108 L56.8 147 L67.4 147 L69 118 Z",
        "M127 84 Q141 89 142 108 L143.2 147 L132.6 147 L131 118 Z",
        "M55.6 145 H68.6 L68.3 156 H56 Z",
        "M131.4 145 H144.4 L144 156 H131.7 Z",
      ],
      skin: ["M56.6 156 L56.8 184 L63.5 184 L67.6 156 Z", "M143.4 156 L143.2 184 L136.5 184 L132.4 156 Z"],
      details: shirtDetails(
        150,
        [111, 123, 135],
        "M85 140 Q88 146 86 150 M115 140 Q112 146 114 150",
        "M60 100 Q61 120 61 140 M140 100 Q139 120 139 140",
      ),
      collar: {
        under: ({ skin }) => <path d="M92 84 L100 99 L108 84 Z" fill={skin} />,
        parts: ["M91.5 82 L83.5 97 L97 94 L100 99 Z", "M108.5 82 L116.5 97 L103 94 L100 99 Z"],
      },
    },
    dress: {
      parts: [torso("masculine", "M72 84 Q100 93 128 84", armhole("masculine"), 156, (lx) => `L132 228 Q100 234 68 228 L${lx} 156`)],
      details: line(`M${r1(armX("masculine", 156) + 1.3)} 156 Q100 160 ${r1(200 - armX("masculine", 156) - 1.3)} 156`, 1.4, 0.5),
    },
    skirt: {
      parts: ["M79 148 Q100 152 121 148 L130 248 Q100 254 70 248 Z"],
      details: (
        <>
          {line("M79.6 155 Q100 159 120.4 155", 1.2, 0.45)}
          {pleats([83, 87.3, 91.5, 95.8, 100, 104.3, 108.5, 112.8, 117], [74, 80.5, 87, 93.5, 100, 106.5, 113, 119.5, 126], 158, 249)}
        </>
      ),
    },
    trousers: {
      parts: MASC_PANTS,
      details: ({ paint, dark, light }) =>
        paint ? (
          <Creases d="M89.6 160 L91 300 M110.4 160 L109 300" dark={dark} light={light} />
        ) : (
          line("M91 162 L91 300 M109 162 L109 300", 1.2, 0.2)
        ),
    },
    wideleg: {
      parts: ["M78.5 148 Q100 151 121.5 148 L127.5 302 H101.5 L100 176 L98.5 302 H72.5 Z"],
      details: ({ accent }) => (
        <>
          <path d="M88.5 156 L85.5 300 M111.5 156 L114.5 300" stroke={accent} strokeWidth={1.4} />
          <path d="M93 152 L92 168 M107 152 L108 168 M84 153 L83.5 162 M116 153 L116.5 162" stroke={accent} strokeWidth={1.1} />
          <path d="M74 296 Q86 293 98 296 M102 296 Q114 293 126 296" stroke={accent} strokeWidth={1} fill="none" />
        </>
      ),
    },
    jeans: {
      parts: MASC_PANTS,
      details: (
        <>
          <path d="M100 158 V178" stroke={INK} strokeWidth={1.4} strokeLinecap="round" strokeOpacity={0.6} />
          {line("M91 162 L91 300 M109 162 L109 300", 1.2, 0.3)}
        </>
      ),
    },
    belt: {
      parts: ["M78 146 Q100 149.5 122 146 L122.2 153 Q100 156.5 77.8 153 Z"],
      details: ({ fill }) => (
        <rect x="95.5" y="146.6" width="9" height="7.6" rx="1.4" fill="none" stroke={buckle(fill)} strokeWidth={1.7} />
      ),
    },
    blazer: {
      parts: MASC_COAT,
      details: (
        <>
          {line("M93 91 L86 111 L91 115")}
          {line("M107 91 L114 111 L109 115")}
          <circle cx="92" cy="150" r="1.8" fill={INK} />
        </>
      ),
    },
    jacket: {
      parts: MASC_COAT,
      details: (
        <>
          {line("M74 160 H94 M106 160 H126", 1.6)}
          <rect x="77" y="108" width="12" height="9" rx="1.5" fill="none" stroke={INK} strokeWidth={1.4} />
          <rect x="111" y="108" width="12" height="9" rx="1.5" fill="none" stroke={INK} strokeWidth={1.4} />
          {line("M93 91 L82 100 L88 112 M107 91 L118 100 L112 112")}
          {line("M55 180 H65 M135 180 H145", 1.6)}
          <path
            d="M70 104 Q72 136 76 156 M130 104 Q128 136 124 156"
            stroke="#ffffff"
            strokeOpacity={0.55}
            strokeWidth={1}
            strokeDasharray="2 2"
            fill="none"
          />
        </>
      ),
    },
    leather: LEATHER,
    pumps: { ...PUMPS, scaleX: 1.08 },
    boots: { ...BOOTS, scaleX: 1.15 },
    sneakers: SNEAKERS,
    loafers: dressShoes("loafers"),
    oxfords: dressShoes("oxfords"),
    denim: DENIM,
    overcoat: { ...OVERCOAT, scaleX: 1.1 },
    bag: { ...BAG, shift: [-3.5, -3] },
    tophandle: { ...TOP_HANDLE, shift: [3.5, -3] },
    sunglasses: SUNGLASSES,
    heartsunglasses: HEART_SUNGLASSES,
    // v6 pieces were drawn on the feminine body: widen the blazer to his shoulders
    dbblazer: { ...DB_BLAZER, scaleX: 1.1 },
    suitpants: SUIT_PANTS,
    glasses: TORTOISE_GLASSES,
  },
};

// Which layer each kind of garment is drawn in.
type Layer = "shoes" | "bottom" | "top" | "belt" | "outerwear" | "purse" | "inHand" | "glasses";
/** Where a kind of garment is drawn; two pieces on the same layer can't both be worn. */
export const layerOfKind = (kind: GarmentKind) => layerOf[kind];

const layerOf: Record<GarmentKind, Layer> = {
  tee: "top",
  shell: "top",
  shirt: "top",
  dress: "top",
  skirt: "bottom",
  trousers: "bottom",
  wideleg: "bottom",
  jeans: "bottom",
  belt: "belt",
  blazer: "outerwear",
  jacket: "outerwear",
  leather: "outerwear",
  pumps: "shoes",
  boots: "shoes",
  sneakers: "shoes",
  loafers: "shoes",
  oxfords: "shoes",
  bag: "purse",
  tophandle: "inHand",
  sunglasses: "glasses",
  heartsunglasses: "glasses",
  dbblazer: "outerwear",
  denim: "outerwear",
  overcoat: "outerwear",
  suitpants: "bottom",
  glasses: "glasses",
};

/** A pressed crease on a tartan leg: a dark fold with a thin lit edge beside it (shades of the
 *  tartan's ground). */
function Creases({ d, dark, light }: { d: string; dark: string; light: string }) {
  return (
    <>
      <path d={d} stroke={dark} strokeWidth={1.1} strokeOpacity={0.9} fill="none" />
      <path d={d} transform="translate(0.8 0)" stroke={light} strokeWidth={0.5} strokeOpacity={0.8} fill="none" />
    </>
  );
}

// Bottoms whose hem reaches the floor: pumps peek out as pointed toes.
const LONG_HEMS: GarmentKind[] = ["wideleg", "suitpants"];

// ---------------------------------------------------------------------------------------------
// Patterns: lines clipped inside the garment (plaid from model_styles.html)

function Plaid() {
  const xs = Array.from({ length: 12 }, (_, i) => 50 + i * 9);
  const ys = Array.from({ length: 31 }, (_, i) => 18 + i * 10);
  return (
    <>
      {xs.map((x) => (
        <path key={`v${x}`} d={`M${x} 10 V320`} stroke={INK} strokeOpacity={0.26} strokeWidth={2.4} />
      ))}
      {ys.map((y) => (
        <path key={`h${y}`} d={`M40 ${y} H160`} stroke={INK} strokeOpacity={0.26} strokeWidth={2.4} />
      ))}
      {[54, 76, 98, 120, 142].map((x) => (
        <path key={`p${x}`} d={`M${x} 10 V320`} stroke="#c2185b" strokeOpacity={0.5} strokeWidth={1.2} />
      ))}
    </>
  );
}

// Tartans for plaid pieces whose photo shows a real cloth, keyed by the item's tagged colour.
// Each is an SVG <pattern> in model units, so it fills the garment exactly and the outlines and
// creases drawn on top stay crisp. Fabric rules for all of them: a small sett, darker checks both
// ways (darker again where they cross, like a woven check), thin lines (0.4-0.8) and overchecks
// at 50-70% opacity.
type TartanLine = { at: number; color: string; width: number; opacity: number };
export type TartanSpec = { base: string; check: string; checkWidth: number; lines: TartanLine[] };
// One repeat (sett) in model units: small, so it reads as cloth at the model's size.
const TARTAN_SETT = 12;
export const TARTANS: Partial<Record<string, TartanSpec>> = {
  // The Navy Plaid Blazer and Navy Plaid Trousers: navy ground, darker navy checks, thin mustard
  // lines, one thin red line and faint grey-blue lines per repeat.
  navy: {
    base: "#2e3a5c",
    check: "#1f2742",
    checkWidth: 4,
    lines: [
      { at: 2, color: "#8d97a8", width: 0.4, opacity: 0.5 },
      { at: 8.6, color: "#8d97a8", width: 0.4, opacity: 0.5 },
      { at: 6, color: "#c9a24a", width: 0.6, opacity: 0.7 },
      { at: 10.8, color: "#b5413a", width: 0.5, opacity: 0.6 },
    ],
  },
  // The Burgundy Plaid Trousers, from their photo: a muted wine-brown ground with darker brown
  // checks, paired pale lilac lines, a cream line and a faint rust line.
  burgundy: {
    base: "#523a35",
    check: "#3a2724",
    checkWidth: 4.5,
    lines: [
      { at: 6.4, color: "#c3aabf", width: 0.45, opacity: 0.65 },
      { at: 7.6, color: "#c3aabf", width: 0.45, opacity: 0.65 },
      { at: 1.6, color: "#e6dac6", width: 0.5, opacity: 0.55 },
      { at: 10.4, color: "#8e4a3c", width: 0.6, opacity: 0.6 },
    ],
  },
};
/** The tartan to draw for a plaid piece, if its colour has one (else the generic plaid lines). */
export const tartanOf = (color: string, pattern: Pattern) => (pattern === "plaid" ? TARTANS[color] : undefined);

/**
 * `<pattern id={id}>` for a tartan. Every piece of one tartan uses the same grid in model space,
 * so the navy blazer and trousers line up as one fabric; `transform` cancels a piece's own
 * transform (e.g. the masculine blazer's 1.1 horizontal scale). Also used by GarmentArt.
 */
export function Tartan({ id, spec, transform }: { id: string; spec: TartanSpec; transform?: string }) {
  const S = TARTAN_SETT;
  return (
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width={S} height={S} patternTransform={transform}>
        <rect width={S} height={S} fill={spec.base} />
        <rect width={spec.checkWidth} height={S} fill={spec.check} fillOpacity={0.75} />
        <rect width={S} height={spec.checkWidth} fill={spec.check} fillOpacity={0.75} />
        {spec.lines.map(({ at, color, width, opacity }) => (
          <g key={at} stroke={color} strokeWidth={width} strokeOpacity={opacity}>
            <path d={`M${at} 0 V${S}`} />
            <path d={`M0 ${at} H${S}`} />
          </g>
        ))}
      </pattern>
    </defs>
  );
}

/** The inverse of a shape's transform, so its tartan stays on the shared model-space grid. */
const untransformOf = (shape: Shape) => {
  const s = shape.scaleX ?? 1;
  const [dx, dy] = shape.shift ?? [0, 0];
  return s !== 1 || dx || dy ? `matrix(${1 / s} 0 0 1 ${-(100 * (1 - s) + dx) / s} ${-dy})` : undefined;
};

function Stripes() {
  const ys = Array.from({ length: 39 }, (_, i) => 14 + i * 8);
  return (
    <>
      {ys.map((y) => (
        <path key={y} d={`M40 ${y} H160`} stroke={INK} strokeOpacity={0.28} strokeWidth={3} />
      ))}
    </>
  );
}

const transformOf = (shape: Shape) => {
  const s = shape.scaleX ?? 1;
  const [dx, dy] = shape.shift ?? [0, 0];
  return s !== 1 || dx || dy ? `matrix(${s} 0 0 1 ${100 * (1 - s) + dx} ${dy})` : undefined;
};

function PieceView({ piece, ctx, pattern, clipId }: { piece: Piece; ctx: Ctx; pattern: Pattern; clipId: string }) {
  return (
    <>
      {render(piece.under, ctx)}
      {piece.parts.map((d) => (
        <path key={d} d={d} fill={ctx.paint ?? ctx.fill} />
      ))}
      {pattern !== "solid" && !ctx.paint && (
        <>
          <defs>
            <clipPath id={clipId}>
              {piece.parts.map((d) => (
                <path key={d} d={d} />
              ))}
            </clipPath>
          </defs>
          <g clipPath={`url(#${clipId})`}>{pattern === "plaid" ? <Plaid /> : <Stripes />}</g>
        </>
      )}
      {piece.parts.map((d) => (
        <path key={d} d={d} fill="none" {...stroke} />
      ))}
      {piece.skin?.map((d) => (
        <path key={d} d={d} fill={ctx.skin} {...stroke} />
      ))}
      {render(piece.details, ctx)}
    </>
  );
}

/** A garment's model drawing on its own, for GarmentArt thumbnails: body, sleeves and collar in
 *  the model's 200 x 330 space. `canvas` fills the open V, so it reads as the tile behind it. */
export function GarmentPiece({ kind, color, pattern, id, canvas }: { kind: GarmentKind; color: string; pattern: Pattern; id: string; canvas: string }) {
  const shape = shapes.feminine[kind];
  const tartan = tartanOf(color, pattern);
  const fill = tartan ? tartan.base : (garmentColors[color as keyof typeof garmentColors] ?? WHITE);
  const paint = tartan ? `url(#${id}-tartan)` : undefined;
  const ctx: Ctx = { fill, accent: accentOf(fill), ...shadesOf(fill), skin: canvas, id, paint, tartan, masc: true };
  return (
    <>
      {tartan && <Tartan id={`${id}-tartan`} spec={tartan} />}
      <PieceView piece={shape} ctx={ctx} pattern={pattern} clipId={id} />
      {shape.over && <PieceView piece={shape.over} ctx={ctx} pattern={pattern} clipId={`${id}-over`} />}
      {shape.collar && <PieceView piece={shape.collar} ctx={ctx} pattern={pattern} clipId={`${id}-collar`} />}
    </>
  );
}

type Worn = { shape: Shape; ctx: Ctx; pattern: Pattern; clipId: string };

function Garment({ worn }: { worn: Worn | null }) {
  if (!worn) return null;
  return (
    <g transform={transformOf(worn.shape)}>
      {worn.ctx.tartan && <Tartan id={`${worn.clipId}-tartan`} spec={worn.ctx.tartan} transform={untransformOf(worn.shape)} />}
      <PieceView piece={worn.shape} ctx={worn.ctx} pattern={worn.pattern} clipId={worn.clipId} />
      {worn.shape.over && (
        <PieceView piece={worn.shape.over} ctx={worn.ctx} pattern={worn.pattern} clipId={`${worn.clipId}-over`} />
      )}
    </g>
  );
}

function Collar({ worn }: { worn: Worn | null }) {
  const collar = worn?.shape.collar;
  if (!worn || !collar) return null;
  return (
    <g transform={transformOf(worn.shape)}>
      <PieceView piece={collar} ctx={worn.ctx} pattern={worn.pattern} clipId={`${worn.clipId}-collar`} />
    </g>
  );
}

// ---------------------------------------------------------------------------------------------
// Head, face and hair (design/model_v5/model_reference.html)

// `ears`: "own" = the masculine model's ears (Short), "reference" = the hairstyle reference's
// ears (ponytail, bun, side part, brush up), "none" = hidden under the hair.
function Head({ style, skin, ears }: { style: ModelStyle; skin: string; ears: "own" | "reference" | "none" }) {
  const neck = body[style].neck;
  return (
    <>
      {ears === "reference" && <Ears skin={skin} />}
      {ears === "own" && (
        <>
          <ellipse cx="82" cy="51" rx="3" ry="5" fill={skin} {...stroke} />
          <ellipse cx="118" cy="51" rx="3" ry="5" fill={skin} {...stroke} />
        </>
      )}
      <path
        d="M82 48 Q82 28 100 28 Q118 28 118 48 Q118 64 109 70 Q104 73.5 100 73.5 Q96 73.5 91 70 Q82 64 82 48 Z"
        fill={skin}
        {...stroke}
      />
      {/* Neck after the head, so it joins the jaw with no chin line */}
      <path d={neck.fill} fill={skin} />
      <path d={neck.sides} {...stroke} />
      <path d={neck.shadow} stroke={INK} strokeOpacity={0.18} strokeWidth={1.2} fill="none" />
    </>
  );
}

function Face({ style, brow }: { style: ModelStyle; brow: string }) {
  const fem = style === "feminine";
  const browWidth = fem ? 1.8 : 2.6;
  const lashWidth = fem ? 1.8 : 1.1;
  return (
    <>
      <path d="M88 42.5 Q93 40 97.5 42" stroke={brow} strokeWidth={browWidth} fill="none" strokeLinecap="round" />
      <path d="M102.5 42 Q107 40 112 42.5" stroke={brow} strokeWidth={browWidth} fill="none" strokeLinecap="round" />
      {[93, 107].map((cx) => (
        <g key={cx}>
          <path
            d={`M${cx - 5} 49.5 Q${cx} 45.5 ${cx + 5} 49.5 Q${cx} 53.5 ${cx - 5} 49.5 Z`}
            fill="#fff"
            stroke={INK}
            strokeWidth={0.9}
          />
          <circle cx={cx} cy="49.6" r="2.6" fill="#3a2418" />
          <circle cx={cx + 0.8} cy="48.7" r="0.8" fill="#fff" />
          <path
            d={`M${cx - 5.5} 49 Q${cx} 44.5 ${cx + 5.5} 49`}
            stroke={INK}
            strokeWidth={lashWidth}
            fill="none"
            strokeLinecap="round"
          />
        </g>
      ))}
      <path
        d="M99.5 54 Q98.3 58.5 100.6 59"
        stroke={INK}
        strokeWidth={1.1}
        fill="none"
        strokeLinecap="round"
        strokeOpacity={0.7}
      />
      {fem ? (
        <>
          <path
            d="M95 63.2 Q97.5 61.6 100 62.6 Q102.5 61.6 105 63.2 Q100 67.2 95 63.2 Z"
            fill="#c4566a"
            stroke={INK}
            strokeWidth={0.9}
          />
          <circle cx="88.5" cy="57.5" r="3.6" fill="#c2185b" fillOpacity={0.16} />
          <circle cx="111.5" cy="57.5" r="3.6" fill="#c2185b" fillOpacity={0.16} />
        </>
      ) : (
        <>
          <path d="M95 63.5 Q100 66.5 105 63.5" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
          <path d="M96.5 63.4 Q100 62.6 103.5 63.4" stroke="#7a4a36" strokeWidth={1} fill="none" />
        </>
      )}
    </>
  );
}

// The masculine Short hair, the one style still drawn here (the others are in ./hairstyles).
function ShortHair({ color }: { color: HairSpec }) {
  return (
    <>
      <path d="M81.5 47 Q79 24 100 22 Q121 23 118.5 47 Q117 37 112 34 Q100 37 88 34 Q83 37 81.5 47 Z" fill={color.hair} {...stroke} />
      <path
        d="M88 30 Q96 25 106 25.5 Q113 26.5 115.5 31 M85 37 Q84 41 83.5 44 M116 37 Q116.5 41 117 44"
        stroke={color.strand}
        strokeWidth={1.4}
        fill="none"
        strokeLinecap="round"
      />
    </>
  );
}

// Plain base layers for an empty Top / Bottom slot, so the model is never drawn bare.
// (An empty Top slot gets the white tee instead; see `whiteTee` in Model.)
const baseShapes: Record<ModelStyle, { bottom: Shape }> = {
  feminine: {
    bottom: { parts: ["M78 138 Q100 142 122 138 L124 180 H101.5 L100 170 L98.5 180 H76 Z"] },
  },
  masculine: {
    bottom: { parts: ["M79 148 H121 L123 188 H101.5 L100 178 L98.5 188 H77 Z"] },
  },
};

// ---------------------------------------------------------------------------------------------

interface Props {
  style: ModelStyle;
  skinTone: SkinTone;
  /** Defaults to Brown, the only colour with lighter ends. */
  hairColor?: HairColor;
  /** The chosen hairstyle for each body; the model wears the one for `style`. */
  hairstyles?: Partial<Hairstyles>;
  outfit: ModelOutfit;
  className?: string;
}

export default function Model({ style, skinTone, hairColor = DEFAULT_HAIR, hairstyles = DEFAULT_HAIRSTYLES, outfit, className }: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const b = body[style];
  const masc = style === "masculine";
  const hair = hairSpec(hairColor);
  // Short is drawn here (ShortHair); every other style comes from ./hairstyles.
  const hairstyle = hairstyleFor(style, hairstyles);
  const styled = hairLayers(hairstyle, { hair: hair.hair, hi: hair.strand, ends: hair.ends }, `model-${uid}-hair`);
  const ears = styled ? (styled.ears ? "reference" : "none") : masc ? "own" : "none";

  // Draw by garment kind, not by slot, so e.g. a bag or sunglasses in "Accessory" lands right.
  const byLayer: Partial<Record<Layer, ClothingItem>> = {};
  for (const item of outfit) byLayer[layerOf[item.kind]] ??= item;
  const wearingDress = byLayer.top?.kind === "dress";
  if (wearingDress) delete byLayer.bottom; // a dress covers the bottom slot
  const longHem = !!byLayer.bottom && LONG_HEMS.includes(byLayer.bottom.kind);

  const wear = (layer: Layer): Worn | null => {
    const item = byLayer[layer];
    if (!item) return null;
    const tartan = tartanOf(item.color, item.pattern);
    const fill = tartan ? tartan.base : (garmentColors[item.color] ?? "#ffffff");
    const shape = item.kind === "pumps" && longHem ? POINTED_PUMPS : shapes[style][item.kind];
    const clipId = `model-${uid}-${layer}`;
    const paint = tartan ? `url(#${clipId}-tartan)` : undefined;
    const ctx: Ctx = { fill, accent: accentOf(fill), ...shadesOf(fill), skin: skinTone, id: clipId, paint, tartan, masc };
    return { shape, ctx, pattern: item.pattern, clipId };
  };
  const base = (which: "bottom"): Worn => ({
    shape: baseShapes[style][which],
    ctx: { fill: BASE, accent: BASE, dark: BASE, light: BASE, skin: skinTone, id: `model-${uid}-base-${which}`, masc },
    pattern: "solid",
    clipId: `model-${uid}-base-${which}`,
  });

  const shoes = wear("shoes");
  const outerwear = wear("outerwear");
  // No top worn (including with the outerwear hidden or removed): each body's white tee, with
  // shoulders, short sleeves and a crew neckline, so the arms and neck join the body as they do
  // under any other top. Under a blazer or coat the masculine model shows it in the V; the
  // feminine model keeps her bare V (drawn over it by the collar).
  const whiteTee: Worn = {
    shape: shapes[style].tee,
    ctx: { fill: WHITE, accent: accentOf(WHITE), ...shadesOf(WHITE), skin: skinTone, id: `model-${uid}-tee`, masc },
    pattern: "solid",
    clipId: `model-${uid}-tee`,
  };
  const top = wear("top") ?? whiteTee;
  const bottom = wearingDress ? null : (wear("bottom") ?? base("bottom"));
  const fitted = outerwear?.shape.fitted ? { shape: outerwear.shape, hem: outerwear.shape.fitted.hem } : null;
  const underClip = `model-${uid}-under`;
  // What shows in an open V: the top worn under the outerwear (bare skin when there's none).
  if (outerwear && (byLayer.top || (masc && top === whiteTee))) {
    outerwear.ctx.inner = byLayer.top
      ? { fill: garmentColors[byLayer.top.color] ?? WHITE, kind: byLayer.top.kind }
      : { fill: WHITE, kind: "tee" };
  }

  // Describe only what's drawn (e.g. not a bottom hidden under a dress), in outfit order.
  const drawn = new Set(Object.values(byLayer));
  const names = outfit
    .filter((i) => drawn.has(i))
    .map((i) => i.name.toLowerCase());
  const list = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  const label = `Drawing of a ${style} model with ${hairstyleInfo(style, hairstyle).phrase}, wearing ${list ?? "a plain base layer"}`;

  return (
    <svg viewBox="0 0 200 330" role="img" aria-label={label} className={className ?? "block h-full w-full"}>
      <ellipse cx="100" cy="316" rx="50" ry="7" fill={INK} fillOpacity={0.12} />

      {styled?.back}

      {/* legs and arms, which show under short hems and sleeveless tops */}
      {[...b.legs, ...b.arms].map((d) => (
        <path key={d} d={d} fill={skinTone} {...stroke} />
      ))}
      {/* skin under the tops, so a neckline or armhole shows the body and the neck meets it */}
      <path d={CHEST[style]} fill={skinTone} />

      {/* shoes (bare feet when none) */}
      {shoes ? (
        <Garment worn={shoes} />
      ) : (
        <>
          <ellipse cx="92" cy="302" rx="6" ry="3.5" fill={skinTone} {...stroke} />
          <ellipse cx="108" cy="302" rx="6" ry="3.5" fill={skinTone} {...stroke} />
        </>
      )}

      {/* Under fitted outerwear, the bottom, top (or dress) and belt only show inside its body
          (the V, the front) and below its side hem. */}
      {fitted && (
        <defs>
          <clipPath id={underClip}>
            {fitted.shape.parts.map((d) => (
              <path key={d} d={d} transform={transformOf(fitted.shape)} />
            ))}
            <rect x="0" y={fitted.hem} width="200" height={330 - fitted.hem} />
          </clipPath>
        </defs>
      )}
      <g clipPath={fitted ? `url(#${underClip})` : undefined}>
        <Garment worn={bottom} />
        <Garment worn={top} />
        <Garment worn={wear("belt")} />
      </g>
      <Garment worn={outerwear} />
      <Garment worn={wear("purse")} />

      {b.hands.map((h) => (
        <ellipse key={h.cx} {...h} fill={skinTone} {...stroke} />
      ))}

      <Garment worn={wear("inHand")} />

      <Head style={style} skin={skinTone} ears={ears} />
      <Collar worn={top} />
      <Collar worn={outerwear} />
      <Face style={style} brow={hair.hair} />
      <Garment worn={wear("glasses")} />
      {styled ? styled.front : <ShortHair color={hair} />}
    </svg>
  );
}

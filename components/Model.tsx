import { useId } from "react";
import { buckleColor as buckle, garmentColors } from "@/lib/colors";
import { riseOf, tuckOf, type ClothingItem, type GarmentKind, type Hem, type ModelStyle, type Pattern, type Rise, type Tuck } from "@/lib/types";
import { LANDMARKS, lengthY, type Landmark, type Length } from "./landmarks";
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
  // `open`: the open front of a jacket, where the top under it shows.
  fitted?: { hem: number; open?: string };
  behind?: Draw; // drawn before the arms (a bag tucked under the arm)
  // A cropped top: the skin between its hem and the waistband, drawn before the bottom.
  midriff?: { fill: string; sides: string };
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

// Shared pieces of geometry. Heights come from the body landmarks (./landmarks); the x positions
// in each template are its cut on that body (they follow the body's arms and hips).

// Tops and dresses join the arms. The arms are drawn first; each top's sides then follow the
// arm's inner edge (LANDMARKS armInner), overlapping it by ARM_OVERLAP from the armpit down the
// chest, so arm and torso always touch. Under a sleeve, a side follows the sleeve's inner seam
// instead, so no extra outline shows on the sleeve.
const ARM_OVERLAP = 1.2;
const armX = (style: ModelStyle, y: number) => {
  const [[x0, y0], [x1, y1], [x2, y2]] = LANDMARKS[style].armInner;
  return y <= y1 ? x0 + ((x1 - x0) * (y - y0)) / (y1 - y0) : x1 + ((x2 - x1) * (y - y1)) / (y2 - y1);
};
const r1 = (n: number) => Math.round(n * 10) / 10;
type Pt = [number, number];

/** Where the waistband of the bottom being worn sits: its top edge's y at the sides and its left
 *  corner x (the right corner mirrors it). Tops are tucked in exactly there; belts sit on it. */
type Waist = { y: number; x: number };
// The waistband's top edge dips this much at the centre front (it curves over the body).
const DIP: Record<ModelStyle, number> = { feminine: 4, masculine: 3 };
const mx = (x: number) => r1(200 - x);

type Seg = { to: Pt; c?: Pt };
/**
 * A symmetric garment from its left outline. `top` runs from `start` (left) across to its mirror;
 * `segs` run down the left side from `start` (each a line, or a curve through `c`); the right side
 * mirrors them; `hem` closes from the right side's end to the left side's end.
 */
function symmetric(top: string, start: Pt, segs: Seg[], hem: string) {
  const m = ([x, y]: Pt) => `${mx(x)} ${r1(y)}`;
  const at = ([x, y]: Pt) => `${r1(x)} ${r1(y)}`;
  const down = segs.map((s) => (s.c ? `Q${m(s.c)} ${m(s.to)}` : `L${m(s.to)}`)).join(" ");
  const up = segs
    .map((s, i) => {
      const to = i ? segs[i - 1].to : start;
      return s.c ? `Q${at(s.c)} ${at(to)}` : `L${at(to)}`;
    })
    .reverse()
    .join(" ");
  return `${top} ${down} ${hem} ${up} Z`;
}

const mirrorPath = (d: string) =>
  d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x: string, y: string) => `${r1(200 - Number(x))} ${y}`);
/** A left-side path (written with point pairs only, no H/V) and its mirror. */
const sleevePair = (d: string) => [d, mirrorPath(d)];

// Tops -------------------------------------------------------------------------------------------
// The shoulder seam sits at the edge of the shoulder, on the arm's outer curve; the shoulder line
// rises from there to the base of the neck. Crew neck: close around the base of the neck.
const shoulderSeam = (style: ModelStyle): Pt => {
  const L = LANDMARKS[style];
  return [L.x.shoulder, r1(L.y.shoulder + 5.4)];
};
const armpit = (style: ModelStyle): Pt => [LANDMARKS[style].x.armpit, LANDMARKS[style].y.armpit];
// The armhole seam curves from the shoulder seam down to the armpit.
const armholeCurve = (style: ModelStyle): Pt => [r1(LANDMARKS[style].x.armpit - 0.2), r1(LANDMARKS[style].y.shoulder + 9.4)];
// The sleeveless shell's shoulder is narrower, so its armhole curves in from there to the arm.
const shellShoulder = (style: ModelStyle): Pt => [r1(LANDMARKS[style].x.armpit + 3.4), r1(LANDMARKS[style].y.shoulder + 2.8)];
const shellArmholeCurve = (style: ModelStyle): Pt => [r1(LANDMARKS[style].x.armpit + 4), r1(LANDMARKS[style].y.shoulder + 11)];

function shoulders(style: ModelStyle, neck: string, at: Pt = shoulderSeam(style)) {
  const [sx, sy] = at;
  const { x, y } = LANDMARKS[style];
  const s = (n: number) => r1(y.shoulder + n);
  return `M${sx} ${sy} C${r1(sx + 3)} ${s(0.8)} ${r1(sx + 14)} ${s(0.2)} ${x.neck} ${s(0.2)} ${neck} C${mx(sx + 14)} ${s(0.2)} ${mx(sx + 3)} ${s(0.8)} ${mx(sx)} ${sy}`;
}
const crewNeck = (style: ModelStyle) => {
  const { x, y } = LANDMARKS[style];
  return `Q100 ${r1(y.shoulder + 5.4)} ${mx(x.neck)} ${r1(y.shoulder + 0.2)}`;
};
// The crew's rib: a thin line in a darker shade of the top, just inside the neckline.
const crewRib = (style: ModelStyle) => (ctx: Ctx) => {
  const { x, y } = LANDMARKS[style];
  const n = r1(x.neck - 0.8);
  return line(`M${n} ${r1(y.shoulder + 1.6)} Q100 ${r1(y.shoulder + 8.2)} ${mx(n)} ${r1(y.shoulder + 1.6)}`, 0.8, 1, mix(ctx.fill, 0, 0.13));
};

/**
 * A top's sides below the armpit, and its hem. The sides overlap the arm down the chest to `hugTo`
 * (so arm and body touch), then:
 * - tucked: in to the waistband of the bottom being worn, at its width, the hem following its curve;
 * - cropped: ending a little above the waistband, so a thin strip of skin shows;
 * - untucked: hanging a little past the waistband, slightly wider than it, with a straight hem or
 *   a curved shirt tail.
 * Feminine: a soft curve in at the natural waist (and out again over the hip below it);
 * masculine: nearly straight.
 */
function topSides(style: ModelStyle, w: Waist, tuck: Tuck, hemCut: Hem, hugTo?: number) {
  const L = LANDMARKS[style].y;
  const fem = style === "feminine";
  const hug = [L.armpit + 4, L.armpit + 10, hugTo ?? L.bust].map((y): Seg => ({ to: [r1(armX(style, y) - ARM_OVERLAP), y] }));
  const nip: Seg = { c: [70.4, L.waist - 11], to: [76.8, L.waist - 5] };
  if (tuck === "cropped") {
    const y = r1(w.y - 5);
    const x = r1(w.x - 0.8);
    const segs: Seg[] = !fem
      ? [...hug, { c: [69.8, r1(y - 14)], to: [x, y] }]
      : y <= L.waist
        ? [...hug, { c: [70.6, r1(y - 10)], to: [x, y] }]
        : [...hug, nip, { c: [77.4, r1((L.waist - 5 + y) / 2)], to: [x, y] }];
    // Skin between the top's hem and the waistband (drawn before the bottom, which covers its foot).
    const midriff = {
      fill: `M${x} ${r1(y - 1)} L${w.x} ${r1(w.y + 1.5)} Q100 ${r1(w.y + DIP[style] + 1.5)} ${mx(w.x)} ${r1(w.y + 1.5)} L${mx(x)} ${r1(y - 1)} Z`,
      sides: `M${x} ${y} L${w.x} ${w.y} M${mx(x)} ${y} L${mx(w.x)} ${w.y}`,
    };
    return { segs, hem: `Q100 ${r1(y + 2)} ${x} ${y}`, midriff };
  }
  if (tuck === "untucked") {
    const y = r1(w.y + 8);
    const x = r1(w.x - 1.6);
    const segs: Seg[] = fem
      ? [...hug, nip, { c: [76.4, r1((L.waist - 5 + y) / 2 + 2)], to: [x, y] }]
      : [...hug, { c: [69.4, r1(y - 12)], to: [x, y] }];
    const hem =
      hemCut === "curved"
        ? `C${mx(x + 2)} ${r1(y + 5)} ${mx(x + 12)} ${r1(y + 7)} 100 ${r1(y + 7)} C${r1(x + 12)} ${r1(y + 7)} ${r1(x + 2)} ${r1(y + 5)} ${x} ${y}`
        : `Q100 ${r1(y + 2)} ${x} ${y}`;
    return { segs, hem };
  }
  const end: Pt = [w.x, r1(w.y + 0.6)];
  const segs: Seg[] = !fem
    ? [...hug, { c: [69.8, w.y - 14], to: end }]
    : w.y <= L.waist + 2
      ? [...hug, { c: [70.6, L.waist - 10], to: end }]
      : [...hug, nip, { c: [77.6, L.waist + 4], to: end }];
  // Tucked in: the hem follows the waistband's curve, just over its top edge.
  return { segs, hem: `Q100 ${r1(w.y + DIP[style] + 0.6)} ${w.x} ${r1(w.y + 0.6)}`, tucked: true };
}

/** What a top template is given: the body, the waistband it meets, and the item's choices. */
type TopFit = { style: ModelStyle; waist: Waist; tuck: Tuck; hem?: Hem };

function topBody(f: TopFit, top: string, start: Pt, first: Seg[], hemCut: Hem, hugTo?: number) {
  const sides = topSides(f.style, f.waist, f.tuck, f.hem ?? hemCut, hugTo);
  const w = f.waist;
  return {
    d: symmetric(top, start, [...first, ...sides.segs], sides.hem),
    midriff: "midriff" in sides ? sides.midriff : undefined,
    // Small folds where the top is tucked into the waistband.
    folds: sides.tucked
      ? tuckFolds(
          `M${r1(w.x + 8)} ${w.y - 7} Q${r1(w.x + 10)} ${w.y - 3} ${r1(w.x + 9)} ${r1(w.y + 0.8)} M${mx(w.x + 8)} ${w.y - 7} Q${mx(w.x + 10)} ${w.y - 3} ${mx(w.x + 9)} ${r1(w.y + 0.8)}`,
        )
      : null,
  };
}

/**
 * A sleeve on the left arm (the right mirrors it): from the shoulder seam down the arm to `end`
 * below the armpit, then across to the inner seam and back up to the armpit. Each body's cut
 * follows its arm: `cap`/`upper`/`out` are the outer edge, `inner` the inner hem corner, `seam`
 * the armhole seam (all x).
 */
type SleeveCut = { cap: number; upper: number; out: number; inner: number; seam: number; seamC: number };
function sleeve(style: ModelStyle, k: SleeveCut, end: number, innerEnd: number) {
  const { y } = LANDMARKS[style];
  const [sx, sy] = shoulderSeam(style);
  return `M${sx} ${sy} Q${k.cap} ${r1(y.shoulder + 8.6)} ${k.upper} ${y.armpit + 2} L${k.out} ${r1(end)} L${k.inner} ${r1(innerEnd)} L${k.seam} ${y.armpit} Q${k.seamC} ${y.shoulder + 8} ${sx} ${sy} Z`;
}
// Fitted short sleeves: to mid-bicep, only a little wider than the arm and following its angle.
const TEE_SLEEVE: Record<ModelStyle, SleeveCut> = {
  feminine: { cap: 61.8, upper: 60, out: 59.6, inner: 70, seam: 72, seamC: 72.6 },
  masculine: { cap: 58.8, upper: 57.2, out: 56.8, inner: 67.6, seam: 69.6, seamC: 70.2 },
};
const SLEEVE_HEM_X: Record<ModelStyle, [number, number]> = { feminine: [60.2, 69.4], masculine: [57.4, 67] };
// A short-sleeve shirt: a little roomier, with a turned-back cuff (the white shirts' photos).
const SHIRT_SHORT_SLEEVE: Record<ModelStyle, SleeveCut & { cuffOut: number; cuffIn: number }> = {
  feminine: { cap: 61.2, upper: 59.2, out: 58.6, inner: 70.2, seam: 72, seamC: 72.6, cuffOut: 58.8, cuffIn: 70.4 },
  masculine: { cap: 58.4, upper: 56.4, out: 55.8, inner: 67.8, seam: 69.6, seamC: 70.2, cuffOut: 56, cuffIn: 68 },
};
// Long sleeves to the wrist, with a buttoned cuff.
const SHIRT_LONG_SLEEVE: Record<ModelStyle, SleeveCut & { elbow: number; cuff: [number, number, number, number] }> = {
  feminine: { cap: 61.6, upper: 59.8, out: 58.8, inner: 67.1, elbow: 69.9, seam: 72, seamC: 72.6, cuff: [58.8, 67.15, 66.8, 58.6] },
  masculine: { cap: 58.6, upper: 56.8, out: 55.9, inner: 64.9, elbow: 67.9, seam: 70, seamC: 70.6, cuff: [55.9, 64.95, 64.7, 55.7] },
};

function tee(f: TopFit): Shape {
  const { style } = f;
  const { y } = LANDMARKS[style];
  const body = topBody(f, shoulders(style, crewNeck(style)), shoulderSeam(style), [{ c: armholeCurve(style), to: armpit(style) }], "straight");
  const [ho, hi] = SLEEVE_HEM_X[style];
  return {
    parts: [...sleevePair(sleeve(style, TEE_SLEEVE[style], y.armpit + 12.4, y.armpit + 13.6)), body.d],
    midriff: body.midriff,
    details: (ctx) => (
      <>
        {crewRib(style)(ctx)}
        {line(`M${ho} ${y.armpit + 10.4} L${hi} ${y.armpit + 11.6} M${mx(ho)} ${y.armpit + 10.4} L${mx(hi)} ${y.armpit + 11.6}`, 0.7, 0.8, mix(ctx.fill, 0, 0.13))}
        {body.folds}
      </>
    ),
  };
}

function shell(f: TopFit): Shape {
  const at = shellShoulder(f.style);
  const body = topBody(f, shoulders(f.style, crewNeck(f.style), at), at, [{ c: shellArmholeCurve(f.style), to: armpit(f.style) }], "straight");
  return { parts: [body.d], midriff: body.midriff, details: (ctx) => <>{crewRib(f.style)(ctx)}{body.folds}</> };
}

const SHIRT_COLLAR: Record<ModelStyle, Piece> = {
  feminine: {
    under: ({ skin }) => <path d="M94 84 L100 99 L106 84 Z" fill={skin} />,
    parts: ["M93.5 82 L85.5 97 L97.5 94 L100 99 Z", "M106.5 82 L114.5 97 L102.5 94 L100 99 Z"],
  },
  masculine: {
    under: ({ skin }) => <path d="M92 84 L100 99 L108 84 Z" fill={skin} />,
    parts: ["M91.5 82 L83.5 97 L97 94 L100 99 Z", "M108.5 82 L116.5 97 L103 94 L100 99 Z"],
  },
};

/** Button-up: open collar, placket and buttons down to the waistband. */
function shirt(f: TopFit, long: boolean): Shape {
  const { style, waist: w } = f;
  const L = LANDMARKS[style];
  const v = L.y.shoulder + 16; // the open collar's V
  const body = topBody(f, shoulders(style, `L100 ${v} L${mx(L.x.neck)} ${r1(L.y.shoulder + 0.2)}`), shoulderSeam(style), [{ c: armholeCurve(style), to: armpit(style) }], "curved", L.y.armpit + 18);
  let sleeves: string[];
  if (long) {
    const k = SHIRT_LONG_SLEEVE[style];
    const cuffEnd = L.y.wrist + 1.4;
    const end = cuffEnd - 7.4;
    const d = sleeve(style, { ...k, inner: k.elbow }, end, L.armInner[1][1]).replace(` L${k.elbow} `, ` L${k.inner} ${r1(end)} L${k.elbow} `);
    const [a, b, c, e] = k.cuff;
    sleeves = [...sleevePair(d), ...sleevePair(`M${a} ${r1(end - 1)} L${b} ${r1(end - 1)} L${c} ${r1(cuffEnd)} L${e} ${r1(cuffEnd)} Z`)];
  } else {
    const k = SHIRT_SHORT_SLEEVE[style];
    const end = L.y.armpit + 13.4;
    sleeves = [
      ...sleevePair(sleeve(style, k, end, end + 1.4)),
      ...sleevePair(`M${k.cuffOut} ${r1(end - 4.8)} L${k.cuffIn} ${r1(end - 3.4)} L${k.inner} ${r1(end + 1.4)} L${k.out} ${r1(end)} Z`),
    ];
  }
  const lastButton = f.tuck === "untucked" ? w.y + 2 : w.y - 12;
  const buttons = [0, 1, 2, 3].map((i) => r1(v + 6 + (i * (lastButton - v - 6)) / 3));
  const ex = style === "feminine" ? [62.6, 63.4, 63] : [60, 61, 60.6];
  const a = L.y.armpit;
  return {
    parts: [...sleeves, body.d],
    midriff: body.midriff,
    details: (
      <>
        {line(`M100 ${v} V${f.tuck === "untucked" ? r1(w.y + 14) : w.y}`, 1.2, 0.45)}
        {buttons.map((y) => (
          <circle key={y} cx="100" cy={y} r="1.2" fill={INK} fillOpacity={0.6} />
        ))}
        {body.folds}
        {long && line(`M${ex[0]} ${a + 12} Q${ex[1]} ${a + 30} ${ex[2]} ${a + 50} M${mx(ex[0])} ${a + 12} Q${mx(ex[1])} ${a + 30} ${mx(ex[2])} ${a + 50}`, 1.1, 0.22)}
      </>
    ),
    collar: SHIRT_COLLAR[style],
  };
}

// Dresses ----------------------------------------------------------------------------------------
// Both are drawn per body, shifted with its arms (`o`: how much further out this body's armpit is).
const armShift = (style: ModelStyle) => r1(LANDMARKS[style].x.armpit - LANDMARKS.feminine.x.armpit);

/**
 * The slip dress (its photo): spaghetti straps, a V neckline, a bias-cut body that skims the bust,
 * nips in at the waist and flows over the hips to `hemY` (the knee by default), no waist seam,
 * and a satin sheen.
 */
function slipDress(style: ModelStyle, hemY: number): Shape {
  const { y } = LANDMARKS[style];
  const o = armShift(style);
  const X = (x: number) => r1(x + o);
  const a = y.armpit;
  const top = `M${X(68.6)} ${a} Q${X(76)} ${r1(a - 3.4)} ${X(83)} ${r1(a - 1.6)} Q${X(92)} ${r1(a + 0.6)} 100 ${a + 9} Q${mx(X(92))} ${r1(a + 0.6)} ${mx(X(83))} ${r1(a - 1.6)} Q${mx(X(76))} ${r1(a - 3.4)} ${mx(X(68.6))} ${a}`;
  const hug = [a + 4, a + 10].map((yy): Seg => ({ to: [r1(armX(style, yy) - ARM_OVERLAP), yy] }));
  const segs: Seg[] = [
    ...hug,
    { c: [X(70.6), y.waist - 14], to: [X(77.2), y.waist - 2] },
    { c: [X(75.4), y.waist + 12], to: [X(74.4), y.hip + 4] },
    { c: [X(72.6), y.midThigh], to: [X(70), hemY] },
  ];
  const hem = `Q${mx(X(85))} ${r1(hemY + 3.6)} 100 ${r1(hemY + 1.6)} Q${X(85)} ${r1(hemY + 3.6)} ${X(70)} ${hemY}`;
  const s = y.shoulder;
  // Skin between the arms and the chest above the neckline (bare shoulders).
  const shouldersSkin = `M${X(68)} ${r1(s + 4.2)} Q${X(70)} ${s + 2} ${X(75)} ${r1(s + 2.6)} L${X(93)} ${r1(s + 0.4)} L${mx(X(93))} ${r1(s + 0.4)} L${mx(X(75))} ${r1(s + 2.6)} Q${mx(X(70))} ${s + 2} ${mx(X(68))} ${r1(s + 4.2)} L${mx(X(68))} ${a + 4} L${X(68)} ${a + 4} Z`;
  const strap = `M${X(83)} ${r1(a - 1.4)} L${X(84.6)} ${r1(s + 1.8)} M${mx(X(83))} ${r1(a - 1.4)} L${mx(X(84.6))} ${r1(s + 1.8)}`;
  return {
    under: ({ skin }) => <path d={shouldersSkin} fill={skin} />,
    parts: [symmetric(top, [X(68.6), a], segs, hem)],
    details: ({ fill, dark }) => (
      <>
        {line(strap, 2.4)}
        {line(strap, 1, 1, fill)}
        {/* bias drape and a satin sheen */}
        {line(`M${X(88)} ${y.waist + 2} Q${X(86)} ${y.waist + 42} ${X(84)} ${r1(hemY - 4)}`, 0.8, 0.5, dark)}
        <path
          d={`M${X(86.4)} ${a + 14} Q${X(83.4)} ${y.waist + 12} ${X(84.8)} ${r1(hemY - 26)} M${mx(X(87))} ${y.waist + 8} Q${mx(X(84.6))} ${y.waist + 38} ${mx(X(86))} ${r1(hemY - 12)}`}
          stroke={mix(fill, 255, 0.5)}
          strokeWidth={1.6}
          strokeOpacity={0.8}
          strokeLinecap="round"
          fill="none"
        />
      </>
    ),
  };
}

/** A sleeveless shift dress: crew neck, straight through the body to a waist seam, then a slight
 *  A-line skirt to `hemY`. */
function shiftDress(style: ModelStyle, hemY: number): Shape {
  const { y } = LANDMARKS[style];
  const at = shellShoulder(style);
  const seamY = y.waist + 2;
  const lx = r1(armX(style, seamY) - ARM_OVERLAP + 2.5);
  const hug = [y.armpit + 4, 122, seamY - 6].map((yy): Seg => ({ to: [r1(armX(style, yy) - ARM_OVERLAP), yy] }));
  const segs: Seg[] = [{ c: shellArmholeCurve(style), to: armpit(style) }, ...hug, { to: [lx, seamY] }, { to: [r1(lx - 10), hemY] }];
  return {
    parts: [symmetric(shoulders(style, crewNeck(style), at), at, segs, `Q100 ${r1(hemY + 6)} ${r1(lx - 10)} ${hemY}`)],
    details: (ctx) => (
      <>
        {crewRib(style)(ctx)}
        {line(`M${r1(lx + 0.4)} ${seamY} Q100 ${seamY + 4} ${mx(lx + 0.4)} ${seamY}`, 1.4, 0.5)}
      </>
    ),
  };
}
// A belt over a dress sits at the natural waist.
const dressWaist = (style: ModelStyle): Waist => ({ y: LANDMARKS[style].y.waist, x: r1(77.1 + armShift(style)) });

// Bottoms ----------------------------------------------------------------------------------------
// Each bottom is its left side outline from the natural waist to the hem, plus the hem and inner
// legs (from the right hem corner round to the left one). Its rise cuts the side at the waistband:
// high at the natural waist, mid at the top of the hips; the legs keep their length.
type BottomDef = { side: Pt[]; lower: string; details?: (c: Ctx, w: Waist) => React.ReactNode };

/** x of a side outline at y (extended past its ends along the nearest segment). */
function xAt(side: Pt[], y: number) {
  let i = 0;
  while (i < side.length - 2 && y > side[i + 1][1]) i++;
  const [x0, y0] = side[i];
  const [x1, y1] = side[i + 1];
  return x0 + ((x1 - x0) * (y - y0)) / (y1 - y0);
}
const RISE_AT: Record<Rise, Landmark> = { high: "waist", mid: "highHip" };
const waistOf = (style: ModelStyle, def: BottomDef, rise: Rise): Waist => {
  const y = LANDMARKS[style].y[RISE_AT[rise]];
  return { y, x: r1(xAt(def.side, y)) };
};
/** A curve across the bottom `dy` below the waistband's top edge, side to side. */
function across(style: ModelStyle, def: BottomDef, w: Waist, dy: number) {
  const y = r1(w.y + dy);
  const x = r1(xAt(def.side, y));
  return `M${x} ${y} Q100 ${r1(y + DIP[style])} ${mx(x)} ${y}`;
}
function bottomShape(style: ModelStyle, def: BottomDef, rise: Rise): Shape {
  const w = waistOf(style, def, rise);
  const segs = def.side.filter(([, y]) => y > w.y + 0.5).map((to): Seg => ({ to }));
  const d = symmetric(`M${w.x} ${w.y} Q100 ${w.y + DIP[style]} ${mx(w.x)} ${w.y}`, [w.x, w.y], segs, def.lower);
  return {
    parts: [d],
    // A thin waistband: one line about 3.5 below the top edge.
    details: (c) => (
      <>
        {line(across(style, def, w, 3.5), 0.9, 0.9, c.accent)}
        {def.details?.(c, w)}
      </>
    ),
  };
}

const fly = (w: Waist, to = 14, opacity = 0.4) => line(`M100 ${r1(w.y + 3.5)} V${r1(w.y + to)}`, 1.1, opacity);
const slantPockets = (w: Waist) =>
  line(`M${r1(w.x + 2.4)} ${r1(w.y + 3.6)} L${r1(w.x + 5.6)} ${r1(w.y + 15)} M${mx(w.x + 2.4)} ${r1(w.y + 3.6)} L${mx(w.x + 5.6)} ${r1(w.y + 15)}`, 1.1, 0.35);
const scoopPockets = (w: Waist) =>
  line(
    `M${r1(w.x + 11)} ${r1(w.y + 3.8)} Q${r1(w.x + 10)} ${r1(w.y + 10)} ${r1(w.x + 0.8)} ${r1(w.y + 11.5)} M${mx(w.x + 11)} ${r1(w.y + 3.8)} Q${mx(w.x + 10)} ${r1(w.y + 10)} ${mx(w.x + 0.8)} ${r1(w.y + 11.5)}`,
    1.1,
    0.5,
  );
const jFly = (w: Waist) => line(`M97 ${r1(w.y + 3.8)} V${r1(w.y + 14)} Q97 ${r1(w.y + 17)} 100 ${r1(w.y + 17.4)}`, 1, 0.5);

/** Each bottom template's cut on each body: the side's x at the waist, just below it and at the
 *  hem, and where the legs part (below the hip). */
type LegCut = { waistX: number; belowX: number; below: number; hemX: number; crotch: number; inner: number };
const LEG_CUTS: Record<"slim" | "wide" | "soft", Record<ModelStyle, LegCut>> = {
  slim: { feminine: { waistX: 78, belowX: 79, below: 12, hemX: 83, crotch: 8, inner: 2.5 }, masculine: { waistX: 79, belowX: 79, below: 0, hemX: 84, crotch: 6, inner: 2 } },
  wide: { feminine: { waistX: 78, belowX: 77.4, below: 8, hemX: 71, crotch: 10, inner: 2 }, masculine: { waistX: 79, belowX: 78.5, below: 4, hemX: 72.5, crotch: 6, inner: 1.5 } },
  soft: { feminine: { waistX: 78, belowX: 77.6, below: 8, hemX: 71.5, crotch: 12, inner: 2.5 }, masculine: { waistX: 79, belowX: 78.6, below: 6, hemX: 72, crotch: 8, inner: 2.5 } },
};
function legs(style: ModelStyle, cut: LegCut, hemY: number): Pick<BottomDef, "side" | "lower"> {
  const { y } = LANDMARKS[style];
  const side: Pt[] = cut.below ? [[cut.waistX, y.waist], [cut.belowX, y.waist + cut.below], [cut.hemX, hemY]] : [[cut.waistX, y.waist], [cut.hemX, hemY]];
  const lower = `L${100 + cut.inner} ${hemY} L100 ${y.hip + cut.crotch} L${100 - cut.inner} ${hemY} L${cut.hemX} ${hemY}`;
  return { side, lower };
}

function trousers(style: ModelStyle, hemY: number): BottomDef {
  const fem = style === "feminine";
  const { y } = LANDMARKS[style];
  return {
    ...legs(style, LEG_CUTS.slim[style], hemY),
    // Slim, tapered leg (the plaid trousers' photos). A tartan pair gets a pressed crease.
    details: ({ paint, dark, light }, w) => (
      <>
        {fem && line(`M100 ${y.hip + 12} V${hemY - 2}`, 1.2, 0.35)}
        {fly(w)}
        {slantPockets(w)}
        {paint ? (
          <Creases d={fem ? `M89.6 ${w.y + 14} L90.3 ${hemY - 2} M110.4 ${w.y + 14} L109.7 ${hemY - 2}` : `M89.6 ${w.y + 12} L91 ${hemY - 2} M110.4 ${w.y + 12} L109 ${hemY - 2}`} dark={dark} light={light} />
        ) : (
          !fem && line(`M91 ${w.y + 14} L91 ${hemY - 2} M109 ${w.y + 14} L109 ${hemY - 2}`, 1.2, 0.2)
        )}
      </>
    ),
  };
}
function jeans(style: ModelStyle, hemY: number): BottomDef {
  const fem = style === "feminine";
  const { y } = LANDMARKS[style];
  const [a, b] = fem ? [88, 87.4] : [89, 88.6];
  return {
    ...legs(style, LEG_CUTS.slim[style], hemY),
    details: ({ light }, w) => (
      <>
        {line(`M${a} ${y.hip + 2} Q${b} ${y.midThigh + 4} ${a + 1} ${y.knee + 14} M${200 - a} ${y.hip + 2} Q${mx(b)} ${y.midThigh + 4} ${199 - a} ${y.knee + 14}`, 3, 0.55, light)}
        {jFly(w)}
        {scoopPockets(w)}
        {line(fem ? `M90 ${y.hip + 12} L90.5 ${hemY - 2} M110 ${y.hip + 12} L109.5 ${hemY - 2}` : `M91 ${w.y + 18} L91 ${hemY - 2} M109 ${w.y + 18} L109 ${hemY - 2}`, 1.2, 0.3)}
      </>
    ),
  };
}
// High-waisted wide-leg trousers to the floor, front pleats and pressed creases.
function wideLeg(style: ModelStyle, hemY: number): BottomDef {
  const fem = style === "feminine";
  return {
    ...legs(style, LEG_CUTS.wide[style], hemY),
    details: ({ accent }, w) => (
      <>
        <path d={fem ? `M88 ${w.y + 12} L85 ${hemY - 2} M112 ${w.y + 12} L115 ${hemY - 2}` : `M88.5 ${w.y + 8} L85.5 ${hemY - 2} M111.5 ${w.y + 8} L114.5 ${hemY - 2}`} stroke={accent} strokeWidth={fem ? 1.3 : 1.4} />
        <path d={`M93 ${w.y + 4} L92 ${w.y + 20} M107 ${w.y + 4} L108 ${w.y + 20}`} stroke={accent} strokeWidth={1.1} />
        {!fem && <path d={`M74 ${hemY - 6} Q86 ${hemY - 9} 98 ${hemY - 6} M102 ${hemY - 6} Q114 ${hemY - 9} 126 ${hemY - 6}`} stroke={accent} strokeWidth={1} fill="none" />}
      </>
    ),
  };
}
/** The v6 grey suit's trousers: wide legs to the floor with pressed creases. Drawn once (on the
 *  feminine landmarks) and worn as is on both bodies, as in the v6 reference. */
function suitTrousers(_style: ModelStyle, hemY: number): BottomDef {
  const { y } = LANDMARKS.feminine;
  const crotch = y.hip + 22;
  return {
    side: [[77, y.waist + 2], [78, y.hip - 2], [70, hemY]],
    lower: `L102 ${hemY} L100 ${crotch} L98 ${hemY} L70 ${hemY}`,
    details: ({ dark, light }) => (
      <>
        <path d={`M88.5 ${crotch - 4} L85 ${hemY - 2} M111.5 ${crotch - 4} L115 ${hemY - 2}`} stroke={dark} strokeWidth={1.3} />
        <path d={`M89.5 ${crotch - 4} L86.5 ${hemY - 2} M110.5 ${crotch - 4} L113.5 ${hemY - 2}`} stroke={light} strokeWidth={0.8} />
      </>
    ),
  };
}
/** The grey drawstring trousers (their photo): soft jersey, wide legs to the floor, a gathered
 *  waist with a tied cord. */
function drawstringTrousers(style: ModelStyle, hemY: number): BottomDef {
  const { y } = LANDMARKS[style];
  const def: BottomDef = legs(style, LEG_CUTS.soft[style], hemY);
  def.details = function DrawstringWaist(c: Ctx, w: Waist) {
    const span = 100 - w.x;
    const xs = Array.from({ length: Math.floor((2 * span - 6) / 3) + 1 }, (_, i) => r1(w.x + 3 + i * 3));
    const dipAt = (x: number) => DIP[style] * (1 - ((x - 100) / span) ** 2);
    const cord = mix(c.fill, 255, 0.5);
    const y0 = r1(w.y + DIP[style] + 2);
    const cords = `M98.8 ${y0} Q97.6 ${y0 + 7} 96.6 ${y0 + 15} M101.2 ${y0} Q102.6 ${y0 + 7} 103.6 ${y0 + 16}`;
    return (
      <>
        {line(xs.map((x) => `M${x} ${r1(w.y + 0.8 + dipAt(x))} v2.4`).join(" "), 0.6, 0.6, c.dark)}
        <path d={cords} stroke={INK} strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d={cords} stroke={cord} strokeWidth={1} fill="none" strokeLinecap="round" />
        {line(`M86 ${r1(w.y + 12)} Q84.4 ${y.knee + 4} 82.4 ${hemY - 4} M114 ${r1(w.y + 12)} Q115.6 ${y.knee + 4} 117.6 ${hemY - 4} M92 ${r1(w.y + 30)} Q91.4 ${y.knee + 24} 90.6 ${hemY - 4} M108 ${r1(w.y + 30)} Q108.6 ${y.knee + 24} 109.4 ${hemY - 4}`, 0.9, 0.55, c.dark)}
        {line(across(style, def, w, 7), 0.6, 0.6, c.dark)}
      </>
    );
  };
  return def;
}
// Knee-length pleated skirt (the mauve-grey skirt's photo): a slight A-line, pleats all round.
function skirt(style: ModelStyle, hemY: number): BottomDef {
  const { y } = LANDMARKS[style];
  const [wx, hx] = style === "feminine" ? [78, 69.5] : [79, 70];
  // The pleats meet the hem evenly spaced, mirrored about the centre front.
  const left = Array.from({ length: 5 }, (_, i) => r1(hx + 4 + (i * (200 - 2 * hx - 8)) / 8));
  const bottoms = [...left, ...left.slice(0, 4).reverse().map(mx)];
  return {
    side: [[wx, y.waist], [hx, hemY]],
    lower: `Q100 ${hemY + 6} ${hx} ${hemY}`,
    details: (_c, w) => {
      const tops = bottoms.map((_, i) => r1(w.x + 4 + (i * (2 * (100 - w.x) - 8)) / 8));
      return pleats(tops, bottoms, w.y + 8, hemY + 1);
    },
  };
}
// Plain shorts for an empty Bottom slot, so the model is never drawn bare.
function baseShorts(style: ModelStyle): BottomDef {
  const { y } = LANDMARKS[style];
  const [wx, hx, h] = style === "feminine" ? [78, 76, 20] : [79, 77, 18];
  const hemY = y.hip + h;
  return { side: [[wx, y.waist], [hx, hemY]], lower: `L101.5 ${hemY} L100 ${y.hip + 10 - (style === "feminine" ? 0 : 2)} L98.5 ${hemY} L${hx} ${hemY}` };
}

// Belts sit on the waistband that's drawn (or at the natural waist over a dress).
function beltShape(style: ModelStyle, w: Waist): Shape {
  const { x, y } = w;
  const d = DIP[style];
  return {
    parts: [`M${r1(x - 1.4)} ${r1(y - 0.4)} Q100 ${r1(y + d - 0.4)} ${mx(x - 1.4)} ${r1(y - 0.4)} L${mx(x - 1.6)} ${r1(y + 5.6)} Q100 ${r1(y + d + 5.6)} ${r1(x - 1.6)} ${r1(y + 5.6)} Z`],
    details: ({ fill }) => (
      <rect x="95.5" y={r1(y + d / 2 - 1.4)} width="9" height="8" rx="1.5" fill="none" stroke={buckle(fill)} strokeWidth={1.6} />
    ),
  };
}
/** The black sash belt (its photo): a wide fabric band tied in a knot, two ends hanging. */
function sashShape(style: ModelStyle, w: Waist): Shape {
  const { x, y } = w;
  const d = DIP[style];
  const k = r1(y + d * (1 - ((88 - 100) / (100 - x)) ** 2));
  return {
    parts: [
      `M${r1(x - 1.6)} ${r1(y - 2)} Q100 ${r1(y + d - 2)} ${mx(x - 1.6)} ${r1(y - 2)} L${mx(x - 1.8)} ${r1(y + 7)} Q100 ${r1(y + d + 7)} ${r1(x - 1.8)} ${r1(y + 7)} Z`,
      `M86 ${r1(k + 5)} L81.4 ${r1(k + 27)} L86.8 ${r1(k + 28.4)} L89.6 ${r1(k + 7)} Z`,
      `M90.2 ${r1(k + 6)} L94.2 ${r1(k + 25)} L98.8 ${r1(k + 23.4)} L92.8 ${r1(k + 5)} Z`,
      `M84.4 ${r1(k - 2.6)} L92.2 ${r1(k - 2.2)} L93 ${r1(k + 7.4)} L84 ${r1(k + 7)} Z`,
    ],
    details: ({ accent }) => (
      <>
        {line(`M${r1(x)} ${r1(y + 2.5)} Q100 ${r1(y + d + 2.5)} ${mx(x)} ${r1(y + 2.5)}`, 0.7, 0.6, accent)}
        {line(`M86 ${r1(k)} Q88.4 ${r1(k + 2.6)} 91.6 ${r1(k + 1)} M84.8 ${r1(k + 12)} L83.6 ${r1(k + 24)}`, 0.7, 0.6, accent)}
      </>
    ),
  };
}

/** Skin under the tops, from shoulder to shoulder: a scoop, V or armhole shows the body, and
 *  the neck always meets it. Kept just under the shoulder line so it never shows above a top. */
const CHEST: Record<ModelStyle, string> = {
  feminine: "M75 87.4 L93 84.4 L107 84.4 L125 87.4 L130 112 L70 112 Z",
  masculine: "M73 87.4 L91 84.4 L109 84.4 L127 87.4 L132 112 L68 112 Z",
};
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

/** Boots whose shaft ends at `top`. */
function boots(top: number): Shape {
  return {
  parts: [
    `M85 ${top} L99 ${top} L98 300 Q99 310 95 312 L80 312 Q76 312 78 307 L86 298 Z`,
    `M101 ${top} L115 ${top} L113 298 L121 307 Q123 312 119 312 L104 312 Q100 310 101 300 Z`,
  ],
  details: line(`M85.5 ${top + 8} H98.8 M101.2 ${top + 8} H114.7`, 1.2, 0.35),
  };
}

const SNEAKERS: Shape = {
  parts: [
    "M83 298 H99 V308 Q99 314 93 314 H75 Q70 314 73 308 Q78 304 83 302 Z",
    "M101 298 H117 V302 Q122 304 127 308 Q130 314 125 314 H107 Q101 314 101 308 Z",
  ],
  details: sleevePair("M72.6 309 L99 309 L99 311.4 Q99 314 96 314 L75 314 Q71.6 314 72.6 309 Z").map((d) => (
    <path key={d} d={d} fill={WHITE} {...stroke} strokeWidth={1.6} />
  )),
};

// Platform sneakers (their photo): a black mesh upper on a thick white platform with a black stripe.
const PLATFORM_UPPER = "M84 293 L99 293 L99 304.6 L72.6 304.6 Q73 300.6 78 298.6 Q82.4 297 84 293 Z";
const PLATFORM_SOLE = "M72 304.6 L99.4 304.6 L99.4 314.6 L74 314.6 Q71.2 314.6 71.4 311.6 Z";
const PLATFORMS: Shape = {
  parts: sleevePair(PLATFORM_UPPER),
  details: ({ light }) => (
    <>
      {line("M78 302.6 L84 296.6 M82 303.4 L89 296.2 M86.6 303.6 L93.6 296.4 M91.4 303.6 L97.4 297.4 M122 302.6 L116 296.6 M118 303.4 L111 296.2 M113.4 303.6 L106.4 296.4 M108.6 303.6 L102.6 297.4", 0.5, 0.7, light)}
      {sleevePair(PLATFORM_SOLE).map((d) => (
        <path key={d} d={d} fill={WHITE} {...stroke} strokeWidth={1.6} />
      ))}
      {line("M71.6 309.6 L99.4 309.6 M100.6 309.6 L128.4 309.6", 1.8)}
    </>
  ),
};

// Over-the-knee boots (their photo): soft black suede to above the knee, slim almond toe.
function tallBoots(top: number): Shape {
  return {
  parts: sleevePair(`M84.2 ${top} Q91.4 ${r1(top - 1.8)} 98.8 ${top} L98.2 297 Q99 310 95 312 L80 312 Q76 312 78 307 L86 298 L85.2 262 Z`),
  details: ({ light }) => line(`M89 ${r1(top + 5.6)} L89.4 290 M111 ${r1(top + 5.6)} L110.6 290`, 1.6, 0.3, light),
  };
}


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

// Shoulder bag on a short strap: the strap goes over the shoulder and the bag sits tucked under
// the arm at about rib height, behind the arm (`behind` is drawn before the arms).
const BAG: Shape = {
  behind: ({ fill, dark }) => (
    <>
      <path d="M49 110 L62 110 Q65 110 65 113 L65 127 Q65 130 62 130 L49 130 Q46 130 46 127 L46 113 Q46 110 49 110 Z" fill={fill} {...stroke} />
      {line("M46 117 L65 117", 1.2, 0.8, dark)}
      <circle cx="52" cy="119.6" r="1.3" fill={GOLD} stroke={INK} strokeWidth={0.6} />
    </>
  ),
  parts: [],
  details: ({ fill }) => (
    <>
      {line("M72 85.6 Q64 88 61 98 L59.6 110.4", 2.6)}
      {line("M72 85.6 Q64 88 61 98 L59.6 110.4", 1.2, 1, fill)}
    </>
  ),
};

/**
 * The slate bucket bag (its photo): a soft bucket with a gathered top, a silver ring at each side
 * and a long strap worn across the body, from the bag at the hip up to the opposite shoulder.
 */
function crossbody(shoulder: Pt): Shape {
  const ring = "#c9ccd1";
  const strap = `M89.4 162.4 L${shoulder[0]} ${shoulder[1]}`;
  return {
    parts: ["M70.4 165 Q80 167.4 89.6 165 L90.8 187.4 Q91 190.4 88 190.4 L72 190.4 Q69 190.4 69.2 187.4 Z"],
    details: ({ fill, dark, light }) => (
      <>
        <path d="M70.4 165 Q80 161.6 89.6 165 Q80 167.4 70.4 165 Z" fill={dark} {...stroke} strokeWidth={1.2} />
        {line("M74 167.2 L73.6 189 M86 167.2 L86.4 189", 0.7, 0.45, dark)}
        {line("M71.6 172 Q71.4 180 72 186", 1.6, 0.55, light)}
        {line("M69.4 185 Q80 186.6 90.6 185", 0.9, 0.5, dark)}
        {line(strap, 2.8)}
        {line(strap, 1.4, 1, fill)}
        {[70.6, 89.4].map((x) => (
          <g key={x}>
            <circle cx={x} cy="163.6" r="1.8" fill="none" stroke={INK} strokeWidth={1.7} />
            <circle cx={x} cy="163.6" r="1.8" fill="none" stroke={ring} strokeWidth={0.9} />
          </g>
        ))}
      </>
    ),
  };
}

// The tan tote (its photo), held in the model's left hand (viewer's right): a soft bucket shape,
// wider at the top, with two rolled handles, a hanging tag and a small stud.
const TOP_HANDLE: Shape = {
  under: ({ dark }) => (
    <>
      {line("M128.6 199.4 Q132.6 182 137 199.4 M138 199.4 Q142.4 182 146.4 199.4", 3.4)}
      {line("M128.6 199.4 Q132.6 182 137 199.4 M138 199.4 Q142.4 182 146.4 199.4", 1.6, 1, dark)}
    </>
  ),
  parts: ["M123.6 199 L151.4 199 L148.4 224.4 Q148.2 226.4 145.8 226.4 L129.2 226.4 Q126.8 226.4 126.6 224.4 Z"],
  details: ({ dark }) => (
    <>
      {line("M131 201 L130.2 210.6 L132.4 212", 0.9, 0.8, dark)}
      <rect x="143.2" y="203" width="1.8" height="1.8" fill={INK} />
      {line("M133 220.6 L142 220.6", 0.6, 0.6, INK)}
    </>
  ),
};

// v5 leather jacket (masculine reference; scaled in for the feminine shoulders)
// The black biker (its photo): open, nipped at the waist, zips at the front edges, chest and cuffs.
function leather(H: number): Shape {
  return {
  fitted: { hem: H, open: `M91 86 L109 86 L109 ${H + 1} L91 ${H + 1} Z` },
  parts: [
    "M66 84 Q53 90 52.5 112 L51.5 180 L66.5 180 L69 122 Z",
    "M134 84 Q147 90 147.5 112 L148.5 180 L133.5 180 L131 122 Z",
    `M66 84 L93 89 L92 ${H - 1} L74 ${H} Q71.4 ${H - 19} 72.4 128 Q68.6 110 66 84 Z`,
    `M134 84 L107 89 L108 ${H - 1} L126 ${H} Q128.6 ${H - 19} 127.6 128 Q131.4 110 134 84 Z`,
  ],
  details: ({ accent }) => (
    <>
      <path d={`M92.6 92 L92 ${H - 3} M112 104 L122.6 99.6 M53 170 L56 160 M147 170 L144 160`} stroke="#c9ccd1" strokeWidth={1.6} strokeDasharray=".6 .5" fill="none" />
      <path d={`M73 ${H - 5} H92 M108 ${H - 5} H127`} stroke={accent} strokeWidth={1.2} />
      <path d={`M91 92 L90.5 ${H - 3} M109 92 L109.5 ${H - 3}`} stroke={accent} strokeWidth={1} strokeDasharray="2 1.6" />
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
      <path d="M78 120 Q83 118 88 121" stroke={accent} strokeWidth={1.1} fill="none" />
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
}

// Denim jacket: the leather jacket's cropped cut, with a point collar, chest flap pockets,
// shank buttons, yokes, waistband and cuffs, top-stitched in copper.
const STITCH = "#c9893a";
function denim(H: number): Shape {
  return {
  fitted: { hem: H + 1, open: `M91 86 L109 86 L109 ${H + 2} L91 ${H + 2} Z` },
  parts: [
    "M66 84 Q54 90 53.5 112 L52.6 180 L66.6 180 L69 122 Z",
    "M134 84 Q146 90 146.5 112 L147.4 180 L133.4 180 L131 122 Z",
    `M66 84 L93 89 L92.4 ${H} L72.2 ${r1(H + 0.6)} Q69.6 124 66 84 Z`,
    `M134 84 L107 89 L107.6 ${H} L127.8 ${r1(H + 0.6)} Q130.4 124 134 84 Z`,
  ],
  details: ({ dark, light }) => (
    <>
      {/* yokes and front panel seams */}
      <path d="M68 104 Q80 100.5 92 103 M132 104 Q120 100.5 108 103" stroke={dark} strokeWidth={1.1} fill="none" />
      <path d={`M81 117 L82.2 ${r1(H - 6.4)} M119 117 L117.8 ${r1(H - 6.4)}`} stroke={dark} strokeWidth={1} fill="none" />
      {/* waistband and cuffs */}
      <path d={`M71.6 ${H - 6} L92.5 ${r1(H - 6.4)} M128.4 ${H - 6} L107.5 ${r1(H - 6.4)}`} stroke={dark} strokeWidth={1.2} />
      <path d="M51.8 170 H66.7 M133.3 170 H148.2" stroke={dark} strokeWidth={1.2} />
      {/* copper top-stitching */}
      <path
        d={`M90.6 92 L90.3 ${H - 2} M109.4 92 L109.7 ${H - 2} M69 106 Q80 102.5 91 105 M131 106 Q120 102.5 109 105 M72.6 ${r1(H - 2.8)} H91.2 M127.4 ${r1(H - 2.8)} H108.8`}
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
      <path d={`M57 100 Q55.5 122 56.5 150 M143 100 Q144.5 122 143.5 150 M74 120 Q75.6 ${H - 20} 77 ${H - 10} M126 120 Q124.4 ${H - 20} 123 ${H - 10}`} stroke={light} strokeWidth={2.2} strokeOpacity={0.55} fill="none" strokeLinecap="round" />
    </>
  ),
  collar: {
    parts: ["M93 86 L79.5 84 L77 96.5 L89 100 Z", "M107 86 L120.5 84 L123 96.5 L111 100 Z"],
    details: ({ dark }) => (
      <path d="M80.5 87 L78.6 95.4 L88.3 98.2 M119.5 87 L121.4 95.4 L111.7 98.2" stroke={dark} strokeWidth={0.8} fill="none" />
    ),
  },
  };
}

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
        {inner.kind === "shirt" || inner.kind === "shortshirt" ? (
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
function dbBlazer(H: number): Shape {
  const c = r1(133 + ((H - 133) * 19) / 42);
  return {
  fitted: { hem: H },
  parts: [
    `M70 84 Q84 88 94 84.5 L106 84.5 Q116 88 130 84 L128.5 101 Q121 118 119.5 133 Q123.5 ${c} 124.5 ${H} Q112 ${H + 3} 100 ${H + 3} Q88 ${H + 3} 75.5 ${H} Q76.5 ${c} 80.5 133 Q79 118 71.5 101 Z`,
  ],
  // princess seams, front edge of the overlap, flap pockets, breast welt
  details: ({ fill, paint, dark }) => (
    <>
      <path
        d={`M84 104 Q82.5 120 86 134 Q87.5 ${c} 86.5 ${H + 1} M116 104 Q117.5 120 114 134 Q112.5 ${c} 113.5 ${H + 1}`}
        stroke={dark}
        strokeWidth={1}
        fill="none"
      />
      <path d={`M100 121 Q101.5 ${r1((121 + H + 3) / 2 + 0.5)} 102.5 ${H + 3}`} stroke={INK} strokeWidth={1.2} fill="none" />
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
}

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
function overcoat(H: number): Shape {
  const c = r1(140 + ((H - 140) * 50) / 94);
  return {
  fitted: { hem: H },
  parts: [
    `M70 84 Q84 88 94 84.5 L106 84.5 Q116 88 130 84 L128.5 101 Q125.5 120 125.2 140 Q125.6 ${c} 128 ${H} Q100 ${H + 4} 72 ${H} Q74.4 ${c} 74.8 140 Q74.5 120 71.5 101 Z`,
  ],
  details: ({ fill, paint, dark }) => (
    <>
      <path d={`M100.5 118 Q101.5 ${r1(118 + ((H + 2.5 - 118) * 58) / 118.5)} 102 ${H + 2.5}`} stroke={INK} strokeWidth={1.2} fill="none" />
      <path d={`M86 106 Q84.5 140 86.5 ${H + 1} M114 106 Q115.5 140 113.5 ${H + 1}`} stroke={dark} strokeWidth={0.9} fill="none" />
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
}

// Charcoal double-breasted peacoat (its photo): hip-length, gently fitted, flaring a little to
// the hem; wide notch lapels, six silver buttons, slash pockets, long sleeves.
const SILVER = "#b9bcc0";
function peacoat(H: number): Shape {
  const c = r1(134 + ((H - 134) * 26) / 48);
  return {
  fitted: { hem: H },
  parts: [
    `M70 84 Q84 88 94 84.5 L106 84.5 Q116 88 130 84 L128.5 101 Q123.5 118 122.6 134 Q126 ${c} 128 ${H} Q100 ${H + 4} 72 ${H} Q74 ${c} 77.4 134 Q76.5 118 71.5 101 Z`,
  ],
  details: ({ dark }) => (
    <>
      <path d={`M100 112 Q101 ${r1(112 + ((H + 2.6 - 112) * 38) / 72.6)} 101.6 ${r1(H + 2.6)}`} stroke={INK} strokeWidth={1.2} fill="none" />
      <path d={`M85 104 Q83.6 120 86.4 134 Q85 ${c} 84.2 ${r1(H + 1.6)} M115 104 Q116.4 120 113.6 134 Q115 ${c} 115.8 ${r1(H + 1.6)}`} stroke={dark} strokeWidth={1} fill="none" />
      <path d="M79.4 146 L82.2 161 M120.6 146 L117.8 161" stroke={INK} strokeWidth={1.8} strokeLinecap="round" />
      {[118, 132, 146].flatMap((y) => [90.4, 109.6].map((x) => (
        <g key={`${x}-${y}`}>
          <circle cx={x} cy={y} r="2" fill={SILVER} stroke={INK} strokeWidth={0.7} />
          <circle cx={x - 0.6} cy={y - 0.6} r=".6" fill="#ffffff" fillOpacity={0.7} />
        </g>
      )))}
    </>
  ),
  over: {
    parts: [
      "M70 84 Q59.5 88 59 106 L58 184 L67.5 184 L69.5 128 Q70.5 110 71.5 101 Z",
      "M130 84 Q140.5 88 141 106 L142 184 L132.5 184 L130.5 128 Q129.5 110 128.5 101 Z",
    ],
    details: ({ dark }) => (
      <path d="M64 120 Q63.5 140 63 160 M136 120 Q136.5 140 137 160 M58.4 177 L67.6 177 M132.4 177 L141.6 177" stroke={dark} strokeWidth={0.9} fill="none" />
    ),
  },
  collar: {
    under: (ctx) => <OpenV ctx={ctx} tip={112} chain={false} />,
    parts: [
      "M93.5 83 L100 112 L85 101 L77 92 L80.6 86.4 L86.8 89.6 L89 84.8 Z",
      "M106.5 83 L100 112 L115 101 L123 92 L119.4 86.4 L113.2 89.6 L111 84.8 Z",
    ],
    details: ({ light }) => <path d="M90.6 89 L98.4 108 M109.4 89 L101.6 108" stroke={light} strokeWidth={0.8} />,
  },
  };
}

/**
 * The red bomber (its photo): a ribbed stand collar, centre zip, a ribbed waistband gathering the
 * hem at the hip so the body blouses a little above it, roomy long sleeves puffing above ribbed
 * cuffs, an angled welt pocket each side, a zip pocket on the left sleeve and the white patches
 * (the 42 roundels and BRITAIN down the front).
 */
function bomber(style: ModelStyle): Shape {
  const X = (x: number) => r1(x + LANDMARKS[style].x.shoulder - LANDMARKS.feminine.x.shoulder); // his arms sit further out
  const b = LANDMARKS[style].y.highHip - 1; // top of the rib waistband
  const ce = LANDMARKS[style].y.wrist; // end of the cuffs
  const cs = ce - 9.6;
  const p = b - (LANDMARKS.feminine.y.highHip - 1); // pockets at hip height
  const body = `M${X(66.5)} 87.6 Q80 84 91 84.4 L109 84.4 Q120 84 ${mx(X(66.5))} 87.6 L${mx(X(68.4))} 100 Q${mx(X(69))} 126 ${mx(X(70.6))} ${b - 5} Q${mx(X(72))} ${b - 1} ${mx(X(73.8))} ${b} L${X(73.8)} ${b} Q${X(72)} ${b - 1} ${X(70.6)} ${b - 5} Q${X(69)} 126 ${X(68.4)} 100 Z`;
  const band = `M${X(73.8)} ${b - 0.6} L${mx(X(73.8))} ${b - 0.6} L${mx(X(74.4))} ${b + 8} Q100 ${b + 10} ${X(74.4)} ${b + 8} Z`;
  const sleeve = `M${X(66.5)} 87.6 Q${X(57)} 90 ${X(55.8)} 108 L${X(55)} ${cs - 8} Q${X(54.4)} ${cs - 2} ${X(57.6)} ${cs} L${X(67.4)} ${cs} Q${X(69.4)} ${cs - 5} ${X(69.4)} ${cs - 11} L${X(70.6)} 120 Q${X(70)} 100 ${X(68.4)} 96 Z`;
  const cuff = `M${X(57.6)} ${cs - 0.6} L${X(67.4)} ${cs - 0.6} L${X(66.8)} ${ce} L${X(58.4)} ${ce} Z`;
  const ribs = (x0: number, x1: number, y0: number, y1: number, step = 2) =>
    Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => `M${r1(x0 + i * step)} ${y0} L${r1(x0 + i * step)} ${y1}`).join(" ");
  const sp = [X(57.4), X(64.6)].map(mx); // the sleeve pocket, on the wearer's left arm
  return {
    parts: [band, body],
    details: ({ dark }) => (
      <>
        {line(ribs(X(75.4), mx(X(75.4)), b + 1, b + 7.6, 2.2), 0.6, 0.7, dark)}
        {/* welt pockets */}
        <path d={`M${X(76)} ${140 + p} L${X(81)} ${127 + p} M${mx(X(76))} ${140 + p} L${mx(X(81))} ${127 + p}`} stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        <path d={`M${X(76)} ${140 + p} L${X(81)} ${127 + p} M${mx(X(76))} ${140 + p} L${mx(X(81))} ${127 + p}`} stroke={dark} strokeWidth={0.8} strokeLinecap="round" />
        {/* centre zip */}
        <path d={`M100 89 L100 ${b + 8.6}`} stroke={SILVER} strokeWidth={2} strokeDasharray=".6 .6" />
        {line(`M100 89 L100 ${b + 8.6}`, 0.5)}
        <rect x="98.8" y="89.6" width="2.4" height="4.2" rx=".6" fill={SILVER} stroke={INK} strokeWidth={0.5} />
        {/* white patches */}
        <circle cx={X(84)} cy="104" r="4.2" fill={WHITE} stroke={INK} strokeWidth={0.6} />
        <text x={X(84)} y="105.6" textAnchor="middle" fontSize="4.4" fontWeight="700" fontFamily="sans-serif" fill={INK}>
          42
        </text>
        <rect x={r1(mx(X(84)) - 6)} y="103" width="12" height="2.4" fill={WHITE} stroke={INK} strokeWidth={0.4} />
        <circle cx={mx(X(84))} cy="104.2" r="2.6" fill={WHITE} stroke={INK} strokeWidth={0.5} />
        <text transform="translate(104.6 97) rotate(90)" fontSize="3.6" fontWeight="700" letterSpacing=".7" fontFamily="sans-serif" fill={WHITE}>
          BRITAIN
        </text>
        {[[X(79), 116, 6, 3.4], [X(80), 122, 4, 6], [X(78.6), 131, 7, 2.6]].map(([x, y, w, h]) => (
          <rect key={`${x}-${y}`} x={x} y={y + p / 2} width={w} height={h} fill={WHITE} stroke={INK} strokeWidth={0.4} />
        ))}
      </>
    ),
    over: {
      parts: [...sleevePair(sleeve), ...sleevePair(cuff)],
      details: ({ fill, dark }) => (
        <>
          {line(`${ribs(X(58.6), X(66.6), cs + 0.6, ce - 0.8)} ${ribs(mx(X(66.6)), mx(X(58.6)), cs + 0.6, ce - 0.8)}`, 0.6, 0.7, dark)}
          {line(`M${X(59)} 120 Q${X(58.6)} 140 ${X(59.6)} ${cs - 6} M${mx(X(59))} 120 Q${mx(X(58.6))} 140 ${mx(X(59.6))} ${cs - 6}`, 0.9, 0.5, dark)}
          <path d={`M${sp[1]} 100 L${sp[0]} 99.2 L${r1(sp[0] - 0.4)} 110.4 L${r1(sp[1] - 0.2)} 111 Z`} fill={fill} {...stroke} strokeWidth={0.9} />
          {line(`M${r1(sp[1] + 0.2)} 101.6 L${r1(sp[0] - 0.2)} 100.9`, 1, 1, SILVER)}
          {line(`M${r1(sp[1] + 1.6)} 104 L${r1(sp[1] + 1.6)} 108.6 M${r1(sp[1] + 3)} 104 L${r1(sp[1] + 3)} 108.6`, 0.7, 0.6, dark)}
        </>
      ),
    },
    collar: {
      parts: ["M89.6 82.6 Q100 86.6 110.4 82.6 L111 89.4 Q100 94 89 89.4 Z"],
      details: ({ dark }) => line(ribs(91, 109, 85.6, 89.6), 0.6, 0.7, dark),
    },
  };
}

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

/** Oversized tortoiseshell sunglasses (their photo): soft geometric frames in dark brown
 *  tortoise and brown gradient lenses. Also used by GarmentArt. `id` must be unique. */
export function TortoiseShades({ id }: { id: string }) {
  const outer = "M82.2 44.2 Q90 41.6 98.6 43.6 Q99.6 50 96.6 55.2 Q93.6 57.6 88.4 57.2 Q83.2 56.6 81.8 51.4 Q81 47 82.2 44.2 Z";
  const inner = "M84 45.6 Q90.4 43.6 97 45 Q97.6 50.2 95.2 53.8 Q92.8 55.6 88.6 55.4 Q84.6 55 83.6 51 Q83 47.6 84 45.6 Z";
  const lens = (mirror: boolean) => (
    <g transform={mirror ? "translate(200 0) scale(-1 1)" : undefined}>
      <path d={inner} fill={`url(#${id}-lens)`} />
      <path d={`${outer} ${inner}`} fill={`url(#${id})`} fillRule="evenodd" />
      <path d={outer} fill="none" stroke={INK} strokeWidth={1} strokeLinejoin="round" />
      <path d={inner} fill="none" stroke={INK} strokeWidth={0.6} strokeOpacity={0.6} />
      <path d="M85.6 50.6 L88.6 46.4" stroke="#ffffff" strokeOpacity={0.5} strokeWidth={0.9} strokeLinecap="round" />
      <path d="M82 45.4 L79.8 46.2" stroke={`url(#${id})`} strokeWidth={1.8} strokeLinecap="round" />
    </g>
  );
  return (
    <>
      <defs>
        <pattern id={id} patternUnits="userSpaceOnUse" width="6" height="5">
          <rect width="6" height="5" fill="#3d241f" />
          <ellipse cx="1.4" cy="1.3" rx="1.3" ry=".9" fill="#9d7568" />
          <ellipse cx="4.4" cy="3.6" rx="1.2" ry=".8" fill="#6b4232" />
          <ellipse cx="4.6" cy="1" rx=".7" ry=".5" fill="#c79a6b" />
          <ellipse cx="1.4" cy="4" rx=".8" ry=".5" fill="#6b4232" />
        </pattern>
        <linearGradient id={`${id}-lens`} gradientUnits="userSpaceOnUse" x1="0" y1="44" x2="0" y2="56">
          <stop offset="0" stopColor="#4a2a1c" stopOpacity={0.92} />
          <stop offset="1" stopColor="#8a5a3c" stopOpacity={0.35} />
        </linearGradient>
      </defs>
      {lens(false)}
      {lens(true)}
      <path d="M98.6 46.2 Q100 44.8 101.4 46.2" fill="none" stroke={INK} strokeWidth={2.6} strokeLinecap="round" />
      <path d="M98.6 46.2 Q100 44.8 101.4 46.2" fill="none" stroke={`url(#${id})`} strokeWidth={1.4} strokeLinecap="round" />
    </>
  );
}

const SUNGLASSES: Shape = { parts: [], details: ({ id, fill }) => <SquareShades id={`${id}-lens`} frame={fill} /> };
const HEART_SUNGLASSES: Shape = { parts: [], details: ({ id, fill }) => <HeartShades id={`${id}-lens`} frame={fill} /> };

// The frames are always tortoiseshell, whatever colour the item is tagged.
const TORTOISE_GLASSES: Shape = { parts: [], details: ({ id }) => <TortoiseFrames id={`${id}-tort`} /> };
const TORTOISE_SHADES: Shape = { parts: [], details: ({ id }) => <TortoiseShades id={`${id}-tort`} /> };

// Pieces drawn the same whatever the outfit, per body (the templates below use them).
const shapes: Record<ModelStyle, Partial<Record<GarmentKind, Shape>>> = {
  feminine: {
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
    pumps: PUMPS,
    sneakers: { ...SNEAKERS, scaleX: 0.9 },
    platforms: { ...PLATFORMS, scaleX: 0.9 },
    loafers: dressShoes("loafers"),
    oxfords: dressShoes("oxfords"),
    bag: BAG,
    crossbody: crossbody([124.6, 86.6]),
    tophandle: TOP_HANDLE,
    sunglasses: SUNGLASSES,
    heartsunglasses: HEART_SUNGLASSES,
    tortoiseshades: TORTOISE_SHADES,
    glasses: TORTOISE_GLASSES,
  },
  masculine: {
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
    pumps: { ...PUMPS, scaleX: 1.08 },
    sneakers: SNEAKERS,
    platforms: PLATFORMS,
    loafers: dressShoes("loafers"),
    oxfords: dressShoes("oxfords"),
    bag: { ...BAG, shift: [-2.4, 0] },
    crossbody: crossbody([126.8, 86.6]),
    tophandle: { ...TOP_HANDLE, shift: [3.5, -3] },
    sunglasses: SUNGLASSES,
    heartsunglasses: HEART_SUNGLASSES,
    tortoiseshades: TORTOISE_SHADES,
    glasses: TORTOISE_GLASSES,
  },
};

// Garment templates ------------------------------------------------------------------------------
// One base template per garment type. An item only customises it through its colour (and
// pattern), length (a landmark), rise (bottoms), tuck (tops) and details (an untucked top's hem);
// an item added through Add a piece gets its category's template (lib/colors defaultKind).

/** What a template is given to draw one item on one body. */
type Wear = { style: ModelStyle; waist: Waist; rise: Rise; tuck: Tuck; hem?: Hem; hemY: number };
type Template = {
  /** Default length; an item can choose another landmark. */
  length?: Length;
  /** Whose landmarks the length is measured on: tailored outerwear and boots are drawn once on
   *  one body and widened for the other, so they keep that body's lengths on both. */
  lengthOn?: ModelStyle;
  /** Bottoms: the outline, so the waistband (where tops tuck in and belts sit) is known. */
  bottom?: (style: ModelStyle, hemY: number) => BottomDef;
  draw: (w: Wear) => Shape;
};
const widened = (shape: Shape, style: ModelStyle, scale: Partial<Record<ModelStyle, number>>): Shape =>
  scale[style] ? { ...shape, scaleX: scale[style] } : shape;
const fixed = (kind: GarmentKind): Template => ({ draw: ({ style }) => shapes[style][kind] ?? NOTHING });
const bottomTemplate = (length: Length, bottom: (style: ModelStyle, hemY: number) => BottomDef): Template => ({
  length,
  bottom,
  draw: ({ style, hemY, rise }) => bottomShape(style, bottom(style, hemY), rise),
});

const TEMPLATES = {
  // tops
  tee: { draw: (w) => tee(w) },
  shell: { draw: (w) => shell(w) },
  shirt: { draw: (w) => shirt(w, true) },
  shortShirt: { draw: (w) => shirt(w, false) },
  // dresses
  slipDress: { length: { at: "knee" }, draw: ({ style, hemY }) => slipDress(style, hemY) },
  shiftDress: { length: { at: "knee", by: -10 }, draw: ({ style, hemY }) => shiftDress(style, hemY) },
  // bottoms
  skirt: bottomTemplate({ at: "knee", by: 10 }, skirt),
  trousers: bottomTemplate({ at: "ankle", by: 4 }, trousers),
  jeans: bottomTemplate({ at: "ankle", by: 4 }, jeans),
  wideLeg: bottomTemplate({ at: "floor" }, wideLeg),
  suitTrousers: bottomTemplate({ at: "floor" }, suitTrousers),
  drawstring: bottomTemplate({ at: "floor" }, drawstringTrousers),
  // belts
  belt: { draw: ({ style, waist }) => beltShape(style, waist) },
  sash: { draw: ({ style, waist }) => sashShape(style, waist) },
  // outerwear
  blazer: fixed("blazer"),
  jacket: fixed("jacket"),
  dbBlazer: { length: { at: "hip", by: 15 }, lengthOn: "feminine", draw: ({ style, hemY }) => widened(dbBlazer(hemY), style, { masculine: 1.1 }) },
  peacoat: { length: { at: "hip", by: 22 }, lengthOn: "feminine", draw: ({ style, hemY }) => widened(peacoat(hemY), style, { masculine: 1.1 }) },
  overcoat: { length: { at: "knee", by: 8 }, lengthOn: "feminine", draw: ({ style, hemY }) => widened(overcoat(hemY), style, { masculine: 1.1 }) },
  bomber: { draw: ({ style }) => bomber(style) },
  denimJacket: { length: { at: "waist", by: 4 }, lengthOn: "masculine", draw: ({ style, hemY }) => widened(denim(hemY), style, { feminine: 0.88 }) },
  leatherJacket: { length: { at: "highHip" }, lengthOn: "masculine", draw: ({ style, hemY }) => widened(leather(hemY), style, { feminine: 0.88 }) },
  // shoes
  pumps: fixed("pumps"),
  boots: { length: { at: "knee", by: 12 }, lengthOn: "feminine", draw: ({ style, hemY }) => widened(boots(hemY), style, { masculine: 1.15 }) },
  tallBoots: { length: { at: "midThigh", by: 10.4 }, lengthOn: "feminine", draw: ({ style, hemY }) => widened(tallBoots(hemY), style, { masculine: 1.15 }) },
  sneakers: fixed("sneakers"),
  platforms: fixed("platforms"),
  loafers: fixed("loafers"),
  oxfords: fixed("oxfords"),
  // bags and glasses
  shoulderBag: fixed("bag"),
  crossbody: fixed("crossbody"),
  tote: fixed("tophandle"),
  squareShades: fixed("sunglasses"),
  heartShades: fixed("heartsunglasses"),
  tortoiseShades: fixed("tortoiseshades"),
  glasses: fixed("glasses"),
} satisfies Record<string, Template>;
export type TemplateName = keyof typeof TEMPLATES;

/** The template each kind of garment is drawn with. */
export const TEMPLATE_OF: Record<GarmentKind, TemplateName> = {
  tee: "tee",
  shell: "shell",
  shirt: "shirt",
  shortshirt: "shortShirt",
  dress: "slipDress",
  shiftdress: "shiftDress",
  skirt: "skirt",
  trousers: "trousers",
  jeans: "jeans",
  wideleg: "wideLeg",
  suitpants: "suitTrousers",
  drawstring: "drawstring",
  belt: "belt",
  sash: "sash",
  blazer: "blazer",
  jacket: "jacket",
  dbblazer: "dbBlazer",
  peacoat: "peacoat",
  overcoat: "overcoat",
  bomber: "bomber",
  denim: "denimJacket",
  leather: "leatherJacket",
  pumps: "pumps",
  boots: "boots",
  tallboots: "tallBoots",
  sneakers: "sneakers",
  platforms: "platforms",
  loafers: "loafers",
  oxfords: "oxfords",
  bag: "shoulderBag",
  crossbody: "crossbody",
  tophandle: "tote",
  sunglasses: "squareShades",
  heartsunglasses: "heartShades",
  tortoiseshades: "tortoiseShades",
  glasses: "glasses",
};

/** What an item chooses for its drawing. */
type Drawn = Pick<ClothingItem, "kind" | "rise" | "tuck" | "hem" | "length">;
const NOTHING: Shape = { parts: [] };

function templateOf(kind: GarmentKind): Template {
  return TEMPLATES[TEMPLATE_OF[kind]];
}
/** Where an item's hem (or boot top) ends: its own landmark, else its template's length. */
function hemOf(style: ModelStyle, item: Drawn) {
  const t = templateOf(item.kind);
  const body = LANDMARKS[t.lengthOn ?? style];
  return item.length ? body.y[item.length] : t.length ? lengthY(body, t.length) : 0;
}
/** A bottom's outline on a body (undefined for anything that isn't a bottom). */
function bottomDefOf(style: ModelStyle, item: Drawn) {
  return templateOf(item.kind).bottom?.(style, hemOf(style, item));
}
/** The drawing of an item on a body: tops tuck (or not) at the worn bottom's waistband, bottoms
 *  are cut at their rise, belts sit on the waistband, hems end at their landmark. */
function shapeOf(style: ModelStyle, item: Drawn, waist: Waist): Shape {
  return templateOf(item.kind).draw({ style, waist, rise: riseOf(item), tuck: tuckOf(item), hem: item.hem, hemY: hemOf(style, item) });
}

// Which layer each kind of garment is drawn in.
type Layer = "shoes" | "bottom" | "top" | "belt" | "outerwear" | "purse" | "inHand" | "glasses";
/** Where a kind of garment is drawn; two pieces on the same layer can't both be worn. */
export const layerOfKind = (kind: GarmentKind) => layerOf[kind];

const layerOf: Record<GarmentKind, Layer> = {
  tee: "top",
  shell: "top",
  shirt: "top",
  shortshirt: "top",
  dress: "top",
  shiftdress: "top",
  skirt: "bottom",
  trousers: "bottom",
  wideleg: "bottom",
  jeans: "bottom",
  drawstring: "bottom",
  belt: "belt",
  sash: "belt",
  blazer: "outerwear",
  jacket: "outerwear",
  leather: "outerwear",
  bomber: "outerwear",
  peacoat: "outerwear",
  pumps: "shoes",
  platforms: "shoes",
  tallboots: "shoes",
  boots: "shoes",
  sneakers: "shoes",
  loafers: "shoes",
  oxfords: "shoes",
  bag: "purse",
  crossbody: "purse",
  tophandle: "inHand",
  sunglasses: "glasses",
  heartsunglasses: "glasses",
  dbblazer: "outerwear",
  denim: "outerwear",
  overcoat: "outerwear",
  suitpants: "bottom",
  glasses: "glasses",
  tortoiseshades: "glasses",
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

/** Everything between the arms' inner edges, and everything below the hands. */
const INSIDE_ARMS: Record<ModelStyle, string> = {
  feminine: "M70 0 L130 0 L130 86 L131 122 L134 186 L134 194 L200 194 L200 330 L0 330 L0 194 L66 194 L66 186 L69 122 L70 86 Z",
  masculine: "M68 0 L132 0 L132 86 L133 122 L136 186 L136 194 L200 194 L200 330 L0 330 L0 194 L64 194 L64 186 L67 122 L68 86 Z",
};

// Bottoms whose hem reaches the floor: pumps peek out as pointed toes.
const LONG_HEMS: GarmentKind[] = ["wideleg", "suitpants", "drawstring"];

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
export function GarmentPiece({ item, color, pattern, id, canvas }: { item: Drawn; color: string; pattern: Pattern; id: string; canvas: string }) {
  // Drawn on the feminine body: a bottom at its own rise, a top at the plain shorts' waistband.
  const def = bottomDefOf("feminine", item) ?? baseShorts("feminine");
  const shape = shapeOf("feminine", item, waistOf("feminine", def, riseOf(item)));
  const tartan = tartanOf(color, pattern);
  const fill = tartan ? tartan.base : (garmentColors[color as keyof typeof garmentColors] ?? WHITE);
  const paint = tartan ? `url(#${id}-tartan)` : undefined;
  const ctx: Ctx = { fill, accent: accentOf(fill), ...shadesOf(fill), skin: canvas, id, paint, tartan, masc: true };
  return (
    <>
      {tartan && <Tartan id={`${id}-tartan`} spec={tartan} />}
      {render(shape.behind, ctx)}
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
  const wearingDress = byLayer.top?.kind === "dress" || byLayer.top?.kind === "shiftdress";
  if (wearingDress) delete byLayer.bottom; // a dress covers the bottom slot
  const longHem = !!byLayer.bottom && LONG_HEMS.includes(byLayer.bottom.kind);
  // Where the waistband sits: tops tuck in there and belts sit on it.
  const bottomDef = (byLayer.bottom && bottomDefOf(style, byLayer.bottom)) || baseShorts(style);
  const rise: Rise = byLayer.bottom ? riseOf(byLayer.bottom) : "mid";
  const waist = wearingDress ? dressWaist(style) : waistOf(style, bottomDef, rise);

  const wear = (layer: Layer): Worn | null => {
    const item = byLayer[layer];
    if (!item) return null;
    const tartan = tartanOf(item.color, item.pattern);
    const fill = tartan ? tartan.base : (garmentColors[item.color] ?? "#ffffff");
    const shape = item.kind === "pumps" && longHem ? POINTED_PUMPS : shapeOf(style, item, waist);
    const clipId = `model-${uid}-${layer}`;
    const paint = tartan ? `url(#${clipId}-tartan)` : undefined;
    const ctx: Ctx = { fill, accent: accentOf(fill), ...shadesOf(fill), skin: skinTone, id: clipId, paint, tartan, masc };
    return { shape, ctx, pattern: item.pattern, clipId };
  };
  const base = (which: "bottom"): Worn => ({
    shape: bottomShape(style, baseShorts(style), "mid"),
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
    shape: tee({ style, waist, tuck: "tucked" }),
    ctx: { fill: WHITE, accent: accentOf(WHITE), ...shadesOf(WHITE), skin: skinTone, id: `model-${uid}-tee`, masc },
    pattern: "solid",
    clipId: `model-${uid}-tee`,
  };
  const top = wear("top") ?? whiteTee;
  const bottom = wearingDress ? null : (wear("bottom") ?? base("bottom"));
  const fitted = outerwear?.shape.fitted ? { shape: outerwear.shape, ...outerwear.shape.fitted } : null;
  const purse = wear("purse");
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

      {/* a bag tucked under the arm */}
      {purse?.shape.behind && <g transform={transformOf(purse.shape)}>{render(purse.shape.behind, purse.ctx)}</g>}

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
            {fitted.open && <path d={fitted.open} transform={transformOf(fitted.shape)} />}
            <rect x="0" y={fitted.hem} width="200" height={330 - fitted.hem} />
          </clipPath>
        </defs>
      )}
      {/* Under any other outerwear, nothing shows outside the arms (its sleeves cover them). */}
      {outerwear && !fitted && (
        <defs>
          <clipPath id={underClip}>
            <path d={INSIDE_ARMS[style]} />
          </clipPath>
        </defs>
      )}
      <g clipPath={outerwear ? `url(#${underClip})` : undefined}>
        {/* a cropped top shows a strip of skin above the waistband */}
        {!wearingDress && top.shape.midriff && (
          <>
            <path d={top.shape.midriff.fill} fill={skinTone} />
            <path d={top.shape.midriff.sides} {...stroke} fill="none" />
          </>
        )}
        <Garment worn={bottom} />
        <Garment worn={top} />
        <Garment worn={wear("belt")} />
      </g>
      <Garment worn={outerwear} />
      <Garment worn={purse} />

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

import { useId } from "react";
import { GarmentPiece } from "./Model";
import { garmentColors, type ColorName } from "@/lib/colors";
import type { GarmentKind, Hem, Pattern, Rise, Tuck } from "@/lib/types";
import type { Landmark } from "./landmarks";

// A garment's thumbnail on a 120×120 canvas: its own drawing from the model (the same paths, at
// the item's rise), framed around the piece, so a thumbnail always matches what the model wears.
const INK = "#1d1a16";
const CANVAS = "#fbf7ee";

// The box each kind is framed on, in the model's 200×330 space: [x, y, width, height].
type Box = [number, number, number, number];
const TOP: Box = [52, 80, 96, 90]; // room for an untucked hem
const LONG_SLEEVES: Box = [52, 80, 96, 106];
const LEGS: Box = [64, 134, 72, 172];
const SHOES: Box = [66, 288, 68, 30];
const SHADES: Box = [78, 38, 44, 22];
const FRAMES: Record<GarmentKind, Box> = {
  tee: TOP,
  shell: TOP,
  shortshirt: TOP,
  shirt: LONG_SLEEVES,
  dress: [60, 82, 80, 150],
  shiftdress: [60, 82, 80, 140],
  skirt: [62, 134, 76, 108],
  trousers: LEGS,
  jeans: LEGS,
  wideleg: LEGS,
  suitpants: LEGS,
  drawstring: LEGS,
  belt: [70, 134, 60, 30],
  sash: [70, 134, 60, 46],
  blazer: [52, 80, 96, 108],
  jacket: [52, 80, 96, 108],
  leather: [50, 80, 100, 104],
  denim: [50, 80, 100, 104],
  bomber: [50, 80, 100, 106],
  dbblazer: [54, 80, 92, 106],
  peacoat: [54, 80, 92, 122],
  overcoat: [54, 80, 92, 160],
  pumps: [66, 301, 68, 15], // the shoe below the hem line, not its top edge
  sneakers: SHOES,
  platforms: SHOES,
  loafers: [68, 294, 64, 24],
  oxfords: [68, 294, 64, 24],
  boots: [72, 236, 56, 80],
  tallboots: [70, 202, 60, 114],
  bag: [44, 82, 32, 50],
  crossbody: [64, 82, 66, 112],
  tophandle: [118, 180, 38, 50],
  sunglasses: SHADES,
  heartsunglasses: SHADES,
  tortoiseshades: SHADES,
  glasses: SHADES,
};
// Open jackets: their inside shows through the front instead of the tile.
const OPEN_FRONT: GarmentKind[] = ["blazer", "jacket", "leather", "denim"];

interface Props {
  kind: GarmentKind;
  color: ColorName;
  pattern?: Pattern;
  rise?: Rise; // bottoms: drawn at the item's rise
  tuck?: Tuck; // tops: tucked, untucked or cropped
  hem?: Hem;
  length?: Landmark;
  label: string; // accessible name, e.g. the item name
  background?: string | null; // canvas fill; null for transparent
  className?: string;
}

export default function GarmentArt({ kind, color, pattern = "solid", rise, tuck, hem, length, label, background = CANVAS, className }: Props) {
  const id = `garment-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [x, y, w, h] = FRAMES[kind];
  const s = 110 / Math.max(w, h);
  const fill = garmentColors[color] ?? "#ffffff";
  const inside = `M88 87 H112 V${kind === "denim" ? 151 : 160} H88 Z`;
  return (
    <svg viewBox="0 0 120 120" role="img" aria-label={label} className={className ?? "block h-full w-full"}>
      {background && <rect width="120" height="120" fill={background} />}
      <g transform={`translate(60 60) scale(${Math.round(s * 1000) / 1000}) translate(${-(x + w / 2)} ${-(y + h / 2)})`}>
        <defs>
          <clipPath id={`${id}-frame`}>
            <rect x={x - 2} y={y} width={w + 4} height={h + 2} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${id}-frame)`}>
          {OPEN_FRONT.includes(kind) && (
            <>
              <path d={inside} fill={fill} />
              <path d={inside} fill={INK} fillOpacity={0.3} />
            </>
          )}
          <GarmentPiece item={{ kind, rise, tuck, hem, length }} color={color} pattern={pattern} id={id} canvas={background ?? "#ffffff"} />
        </g>
      </g>
    </svg>
  );
}

// The hairstyle choice, ported from design/hairstyles/hairstyles_reference.py (see notes.md there).
// Paths are in the model's 0 0 200 330 viewBox. Each style draws a `back` layer (behind the body
// and head), a `front` layer (after the face, glasses and sunglasses), and says whether the ears
// show. Short is the masculine model's existing hair, still drawn in Model.tsx. Curtain bangs
// replaced the Blowout as the feminine default; a saved "blowout" now means "curtain".
//
// Colour rule: black (INK) only on the outer outline of the hair. Strand lines, tufts and inner
// edges use the highlight colour or a darker shade of the hair colour.
import type { ReactNode } from "react";
import type { ModelStyle } from "@/lib/types";

const INK = "#1d1a16";
const RASP = "#c2185b";
const ST = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

export const HAIRSTYLES = {
  feminine: [
    { id: "curtain", name: "Curtain bangs", phrase: "curtain bangs" },
    { id: "ponytail", name: "High ponytail", phrase: "a high ponytail" },
    { id: "waves", name: "Long waves", phrase: "long waves" },
    { id: "bun", name: "High bun with bangs", phrase: "a high bun with bangs" },
  ],
  masculine: [
    { id: "short", name: "Short", phrase: "short hair" },
    { id: "sidepart", name: "Side part", phrase: "a side part" },
    { id: "brushup", name: "Messy brush up", phrase: "a messy brush up" },
  ],
} as const;

export type Hairstyle = (typeof HAIRSTYLES)[ModelStyle][number]["id"];
/** One choice per body, so switching body keeps each body's own hairstyle. */
export type Hairstyles = { feminine: Hairstyle; masculine: Hairstyle };
export const DEFAULT_HAIRSTYLES: Hairstyles = { feminine: "curtain", masculine: "short" };

/** Retired ids and what replaced them: anyone who had the Blowout saved now has Curtain bangs. */
const RETIRED: Record<string, Hairstyle> = { blowout: "curtain" };
/** A stored or linked id, with retired ids moved to their replacement. */
export const currentHairstyleId = (v: unknown): unknown => (typeof v === "string" && RETIRED[v]) || v;

export const isHairstyleFor = (body: ModelStyle, v: unknown): v is Hairstyle =>
  HAIRSTYLES[body].some((h) => h.id === v);
export const bodyOfHairstyle = (id: string): ModelStyle | undefined =>
  (["feminine", "masculine"] as const).find((b) => isHairstyleFor(b, currentHairstyleId(id)));
/** The body's chosen style, or its default when the choice doesn't belong to that body. */
export const hairstyleFor = (body: ModelStyle, choice?: Partial<Hairstyles>): Hairstyle => {
  const id = choice?.[body];
  return isHairstyleFor(body, id) ? id : DEFAULT_HAIRSTYLES[body];
};
export const hairstyleInfo = (body: ModelStyle, id: Hairstyle) =>
  HAIRSTYLES[body].find((h) => h.id === id) ?? HAIRSTYLES[body][0];

/** The hair colour multiplied down (darker(h, f) in the reference): for inner edges and tufts. */
export function darker(hex: string, f = 0.42) {
  const h = hex.replace("#", "");
  return `#${[0, 2, 4]
    .map((i) => Math.floor(parseInt(h.slice(i, i + 2), 16) * (1 - f)).toString(16).padStart(2, "0"))
    .join("")}`;
}

// ---- wave_pts: wavy edges sampled from a sine wave -------------------------------------------

type Pt = [number, number];

function wavePts(y0: number, y1: number, x0: number, x1: number, amp: number, period: number, phase = 0, flare?: (t: number) => number, step = 1.2): Pt[] {
  const pts: Pt[] = [];
  const n = Math.floor((y1 - y0) / step);
  for (let i = 0; i <= n; i++) {
    const y = y0 + i * step;
    const t = (y - y0) / (y1 - y0);
    const base = x0 + (x1 - x0) * (flare ? flare(t) : t);
    const ramp = Math.min(1, (y - y0) / 18);
    pts.push([base + amp * ramp * Math.sin((2 * Math.PI * (y - y0)) / period + phase), y]);
  }
  return pts;
}
const poly = (pts: Pt[]) => pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
const mirror = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [200 - x, y]);

// The waves geometry doesn't depend on colour, so it's built once.
const WAVES = (() => {
  const A = 5.2;
  const P = 32;
  const fl = (t: number) => Math.sin(t * Math.PI * 0.62) / Math.sin(Math.PI * 0.62); // puffs out, then settles
  // Back mass: tucked inside the front sections (and drawn with no outline), so it never peeks out.
  const lo = wavePts(40, 124, 78, 65, A, P, 0, fl);
  const ro = mirror(wavePts(40, 124, 78, 65, A, P, Math.PI, fl));
  // After "Q66 132" the points pair up as quadratic segments (as in the reference). If the count
  // were odd, the last point would be left unpaired (browsers drop it with a console error), so
  // it's dropped here; Z closes to that same point anyway.
  let tail = [...lo].reverse();
  if ((tail.length + 1) % 2) tail = tail.slice(0, -1);
  const back = `M78 40 Q77 19.4 98 18.8 Q123 19.4 122 40 L${poly(ro)} Q134 132 118 128 L100 122 L82 128 Q66 132 ${poly(tail)} Z`;
  // Front sections: outer edge = the same wave, inner edge = a softer wave that opens away from the face.
  const lOut = wavePts(42, 128, 75.5, 60, A, P, 0, fl);
  const lIn = wavePts(56, 124, 84.6, 80, 3.0, P, 1.2);
  const left = `M95 16.5 Q77 16 75.5 40 L${poly(lOut)} Q74 134 84 126 L${poly([...lIn].reverse())} Q83 46 85.6 38 Q89 27 99 23.5 Z`;
  const rOut = mirror(wavePts(42, 128, 75.5, 60, A, P, Math.PI, fl));
  const rIn = mirror(wavePts(56, 124, 84.6, 80, 3.0, P, 1.2 + Math.PI));
  const right = `M95 16.5 Q124 16 124.5 40 L${poly(rOut)} Q126 134 116 126 L${poly([...rIn].reverse())} Q117 46 114.4 38 Q110 27 95 23.5 Z`;
  // Strand lines follow the same waves as the edges (same phase), inside each section; they're
  // clipped to the sections when drawn. `tone`: the highlight, or a darker shade of the hair.
  const strands: { d: string; tone: "hi" | "dk"; opacity: number }[] = [];
  for (const [off, tone, opacity] of [[4.6, "hi", 0.85], [9.4, "dk", 0.7]] as const) {
    for (const side of [1, -1]) {
      let pts = wavePts(44, 122, 76 + off * 0.9, 61 + off, A * 0.95, P, side === 1 ? 0 : Math.PI, fl);
      if (side === -1) pts = mirror(pts);
      strands.push({ d: `M${poly(pts.slice(0, 1))} L${poly(pts.slice(1))}`, tone, opacity });
    }
  }
  return { back, left, right, strands };
})();

// ---- the styles ------------------------------------------------------------------------------

export interface HairColours {
  hair: string; // root colour
  hi: string; // strand highlight
  ends?: string; // Brown's lighter ends (only Curtain bangs and Long waves use them)
}
export interface HairLayers {
  back?: ReactNode;
  front: ReactNode;
  ears: boolean;
}

/** A path drawn twice: hair colour underneath, then a thin darker line (a soft inner edge). */
function SoftEdge({ d, hair, dk }: { d: string; hair: string; dk: string }) {
  return (
    <>
      <path d={d} stroke={hair} strokeWidth={2.6} fill="none" />
      <path d={d} stroke={dk} strokeWidth={1} fill="none" />
    </>
  );
}

function Lines({ lines, width = 1, opacity = 0.9 }: { lines: [string, string][]; width?: number; opacity?: number }) {
  return (
    <>
      {lines.map(([d, c]) => (
        <path key={d} d={d} stroke={c} strokeWidth={width} fill="none" strokeLinecap="round" strokeOpacity={opacity} />
      ))}
    </>
  );
}

function ponytail({ hair, hi }: HairColours): HairLayers {
  const wisps = "M85.6 36.4 Q82.6 44 83.4 52 Q84 58 82.6 64 M114.4 36.4 Q117.4 44 116.6 52 Q116 58 117.4 64";
  return {
    ears: true,
    // thick, high ponytail: tied at the top-back of the crown, swinging out and down behind one shoulder
    back: (
      <>
        <path
          d="M106 20 Q124 12 134 26 Q142 40 138 62 Q135 82 142 104 Q146 116 138 120 Q132 112 128 100 Q121 82 122 62 Q123 44 116 34 Q112 28 106 28 Z"
          fill={hair}
          {...ST}
        />
        <path
          d="M118 22 Q133 28 133 46 Q132 66 131 82 Q131 98 137 112 M113 26 Q127 34 127 52 Q126 70 126 84 Q127 98 132 108 M124 18 Q137 26 138 42"
          stroke={hi}
          strokeWidth={1.15}
          fill="none"
          strokeLinecap="round"
          strokeOpacity={0.85}
        />
      </>
    ),
    front: (
      <>
        {/* smooth but full crown, lifted above the skull */}
        <path
          d="M81.2 49 Q78.4 22 100 20.2 Q121.6 22 118.8 49 Q117.6 40 112.6 35.4 Q106.6 32.4 100.3 33.8 Q93.4 32.4 87.4 35.4 Q82.4 40 81.2 49 Z"
          fill={hair}
          {...ST}
        />
        <path
          d="M86.4 36.4 Q90.4 28 99 24.4 M113.6 36.4 Q110 28 102 24 M83.6 42 Q85.4 31 94.6 25.6 M116.4 42 Q115 31.6 107 25.8"
          stroke={hi}
          strokeWidth={1}
          fill="none"
          strokeLinecap="round"
          strokeOpacity={0.8}
        />
        <path d="M88.6 27.6 Q94 23.6 100.6 22.8" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        {/* hair tie peeking above the crown */}
        <rect x="106.8" y="17.6" width="6.4" height="5" rx="2" transform="rotate(-24 110 20.1)" fill={RASP} stroke={INK} strokeWidth={1.2} />
        {/* soft face-framing wisps at the temples; their centre line is a darker hair shade, not black */}
        <path d={wisps} stroke={hair} strokeWidth={2.4} fill="none" strokeLinecap="round" />
        <path d={wisps} stroke={darker(hair, 0.4)} strokeWidth={0.7} strokeOpacity={0.8} fill="none" strokeLinecap="round" />
      </>
    ),
  };
}

/** Brown's lighter ends: a vertical gradient from the root colour to the ends colour. */
function EndsGradient({ id, hair, ends, y1, y2, from, to }: { id: string; hair: string; ends: string; y1: number; y2: number; from: number; to: number }) {
  return (
    <defs>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" y1={y1} x2="0" y2={y2}>
        <stop offset="0" stopColor={hair} />
        <stop offset={from} stopColor={hair} />
        <stop offset={to} stopColor={ends} />
        <stop offset="1" stopColor={ends} />
      </linearGradient>
    </defs>
  );
}

/** Curtain bangs (the feminine default): centre part with lift, curtain bangs that sweep out at
 *  the cheekbones, face-framing layers and smooth collarbone-length ends turned under. */
function curtain({ hair, hi, ends }: HairColours, uid: string): HairLayers {
  const dk = darker(hair, 0.35);
  const grad = `${uid}-curtain`;
  const fill = ends ? `url(#${grad})` : hair;
  const lines: [string, string][] = [
    ["M98.4 18 Q86.6 20 82 31 Q79 39 79.6 48", hi],
    ["M101.6 18 Q113.4 20 118 31 Q121 39 120.4 48", hi],
    ["M97.4 24.2 Q90.4 27.6 86.6 35.6 Q84.2 41 84.6 47", dk],
    ["M102.6 24.2 Q109.6 27.6 113.4 35.6 Q115.8 41 115.4 47", dk],
    ["M76.6 40 Q74.6 56 74 72 Q73.4 88 72.6 97 Q73 103 78.4 104.8", hi],
    ["M123.4 40 Q125.4 56 126 72 Q126.6 88 127.4 97 Q127 103 121.6 104.8", hi],
    ["M78.6 64 Q77.4 78 77.4 92", dk],
    ["M121.4 64 Q122.6 78 122.6 92", dk],
  ];
  return {
    ears: false,
    back: (
      <>
        {ends && <EndsGradient id={grad} hair={hair} ends={ends} y1={14} y2={108} from={0.3} to={0.78} />}
        {/* back mass: tucked inside the front sections (no outline), so no bump shows above or beside them */}
        <path
          d="M77 44 Q76 19 100 18.6 Q124 19 123 44 C125.6 62 127.6 80 128 95 Q128 102 122.6 104.6 L100 101 L77.4 104.6 Q72 102 72 95 C72.4 80 74.4 62 77 44 Z"
          fill={fill}
          stroke="none"
        />
      </>
    ),
    front: (
      <>
        {/* outer lengths + curtain bang in one piece per side: the bang sweeps from the part, past the
            brow, flips out at the cheekbone, then the face-framing layer turns under at the collarbone */}
        <path
          d="M100 15.8 Q79.6 15.4 75 33.6 Q72 48 70.6 64 Q68.8 80 68.4 92 Q68.4 102 75.6 106.2 Q83 108.2 86.8 102.6 Q81 99 80.2 90 Q79.8 78 82.6 68 Q84.6 60.4 81.8 55.6 Q80.6 50 83.4 44.6 Q87.4 36.4 93.6 32 Q96.6 30.2 100 29.6 Z"
          fill={fill}
          {...ST}
        />
        <path
          d="M100 15.8 Q120.4 15.4 125 33.6 Q128 48 129.4 64 Q131.2 80 131.6 92 Q131.6 102 124.4 106.2 Q117 108.2 113.2 102.6 Q119 99 119.8 90 Q120.2 78 117.4 68 Q115.4 60.4 118.2 55.6 Q119.4 50 116.6 44.6 Q112.6 36.4 106.4 32 Q103.4 30.2 100 29.6 Z"
          fill={fill}
          {...ST}
        />
        <Lines lines={lines} width={1.05} opacity={0.85} />
        {/* the centre part */}
        <path d="M100 16 V28.6" stroke={dk} strokeWidth={1} strokeLinecap="round" />
      </>
    ),
  };
}

/** Long waves (updated): the back mass has no outline and sits inside the front sections; the
 *  strand lines follow the edges' waves and are clipped to the front sections. */
function waves({ hair, hi, ends }: HairColours, uid: string): HairLayers {
  const dk = darker(hair, 0.35);
  const grad = `${uid}-waves`;
  const clip = `${uid}-waves-clip`;
  const fill = ends ? `url(#${grad})` : hair;
  return {
    ears: false,
    back: (
      <>
        {ends && <EndsGradient id={grad} hair={hair} ends={ends} y1={20} y2={128} from={0.36} to={0.8} />}
        <path d={WAVES.back} fill={fill} stroke="none" />
      </>
    ),
    front: (
      <>
        <defs>
          <clipPath id={clip}>
            <path d={WAVES.left} />
            <path d={WAVES.right} />
          </clipPath>
        </defs>
        <path d={WAVES.left} fill={fill} {...ST} />
        <path d={WAVES.right} fill={fill} {...ST} />
        <g clipPath={`url(#${clip})`}>
          {WAVES.strands.map(({ d, tone, opacity }) => (
            <path key={d} d={d} stroke={tone === "hi" ? hi : dk} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeOpacity={opacity} />
          ))}
          <path d="M96 18.6 Q87 21 83.4 30 Q81.4 37 82 44" stroke={hi} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeOpacity={0.85} />
          <path d="M104 18.6 Q113 21 116.6 30 Q118.6 37 118 44" stroke={hi} strokeWidth={1.1} fill="none" strokeLinecap="round" strokeOpacity={0.85} />
          <path d="M95 16.5 Q96.5 20.5 99 23.5" stroke={dk} strokeWidth={1} fill="none" />
        </g>
      </>
    ),
  };
}

function bun({ hair, hi }: HairColours, uid: string): HairLayers {
  const dk = darker(hair, 0.4);
  const bunClip = `${uid}-bun`;
  // The cap's top edge where it meets the bun is inside the hair: soften it to a darker shade.
  const capTop = "M81.3 49 Q79.6 25 100 23.4 Q120.4 25 118.7 49";
  const bangsTop = "M83.6 41.6 Q83 31 92 27.6 Q100 25.8 108 27.6 Q117 31 116.4 41.6";
  const wisps = [1, -1].map((side) => {
    const x0 = 100 - side * 16.4;
    const f = (v: number) => v.toFixed(1);
    return `M${f(x0)} 40 Q${f(x0 - side * 1.6)} 48 ${f(x0 - side * 0.4)} 56 Q${f(x0 + side * 0.6)} 60 ${f(x0 - side * 0.6)} 63`;
  });
  return {
    ears: true,
    // smooth high bun on top of the head
    back: (
      <>
        <ellipse cx="100" cy="18.6" rx="14.6" ry="10.6" fill={hair} {...ST} />
        <path
          d="M88 16 Q99 9 112 15 M87.4 21.4 Q100 13.6 112.8 20.6 M90.6 25.6 Q101 19.4 110.6 24.8"
          stroke={hi}
          strokeWidth={1.1}
          fill="none"
          strokeLinecap="round"
          strokeOpacity={0.85}
        />
        <path d="M91 12.6 Q97 9.6 104 10.2" stroke="#ffffff" strokeOpacity={0.3} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      </>
    ),
    front: (
      <>
        <defs>
          <clipPath id={bunClip}>
            <ellipse cx="100" cy="18.6" rx="13.6" ry="9.6" />
          </clipPath>
        </defs>
        {/* hair smoothed up the sides toward the bun */}
        <path
          d="M81.3 49 Q79.6 25 100 23.4 Q120.4 25 118.7 49 Q117.4 40 112.8 35.6 L87.2 35.6 Q82.6 40 81.3 49 Z"
          fill={hair}
          {...ST}
        />
        <g clipPath={`url(#${bunClip})`}>
          <SoftEdge d={capTop} hair={hair} dk={dk} />
        </g>
        <path d="M83.4 44 Q83.4 32 92 26.4 M116.6 44 Q116.6 32 108 26.4" stroke={hi} strokeWidth={1} fill="none" strokeLinecap="round" strokeOpacity={0.8} />
        {/* small band where the hair meets the bun */}
        <path d="M89.6 26.2 Q100 23.4 110.4 26.2" stroke={dk} strokeWidth={1.4} fill="none" strokeLinecap="round" strokeOpacity={0.8} />
        {/* a loose strand at each temple */}
        {wisps.map((d) => (
          <g key={d}>
            <path d={d} stroke={INK} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeOpacity={0.9} />
            <path d={d} stroke={hair} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </g>
        ))}
        {/* soft straight bangs, slightly longer at the sides, ending just above the brows */}
        <path
          d="M83.6 41.6 Q83 31 92 27.6 Q100 25.8 108 27.6 Q117 31 116.4 41.6 Q114.4 39.4 112.6 40.4 Q110.6 38.6 108.4 39.6 Q106.2 38 104 39 Q101.8 37.6 99.8 38.8 Q97.6 37.6 95.6 39 Q93.4 38 91.4 39.6 Q89.2 38.6 87.2 40.4 Q85.4 39.4 83.6 41.6 Z"
          fill={hair}
          {...ST}
        />
        {/* the bangs' top edge lies on the hair, so it's a darker shade, not black */}
        <SoftEdge d={bangsTop} hair={hair} dk={dk} />
        {[89.6, 94.6, 100, 105.4, 110.4].map((x) => (
          <path
            key={x}
            d={`M${x} 29 Q${(x - 0.6).toFixed(1)} 34 ${(x - 1).toFixed(1)} 38.2`}
            stroke={hi}
            strokeWidth={0.9}
            fill="none"
            strokeLinecap="round"
            strokeOpacity={0.75}
          />
        ))}
      </>
    ),
  };
}

function sidepart({ hair, hi }: HairColours): HairLayers {
  const dk = darker(hair, 0.4);
  return {
    ears: true,
    front: (
      <>
        <path
          d="M81.6 46.4 Q79.6 27.4 91.4 21.2 Q103.6 17.4 112.6 20.4 Q118.8 23.4 119 31.4 Q119 39.4 118.4 46.4 Q117.4 41.6 115.4 38.2 Q113.2 33.4 107.8 31.8 Q100.4 30.2 94 32 Q90.6 33 88.6 34.6 Q85.6 37.4 84 41.4 Q82.6 44 81.6 46.4 Z"
          fill={hair}
          {...ST}
        />
        {/* the part, with a sliver of highlight beside it */}
        <path d="M91.6 20.8 Q90.2 26.6 90.4 33" stroke={dk} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M92.8 21.6 Q91.6 26.8 91.8 31.6" stroke={hi} strokeWidth={0.8} fill="none" strokeLinecap="round" strokeOpacity={0.7} />
        {/* long side combed over the top; short side combed down toward the ear */}
        <Lines
          lines={[
            ["M94.4 23.2 Q105 20.6 113.6 24.6", hi],
            ["M95.6 28.4 Q106.4 25.8 115.8 31.4", hi],
            ["M99 25.6 Q108 23.8 114.8 28", dk],
            ["M89.6 23.4 Q85.4 28 84 36", hi],
            ["M89.4 28.6 Q86.8 32 85.6 37.4", dk],
          ]}
        />
        {/* the front edge in a hair shade (soft wave over the brow) */}
        <SoftEdge d="M88.6 34.6 Q90.6 33 94 32 Q100.4 30.2 107.8 31.8 Q113.2 33.4 115.4 38.2" hair={hair} dk={dk} />
      </>
    ),
  };
}

function brushup({ hair, hi }: HairColours): HairLayers {
  const dk = darker(hair, 0.4);
  return {
    ears: true,
    front: (
      <>
        {/* short sides */}
        <path
          d="M81.4 50 Q80.6 36 85 31.6 L115 31.6 Q119.4 36 118.6 50 Q117.4 43 114.6 39.6 L85.4 39.6 Q82.6 43 81.4 50 Z"
          fill={hair}
          fillOpacity={0.9}
          stroke={INK}
          strokeWidth={1.6}
          strokeLinejoin="round"
        />
        {/* longer top, brushed up and leaning right in ragged pieces */}
        <path
          d="M84.6 38.4 Q83.6 33.1 87.0 30.9 Q86.2 28.3 89.6 27.6 Q90.8 29.0 92.6 28.9 Q93.2 26.5 97.0 26.1 Q98.6 27.8 100.6 27.8 Q102.2 25.6 106.0 25.8 Q106.8 27.8 108.6 28.1 Q111.6 26.7 114.8 27.6 Q113.8 29.4 115.2 30.9 Q117.6 33.9 116 38.4 Q108.6 35.9 100.2 36.0 Q92.0 36.0 84.6 38.4 Z"
          fill={hair}
          {...ST}
        />
        <Lines
          lines={[
            ["M88.6 35.9 Q89.0 32.3 90.6 29.3", hi],
            ["M93.6 35.7 Q93.8 31.2 96.4 27.8", hi],
            ["M99.0 35.6 Q99.6 30.9 103.0 27.6", hi],
            ["M104.4 35.7 Q105.6 31.2 107.4 28.2", hi],
            ["M109.8 36.0 Q111.2 32.3 112.8 29.2", hi],
            ["M113.8 36.6 Q115.0 33.8 115.4 31.6", hi],
            ["M91.2 35.8 Q90.8 32.7 92.4 30.2", dk],
            ["M101.6 35.6 Q102.6 31.8 105.0 29.2", dk],
            ["M107.2 35.8 Q108.8 32.3 110.6 30.1", dk],
          ]}
        />
        {/* the brushed-up front edge (hairline) in a hair shade */}
        <SoftEdge d="M84.8 38.2 Q92 35.4 100.2 35.4 Q108.6 35.2 115.8 38.2" hair={hair} dk={dk} />
      </>
    ),
  };
}

/**
 * Layers for the styles ported here; null for Short, which Model.tsx draws itself. Pass `ends`
 * only for Brown: Curtain bangs and Long waves then fade to the lighter ends (no other style does).
 */
export function hairLayers(id: Hairstyle, colours: HairColours, uid: string): HairLayers | null {
  switch (id) {
    case "curtain":
      return curtain(colours, uid);
    case "ponytail":
      return ponytail({ ...colours, ends: undefined });
    case "waves":
      return waves(colours, uid);
    case "bun":
      return bun(colours, uid);
    case "sidepart":
      return sidepart(colours);
    case "brushup":
      return brushup(colours);
    default:
      return null;
  }
}

/** The reference's ears (shown by the ponytail, bun, side part and brush up). */
export function Ears({ skin }: { skin: string }) {
  return (
    <>
      <ellipse cx="81.2" cy="51" rx="3.4" ry="5.2" fill={skin} {...ST} />
      <path d="M80.6 48.5 Q79.4 51 80.6 53.5" stroke={INK} strokeOpacity={0.4} strokeWidth={1} fill="none" />
      <ellipse cx="118.8" cy="51" rx="3.4" ry="5.2" fill={skin} {...ST} />
      <path d="M119.4 48.5 Q120.6 51 119.4 53.5" stroke={INK} strokeOpacity={0.4} strokeWidth={1} fill="none" />
    </>
  );
}

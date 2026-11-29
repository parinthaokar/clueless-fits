import type { ModelStyle } from "@/lib/types";

// The model's body landmarks, one set per body, in the 200×330 drawing. Every garment template in
// ./Model.tsx is built from these: where a top meets the arm, where a waistband sits, where a hem
// or a boot ends. Change a body here and every garment follows it.

export const LANDMARK_NAMES = [
  "shoulder", // shoulder line, at the base of the neck
  "armpit",
  "bust",
  "waist", // natural waist: a high-rise waistband
  "highHip", // top of the hips: a mid-rise waistband
  "hip",
  "midThigh",
  "knee",
  "midCalf",
  "ankle",
  "floor",
] as const;
export type Landmark = (typeof LANDMARK_NAMES)[number];

type Pt = [number, number];

export interface Body {
  /** Heights (y) of the landmarks, plus the wrist (where long sleeves end). */
  y: Record<Landmark | "wrist", number>;
  /** Left side; the right side mirrors it around x = 100. */
  x: {
    neck: number; // where the shoulder line meets the neck
    shoulder: number; // the shoulder seam, at the edge of the shoulder (on the arm's outer curve)
    armpit: number; // just inside the arm's inner edge
  };
  /** The left arm's inner edge: top, elbow and wrist points. Tops overlap it so arm and body touch. */
  armInner: [Pt, Pt, Pt];
}

export const LANDMARKS: Record<ModelStyle, Body> = {
  feminine: {
    y: { shoulder: 84, armpit: 100, bust: 114, waist: 138, highHip: 152, hip: 160, midThigh: 196, knee: 226, midCalf: 262, ankle: 296, floor: 304, wrist: 182 },
    x: { neck: 93.4, shoulder: 66, armpit: 68.6 },
    armInner: [[70, 86], [69, 122], [66, 186]],
  },
  masculine: {
    y: { shoulder: 84, armpit: 100, bust: 118, waist: 148, highHip: 161, hip: 170, midThigh: 206, knee: 236, midCalf: 272, ankle: 298, floor: 304, wrist: 179.6 },
    x: { neck: 91.4, shoulder: 63.6, armpit: 66.6 },
    armInner: [[68, 86], [67, 122], [64, 186]],
  },
};

/** A length: a landmark, optionally a few units past it (a template's default, e.g. a skirt
 *  that ends just below the knee). */
export type Length = { at: Landmark; by?: number };
export const lengthY = (body: Body, length: Length) => body.y[length.at] + (length.by ?? 0);

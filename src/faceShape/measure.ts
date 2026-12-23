import { Euler } from 'three'
import { headRotation } from '../render/pose'
import type { FaceFrame, Landmark } from '../tracking/types'

/** MediaPipe Face Landmarker indices. */
const FOREHEAD_TOP = 10
const CHIN = 152
const CHEEK_L = 234
const CHEEK_R = 454
const JAW_L = 172
const JAW_R = 397
const FOREHEAD_L = 54
const FOREHEAD_R = 284

/** Measure only when the head is within this many degrees of straight on (yaw, pitch and roll). */
export const STRAIGHT_LIMIT_DEG = 12

export type Measurements = { faceLength: number; cheekWidth: number; jawWidth: number; foreheadWidth: number }
export type Ratios = { lengthToCheek: number; jawToCheek: number; foreheadToCheek: number }

/**
 * Distances in video pixels. Landmarks are normalised per axis, so x and y must be scaled by the
 * video size first or a 16:9 frame would distort every ratio. Pass the frame's `videoSize`.
 */
export function measureFace(landmarks: Landmark[], size: { w: number; h: number } = { w: 1, h: 1 }): Measurements {
  if (landmarks.length < 468) throw new RangeError(`expected at least 468 landmarks, got ${landmarks.length}`)
  const d = (a: number, b: number) => Math.hypot((landmarks[a].x - landmarks[b].x) * size.w, (landmarks[a].y - landmarks[b].y) * size.h)
  return {
    faceLength: d(FOREHEAD_TOP, CHIN),
    cheekWidth: d(CHEEK_L, CHEEK_R),
    jawWidth: d(JAW_L, JAW_R),
    foreheadWidth: d(FOREHEAD_L, FOREHEAD_R),
  }
}

/** Scale-free proportions, relative to the cheekbone width. */
export function ratiosOf(m: Measurements): Ratios {
  if (!(m.cheekWidth > 0) || !Number.isFinite(m.cheekWidth)) throw new RangeError('degenerate face: cheek width is zero')
  return { lengthToCheek: m.faceLength / m.cheekWidth, jawToCheek: m.jawWidth / m.cheekWidth, foreheadToCheek: m.foreheadWidth / m.cheekWidth }
}

const deg = (rad: number) => (rad * 180) / Math.PI

/** Head angles in degrees, from the landmarks (so no dependence on the transformation matrix's axis conventions). */
export function headAngles(f: FaceFrame): { yaw: number; pitch: number; roll: number } {
  const e = new Euler().setFromQuaternion(headRotation(f), 'YXZ')
  return { yaw: deg(e.y), pitch: deg(e.x), roll: deg(e.z) }
}

export function isStraight(f: FaceFrame): boolean {
  const a = headAngles(f)
  return Math.abs(a.yaw) < STRAIGHT_LIMIT_DEG && Math.abs(a.pitch) < STRAIGHT_LIMIT_DEG && Math.abs(a.roll) < STRAIGHT_LIMIT_DEG
}

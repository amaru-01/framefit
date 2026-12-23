import { FACE_SHAPES, type FaceShape, type ScanResult } from './types'
import { ratiosOf, type Measurements } from './measure'

export type { FaceShape } from './types'

/** Ratios [length/cheek, jaw/cheek, forehead/cheek] typical of each shape.
 *  These are estimates from common face-shape guides, not fitted to real faces. */
const PROTOTYPES: Record<FaceShape, [number, number, number]> = {
  oval: [1.4, 0.78, 0.82],
  round: [1.0, 0.88, 0.88],
  square: [1.1, 0.92, 0.9],
  heart: [1.35, 0.66, 0.95],
  oblong: [1.62, 0.8, 0.85],
  diamond: [1.38, 0.72, 0.7],
}

/** Hair often hides the hairline, so the forehead counts for less than length and jaw. */
export const FEATURE_WEIGHTS: [number, number, number] = [1, 1, 0.5]
const SIGMA = 0.06
/** Top two scores closer than this → the face is between two shapes. */
export const AMBIGUOUS_GAP = 0.1

export function classifyFaceShape(m: Measurements): Record<FaceShape, number> {
  const r = ratiosOf(m)
  const x = [r.lengthToCheek, r.jawToCheek, r.foreheadToCheek]
  const raw = {} as Record<FaceShape, number>
  let total = 0
  for (const shape of FACE_SHAPES) {
    const p = PROTOTYPES[shape]
    let d2 = 0
    for (let i = 0; i < 3; i++) d2 += FEATURE_WEIGHTS[i] * (x[i] - p[i]) ** 2
    raw[shape] = Math.exp(-d2 / (2 * SIGMA * SIGMA))
    total += raw[shape]
  }
  const out = {} as Record<FaceShape, number>
  for (const shape of FACE_SHAPES) out[shape] = total > 0 ? raw[shape] / total : 1 / FACE_SHAPES.length
  return out
}

export function summarise(scores: Record<FaceShape, number>): Pick<ScanResult, 'scores' | 'top' | 'ambiguous'> {
  const sorted = [...FACE_SHAPES].sort((a, b) => scores[b] - scores[a])
  return { scores, top: sorted[0], ambiguous: scores[sorted[0]] - scores[sorted[1]] < AMBIGUOUS_GAP }
}

/** Averages the per-frame scores so one odd frame cannot flip the verdict. */
export class ShapeAccumulator {
  private sum = Object.fromEntries(FACE_SHAPES.map((s) => [s, 0])) as Record<FaceShape, number>
  private n = 0

  add(m: Measurements): void {
    const s = classifyFaceShape(m)
    for (const k of FACE_SHAPES) this.sum[k] += s[k]
    this.n++
  }

  reset(): void {
    for (const k of FACE_SHAPES) this.sum[k] = 0
    this.n = 0
  }

  result(): ScanResult & { samples: number } {
    const scores = {} as Record<FaceShape, number>
    for (const k of FACE_SHAPES) scores[k] = this.n ? this.sum[k] / this.n : 1 / FACE_SHAPES.length
    const base = summarise(scores)
    return { ...base, ambiguous: this.n ? base.ambiguous : true, samples: this.n }
  }
}

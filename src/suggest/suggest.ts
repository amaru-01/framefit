import type { Frame } from '../catalog/schema'
import { FACE_SHAPES, type FaceShape } from '../faceShape/types'
import { AMBIGUOUS_GAP } from '../faceShape/classify'
import rulesJson from './rules.json'

type Rules = Partial<Record<FaceShape, Record<string, number>>>
const RULES: Rules = rulesJson as unknown as Rules

/** Which shapes count, and how much: the top shape alone, or the top two (normalised) when it is a close call. */
export function activeShapes(scores: Record<FaceShape, number>): Partial<Record<FaceShape, number>> {
  const sorted = [...FACE_SHAPES].sort((a, b) => scores[b] - scores[a])
  const [a, b] = sorted
  if (scores[a] - scores[b] >= AMBIGUOUS_GAP) return { [a]: 1 }
  const t = scores[a] + scores[b]
  return t > 0 ? { [a]: scores[a] / t, [b]: scores[b] / t } : { [a]: 0.5, [b]: 0.5 }
}

/** How well one frame suits one face shape, 0..1. A catalog entry that names the shape counts as a full fit. */
export function ruleWeight(shape: FaceShape, frame: Frame, rules: Rules = RULES): number {
  let w = frame.suitedFaceShapes.includes(shape) ? 1 : 0
  const r = rules[shape]
  if (!r) return w
  if (typeof r['*'] === 'number') w = Math.max(w, r['*'])
  for (const tag of frame.shapeTags) if (typeof r[tag] === 'number') w = Math.max(w, r[tag])
  return w
}

export function fitScore(scores: Record<FaceShape, number>, frame: Frame, rules: Rules = RULES): number {
  const active = activeShapes(scores)
  let total = 0
  for (const shape of FACE_SHAPES) total += (active[shape] ?? 0) * ruleWeight(shape, frame, rules)
  return total
}

/** Best fit first; equal fits keep catalog order. Never drops a frame. */
export function suggestFrames(scores: Record<FaceShape, number>, frames: Frame[], rules: Rules = RULES): Frame[] {
  return frames
    .map((frame, i) => ({ frame, i, s: fitScore(scores, frame, rules) }))
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .map((x) => x.frame)
}

/** A staff override is certain: all weight on one shape. */
export function oneHot(shape: FaceShape): Record<FaceShape, number> {
  return Object.fromEntries(FACE_SHAPES.map((s) => [s, s === shape ? 1 : 0])) as Record<FaceShape, number>
}

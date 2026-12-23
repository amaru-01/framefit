import type { Frame } from '../catalog/schema'
import { FACE_SHAPES, type FaceShape, type ScanResult } from '../faceShape/types'

/**
 * Which shapes to match frames against: the staff override if set, otherwise the detected
 * top shape; an ambiguous scan blends the top two. (Plan 3's rule table can replace this.)
 */
export function shapesToMatch(scan: ScanResult | null, override: FaceShape | null): FaceShape[] {
  if (override) return [override]
  if (!scan) return []
  if (!scan.ambiguous) return [scan.top]
  const second = FACE_SHAPES.filter((s) => s !== scan.top).sort((a, b) => scan.scores[b] - scan.scores[a])[0]
  return [scan.top, second]
}

export type Ranked = { frame: Frame; fits: boolean }

/** Best fits first. If nothing fits, every frame is returned (never an empty list) and `noMatch` is set. */
export function rankFrames(frames: Frame[], shapes: FaceShape[]): { items: Ranked[]; noMatch: boolean } {
  const score = (f: Frame) => shapes.filter((s) => f.suitedFaceShapes.includes(s)).length
  const scored = frames.map((frame, i) => ({ frame, fits: score(frame) > 0, n: score(frame), i }))
  const noMatch = shapes.length > 0 && frames.length > 0 && scored.every((x) => !x.fits)
  scored.sort((a, b) => b.n - a.n || a.i - b.i)
  return { items: scored.map(({ frame, fits }) => ({ frame, fits })), noMatch }
}

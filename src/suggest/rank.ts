import type { Frame } from '../catalog/schema'
import type { FaceShape, ScanResult } from '../faceShape/types'
import { fitScore, oneHot } from './suggest'

export type Ranked = { frame: Frame; fits: boolean }

/**
 * Plan 3's rules applied to the session: a staff override is certain and beats the scan;
 * otherwise the scan scores decide (top shape, or the top two when it is a close call).
 * Never drops a frame. With no scan and no override, the catalog order stands and nothing is marked as a fit.
 */
export function rankFrames(frames: Frame[], scan: ScanResult | null, override: FaceShape | null): { items: Ranked[]; noMatch: boolean } {
  const scores = override ? oneHot(override) : scan?.scores ?? null
  if (!scores) return { items: frames.map((frame) => ({ frame, fits: false })), noMatch: false }
  const scored = frames.map((frame, i) => ({ frame, i, s: fitScore(scores, frame) }))
  scored.sort((a, b) => b.s - a.s || a.i - b.i)
  return {
    items: scored.map(({ frame, s }) => ({ frame, fits: s > 0 })),
    noMatch: scored.length > 0 && scored.every((x) => x.s === 0),
  }
}

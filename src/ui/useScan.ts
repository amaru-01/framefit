import { useEffect, useRef, useState } from 'react'
import type { FaceFrame } from '../tracking/types'
import type { ScanResult } from '../faceShape/types'

export const SCAN_MS = 2000

/** Progress of the "hold still" scan: fills while a face is present, restarts when it is lost. */
export class ScanTimer {
  private ms = 0
  tick(dtMs: number, facePresent: boolean): number {
    this.ms = facePresent ? Math.min(SCAN_MS, this.ms + dtMs) : 0
    return this.ms / SCAN_MS
  }
}

/**
 * PLACEHOLDER until Plan 3 (face-shape classifier) is built: returns a fixed, clearly-marked result
 * after the hold-still time. Replace `usePlaceholderScan` with a hook that feeds landmarks to
 * Plan 3's `ShapeAccumulator`; the screens only depend on the `UseScan` shape below.
 */
export const SCAN_IS_PLACEHOLDER = true
export const PLACEHOLDER_SCAN: ScanResult = {
  scores: { oval: 0.72, round: 0.51, heart: 0.34, square: 0.22, oblong: 0.18, diamond: 0.09 },
  top: 'oval',
  ambiguous: false,
}

export type UseScan = (face: FaceFrame | null, active: boolean) => { progress: number; result: ScanResult | null }

export const usePlaceholderScan: UseScan = (face, active) => {
  const [progress, setProgress] = useState(0)
  const present = useRef(false)
  present.current = face !== null
  useEffect(() => {
    if (!active) { setProgress(0); return }
    const timer = new ScanTimer()
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      setProgress(timer.tick(now - last, present.current))
      last = now
    }, 100)
    return () => window.clearInterval(id)
  }, [active])
  return { progress, result: progress >= 1 ? PLACEHOLDER_SCAN : null }
}

import { useEffect, useRef, useState } from 'react'
import type { FaceFrame } from '../tracking/types'
import type { ScanResult } from '../faceShape/types'
import { ShapeAccumulator } from '../faceShape/classify'
import { isStraight, measureFace } from '../faceShape/measure'

export const SCAN_MS = 2000
/** Fewest straight-on frames before a verdict is trusted. */
export const MIN_SAMPLES = 8

/** Progress of the "hold still" scan: fills while a face is present, restarts when it is lost. */
export class ScanTimer {
  private ms = 0
  tick(dtMs: number, facePresent: boolean): number {
    this.ms = facePresent ? Math.min(SCAN_MS, this.ms + dtMs) : 0
    return this.ms / SCAN_MS
  }
}

export type ScanHint = 'no-face' | 'look-straight' | 'ok'
export type ScanState = { progress: number; hint: ScanHint; result: ScanResult | null }
export type UseScan = (face: FaceFrame | null, active: boolean) => ScanState

/**
 * Measures only while the head is straight (a turned head distorts the ratios) and the face is
 * present, averaging over the hold-still time. Looking away or losing the face restarts the scan.
 */
export class ScanSession {
  private timer = new ScanTimer()
  private acc = new ShapeAccumulator()

  tick(face: FaceFrame | null, dtMs: number): ScanState {
    if (!face || face.landmarks.length < 468) return this.restart('no-face')
    if (!isStraight(face)) return this.restart('look-straight')
    this.acc.add(measureFace(face.landmarks, face.videoSize))
    const progress = this.timer.tick(dtMs, true)
    const r = this.acc.result()
    const done = progress >= 1 && r.samples >= MIN_SAMPLES
    return { progress, hint: 'ok', result: done ? { scores: r.scores, top: r.top, ambiguous: r.ambiguous } : null }
  }

  private restart(hint: ScanHint): ScanState {
    this.timer.tick(0, false)
    this.acc.reset()
    return { progress: 0, hint, result: null }
  }
}

export const useFaceScan: UseScan = (face, active) => {
  const [state, setState] = useState<ScanState>({ progress: 0, hint: 'no-face', result: null })
  const latest = useRef(face)
  latest.current = face
  useEffect(() => {
    if (!active) { setState({ progress: 0, hint: 'no-face', result: null }); return }
    const session = new ScanSession()
    let last = performance.now()
    const id = window.setInterval(() => {
      const now = performance.now()
      setState(session.tick(latest.current, now - last))
      last = now
    }, 66)
    return () => window.clearInterval(id)
  }, [active])
  return state
}

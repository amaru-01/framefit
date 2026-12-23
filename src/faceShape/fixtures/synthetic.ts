import { Euler, Quaternion, Vector3 } from 'three'
import type { FaceFrame, Landmark } from '../../tracking/types'

export type Proportions = { length: number; cheek: number; jaw: number; forehead: number }

/** Canonical proportions (relative to a cheek width of 1) used by tests. */
export const CANON: Record<'oval' | 'round' | 'square' | 'heart' | 'oblong' | 'diamond', Proportions> = {
  round: { length: 1.0, cheek: 1, jaw: 0.88, forehead: 0.88 },
  square: { length: 1.1, cheek: 1, jaw: 0.92, forehead: 0.9 },
  oval: { length: 1.4, cheek: 1, jaw: 0.78, forehead: 0.82 },
  oblong: { length: 1.62, cheek: 1, jaw: 0.8, forehead: 0.85 },
  heart: { length: 1.35, cheek: 1, jaw: 0.66, forehead: 0.95 },
  diamond: { length: 1.38, cheek: 1, jaw: 0.72, forehead: 0.7 },
}

/**
 * A synthetic face: only the landmarks Plan 3 reads are set (10, 152, 234, 454, 172, 397, 54, 284).
 * `scale` converts proportion units to pixels; `rot` turns the head (yaw = rotation about y).
 */
export function syntheticFace(p: Proportions, opts: { scale?: number; rot?: Euler; w?: number; h?: number; timestamp?: number } = {}): FaceFrame {
  const w = opts.w ?? 1000
  const h = opts.h ?? 1000
  const scale = opts.scale ?? 300
  const q = new Quaternion().setFromEuler(opts.rot ?? new Euler())
  const lm: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  const set = (i: number, x: number, y: number) => {
    const v = new Vector3(x * scale, y * scale, 0).applyQuaternion(q)
    lm[i] = { x: 0.5 + v.x / w, y: 0.5 - v.y / h, z: -v.z / w }
  }
  set(10, 0, p.length / 2)
  set(152, 0, -p.length / 2)
  set(234, -p.cheek / 2, 0)
  set(454, p.cheek / 2, 0)
  set(172, -p.jaw / 2, -p.length * 0.3)
  set(397, p.jaw / 2, -p.length * 0.3)
  set(54, -p.forehead / 2, p.length * 0.3)
  set(284, p.forehead / 2, p.length * 0.3)
  return { timestamp: opts.timestamp ?? 0, landmarks: lm, matrix: new Array(16).fill(0), videoSize: { w, h } }
}

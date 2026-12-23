import { describe, it, expect } from 'vitest'
import { Euler, Quaternion, Vector3 } from 'three'
import { poseFromFrame, IRIS_MM, PoseSmoother, focalPx } from './pose'
import type { FaceFrame, Landmark } from '../tracking/types'

const W = 1000
const H = 1000

/** Landmarks for a face at head rotation `rot` (head space: +x image right, +y up, +z toward camera). */
function rotated(lm: Landmark[], rot: Euler) {
  const q = new Quaternion().setFromEuler(rot)
  const set = (i: number, mm: [number, number, number]) => {
    const v = new Vector3(...mm).applyQuaternion(q)
    lm[i] = { x: 0.5 + (v.x * 5) / W, y: 0.46 - (v.y * 5) / H, z: -(v.z * 5) / W }
  }
  set(234, [-70, 0, 0]); set(454, [70, 0, 0]); set(10, [0, 90, 0]); set(152, [0, -90, 0])
}

function frame(opts: { irisPx?: number; ipdPx?: number; rot?: Euler } = {}): FaceFrame {
  const lm: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  const irisPx = opts.irisPx ?? 58.5
  const ipdPx = opts.ipdPx ?? 315
  // right eye iris horizontal extremes 469 / 471, vertical 470 / 472
  lm[469] = { x: 0.4 - irisPx / 2 / W, y: 0.45, z: 0 }
  lm[471] = { x: 0.4 + irisPx / 2 / W, y: 0.45, z: 0 }
  lm[470] = { x: 0.4, y: 0.45 - 40 / H, z: 0 }
  lm[472] = { x: 0.4, y: 0.45 + 40 / H, z: 0 }
  lm[474] = { x: 0.6 - irisPx / 2 / W, y: 0.45, z: 0 }
  lm[476] = { x: 0.6 + irisPx / 2 / W, y: 0.45, z: 0 }
  lm[475] = { x: 0.6, y: 0.45 - 40 / H, z: 0 }
  lm[477] = { x: 0.6, y: 0.45 + 40 / H, z: 0 }
  lm[468] = { x: 0.5 - ipdPx / 2 / W, y: 0.45, z: 0 }
  lm[473] = { x: 0.5 + ipdPx / 2 / W, y: 0.45, z: 0 }
  rotated(lm, opts.rot ?? new Euler(0, 0, 0))
  lm[168] = { x: 0.5, y: 0.45, z: 0 }
  lm[6] = { x: 0.5, y: 0.47, z: 0 }
  return { timestamp: 0, landmarks: lm, matrix: new Array(16).fill(0), videoSize: { w: W, h: H } }
}

describe('poseFromFrame', () => {
  it('identity matrix gives zero rotation', () => {
    const p = poseFromFrame(frame())
    expect(p.quaternion[0]).toBeCloseTo(0)
    expect(p.quaternion[1]).toBeCloseTo(0)
    expect(p.quaternion[2]).toBeCloseTo(0)
    expect(p.quaternion[3]).toBeCloseTo(1)
  })
  it('recovers yaw, roll and pitch from the landmarks (sign and size)', () => {
    for (const rot of [new Euler(0, 0.5, 0), new Euler(0, -0.7, 0), new Euler(0, 0, 0.3), new Euler(0.25, 0, 0), new Euler(0.1, 0.4, -0.2, 'YXZ')]) {
      const got = new Quaternion(...poseFromFrame(frame({ rot })).quaternion)
      const want = new Quaternion().setFromEuler(rot)
      expect(Math.abs(got.dot(want))).toBeGreaterThan(0.999)
    }
  })
  it('smoother keeps a rotation continuous across the quaternion sign flip', () => {
    const sm = new PoseSmoother()
    const base = poseFromFrame(frame({ rot: new Euler(0, 0.3, 0) }))
    const a = sm.smooth(base, 0)
    const flipped = { ...base, quaternion: base.quaternion.map((v) => -v) as typeof base.quaternion }
    const b = sm.smooth(flipped, 33)
    expect(Math.abs(new Quaternion(...a.quaternion).dot(new Quaternion(...b.quaternion)))).toBeGreaterThan(0.999)
    expect(new Quaternion(...a.quaternion).dot(new Quaternion(...b.quaternion))).toBeGreaterThan(0)
  })
  it('scale from iris diameter 11.7 mm gives 5 px per mm for a 58.5 px iris', () => {
    expect(IRIS_MM).toBe(11.7)
    expect(poseFromFrame(frame({ irisPx: 58.5 })).scale).toBeCloseTo(5, 1)
  })
  it('ipdMm override changes scale', () => {
    const p = poseFromFrame(frame({ ipdPx: 315 }), 63)
    expect(p.scale).toBeCloseTo(5, 1)
    const q = poseFromFrame(frame({ ipdPx: 315 }), 70)
    expect(q.scale).toBeCloseTo(4.5, 1)
  })
  it('position is the pupil midpoint in centred, y-up pixel coordinates', () => {
    const p = poseFromFrame(frame())
    expect(p.position[0]).toBeCloseTo(0)
    expect(p.position[1]).toBeCloseTo(-(0.45 - 0.5) * H, 3)
  })
  it('focal length from a 75 degree diagonal field of view', () => {
    expect(focalPx(1280, 720)).toBeCloseTo(956, -1)
    expect(focalPx(720, 1280)).toBeCloseTo(focalPx(1280, 720), 6) // same camera held in portrait
  })
  it('implausible iris size falls back to face-width scale', () => {
    const p = poseFromFrame(frame({ irisPx: 150 })) // iris would imply 12.8 px/mm, cheeks say 5
    expect(p.scale).toBeCloseTo(5, 0)
  })
})

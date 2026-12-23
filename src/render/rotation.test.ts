import { describe, it, expect } from 'vitest'
import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { RotationEstimator } from './rotation'
import type { FaceFrame, Landmark } from '../tracking/types'

const W = 1000, H = 1000

function face(rot: Euler, matrixOf: (r: Quaternion) => number[]): FaceFrame {
  const q = new Quaternion().setFromEuler(rot)
  const lm: Landmark[] = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }))
  const put = (i: number, mm: [number, number, number]) => {
    const v = new Vector3(...mm).applyQuaternion(q)
    lm[i] = { x: 0.5 + (v.x * 4) / W, y: 0.5 - (v.y * 4) / H, z: -(v.z * 4) / W }
  }
  put(234, [-70, 0, 0]); put(454, [70, 0, 0]); put(10, [0, 90, 0]); put(152, [0, -90, 0])
  put(468, [-31.5, 0, 0]); put(473, [31.5, 0, 0]); put(168, [0, 0, 0]); put(6, [0, -12, 0])
  return { timestamp: 0, landmarks: lm, matrix: matrixOf(q), videoSize: { w: W, h: H } }
}

const asMatrix = (q: Quaternion) => new Matrix4().makeRotationFromQuaternion(q).toArray()
/** The same rotation seen in a mirrored (x-flipped) convention: S R S. */
const mirrored = (q: Quaternion) => {
  const S = new Matrix4().makeScale(-1, 1, 1)
  return new Matrix4().multiplyMatrices(S, new Matrix4().makeRotationFromQuaternion(q)).multiply(S).toArray()
}
/** Pitch-inverted: y flipped. */
const pitchFlipped = (q: Quaternion) => {
  const S = new Matrix4().makeScale(1, -1, 1)
  return new Matrix4().multiplyMatrices(S, new Matrix4().makeRotationFromQuaternion(q)).multiply(S).toArray()
}

function run(matrixOf: (q: Quaternion) => number[]) {
  const est = new RotationEstimator()
  const poses = [[0.1, 0.4, 0.05], [-0.2, -0.5, -0.1], [0.15, 0.3, 0.12], [-0.1, -0.35, -0.08], [0.2, 0.45, 0], [0, -0.4, 0.1]]
  let last = new Quaternion()
  let truth = new Quaternion()
  for (let i = 0; i < 80; i++) {
    const [x, y, z] = poses[i % poses.length]
    const rot = new Euler(x, y, z, 'YXZ')
    last = est.resolve(face(rot, matrixOf))
    truth = new Quaternion().setFromEuler(rot)
  }
  return Math.abs(last.dot(truth))
}

describe('RotationEstimator', () => {
  it('uses the matrix as is when it agrees with the landmarks', () => {
    expect(run(asMatrix)).toBeGreaterThan(0.995)
  })
  it('corrects a mirrored yaw/roll convention', () => {
    expect(run(mirrored)).toBeGreaterThan(0.99)
  })
  it('corrects an inverted pitch convention', () => {
    expect(run(pitchFlipped)).toBeGreaterThan(0.99)
  })
  it('falls back to the landmarks when there is no matrix', () => {
    expect(run(() => new Array(16).fill(0))).toBeGreaterThan(0.995)
  })
})

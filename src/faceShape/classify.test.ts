import { describe, expect, it } from 'vitest'
import { classifyFaceShape, ShapeAccumulator } from './classify'
import { measureFace } from './measure'
import { CANON, syntheticFace, type Proportions } from './fixtures/synthetic'
import { FACE_SHAPES, type FaceShape } from './types'

const measure = (p: Proportions) => {
  const f = syntheticFace(p)
  return measureFace(f.landmarks, f.videoSize)
}
const mix = (a: Proportions, b: Proportions, t = 0.5): Proportions => ({
  length: a.length + (b.length - a.length) * t, cheek: 1,
  jaw: a.jaw + (b.jaw - a.jaw) * t, forehead: a.forehead + (b.forehead - a.forehead) * t,
})
const sum = (s: Record<FaceShape, number>) => FACE_SHAPES.reduce((n, k) => n + s[k], 0)
const top = (s: Record<FaceShape, number>) => [...FACE_SHAPES].sort((a, b) => s[b] - s[a])[0]

describe('classifyFaceShape', () => {
  for (const shape of FACE_SHAPES) {
    it(`canonical ${shape} proportions classify as ${shape}`, () => {
      const s = classifyFaceShape(measure(CANON[shape]))
      expect(top(s)).toBe(shape)
      expect(sum(s)).toBeCloseTo(1, 6)
    })
  }

  it('round has length ≈ cheek width, oblong is much longer (the plan’s anchors)', () => {
    expect(CANON.round.length).toBeCloseTo(1.0, 1)
    expect(CANON.oblong.length).toBeGreaterThan(1.5)
  })

  it('scores are probabilities: all between 0 and 1', () => {
    const s = classifyFaceShape(measure(CANON.heart))
    for (const k of FACE_SHAPES) { expect(s[k]).toBeGreaterThanOrEqual(0); expect(s[k]).toBeLessThanOrEqual(1) }
  })

  it('small measurement noise does not change the verdict for a clear face', () => {
    for (const shape of FACE_SHAPES) {
      const p = CANON[shape]
      for (const d of [-0.02, 0.02]) {
        const s = classifyFaceShape(measure({ ...p, length: p.length + d, jaw: p.jaw - d, forehead: p.forehead + d }))
        expect(top(s)).toBe(shape)
      }
    }
  })

  it('works on any scale (ratios, not sizes): a child-sized and a very wide face', () => {
    const small = syntheticFace(CANON.oval, { scale: 40 })
    const big = syntheticFace(CANON.oval, { scale: 900 })
    expect(top(classifyFaceShape(measureFace(small.landmarks, small.videoSize)))).toBe('oval')
    expect(top(classifyFaceShape(measureFace(big.landmarks, big.videoSize)))).toBe('oval')
  })
})

describe('ShapeAccumulator', () => {
  it('averages over samples and reports the top shape', () => {
    const acc = new ShapeAccumulator()
    for (let i = 0; i < 20; i++) acc.add(measure(CANON.square))
    const r = acc.result()
    expect(r.samples).toBe(20)
    expect(r.top).toBe('square')
    expect(r.ambiguous).toBe(false)
    expect(sum(r.scores)).toBeCloseTo(1, 6)
  })

  it('ambiguous is true when the top two scores are within 0.10', () => {
    const acc = new ShapeAccumulator()
    acc.add(measure(mix(CANON.oval, CANON.diamond)))
    const r = acc.result()
    const sorted = [...FACE_SHAPES].sort((a, b) => r.scores[b] - r.scores[a])
    expect(r.scores[sorted[0]] - r.scores[sorted[1]]).toBeLessThan(0.1)
    expect(r.ambiguous).toBe(true)
  })

  it('a few noisy frames are outvoted by many clean ones', () => {
    const acc = new ShapeAccumulator()
    for (let i = 0; i < 30; i++) acc.add(measure(CANON.round))
    for (let i = 0; i < 3; i++) acc.add(measure(CANON.oblong))
    expect(acc.result().top).toBe('round')
  })

  it('with no samples it never claims certainty', () => {
    const r = new ShapeAccumulator().result()
    expect(r.samples).toBe(0)
    expect(r.ambiguous).toBe(true)
    expect(sum(r.scores)).toBeCloseTo(1, 6)
  })

  it('reset clears the samples', () => {
    const acc = new ShapeAccumulator()
    acc.add(measure(CANON.round))
    acc.reset()
    expect(acc.result().samples).toBe(0)
  })
})

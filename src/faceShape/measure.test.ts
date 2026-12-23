import { describe, expect, it } from 'vitest'
import { Euler } from 'three'
import { headAngles, isStraight, measureFace, ratiosOf, STRAIGHT_LIMIT_DEG } from './measure'
import { CANON, syntheticFace } from './fixtures/synthetic'

describe('measureFace', () => {
  it('symmetric synthetic face yields the expected ratios', () => {
    const f = syntheticFace(CANON.oval)
    const r = ratiosOf(measureFace(f.landmarks, f.videoSize))
    expect(r.lengthToCheek).toBeCloseTo(1.4, 2)
    expect(r.jawToCheek).toBeCloseTo(0.78, 2)
    expect(r.foreheadToCheek).toBeCloseTo(0.82, 2)
  })

  it('is scale invariant (x2 landmarks gives the same ratios)', () => {
    const a = syntheticFace(CANON.heart, { scale: 150 })
    const b = syntheticFace(CANON.heart, { scale: 300 })
    const ra = ratiosOf(measureFace(a.landmarks, a.videoSize))
    const rb = ratiosOf(measureFace(b.landmarks, b.videoSize))
    expect(rb.lengthToCheek).toBeCloseTo(ra.lengthToCheek, 6)
    expect(rb.jawToCheek).toBeCloseTo(ra.jawToCheek, 6)
  })

  it('accounts for a non-square video (wide frame gives the same ratios as a square one)', () => {
    const sq = syntheticFace(CANON.square, { w: 1000, h: 1000 })
    const wide = syntheticFace(CANON.square, { w: 1600, h: 900 })
    const a = ratiosOf(measureFace(sq.landmarks, sq.videoSize))
    const b = ratiosOf(measureFace(wide.landmarks, wide.videoSize))
    expect(b.lengthToCheek).toBeCloseTo(a.lengthToCheek, 6)
  })

  it('rejects a landmark set that is too short instead of returning nonsense', () => {
    expect(() => measureFace([], { w: 1, h: 1 })).toThrow(/landmarks/)
  })

  it('rejects a degenerate face (zero cheek width)', () => {
    const f = syntheticFace({ length: 1, cheek: 0, jaw: 0.5, forehead: 0.5 })
    expect(() => ratiosOf(measureFace(f.landmarks, f.videoSize))).toThrow(/degenerate/i)
  })
})

describe('head pose gate', () => {
  it('a face looking straight is accepted', () => {
    expect(isStraight(syntheticFace(CANON.oval))).toBe(true)
  })
  it(`a head turned more than ${STRAIGHT_LIMIT_DEG} degrees is rejected`, () => {
    const turned = syntheticFace(CANON.oval, { rot: new Euler(0, (20 * Math.PI) / 180, 0, 'YXZ') })
    expect(isStraight(turned)).toBe(false)
    expect(Math.abs(headAngles(turned).yaw)).toBeGreaterThan(STRAIGHT_LIMIT_DEG)
  })
  it('a small turn inside the limit is accepted', () => {
    const slight = syntheticFace(CANON.oval, { rot: new Euler(0, (6 * Math.PI) / 180, 0, 'YXZ') })
    expect(isStraight(slight)).toBe(true)
  })
  it('a tilted head (roll) is rejected', () => {
    const tilted = syntheticFace(CANON.oval, { rot: new Euler(0, 0, (20 * Math.PI) / 180, 'YXZ') })
    expect(isStraight(tilted)).toBe(false)
  })
  it('a nodding head (pitch) is rejected', () => {
    const nod = syntheticFace(CANON.oval, { rot: new Euler((20 * Math.PI) / 180, 0, 0, 'YXZ') })
    expect(isStraight(nod)).toBe(false)
  })
})

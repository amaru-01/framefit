import { describe, expect, it } from 'vitest'
import { FpsMeter } from './fps'

describe('FpsMeter', () => {
  it('average of 33 ms frames is about 30 fps', () => {
    const m = new FpsMeter()
    for (let i = 0; i < 60; i++) m.tick(i * 33)
    expect(m.average()).toBeGreaterThan(29.5)
    expect(m.average()).toBeLessThan(30.5)
  })
  it('is 0 before two frames have arrived', () => {
    const m = new FpsMeter()
    expect(m.average()).toBe(0)
    m.tick(100)
    expect(m.average()).toBe(0)
  })
  it('only looks at the most recent frames, so it follows a slowdown', () => {
    const m = new FpsMeter(30)
    let t = 0
    for (let i = 0; i < 100; i++) m.tick((t += 16))
    for (let i = 0; i < 40; i++) m.tick((t += 100))
    expect(m.average()).toBeCloseTo(10, 0)
  })
  it('ignores a timestamp that goes backwards instead of reporting nonsense', () => {
    const m = new FpsMeter()
    m.tick(1000); m.tick(1033); m.tick(500); m.tick(533)
    expect(Number.isFinite(m.average())).toBe(true)
    expect(m.average()).toBeGreaterThan(0)
  })
})

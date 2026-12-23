import { describe, it, expect } from 'vitest'
import { OneEuroFilter } from './oneEuro'

describe('OneEuroFilter', () => {
  it('constant input stays constant', () => {
    const f = new OneEuroFilter({ minCutoff: 1, beta: 0.01 })
    let v = 0
    for (let i = 0; i < 30; i++) v = f.filter(5, i * 33)
    expect(v).toBeCloseTo(5, 6)
  })

  it('step input converges without overshoot', () => {
    const f = new OneEuroFilter({ minCutoff: 1, beta: 0.01 })
    for (let i = 0; i < 10; i++) f.filter(0, i * 33)
    let v = 0
    for (let i = 10; i < 120; i++) {
      v = f.filter(1, i * 33)
      expect(v).toBeLessThanOrEqual(1 + 1e-9)
    }
    expect(v).toBeGreaterThan(0.99)
  })

  it('high speed input has less lag than low speed', () => {
    const run = (step: number) => {
      const f = new OneEuroFilter({ minCutoff: 1, beta: 0.5 })
      let v = 0
      for (let i = 0; i < 30; i++) v = f.filter(i * step, i * 33)
      return (29 * step - v) / (29 * step)
    }
    expect(run(10)).toBeLessThan(run(0.1))
  })
})

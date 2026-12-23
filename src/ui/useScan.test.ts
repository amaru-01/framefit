import { describe, expect, it } from 'vitest'
import { ScanTimer, SCAN_MS } from './useScan'

describe('ScanTimer', () => {
  it('fills over SCAN_MS of continuous face presence', () => {
    const t = new ScanTimer()
    expect(t.tick(SCAN_MS / 2, true)).toBeCloseTo(0.5)
    expect(t.tick(SCAN_MS / 2, true)).toBe(1)
  })
  it('losing the face restarts the scan', () => {
    const t = new ScanTimer()
    t.tick(SCAN_MS * 0.8, true)
    expect(t.tick(100, false)).toBe(0)
    expect(t.tick(SCAN_MS / 2, true)).toBeCloseTo(0.5)
  })
  it('never exceeds 1', () => {
    expect(new ScanTimer().tick(SCAN_MS * 5, true)).toBe(1)
  })
})

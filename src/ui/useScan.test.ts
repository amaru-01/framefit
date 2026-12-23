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

import { ScanSession, MIN_SAMPLES } from './useScan'
import { Euler } from 'three'
import { CANON, syntheticFace } from '../faceShape/fixtures/synthetic'

const face = (rotDeg = 0, shape: keyof typeof CANON = 'square') =>
  syntheticFace(CANON[shape], { rot: new Euler(0, (rotDeg * Math.PI) / 180, 0) })

describe('ScanSession', () => {
  const run = (s: ScanSession, f: ReturnType<typeof face> | null, ms: number, step = 66) => {
    let out = s.tick(f, 0)
    for (let t = 0; t < ms; t += step) out = s.tick(f, step)
    return out
  }

  it('a straight face held still gives the classified shape', () => {
    const out = run(new ScanSession(), face(0, 'square'), SCAN_MS + 200)
    expect(out.hint).toBe('ok')
    expect(out.result?.top).toBe('square')
  })

  it('no result before the hold-still time is up', () => {
    const out = run(new ScanSession(), face(), SCAN_MS / 2)
    expect(out.result).toBeNull()
    expect(out.progress).toBeGreaterThan(0.3)
  })

  it('a turned head asks the customer to look straight and never measures', () => {
    const out = run(new ScanSession(), face(25), SCAN_MS * 2)
    expect(out.hint).toBe('look-straight')
    expect(out.progress).toBe(0)
    expect(out.result).toBeNull()
  })

  it('no face, or a landmark list that is too short, restarts the scan', () => {
    const s = new ScanSession()
    run(s, face(), SCAN_MS * 0.8)
    expect(s.tick(null, 66).progress).toBe(0)
    const short = { ...face(), landmarks: [] }
    expect(s.tick(short, 66)).toMatchObject({ hint: 'no-face', result: null })
  })

  it('glancing away mid-scan restarts it; samples from before do not leak in', () => {
    const s = new ScanSession()
    run(s, face(0, 'round'), SCAN_MS * 0.9)
    s.tick(face(30), 66)
    const out = run(s, face(0, 'oblong'), SCAN_MS + 200)
    expect(out.result?.top).toBe('oblong')
  })

  it('needs a minimum number of straight frames, however long the gaps between them', () => {
    const s = new ScanSession()
    expect(MIN_SAMPLES).toBeGreaterThan(1)
    expect(s.tick(face(), SCAN_MS * 3).result).toBeNull()
  })
})

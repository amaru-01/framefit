import { beforeEach, describe, expect, it } from 'vitest'
import { effectiveFaceShape, MAX_SNAPSHOTS, useSession } from './session'
import type { ScanResult } from '../faceShape/types'

const scan: ScanResult = {
  scores: { oval: 0.5, round: 0.2, square: 0.1, heart: 0.1, oblong: 0.05, diamond: 0.05 },
  top: 'oval',
  ambiguous: false,
}
const shot = (n: number) => ({ image: `data:image/jpeg;base64,${n}`, frameId: 'round-01', preset: 'acetate', colour: '#7b4a2d' })

beforeEach(() => useSession.getState().reset())

describe('session', () => {
  it('starts empty with sensible material defaults', () => {
    const s = useSession.getState()
    expect(s.faceShape).toBeNull()
    expect(s.selectedFrameId).toBeNull()
    expect(s.materialChoice).toEqual({ preset: 'acetate', colour: '#7b4a2d' })
    expect(s.snapshots).toEqual([])
  })

  it('override wins over detected', () => {
    const s = useSession.getState()
    s.setScan(scan)
    expect(effectiveFaceShape(useSession.getState())).toBe('oval')
    s.setOverride('round')
    expect(effectiveFaceShape(useSession.getState())).toBe('round')
    s.setOverride(null)
    expect(effectiveFaceShape(useSession.getState())).toBe('oval')
  })

  it('no scan and no override means no effective shape', () => {
    expect(effectiveFaceShape(useSession.getState())).toBeNull()
  })

  it('keeps only the newest snapshots', () => {
    const s = useSession.getState()
    for (let i = 0; i < MAX_SNAPSHOTS + 2; i++) s.addSnapshot(shot(i))
    const kept = useSession.getState().snapshots
    expect(kept).toHaveLength(MAX_SNAPSHOTS)
    expect(kept[kept.length - 1].image).toContain(String(MAX_SNAPSHOTS + 1))
  })

  it('reset clears everything', () => {
    const s = useSession.getState()
    s.setScan(scan)
    s.setOverride('square')
    s.selectFrame('rect-01')
    s.setMaterial('metal')
    s.setColour('#000000')
    s.addSnapshot(shot(1))
    s.setNotes('check navy')
    s.reset()
    const r = useSession.getState()
    expect(r.faceShape).toBeNull()
    expect(r.override).toBeNull()
    expect(r.selectedFrameId).toBeNull()
    expect(r.materialChoice).toEqual({ preset: 'acetate', colour: '#7b4a2d' })
    expect(r.snapshots).toEqual([])
    expect(r.notes).toBe('')
  })
})

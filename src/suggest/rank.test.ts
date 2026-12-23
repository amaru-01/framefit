import { describe, expect, it } from 'vitest'
import { rankFrames } from './rank'
import type { Frame } from '../catalog/schema'
import type { ScanResult } from '../faceShape/types'

const f = (id: string, tags: string[], suited: Frame['suitedFaceShapes'] = []): Frame => ({
  id, name: id, source: 'stock', shapeTags: tags, suitedFaceShapes: suited, glb: `/${id}.glb`, widthMm: 140,
  materials: [], colours: [], textures: [], stock: 'in_stock',
})
const frames = [f('rd', ['round']), f('rc', ['rectangular']), f('av', ['aviator'])]
const scan = (top: ScanResult['top'], ambiguous = false): ScanResult => ({
  scores: { oval: 0, round: 0, square: 0, heart: 0, oblong: 0, diamond: 0, [top]: 0.7 }, top, ambiguous,
})
const ids = (r: ReturnType<typeof rankFrames>) => r.items.map((i) => i.frame.id)

describe('rankFrames', () => {
  it('uses the scan: a round face puts the rectangular frame first', () => {
    const r = rankFrames(frames, scan('round'), null)
    expect(ids(r)[0]).toBe('rc')
    expect(r.items.map((i) => i.fits)).toEqual([true, false, false])
  })
  it('a staff override beats the scan', () => {
    expect(ids(rankFrames(frames, scan('round'), 'heart'))[0]).toBe('av')
  })
  it('oval suits all frames, so nothing is "no match"', () => {
    const r = rankFrames(frames, scan('oval'), null)
    expect(ids(r)).toEqual(['rd', 'rc', 'av'])
    expect(r.noMatch).toBe(false)
  })
  it('no frame fits: all returned, noMatch flagged, none marked as fitting', () => {
    const r = rankFrames([f('x', ['aviator'])], scan('round'), null)
    expect(r.items).toHaveLength(1)
    expect(r.noMatch).toBe(true)
    expect(r.items[0].fits).toBe(false)
  })
  it('no scan and no override: catalog order, nothing flagged', () => {
    const r = rankFrames(frames, null, null)
    expect(ids(r)).toEqual(['rd', 'rc', 'av'])
    expect(r.noMatch).toBe(false)
    expect(rankFrames([], null, null).items).toEqual([])
  })
})

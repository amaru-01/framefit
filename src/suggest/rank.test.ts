import { describe, expect, it } from 'vitest'
import { rankFrames, shapesToMatch } from './rank'
import type { Frame } from '../catalog/schema'
import type { ScanResult } from '../faceShape/types'

const f = (id: string, suited: Frame['suitedFaceShapes']): Frame => ({
  id, name: id, source: 'stock', shapeTags: [], suitedFaceShapes: suited, glb: `/${id}.glb`, widthMm: 140,
  materials: [], colours: [], textures: [], stock: 'in_stock',
})
const frames = [f('a', ['oval']), f('b', ['round']), f('c', ['round', 'oval']), f('d', [])]

const scan = (top: ScanResult['top'], second: ScanResult['top'], ambiguous: boolean): ScanResult => {
  const scores = { oval: 0, round: 0, square: 0, heart: 0, oblong: 0, diamond: 0 }
  scores[top] = 0.4
  scores[second] = ambiguous ? 0.35 : 0.2
  return { scores, top, ambiguous }
}

describe('shapesToMatch', () => {
  it('override wins and is the only shape', () => {
    expect(shapesToMatch(scan('oval', 'round', true), 'square')).toEqual(['square'])
  })
  it('clear result uses the top shape only', () => {
    expect(shapesToMatch(scan('oval', 'round', false), null)).toEqual(['oval'])
  })
  it('ambiguous result blends the top two', () => {
    expect(shapesToMatch(scan('oval', 'round', true), null)).toEqual(['oval', 'round'])
  })
  it('nothing known means nothing to match', () => {
    expect(shapesToMatch(null, null)).toEqual([])
  })
})

describe('rankFrames', () => {
  it('puts matching frames first, keeping catalog order within each group', () => {
    const r = rankFrames(frames, ['round'])
    expect(r.items.map((i) => i.frame.id)).toEqual(['b', 'c', 'a', 'd'])
    expect(r.items.map((i) => i.fits)).toEqual([true, true, false, false])
    expect(r.noMatch).toBe(false)
  })

  it('frames matching more of the shapes rank higher', () => {
    const r = rankFrames(frames, ['oval', 'round'])
    expect(r.items[0].frame.id).toBe('c')
  })

  it('no frame matches: all frames, noMatch flagged, none marked as fitting', () => {
    const r = rankFrames([f('x', ['heart'])], ['round'])
    expect(r.items).toHaveLength(1)
    expect(r.noMatch).toBe(true)
    expect(r.items[0].fits).toBe(false)
  })

  it('unknown shape or empty catalog never throws', () => {
    expect(rankFrames(frames, []).items).toHaveLength(4)
    expect(rankFrames(frames, []).noMatch).toBe(false)
    expect(rankFrames([], ['round']).items).toEqual([])
  })
})

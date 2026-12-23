import { describe, expect, it } from 'vitest'
import { activeShapes, fitScore, oneHot, ruleWeight, suggestFrames } from './suggest'
import type { Frame } from '../catalog/schema'
import type { FaceShape } from '../faceShape/types'

const f = (id: string, tags: string[], suited: Frame['suitedFaceShapes'] = []): Frame => ({
  id, name: id, source: 'stock', shapeTags: tags, suitedFaceShapes: suited, glb: `/${id}.glb`, widthMm: 140,
  materials: [], colours: [], textures: [], stock: 'in_stock',
})
const rect = f('rect', ['rectangular', 'angular'])
const round = f('round', ['round', 'oval'])
const aviator = f('avi', ['aviator'])
const cat = f('cat', ['cat-eye'])
const frames = [round, rect, aviator, cat]

const scores = (top: FaceShape, topV: number, second?: FaceShape, secondV = 0): Record<FaceShape, number> => {
  const s = { oval: 0, round: 0, square: 0, heart: 0, oblong: 0, diamond: 0 }
  s[top] = topV
  if (second) s[second] = secondV
  return s
}
const ids = (fs: Frame[]) => fs.map((x) => x.id)

describe('suggestFrames', () => {
  it('round face ranks rectangular above round', () => {
    const r = ids(suggestFrames(oneHot('round'), frames))
    expect(r.indexOf('rect')).toBeLessThan(r.indexOf('round'))
  })
  it('square face prefers round/oval frames', () => {
    expect(ids(suggestFrames(oneHot('square'), frames))[0]).toBe('round')
  })
  it('heart prefers aviator; diamond prefers cat-eye', () => {
    expect(ids(suggestFrames(oneHot('heart'), frames))[0]).toBe('avi')
    expect(ids(suggestFrames(oneHot('diamond'), [rect, aviator, cat]))[0]).toBe('cat')
  })
  it('oval suits everything: catalog order is kept', () => {
    expect(ids(suggestFrames(oneHot('oval'), frames))).toEqual(ids(frames))
    expect(fitScore(oneHot('oval'), aviator)).toBeGreaterThan(0)
  })
  it('ambiguous scores blend the top two shapes’ rules', () => {
    const amb = scores('round', 0.4, 'heart', 0.36)
    const r = ids(suggestFrames(amb, frames))
    // round wants rect, heart wants aviator: both beat the frames neither wants
    expect(r.slice(0, 2).sort()).toEqual(['avi', 'rect'])
    expect(activeShapes(amb)).toMatchObject({ round: expect.any(Number), heart: expect.any(Number) })
  })
  it('a clear result uses the top shape only', () => {
    expect(Object.keys(activeShapes(scores('round', 0.6, 'heart', 0.1)))).toEqual(['round'])
  })
  it('unknown tags are ignored, never throw', () => {
    const odd = f('odd', ['not-a-tag', 'bottom-light'])
    expect(() => suggestFrames(oneHot('round'), [odd])).not.toThrow()
    expect(fitScore(oneHot('round'), odd)).toBe(0)
    expect(ruleWeight('heart', odd)).toBe(1) // bottom-light is a known tag for heart
  })
  it('an explicit suitedFaceShapes entry counts as a full fit', () => {
    expect(ruleWeight('round', f('x', [], ['round']))).toBe(1)
  })
  it('never drops frames and handles an empty catalog', () => {
    expect(suggestFrames(oneHot('round'), frames)).toHaveLength(4)
    expect(suggestFrames(oneHot('round'), [])).toEqual([])
  })
})

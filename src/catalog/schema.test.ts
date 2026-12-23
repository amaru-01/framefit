import { describe, expect, it } from 'vitest'
import { parseCatalog } from './schema'

const good = {
  id: 'round-01',
  name: 'Marlow',
  source: 'stock',
  shapeTags: ['round'],
  suitedFaceShapes: ['oval', 'square'],
  glb: '/frames/round-01.glb',
  widthMm: 138,
  materials: ['acetate', 'metal'],
  colours: ['#7b4a2d', '#000000'],
  textures: [],
  priceCents: 18900,
  stock: 'in_stock',
}

describe('parseCatalog', () => {
  it('valid catalog parses', () => {
    const r = parseCatalog({ frames: [good] })
    expect(r.warnings).toEqual([])
    expect(r.frames).toHaveLength(1)
    expect(r.frames[0].name).toBe('Marlow')
  })

  it('frame with bad field skipped and warned', () => {
    const bad = { ...good, id: 'bad-01', widthMm: 'wide' }
    const r = parseCatalog({ frames: [bad, good] })
    expect(r.frames.map((f) => f.id)).toEqual(['round-01'])
    expect(r.warnings).toHaveLength(1)
    expect(r.warnings[0]).toContain('bad-01')
  })

  it('duplicate ids rejected', () => {
    const r = parseCatalog({ frames: [good, { ...good, name: 'Copy' }] })
    expect(r.frames).toHaveLength(1)
    expect(r.frames[0].name).toBe('Marlow')
    expect(r.warnings.join(' ')).toMatch(/duplicate/i)
    expect(r.warnings.join(' ')).toContain('round-01')
  })

  it('invalid colour or unknown face shape is a bad field', () => {
    expect(parseCatalog({ frames: [{ ...good, colours: ['brown'] }] }).frames).toHaveLength(0)
    expect(parseCatalog({ frames: [{ ...good, suitedFaceShapes: ['triangle'] }] }).frames).toHaveLength(0)
  })

  it('optional fields default: textures empty, price absent', () => {
    const { textures: _t, priceCents: _p, ...min } = good
    const r = parseCatalog({ frames: [min] })
    expect(r.frames[0].textures).toEqual([])
    expect(r.frames[0].priceCents).toBeUndefined()
  })

  it('a frame without an id is warned by position, never throws', () => {
    const { id: _i, ...noId } = good
    const r = parseCatalog({ frames: [noId] })
    expect(r.frames).toHaveLength(0)
    expect(r.warnings[0]).toContain('#1')
  })

  it('garbage input gives an empty catalog and a warning, never throws', () => {
    for (const raw of [null, 42, 'x', {}, { frames: 'no' }]) {
      const r = parseCatalog(raw)
      expect(r.frames).toEqual([])
      expect(r.warnings.length).toBeGreaterThan(0)
    }
  })
})

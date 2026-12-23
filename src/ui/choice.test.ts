import { describe, expect, it } from 'vitest'
import { availableMaterials, coerceChoice, colourName, reservationSummary, resolvePreset } from './choice'
import type { Frame } from '../catalog/schema'

const frame = (over: Partial<Frame> = {}): Frame => ({
  id: 'f', name: 'Marlow', source: 'stock', shapeTags: ['round'], suitedFaceShapes: ['oval'], glb: '/f.glb', widthMm: 130,
  materials: ['acetate', 'metal'], colours: ['#000000', '#c9a227'], textures: [], stock: 'in_stock', ...over,
})

describe('coerceChoice', () => {
  it('keeps a valid choice', () => {
    expect(coerceChoice(frame(), { preset: 'metal', colour: '#c9a227' })).toEqual({ preset: 'metal', colour: '#c9a227' })
  })
  it('falls back to the frame’s first material and colour when unsupported', () => {
    expect(coerceChoice(frame(), { preset: 'matte', colour: '#7b4a2d' })).toEqual({ preset: 'acetate', colour: '#000000' })
  })
  it('a frame with no listed materials or colours leaves the choice alone', () => {
    const c = { preset: 'matte', colour: '#7b4a2d' }
    expect(coerceChoice(frame({ materials: [], colours: [] }), c)).toEqual(c)
  })
})

describe('availableMaterials', () => {
  it('lists known presets the frame supports, in preset order', () => {
    expect(availableMaterials(frame({ materials: ['metal', 'acetate', 'unobtainium'] })).map((p) => p.id)).toEqual(['acetate', 'metal'])
  })
})

describe('resolvePreset', () => {
  it('finds a built-in preset, falling back to acetate for an unknown id', () => {
    expect(resolvePreset('metal', frame()).metalness).toBeGreaterThan(0.8)
    expect(resolvePreset('nope', frame()).id).toBe('acetate')
  })
  it('a listed texture becomes a textured preset', () => {
    const p = resolvePreset('texture:/tex/horn.png', frame({ textures: ['/tex/horn.png'] }))
    expect(p.textureUrl).toBe('/tex/horn.png')
  })
})

describe('colourName', () => {
  it('names the standard swatches and shows hex for others', () => {
    expect(colourName('#7b4a2d')).toBe('Chestnut')
    expect(colourName('#123456')).toBe('#123456')
  })
})

describe('reservationSummary', () => {
  it('includes frame, material, colour, face shape, stock and notes', () => {
    const t = reservationSummary(frame({ stock: 'on_demand' }), { preset: 'metal', colour: '#c9a227' }, 'oval', 'prefers light')
    expect(t).toContain('Marlow')
    expect(t).toContain('Metal')
    expect(t).toContain('Gold')
    expect(t).toMatch(/oval/i)
    expect(t).toMatch(/on demand/i)
    expect(t).toContain('prefers light')
  })
  it('works with no face shape or notes', () => {
    expect(reservationSummary(frame(), { preset: 'acetate', colour: '#000000' }, null, '')).toContain('Marlow')
  })
})

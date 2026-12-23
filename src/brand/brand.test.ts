import { describe, expect, it } from 'vitest'
import { contrastRatio, DEFAULT_BRAND, onColour, parseBrand } from './brand'

describe('contrast helpers', () => {
  it('black on white is 21:1 and identical colours are 1:1', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0)
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
  })
  it('onColour picks the readable text colour', () => {
    expect(onColour('#111111')).toBe('#ffffff')
    expect(onColour('#2f5d50')).toBe('#ffffff')
    expect(onColour('#f2e3a0')).toBe('#000000')
    for (const bg of ['#c9a227', '#7a2e5a', '#1f4a7a', '#e0e0e0']) expect(contrastRatio(onColour(bg), bg)).toBeGreaterThanOrEqual(4.5)
  })
})

describe('parseBrand', () => {
  it('a valid file is used as given', () => {
    const r = parseBrand({ shopName: 'Acme Optics', accent: '#1f4a7a', headingFont: 'sans', logo: '/brand/logo.svg' })
    expect(r.warnings).toEqual([])
    expect(r.brand).toEqual({ shopName: 'Acme Optics', accent: '#1f4a7a', headingFont: 'sans', logo: '/brand/logo.svg' })
  })

  it('missing optional fields fall back to defaults', () => {
    const r = parseBrand({ shopName: 'Acme' })
    expect(r.brand.accent).toBe(DEFAULT_BRAND.accent)
    expect(r.brand.headingFont).toBe(DEFAULT_BRAND.headingFont)
    expect(r.brand.logo).toBeUndefined()
  })

  it('an accent too pale to see against the background is rejected with a warning', () => {
    const r = parseBrand({ shopName: 'Acme', accent: '#f5f0a0' })
    expect(r.brand.accent).toBe(DEFAULT_BRAND.accent)
    expect(r.warnings.join(' ')).toMatch(/accent/i)
  })

  it('a malformed accent is rejected with a warning', () => {
    const r = parseBrand({ shopName: 'Acme', accent: 'green' })
    expect(r.brand.accent).toBe(DEFAULT_BRAND.accent)
    expect(r.warnings).toHaveLength(1)
  })

  it('garbage input gives the default brand and a warning, never throws', () => {
    for (const raw of [null, 7, 'x', []]) {
      const r = parseBrand(raw)
      expect(r.brand).toEqual(DEFAULT_BRAND)
      expect(r.warnings.length).toBeGreaterThan(0)
    }
  })
})

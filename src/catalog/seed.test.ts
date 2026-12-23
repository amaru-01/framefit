import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseCatalog } from './schema'

describe('public/catalog.json', () => {
  const r = parseCatalog(JSON.parse(readFileSync('public/catalog.json', 'utf8')))

  it('is valid with no warnings and holds the five Plan 1 frames', () => {
    expect(r.warnings).toEqual([])
    expect(r.frames.map((f) => f.id).sort()).toEqual(['aviator-01', 'cateye-01', 'rect-01', 'round-01', 'square-01'])
  })

  it('every glb path points at a file in public/', () => {
    for (const f of r.frames) expect(() => readFileSync('public' + f.glb)).not.toThrow()
  })
})

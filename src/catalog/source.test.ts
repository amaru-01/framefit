import { describe, expect, it } from 'vitest'
import { JsonCatalogSource } from './source'

const res = (body: unknown, ok = true) => ({ ok, status: ok ? 200 : 404, json: async () => body }) as Response

describe('JsonCatalogSource', () => {
  it('loads and validates', async () => {
    const f = async () => res({ frames: [] })
    const r = await new JsonCatalogSource('/catalog.json', f as typeof fetch).list()
    expect(r.frames).toEqual([])
  })

  it('network failure gives an empty list plus a warning', async () => {
    const f = async () => { throw new Error('offline') }
    const r = await new JsonCatalogSource('/catalog.json', f as typeof fetch).list()
    expect(r.frames).toEqual([])
    expect(r.warnings.join(' ')).toContain('offline')
  })

  it('HTTP error gives an empty list plus a warning', async () => {
    const f = async () => res({}, false)
    const r = await new JsonCatalogSource('/catalog.json', f as typeof fetch).list()
    expect(r.warnings.join(' ')).toContain('404')
  })

  it('invalid JSON gives an empty list plus a warning', async () => {
    const f = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('bad json') } }) as unknown as Response
    const r = await new JsonCatalogSource('/catalog.json', f as typeof fetch).list()
    expect(r.frames).toEqual([])
    expect(r.warnings.length).toBe(1)
  })
})

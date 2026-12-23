// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { DataTexture } from 'three'
import { loadFrame } from './loadFrame'
import { applyColour, applyMaterial, PRESETS } from './materials'

const load = async () => {
  const b = readFileSync('public/frames/round-01.glb')
  const buf = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
  return loadFrame('x.glb', new AbortController().signal, async () => buf)
}
const metal = PRESETS.find((p) => p.kind === 'metal')!

describe('materials', () => {
  it('metal preset sets metalness>0.8', async () => {
    const f = await load()
    await applyMaterial(f, 'frame', metal, '#c9a227')
    expect(f.slots.frame.metalness).toBeGreaterThan(0.8)
  })
  it('colour change keeps texture', async () => {
    const f = await load()
    const tex = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
    await applyMaterial(f, 'frame', { ...metal, textureUrl: 't.png' }, '#ffffff', async () => tex)
    applyColour(f, 'frame', '#8b1e2d')
    expect(f.slots.frame.map).toBe(tex)
    expect(f.slots.frame.color.getHexString()).toBe('8b1e2d')
  })
  it('invalid hex throws', async () => {
    const f = await load()
    expect(() => applyColour(f, 'frame', 'red')).toThrow(/invalid colour/)
    await expect(applyMaterial(f, 'frame', metal, '#12')).rejects.toThrow(/invalid colour/)
  })
  it('each loaded frame has its own materials', async () => {
    const a = await load()
    const b = await load()
    applyColour(a, 'frame', '#ff0000')
    expect(b.slots.frame.color.getHexString()).not.toBe('ff0000')
  })
})

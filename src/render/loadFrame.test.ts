// @vitest-environment node
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { Document, NodeIO } from '@gltf-transform/core'
import { loadFrame } from './loadFrame'

const fromDisk = async () => {
  const b = readFileSync('public/frames/round-01.glb')
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer
}
const ctl = () => new AbortController().signal

describe('loadFrame', () => {
  it('loads a real frame with anchors and slots', async () => {
    const f = await loadFrame('x.glb', ctl(), fromDisk)
    expect(f.anchors.bridge.name).toBe('anchor_bridge')
    expect(Object.keys(f.slots).sort()).toEqual(['frame', 'lens', 'temple_tips'])
    expect(f.meshes.length).toBeGreaterThan(0)
  })

  it('has separate temple arms and one shared material per slot', async () => {
    const f = await loadFrame('x.glb', ctl(), fromDisk)
    expect(f.temples.L).not.toBeNull()
    expect(f.temples.R).not.toBeNull()
    const frameMats = new Set(f.meshes.map((m) => m.material).filter((m) => (m as { name: string }).name === 'frame'))
    expect(frameMats.size).toBe(1)
  })

  it('missing anchor rejects with clear error', async () => {
    const doc = new Document()
    const scene = doc.createScene()
    scene.addChild(doc.createNode('anchor_bridge'))
    for (const n of ['frame', 'lens', 'temple_tips']) doc.createMaterial(n)
    const glb = await new NodeIO().writeBinary(doc)
    const buf = glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer
    await expect(loadFrame('x.glb', ctl(), async () => buf)).rejects.toThrow(/anchor_ear_L, anchor_ear_R/)
  })

  it('aborted load rejects with AbortError', async () => {
    const c = new AbortController()
    c.abort()
    await expect(loadFrame('x.glb', c.signal, fromDisk)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('abort during fetch rejects and cleans up', async () => {
    const c = new AbortController()
    const slow = async () => {
      const b = await fromDisk()
      c.abort()
      return b
    }
    await expect(loadFrame('x.glb', c.signal, slow)).rejects.toMatchObject({ name: 'AbortError' })
  })

  it('dispose frees geometries', async () => {
    const f = await loadFrame('x.glb', ctl(), fromDisk)
    let disposed = 0
    for (const m of f.meshes) m.geometry.addEventListener('dispose', () => disposed++)
    f.dispose()
    expect(disposed).toBe(f.meshes.length)
  })
})

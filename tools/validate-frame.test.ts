// @vitest-environment node
import { describe, it, expect, beforeAll } from 'vitest'
import { Document, NodeIO } from '@gltf-transform/core'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { validateFrame } from './validate-frame'

interface Opts { skipNode?: string; widthMm?: number; dupMaterial?: boolean; bigTexture?: boolean }

async function makeGlb(path: string, o: Opts = {}) {
  const doc = new Document()
  const scene = doc.createScene()
  const half = (o.widthMm ?? 140) / 2
  const nodes: [string, number][] = [['anchor_bridge', 0], ['anchor_ear_L', -half], ['anchor_ear_R', half]]
  for (const [name, x] of nodes) {
    if (name === o.skipNode) continue
    scene.addChild(doc.createNode(name).setTranslation([x, 0, 0]))
  }
  const names = o.dupMaterial ? ['frame', 'frame', 'temple_tips'] : ['frame', 'lens', 'temple_tips']
  for (const n of names) doc.createMaterial(n)
  if (o.bigTexture) {
    const buf = doc.createBuffer()
    void buf
    doc.createTexture('bigtex').setImage(new Uint8Array(1_200_000)).setMimeType('image/png')
  }
  await new NodeIO().write(path, doc)
}

let dir: string
beforeAll(() => { dir = mkdtempSync(join(tmpdir(), 'ff-')) })

describe('validateFrame', () => {
  it('valid frame passes', async () => {
    const p = join(dir, 'ok.glb'); await makeGlb(p)
    const r = await validateFrame(p)
    expect(r.errors).toEqual([])
    expect(r.ok).toBe(true)
  })
  it('missing anchor_ear_L reports "anchor_ear_L"', async () => {
    const p = join(dir, 'm.glb'); await makeGlb(p, { skipNode: 'anchor_ear_L' })
    const r = await validateFrame(p)
    expect(r.ok).toBe(false)
    expect(r.errors.join(' ')).toContain('anchor_ear_L')
  })
  it('file over 1 MB fails and names largest texture', async () => {
    const p = join(dir, 'big.glb'); await makeGlb(p, { bigTexture: true })
    const r = await validateFrame(p)
    expect(r.ok).toBe(false)
    expect(r.errors.join(' ')).toContain('bigtex')
  })
  it('duplicate material names rejected', async () => {
    const p = join(dir, 'dup.glb'); await makeGlb(p, { dupMaterial: true })
    const r = await validateFrame(p)
    expect(r.ok).toBe(false)
    expect(r.errors.join(' ')).toMatch(/frame/)
  })
  it('width outside 110-160 mm fails', async () => {
    const p = join(dir, 'w.glb'); await makeGlb(p, { widthMm: 0.14 })
    const r = await validateFrame(p)
    expect(r.ok).toBe(false)
    expect(r.errors.join(' ')).toMatch(/width/i)
  })
})

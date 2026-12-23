import { NodeIO } from '@gltf-transform/core'
import { statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export interface FrameReport { ok: boolean; errors: string[]; warnings: string[] }

const ANCHORS = ['anchor_bridge', 'anchor_ear_L', 'anchor_ear_R']
const SLOTS = ['frame', 'lens', 'temple_tips']
const MAX_BYTES = 1_000_000
const MIN_W = 110
const MAX_W = 160

export async function validateFrame(path: string): Promise<FrameReport> {
  const errors: string[] = []
  const warnings: string[] = []
  const doc = await new NodeIO().read(path)
  const root = doc.getRoot()

  const nodes = new Map(root.listNodes().map((n) => [n.getName(), n]))
  for (const a of ANCHORS) if (!nodes.has(a)) errors.push(`missing anchor node: ${a}`)

  const names = root.listMaterials().map((m) => m.getName())
  for (const s of SLOTS) {
    const count = names.filter((n) => n === s).length
    if (count === 0) errors.push(`missing material slot: ${s}`)
    if (count > 1) errors.push(`material slot name used ${count} times: ${s}`)
  }

  const size = statSync(path).size
  if (size > MAX_BYTES) {
    const biggest = root
      .listTextures()
      .map((t) => ({ name: t.getName() || t.getURI() || '(unnamed)', bytes: t.getImage()?.byteLength ?? 0 }))
      .sort((a, b) => b.bytes - a.bytes)[0]
    errors.push(`file is ${(size / 1e6).toFixed(2)} MB (max 1 MB)${biggest ? `; largest texture: ${biggest.name} (${biggest.bytes} bytes)` : ''}`)
  }

  const l = nodes.get('anchor_ear_L')
  const r = nodes.get('anchor_ear_R')
  if (l && r) {
    const width = Math.abs(r.getWorldTranslation()[0] - l.getWorldTranslation()[0])
    if (width < MIN_W || width > MAX_W) errors.push(`frame width ${width.toFixed(1)} mm outside ${MIN_W}-${MAX_W} mm (units must be mm)`)
  }

  for (const t of root.listTextures()) {
    const dim = (t.getSize() ?? [0, 0]) as number[]
    if (dim.some((d) => d > 0 && (d & (d - 1)) !== 0)) warnings.push(`texture ${t.getName() || '(unnamed)'} is not power-of-two`)
  }
  return { ok: errors.length === 0, errors, warnings }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const files = process.argv.slice(2).filter((a) => a !== '--')
  let failed = false
  for (const f of files) {
    const r = await validateFrame(f)
    console.log(`${r.ok ? 'OK  ' : 'FAIL'} ${f}`)
    r.errors.forEach((e) => console.log(`   error: ${e}`))
    r.warnings.forEach((w) => console.log(`   warn: ${w}`))
    if (!r.ok) failed = true
  }
  if (files.length === 0) console.log('usage: npm run validate:frames -- <file.glb...>')
  process.exit(failed ? 1 : 0)
}

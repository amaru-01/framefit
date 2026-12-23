import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Material, Mesh, MeshStandardMaterial, Object3D, type BufferGeometry, type Texture } from 'three'

export type Slot = 'frame' | 'lens' | 'temple_tips'
export const SLOTS: Slot[] = ['frame', 'lens', 'temple_tips']
const ANCHORS = ['anchor_bridge', 'anchor_ear_L', 'anchor_ear_R'] as const

export type LoadedFrame = {
  root: Object3D
  anchors: { bridge: Object3D; earL: Object3D; earR: Object3D }
  /** The two temple arms (separate objects so the head can hide each one independently). */
  temples: { L: Object3D | null; R: Object3D | null }
  slots: Record<Slot, MeshStandardMaterial>
  meshes: Mesh[]
  dispose(): void
}

export type Fetcher = (url: string, signal: AbortSignal) => Promise<ArrayBuffer>
const defaultFetcher: Fetcher = async (url, signal) => {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`could not load frame ${url}: HTTP ${res.status}`)
  return res.arrayBuffer()
}

const abortError = () => new DOMException('frame load aborted', 'AbortError')

export async function loadFrame(url: string, signal: AbortSignal, fetcher: Fetcher = defaultFetcher): Promise<LoadedFrame> {
  if (signal.aborted) throw abortError()
  const buf = await fetcher(url, signal)
  if (signal.aborted) throw abortError()
  const gltf = await new GLTFLoader().parseAsync(buf, '')
  const root = gltf.scene

  const find = (name: string) => root.getObjectByName(name)
  const found = ANCHORS.map((n) => find(n))
  const missing = ANCHORS.filter((_, i) => !found[i])
  if (missing.length) {
    disposeTree(root)
    throw new Error(`frame ${url} is missing anchor: ${missing.join(', ')}`)
  }

  const meshes: Mesh[] = []
  const slots = {} as Record<Slot, MeshStandardMaterial>
  const own = new Map<Material, MeshStandardMaterial>() // one private copy per material, shared by every mesh using it
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    meshes.push(o)
    const orig = o.material as Material
    let m = own.get(orig)
    if (!m) {
      m = orig.clone() as MeshStandardMaterial
      own.set(orig, m)
      if ((SLOTS as string[]).includes(m.name)) slots[m.name as Slot] = m
    }
    o.material = m
  })
  const lacking = SLOTS.filter((s) => !slots[s])
  if (lacking.length) {
    disposeTree(root)
    throw new Error(`frame ${url} is missing material slot: ${lacking.join(', ')}`)
  }
  if (signal.aborted) {
    disposeTree(root)
    throw abortError()
  }

  return {
    root,
    anchors: { bridge: found[0]!, earL: found[1]!, earR: found[2]! },
    temples: { L: root.getObjectByName('temple_L') ?? null, R: root.getObjectByName('temple_R') ?? null },
    slots,
    meshes,
    dispose: () => disposeTree(root),
  }
}

export function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return
    ;(o.geometry as BufferGeometry).dispose()
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    for (const m of mats as MeshStandardMaterial[]) {
      for (const v of Object.values(m)) if (v && (v as Texture).isTexture) (v as Texture).dispose()
      m.dispose()
    }
  })
}

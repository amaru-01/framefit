import { Color, SRGBColorSpace, Texture, TextureLoader } from 'three'
import type { LoadedFrame, Slot } from './loadFrame'

export type MaterialPreset = {
  id: string
  label: string
  kind: 'acetate' | 'metal' | 'wood' | 'matte'
  roughness: number
  metalness: number
  textureUrl?: string
}

export const PRESETS: MaterialPreset[] = [
  { id: 'acetate', label: 'Acetate', kind: 'acetate', roughness: 0.25, metalness: 0 },
  { id: 'matte', label: 'Matte', kind: 'matte', roughness: 0.85, metalness: 0 },
  { id: 'metal', label: 'Metal', kind: 'metal', roughness: 0.3, metalness: 0.95 },
]

export const COLOURS = ['#1a0f0a', '#000000', '#7b4a2d', '#c9a227', '#c0c0c8', '#1f3a5f', '#8b1e2d', '#2e6b4f']

const HEX = /^#[0-9a-f]{6}$/i
const assertHex = (hex: string) => {
  if (!HEX.test(hex)) throw new Error(`invalid colour "${hex}" (expected #rrggbb)`)
}

export type TextureLoadFn = (url: string) => Promise<Texture>
const defaultLoad: TextureLoadFn = async (url) => {
  const t = await new TextureLoader().loadAsync(url)
  t.colorSpace = SRGBColorSpace
  return t
}

export function applyColour(frame: LoadedFrame, slot: Slot, hex: string): void {
  assertHex(hex)
  frame.slots[slot].color = new Color(hex)
}

export async function applyMaterial(
  frame: LoadedFrame,
  slot: Slot,
  preset: MaterialPreset,
  colour: string,
  loadTexture: TextureLoadFn = defaultLoad,
): Promise<void> {
  assertHex(colour)
  const m = frame.slots[slot]
  m.roughness = preset.roughness
  m.metalness = preset.metalness
  m.color = new Color(colour)
  if (preset.textureUrl) {
    m.map = await loadTexture(preset.textureUrl)
  } else if (m.map) {
    m.map.dispose()
    m.map = null
  }
  m.needsUpdate = true
}

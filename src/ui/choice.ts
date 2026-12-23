import type { Frame } from '../catalog/schema'
import type { FaceShape } from '../faceShape/types'
import { PRESETS, type MaterialPreset } from '../render/materials'
import type { MaterialChoice } from '../state/session'

export const COLOUR_NAMES: Record<string, string> = {
  '#1a0f0a': 'Espresso', '#000000': 'Black', '#7b4a2d': 'Chestnut', '#c9a227': 'Gold',
  '#c0c0c8': 'Silver', '#1f3a5f': 'Navy', '#8b1e2d': 'Burgundy', '#2e6b4f': 'Forest',
}
export const colourName = (hex: string) => COLOUR_NAMES[hex.toLowerCase()] ?? hex

export const availableMaterials = (f: Frame): MaterialPreset[] => PRESETS.filter((p) => f.materials.includes(p.id))

const TEXTURE = 'texture:'
export const texturePresetId = (url: string) => TEXTURE + url
export const textureLabel = (url: string) => (url.split('/').pop() ?? url).replace(/\.[a-z0-9]+$/i, '')

export function resolvePreset(id: string, f: Frame): MaterialPreset {
  if (id.startsWith(TEXTURE)) {
    const url = id.slice(TEXTURE.length)
    if (f.textures.includes(url)) return { id, label: textureLabel(url), kind: 'acetate', roughness: 0.25, metalness: 0, textureUrl: url }
  }
  return PRESETS.find((p) => p.id === id) ?? PRESETS[0]
}

/** After switching frames, keep the customer's material and colour where the new frame offers them. */
export function coerceChoice(f: Frame, c: MaterialChoice): MaterialChoice {
  const preset = f.materials.length === 0 || f.materials.includes(c.preset) || c.preset.startsWith(TEXTURE) ? c.preset : f.materials[0]
  const colour = f.colours.length === 0 || f.colours.map((x) => x.toLowerCase()).includes(c.colour.toLowerCase()) ? c.colour : f.colours[0]
  return { preset, colour }
}

export function reservationSummary(f: Frame, c: MaterialChoice, shape: FaceShape | null, notes: string): string {
  const preset = resolvePreset(c.preset, f)
  return [
    `Frame: ${f.name} (${f.id})`,
    `Material: ${preset.label} · Colour: ${colourName(c.colour)}`,
    `Availability: ${f.stock === 'on_demand' ? 'On demand' : 'In stock'}`,
    shape ? `Face shape: ${shape}` : null,
    notes.trim() ? `Notes: ${notes.trim()}` : null,
  ].filter(Boolean).join('\n')
}

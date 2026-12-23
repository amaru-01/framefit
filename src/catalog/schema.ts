import { z } from 'zod'
import { FACE_SHAPES } from '../faceShape/types'

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected #rrggbb')

export const FrameSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  source: z.enum(['stock', 'bespoke']),
  shapeTags: z.array(z.string()),
  suitedFaceShapes: z.array(z.enum(FACE_SHAPES)),
  glb: z.string().min(1),
  widthMm: z.number().positive(),
  materials: z.array(z.string()),
  colours: z.array(hex),
  textures: z.array(z.string()).default([]),
  priceCents: z.number().int().nonnegative().optional(),
  stock: z.enum(['in_stock', 'on_demand']),
})
export type Frame = z.infer<typeof FrameSchema>

export type CatalogResult = { frames: Frame[]; warnings: string[] }

const issueText = (e: z.ZodError) => e.issues.map((i) => `${i.path.join('.') || 'frame'}: ${i.message}`).join('; ')

/** Validate a raw catalog. Bad frames are skipped with a warning; this never throws. */
export function parseCatalog(raw: unknown): CatalogResult {
  const list = (raw as { frames?: unknown } | null)?.frames
  if (!Array.isArray(list)) return { frames: [], warnings: ['catalog: expected an object with a "frames" array'] }

  const frames: Frame[] = []
  const warnings: string[] = []
  const seen = new Set<string>()
  list.forEach((item, index) => {
    const parsed = FrameSchema.safeParse(item)
    const rawId = (item as { id?: unknown } | null)?.id
    const label = typeof rawId === 'string' && rawId ? rawId : `#${index + 1}`
    if (!parsed.success) {
      warnings.push(`frame ${label} skipped: ${issueText(parsed.error)}`)
      return
    }
    if (seen.has(parsed.data.id)) {
      warnings.push(`frame ${parsed.data.id} skipped: duplicate id`)
      return
    }
    seen.add(parsed.data.id)
    frames.push(parsed.data)
  })
  return { frames, warnings }
}

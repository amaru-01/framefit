import { z } from 'zod'

/** The app's fixed background; the accent must stand out from it (selection rings, focus outlines). */
export const PAPER = '#faf8f4'
const MIN_ACCENT_VS_PAPER = 3

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** WCAG contrast ratio, 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
/** Text colour that reads best on the given background. */
export const onColour = (bg: string): '#ffffff' | '#000000' => (contrastRatio('#ffffff', bg) >= contrastRatio('#000000', bg) ? '#ffffff' : '#000000')

export type Brand = { shopName: string; logo?: string; accent: string; headingFont: 'serif' | 'sans' }
export const DEFAULT_BRAND: Brand = { shopName: 'Your optician', accent: '#2f5d50', headingFont: 'serif' }

const Raw = z.object({
  shopName: z.string().min(1),
  logo: z.string().min(1).optional(),
  accent: z.string().optional(),
  headingFont: z.enum(['serif', 'sans']).optional(),
})

/** Validate brand.json. Problems fall back to defaults with a warning; this never throws. */
export function parseBrand(raw: unknown): { brand: Brand; warnings: string[] } {
  const p = Raw.safeParse(raw)
  if (!p.success) return { brand: { ...DEFAULT_BRAND }, warnings: ['brand: invalid brand.json, using the default look'] }
  const warnings: string[] = []
  let accent = DEFAULT_BRAND.accent
  if (p.data.accent !== undefined) {
    if (!/^#[0-9a-fA-F]{6}$/.test(p.data.accent)) warnings.push(`brand: accent "${p.data.accent}" is not #rrggbb, using the default accent`)
    else if (contrastRatio(p.data.accent, PAPER) < MIN_ACCENT_VS_PAPER) warnings.push(`brand: accent ${p.data.accent} is too pale to see against the background (needs ${MIN_ACCENT_VS_PAPER}:1), using the default accent`)
    else accent = p.data.accent.toLowerCase()
  }
  const brand: Brand = { shopName: p.data.shopName, accent, headingFont: p.data.headingFont ?? DEFAULT_BRAND.headingFont }
  if (p.data.logo) brand.logo = p.data.logo
  return { brand, warnings }
}

export async function loadBrand(url: string, fetchImpl: typeof fetch = (...a) => fetch(...a)): Promise<{ brand: Brand; warnings: string[] }> {
  try {
    const res = await fetchImpl(url)
    if (!res.ok) return { brand: { ...DEFAULT_BRAND }, warnings: [`brand: could not load ${url} (HTTP ${res.status}), using the default look`] }
    return parseBrand(await res.json())
  } catch (e) {
    return { brand: { ...DEFAULT_BRAND }, warnings: [`brand: could not load ${url} (${e instanceof Error ? e.message : String(e)}), using the default look`] }
  }
}

/** Set the brand's CSS variables on an element (normally the app root). */
export function brandStyle(b: Brand): Record<string, string> {
  return {
    '--brand': b.accent,
    '--brand-ink': onColour(b.accent),
    '--display': b.headingFont === 'serif' ? 'Georgia, serif' : "system-ui, 'Segoe UI', sans-serif",
  }
}

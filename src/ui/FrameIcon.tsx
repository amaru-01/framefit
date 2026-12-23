import type { Frame } from '../catalog/schema'

/** Simple line drawing chosen from the frame's shape tags (real thumbnails can replace this later). */
const SHAPES: Record<string, string> = {
  round: '<circle cx="78" cy="62" r="52"/><circle cx="222" cy="62" r="52"/><path d="M130 52q20-14 40 0"/>',
  rectangular: '<rect x="24" y="30" width="108" height="66" rx="16"/><rect x="168" y="30" width="108" height="66" rx="16"/><path d="M132 48q18-12 36 0"/>',
  aviator: '<path d="M26 34q54-8 104 4 6 40-18 60-30 18-70-4-20-18-16-60z"/><path d="M274 34q-54-8-104 4-6 40 18 60 30 18 70-4 20-18 16-60z"/><path d="M130 44q20-14 40 0"/>',
  'cat-eye': '<path d="M24 52q10-24 46-22 50 4 62 26-4 40-34 44-50 4-74-48z"/><path d="M276 52q-10-24-46-22-50 4-62 26 4 40 34 44 50 4 74-48z"/><path d="M132 52q18-12 36 0"/>',
  square: '<rect x="22" y="26" width="110" height="76" rx="6"/><rect x="168" y="26" width="110" height="76" rx="6"/><path d="M132 46q18-12 36 0"/>',
}
const ORDER = ['aviator', 'cat-eye', 'rectangular', 'square', 'round']

export function shapeKey(f: Pick<Frame, 'shapeTags'>): string {
  return ORDER.find((k) => f.shapeTags.includes(k)) ?? 'rectangular'
}

export function FrameIcon({ frame, colour = '#2a2f2d', width = 5 }: { frame: Pick<Frame, 'shapeTags'>; colour?: string; width?: number }) {
  return (
    <svg viewBox="-10 0 320 126" fill="none" stroke={colour} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      dangerouslySetInnerHTML={{ __html: `${SHAPES[shapeKey(frame)]}<path d="M24 50L-6 44M276 50l30-6"/>` }} />
  )
}

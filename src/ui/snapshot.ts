/** Compose the mirrored video and the 3D layer into one JPEG data URL (max 960 px wide). */
export function composeSnapshot(video: HTMLVideoElement, gl: HTMLCanvasElement | null, mirror: boolean): string | null {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return null
  const scale = Math.min(1, 960 / vw)
  const w = Math.round(vw * scale)
  const h = Math.round(vh * scale)
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const ctx = out.getContext('2d')
  if (!ctx) return null
  if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1) }
  ctx.drawImage(video, 0, 0, w, h)
  if (gl && gl.width > 0 && gl.height > 0) ctx.drawImage(gl, 0, 0, w, h)
  return out.toDataURL('image/jpeg', 0.85)
}

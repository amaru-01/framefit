import { describe, expect, it } from 'vitest'
import { checkDeployment } from './check-deploy'

const HTML = '<html><div id="root"></div><script type="module" src="/assets/index-abc.js"></script></html>'
type Spec = { status?: number; headers?: Record<string, string>; body?: string }
const site = (over: Record<string, Spec> = {}) => {
  const good: Record<string, Spec> = {
    '/': { headers: { 'permissions-policy': 'camera=(self)' }, body: HTML },
    '/assets/index-abc.js': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    '/catalog.json': { headers: { 'cache-control': 'public, max-age=60, must-revalidate' } },
    '/brand.json': { headers: { 'cache-control': 'public, max-age=60, must-revalidate' } },
    '/sw.js': { headers: { 'cache-control': 'no-cache' } },
    '/manifest.webmanifest': {}, '/mediapipe/face_landmarker.task': {},
    '/mediapipe/wasm/vision_wasm_internal.wasm': {}, '/frames/round-01.glb': {},
    '/dev/portrait.jpg': { headers: { 'content-type': 'text/html' }, body: HTML },
    ...over,
  }
  return async (url: string) => {
    const s = good[new URL(url).pathname]
    if (!s) return { status: 404, headers: new Headers(), text: async () => '' }
    return { status: s.status ?? 200, headers: new Headers(s.headers), text: async () => s.body ?? '' }
  }
}
const failing = async (base: string, over?: Record<string, Spec>) =>
  (await checkDeployment(base, site(over))).filter((c) => !c.ok).map((c) => c.name)

describe('checkDeployment', () => {
  it('a correct HTTPS deployment passes everything', async () => {
    expect(await failing('https://framefit.example.workers.dev')).toEqual([])
  })
  it('plain http fails loudly (the camera would be blocked)', async () => {
    expect(await failing('http://framefit.example.workers.dev')).toContain('served over HTTPS')
  })
  it('localhost is fine without https', async () => {
    expect(await failing('http://localhost:8787')).not.toContain('served over HTTPS')
  })
  it('catches a missing camera permission header and a long-cached catalog', async () => {
    const f = await failing('https://x.dev', {
      '/': { body: HTML },
      '/catalog.json': { headers: { 'cache-control': 'public, max-age=31536000, immutable' } },
    })
    expect(f).toContain('camera allowed for this site (Permissions-Policy)')
    expect(f).toContain('/catalog.json is short-cached')
  })
  it('catches a published test face photo, and a missing model', async () => {
    const f = await failing('https://x.dev', {
      '/dev/portrait.jpg': { headers: { 'content-type': 'image/jpeg' } },
      '/frames/round-01.glb': { status: 404 },
    })
    expect(f).toContain('no test face photo is published')
    expect(f).toContain('/frames/round-01.glb is there')
  })
  it('an unreachable site fails instead of throwing', async () => {
    const down = async () => { throw new Error('offline') }
    const r = await checkDeployment('https://x.dev', down as never)
    expect(r.some((c) => !c.ok)).toBe(true)
  })
})

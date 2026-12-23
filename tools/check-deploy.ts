export type Check = { name: string; ok: boolean; detail: string }
type Fetch = (url: string, init?: { method?: string }) => Promise<Pick<Response, 'status' | 'headers' | 'text'>>

/** Checks a deployed FrameFit address. Fails loudly: the camera does not work without HTTPS. */
export async function checkDeployment(base: string, doFetch: Fetch = fetch as Fetch): Promise<Check[]> {
  const out: Check[] = []
  const add = (name: string, ok: boolean, detail: string) => out.push({ name, ok, detail })
  const root = base.replace(/\/+$/, '')
  const u = new URL(root)
  const local = u.hostname === 'localhost' || u.hostname === '127.0.0.1'
  add('served over HTTPS', u.protocol === 'https:' || local, u.protocol === 'https:' ? 'https' : `${u.protocol}// — browsers block the camera here`)

  const get = async (path: string, method = 'GET') => {
    try { return await doFetch(root + path, { method }) } catch { return null }
  }

  const home = await get('/')
  const html = home && home.status === 200 ? await home.text() : ''
  add('home page loads', !!html && html.includes('<div id="root">'), home ? `status ${home.status}` : 'no response')
  const policy = home?.headers.get('permissions-policy') ?? ''
  add('camera allowed for this site (Permissions-Policy)', /camera=\(self\)/.test(policy), policy || 'header missing')

  const asset = /\/assets\/[^"']+\.js/.exec(html)?.[0]
  if (asset) {
    const r = await get(asset, 'HEAD')
    const cc = r?.headers.get('cache-control') ?? ''
    add('hashed build files cache for a year', /immutable/.test(cc) && /max-age=31536000/.test(cc), cc || 'header missing')
  } else add('hashed build files cache for a year', false, 'no /assets script found in the home page')

  for (const path of ['/catalog.json', '/brand.json']) {
    const r = await get(path)
    const max = Number(/max-age=(\d+)/.exec(r?.headers.get('cache-control') ?? '')?.[1] ?? Infinity)
    add(`${path} is short-cached`, r?.status === 200 && max <= 300, r ? `status ${r.status}, ${r.headers.get('cache-control') ?? 'no cache header'}` : 'no response')
  }
  const sw = await get('/sw.js')
  add('offline service worker is served and never stale', sw?.status === 200 && /no-cache|max-age=0/.test(sw.headers.get('cache-control') ?? ''), sw ? `status ${sw.status}` : 'no response')
  for (const path of ['/manifest.webmanifest', '/mediapipe/face_landmarker.task', '/mediapipe/wasm/vision_wasm_internal.wasm', '/frames/round-01.glb']) {
    const r = await get(path, 'HEAD')
    add(`${path} is there`, r?.status === 200, r ? `status ${r.status}` : 'no response')
  }
  const dev = await get('/dev/portrait.jpg', 'HEAD')
  add('no test face photo is published', !dev || !(dev.headers.get('content-type') ?? '').startsWith('image/'), dev ? `status ${dev.status}` : 'not served')
  return out
}

const isMain = process.argv[1]?.replace(/\\/g, '/').endsWith('tools/check-deploy.ts')
if (isMain) {
  const url = process.argv[2]
  if (!url) { console.error('Usage: npm run check:deploy -- https://framefit.<your-subdomain>.workers.dev'); process.exit(2) }
  const results = await checkDeployment(url)
  for (const c of results) console.log(`${c.ok ? 'PASS' : 'FAIL'}  ${c.name}  (${c.detail})`)
  const failed = results.filter((c) => !c.ok)
  if (failed.length) { console.error(`\n${failed.length} check(s) failed. Do not use this address in the shop yet.`); process.exit(1) }
  console.log('\nAll checks passed.')
}

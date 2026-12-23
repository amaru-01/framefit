import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./render/FrameCanvas', () => ({ FrameCanvas: () => null }))

import { App, type AppProps } from './App'
import { parseCatalog, type Frame } from './catalog/schema'
import type { CatalogSource } from './catalog/source'
import type { ScanResult } from './faceShape/types'
import { useSession } from './state/session'
import type { FaceFrame, TrackingStatus } from './tracking/types'

const seed = parseCatalog(JSON.parse(readFileSync('public/catalog.json', 'utf8')))
const SCAN: ScanResult = { scores: { oval: 0.7, round: 0.5, heart: 0.3, square: 0.2, oblong: 0.1, diamond: 0.1 }, top: 'oval', ambiguous: false }
const FACE: FaceFrame = { timestamp: 0, landmarks: [], matrix: [], videoSize: { w: 640, h: 480 } }

const source = (frames: Frame[], warnings: string[] = []): CatalogSource => ({ list: async () => ({ frames, warnings }) })
const gate = { scanning: true }
const props = (over: Partial<AppProps> = {}, status: TrackingStatus = 'ready'): AppProps => ({
  catalog: source(seed.frames),
  useScan: (_f, active) => ({ hint: 'ok' as const, progress: active && gate.scanning ? 1 : 0, result: active && gate.scanning ? SCAN : null }),
  useTracking: () => ({ frame: status === 'ready' ? FACE : null, status, flip: () => {}, retry: () => {}, facing: 'user' as const }),
  capture: () => 'data:image/jpeg;base64,AAAA',
  ...over,
})

beforeEach(() => {
  gate.scanning = true
  useSession.getState().reset()
  vi.stubGlobal('fetch', async () => ({ ok: true, status: 200, json: async () => ({ shopName: 'Test Optics', accent: '#1f4a7a' }) }))
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const heading = () => screen.findByRole('heading', { level: 1 })

describe('staff flow', () => {
  it('scan -> suggestions -> pick frame -> change colour -> snapshot -> reserve note -> reset', async () => {
    render(<App {...props()} />)

    expect((await heading()).textContent).toBe('Your face looks oval')
    expect(screen.getAllByText('Great fit').length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: /Kestrel/ }))
    fireEvent.click(screen.getByRole('button', { name: /Try them on/ }))
    expect(await screen.findByRole('tablist', { name: 'Frame source' })).toBeTruthy()
    expect(useSession.getState().selectedFrameId).toBe('rect-01')

    fireEvent.click(screen.getAllByRole('button', { name: 'Gold' })[0])
    expect(useSession.getState().materialChoice.colour).toBe('#c9a227')
    expect(screen.getAllByRole('button', { name: 'Gold' })[0].getAttribute('aria-pressed')).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Take snapshot' }))
    expect(await screen.findByText('Photo saved')).toBeTruthy()
    expect(useSession.getState().snapshots).toEqual([{ image: 'data:image/jpeg;base64,AAAA', frameId: 'rect-01', preset: 'acetate', colour: '#c9a227' }])
    fireEvent.click(screen.getByRole('button', { name: 'Open photo 1 in compare' }))
    expect(screen.getByRole('region', { name: 'Compare' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '‹ Back to try-on' }))

    fireEvent.click(screen.getByRole('button', { name: 'Reserve' }))
    const dialog = await screen.findByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Notes for the shop'), { target: { value: 'wants navy too' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Save note' }))
    expect(useSession.getState().notes).toBe('wants navy too')

    gate.scanning = false
    fireEvent.click(screen.getByRole('button', { name: /Staff/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /New customer/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear and restart' }))
    expect(await screen.findByRole('region', { name: 'Face scan' })).toBeTruthy()
    const s = useSession.getState()
    expect([s.faceShape, s.override, s.selectedFrameId, s.snapshots, s.notes]).toEqual([null, null, null, [], ''])
  })

  it('New customer asks first, and Keep going leaves everything as it was', async () => {
    render(<App {...props()} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: /Try them on/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Staff/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /New customer/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Keep going' }))
    expect(screen.queryByRole('alertdialog')).toBeNull()
    expect(useSession.getState().faceShape).not.toBeNull()
  })

  it('customer view hides staff controls and the dots button brings them back', async () => {
    render(<App {...props()} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: /Try them on/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Staff/ }))
    fireEvent.click(screen.getByRole('menuitem', { name: /Hide staff controls/ }))
    expect(document.querySelector('.app')?.getAttribute('data-customer')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Show staff controls' }))
    expect(document.querySelector('.app')?.getAttribute('data-customer')).toBe('false')
  })

  it('staff override beats the detected shape and re-ranks the frames', async () => {
    render(<App {...props()} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: 'heart' }))
    expect((await heading()).textContent).toBe('Your face looks heart')
    const first = document.querySelector('.cards .card')!
    expect(first.textContent).toContain('Skyline')
  })

  it('selecting a frame without a colour it offers keeps the choice valid', async () => {
    const odd: Frame = { ...seed.frames[0], id: 'odd', name: 'Odd', colours: ['#000000'], materials: ['metal'], suitedFaceShapes: ['oval'] }
    render(<App {...props({ catalog: source([odd]) })} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: /Odd/ }))
    expect(useSession.getState().materialChoice).toEqual({ preset: 'metal', colour: '#000000' })
  })
})

describe('failure handling', () => {
  it('a bad catalog frame is skipped with a staff warning naming it, never a blank screen', async () => {
    const r = parseCatalog({ frames: [{ ...seed.frames[0] }, { ...seed.frames[1], id: 'broken', widthMm: 'x' }] })
    render(<App {...props({ catalog: source(r.frames, r.warnings) })} />)
    await heading()
    expect(screen.getByRole('alert').textContent).toContain('broken')
    expect(screen.getAllByRole('button', { name: /Marlow/ }).length).toBeGreaterThan(0)
  })

  it('no frame suits the shape: all frames shown with a note', async () => {
    // Plan 3: an oval face suits every frame, so use a round face (staff override) and an aviator-only frame.
    const heartOnly: Frame = { ...seed.frames[0], shapeTags: ['aviator'], suitedFaceShapes: ['heart'] }
    render(<App {...props({ catalog: source([heartOnly]) })} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: 'round' }))
    expect(screen.getByText(/so every frame is shown/)).toBeTruthy()
    expect(screen.getByRole('button', { name: /Marlow/ })).toBeTruthy()
    expect(screen.queryByText('Great fit')).toBeNull()
  })

  it('empty catalog shows a clear message and Try them on is disabled', async () => {
    render(<App {...props({ catalog: source([]) })} />)
    await heading()
    expect(screen.getAllByText(/No frames available|no usable frames/i).length).toBeGreaterThan(0)
    expect((screen.getByRole('button', { name: /Try them on/ }) as HTMLButtonElement).disabled).toBe(true)
  })

  it('catalog that fails to load still renders the app', async () => {
    const broken: CatalogSource = { list: async () => ({ frames: [], warnings: ['catalog: could not load /catalog.json (offline)'] }) }
    render(<App {...props({ catalog: broken })} />)
    await heading()
    expect(screen.getByRole('alert').textContent).toContain('offline')
  })

  it('camera blocked shows a retry prompt', async () => {
    render(<App {...props({}, 'denied')} />)
    expect(await screen.findByText(/Camera access was blocked/)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy()
  })

  it('a failed snapshot tells staff instead of failing silently', async () => {
    render(<App {...props({ capture: () => null })} />)
    await heading()
    fireEvent.click(screen.getByRole('button', { name: /Try them on/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Take snapshot' }))
    expect(await screen.findByText(/Couldn’t take the photo/)).toBeTruthy()
    expect(useSession.getState().snapshots).toEqual([])
  })

  it('skipping the scan works with no face shape', async () => {
    gate.scanning = false
    render(<App {...props()} />)
    fireEvent.click(await screen.findByRole('button', { name: /Skip scan/ }))
    expect((await heading()).textContent).toBe('Pick a frame to try on')
    await act(async () => {})
    expect(screen.getAllByRole('button', { name: /Marlow|Kestrel|Skyline|Dahlia|Atlas/ }).length).toBe(5)
  })
})

describe('brand', () => {
  it('applies the shop name and accent from brand.json', async () => {
    render(<App {...props()} />)
    await waitFor(() => expect(screen.getAllByText('Test Optics').length).toBeGreaterThan(0))
    expect((document.querySelector('.app') as HTMLElement).style.getPropertyValue('--brand')).toBe('#1f4a7a')
    expect((document.querySelector('.app') as HTMLElement).style.getPropertyValue('--brand-ink')).toBe('#ffffff')
  })
})

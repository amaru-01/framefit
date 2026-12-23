import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { brandStyle, DEFAULT_BRAND, loadBrand, type Brand } from './brand/brand'
import type { Frame } from './catalog/schema'
import { JsonCatalogSource, type CatalogSource } from './catalog/source'
import type { CanvasHandle } from './render/FrameCanvas'
import { PRESETS } from './render/materials'
import { rankFrames } from './suggest/rank'
import { effectiveFaceShape, useSession, type Snapshot } from './state/session'
import { useFaceTracking } from './tracking/useFaceTracking'
import { CameraStage, type StageHandle } from './ui/CameraStage'
import { CompareScreen } from './ui/CompareScreen'
import { coerceChoice, reservationSummary, resolvePreset } from './ui/choice'
import { ReservePanel } from './ui/ReservePanel'
import { ScanScreen } from './ui/ScanScreen'
import { SuggestionsScreen } from './ui/SuggestionsScreen'
import { TryOnScreen } from './ui/TryOnScreen'
import { DebugOverlay, debugRequested } from './perf/DebugOverlay'
import { useWakeLock } from './perf/wakeLock'
import { useFaceScan, type UseScan } from './ui/useScan'
import './ui/styles.css'

type Screen = 'scan' | 'suggestions' | 'tryon' | 'compare'

export type AppProps = {
  catalog?: CatalogSource
  brandUrl?: string
  /** Replaceable for tests and for Plan 3's real scan. */
  useScan?: UseScan
  useTracking?: typeof useFaceTracking
  /** Test hook: replaces the real video + 3D snapshot capture. */
  capture?: () => string | null
}

const defaultCatalog = new JsonCatalogSource('/catalog.json')

export function App({ catalog = defaultCatalog, brandUrl = '/brand.json', useScan = useFaceScan, useTracking = useFaceTracking, capture }: AppProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const glRef = useRef<CanvasHandle>(null)
  const stageRef = useRef<StageHandle>(null)
  const tracking = useTracking(videoRef)
  const session = useSession()

  const [frames, setFrames] = useState<Frame[]>([])
  const [warnings, setWarnings] = useState<string[]>([])
  const [loaded, setLoaded] = useState(false)
  const [brand, setBrand] = useState<Brand>(DEFAULT_BRAND)
  const [screen, setScreen] = useState<Screen>('scan')
  const [reserveOpen, setReserveOpen] = useState(false)
  const [customerView, setCustomerView] = useState(false)
  const [frameError, setFrameError] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  const showDebug = useMemo(debugRequested, [])
  useWakeLock(loaded) // the tablet must not sleep mid-session

  useEffect(() => {
    let live = true
    Promise.all([catalog.list(), loadBrand(brandUrl)]).then(([c, b]) => {
      if (!live) return
      setFrames(c.frames)
      setBrand(b.brand)
      setWarnings([...c.warnings, ...b.warnings])
      setLoaded(true)
    })
    return () => { live = false }
  }, [catalog, brandUrl])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2500)
    return () => window.clearTimeout(id)
  }, [toast])

  // scan -> suggestions
  const scanning = screen === 'scan'
  const scan = useScan(tracking.frame, scanning && loaded)
  const { setScan } = session
  useEffect(() => {
    if (scanning && scan.result) { setScan(scan.result); setScreen('suggestions') }
  }, [scanning, scan.result, setScan])

  const shape = effectiveFaceShape(session)
  const { items, noMatch } = useMemo(() => rankFrames(frames, session.faceShape, session.override), [frames, session.faceShape, session.override])
  const selected = frames.find((f) => f.id === session.selectedFrameId) ?? null
  const choice = selected ? coerceChoice(selected, session.materialChoice) : session.materialChoice
  const preset = useMemo(() => (selected ? resolvePreset(choice.preset, selected) : PRESETS[0]), [selected, choice.preset])
  const onFrameError = useCallback((m: string | null) => setFrameError(m), [])

  const pick = (f: Frame) => {
    session.selectFrame(f.id)
    const c = coerceChoice(f, session.materialChoice)
    session.setMaterial(c.preset)
    session.setColour(c.colour)
    setFrameError(null)
  }
  const tryOn = () => {
    if (!selected && items[0]) pick(items[0].frame)
    setScreen('tryon')
  }
  const snapshot = () => {
    if (!selected) return
    const image = capture ? capture() : stageRef.current?.capture() ?? null
    if (!image) { setToast('Couldn’t take the photo. Wait for the camera, then try again.'); return }
    session.addSnapshot({ image, frameId: selected.id, preset: choice.preset, colour: choice.colour })
    setToast('Photo saved')
  }
  const newCustomer = () => {
    session.reset()
    setReserveOpen(false)
    setCustomerView(false)
    setFrameError(null)
    setScreen('scan')
  }
  const reserveFrom = (s: Snapshot) => {
    const f = frames.find((x) => x.id === s.frameId)
    if (f) { session.selectFrame(f.id); session.setMaterial(s.preset); session.setColour(s.colour); setReserveOpen(true) }
  }

  const faceVisible = tracking.frame !== null
  const cameraReady = tracking.status === 'ready'
  const staffNotices = [
    ...warnings,
    ...(loaded && frames.length === 0 ? ['The catalog has no usable frames. Check public/catalog.json.'] : []),
    ...(frameError && selected ? [`${selected.name}: ${frameError}`] : []),
  ]

  return (
    <div className="app" style={brandStyle(brand) as React.CSSProperties} data-customer={customerView}>
      {showDebug && <DebugOverlay />}
      <CameraStage
        videoRef={videoRef} glRef={glRef} handleRef={stageRef}
        face={tracking.frame} status={tracking.status} facing={tracking.facing} retry={tracking.retry}
        frameUrl={screen === 'scan' || screen === 'suggestions' || !selected ? null : selected.glb}
        preset={preset} colour={choice.colour} onFrameError={onFrameError}
      />

      {screen === 'scan' && <ScanScreen brand={brand} progress={scan.progress} hint={scan.hint} faceVisible={faceVisible} cameraReady={cameraReady} onSkip={() => setScreen('suggestions')} />}

      {screen === 'suggestions' && (
        <SuggestionsScreen
          brand={brand} scan={session.faceShape} shape={shape} overridden={session.override !== null} items={items} noMatch={noMatch}
          selectedId={selected?.id ?? null}
          onOverride={session.setOverride} onPick={pick} onTry={tryOn}
          onRescan={() => { session.setScan(null); setScreen('scan') }}
        />
      )}

      {screen === 'tryon' && (
        <TryOnScreen
          brand={brand} shape={shape} confidence={session.faceShape && !session.override ? session.faceShape.scores[session.faceShape.top] : null}
          items={items} frame={selected} choice={choice} snapshots={session.snapshots} faceVisible={faceVisible} cameraReady={cameraReady} customerView={customerView}
          onPickFrame={pick} onMaterial={session.setMaterial} onColour={session.setColour} onSnapshot={snapshot}
          onOpenCompare={() => setScreen('compare')} onChangeShape={() => setScreen('suggestions')}
          onReserve={() => setReserveOpen(true)} onCustomerView={setCustomerView} onNewCustomer={newCustomer}
        />
      )}

      {screen === 'compare' && <CompareScreen brand={brand} frames={frames} snapshots={session.snapshots} onBack={() => setScreen('tryon')} onReserveFrom={reserveFrom} />}

      {staffNotices.length > 0 && (screen === 'suggestions' || screen === 'tryon') && (
        <p className={`banner staff ${frameError ? 'err' : ''}`} role="alert">⚠ {staffNotices.join(' · ')}</p>
      )}

      {reserveOpen && selected && (
        <ReservePanel
          frame={selected} choice={choice} notes={session.notes} onNotes={session.setNotes}
          summary={reservationSummary(selected, choice, shape, session.notes)}
          onDone={(saved) => { setReserveOpen(false); if (saved) setToast('Note saved for this customer') }}
        />
      )}
      {toast && <p className="toast" role="status">{toast}</p>}
    </div>
  )
}

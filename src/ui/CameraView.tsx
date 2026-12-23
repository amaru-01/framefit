import { useRef, useState } from 'react'
import { useFaceTracking } from '../tracking/useFaceTracking'
import { FrameCanvas } from '../render/FrameCanvas'
import { COLOURS, PRESETS } from '../render/materials'

const FRAMES = ['round-01', 'rect-01', 'aviator-01', 'cateye-01', 'square-01']

export function CameraView() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { frame, status, flip, retry, facing } = useFaceTracking(videoRef)
  const [debug, setDebug] = useState(false)
  const [frameId, setFrameId] = useState<string | null>(FRAMES[0])
  const [preset, setPreset] = useState(PRESETS[0])
  const [colour, setColour] = useState(COLOURS[0])
  const [frameError, setFrameError] = useState<string | null>(null)

  const canvas = canvasRef.current
  if (canvas && frame) {
    canvas.width = frame.videoSize.w
    canvas.height = frame.videoSize.h
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (debug) {
      ctx.fillStyle = '#0f0'
      for (const p of frame.landmarks) ctx.fillRect(p.x * canvas.width - 1, p.y * canvas.height - 1, 3, 3)
    }
  }

  const mirror = facing === 'user' ? 'scaleX(-1)' : 'none'
  const btn = { minHeight: 48, minWidth: 48, padding: '0 16px', fontSize: 16 } as const

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <video ref={videoRef} playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: mirror }} />
      <FrameCanvas face={frame} frameUrl={frameId ? `/frames/${frameId}.glb` : null} preset={preset} colour={colour} onError={setFrameError} />
      <canvas ref={canvasRef} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', transform: mirror, pointerEvents: 'none' }} />
      <div style={{ position: 'absolute', bottom: 16, left: 16, display: 'flex', gap: 8 }}>
        <button style={btn} onClick={() => setDebug((d) => !d)}>Landmarks</button>
        <button style={btn} onClick={flip}>Flip camera</button>
      </div>
      <div style={{ position: 'absolute', top: 12, right: 12, display: 'grid', gap: 8, justifyItems: 'end', maxWidth: '60%' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {FRAMES.map((id) => <button key={id} style={{ ...btn, fontWeight: id === frameId ? 700 : 400 }} onClick={() => setFrameId(id)}>{id.split('-')[0]}</button>)}
          <button style={btn} onClick={() => setFrameId(null)}>None</button>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {PRESETS.map((p) => <button key={p.id} style={{ ...btn, fontWeight: p.id === preset.id ? 700 : 400 }} onClick={() => setPreset(p)}>{p.label}</button>)}
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {COLOURS.map((c) => <button key={c} aria-label={c} style={{ width: 48, height: 48, borderRadius: 24, background: c, border: c === colour ? '3px solid #fff' : '1px solid #888' }} onClick={() => setColour(c)} />)}
        </div>
        {frameError && <p role="alert" style={{ background: '#a00', padding: 8, margin: 0 }}>{frameError}</p>}
      </div>
      {status === 'loading' && <p style={{ position: 'absolute', top: 48, left: 12 }}>Starting camera…</p>}
      {status === 'denied' && (
        <div role="alert" style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', background: '#000c', textAlign: 'center', gap: 12 }}>
          <p>Camera access was blocked. Allow the camera for this site, then retry.</p>
          <button style={btn} onClick={retry}>Retry</button>
        </div>
      )}
      {status === 'error' && (
        <div role="alert" style={{ position: 'absolute', inset: 0, display: 'grid', placeContent: 'center', background: '#000c', textAlign: 'center', gap: 12 }}>
          <p>The camera or face tracker could not start.</p>
          <button style={btn} onClick={retry}>Retry</button>
        </div>
      )}
      {status === 'ready' && !frame && <p style={{ position: 'absolute', top: 48, left: 12 }}>No face detected</p>}
    </div>
  )
}

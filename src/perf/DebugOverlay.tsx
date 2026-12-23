import { useEffect, useState } from 'react'
import { FpsMeter } from './fps'

/** Staff-only readout, shown when the URL has ?debug. Measures how often the browser paints. */
export function DebugOverlay({ trackingFps }: { trackingFps?: number }) {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    const m = new FpsMeter()
    let raf = 0
    let n = 0
    const loop = (ts: number) => {
      m.tick(ts)
      if (++n % 15 === 0) setFps(Math.round(m.average()))
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div role="status" aria-label="Performance" style={{ position: 'absolute', left: 8, bottom: 8, zIndex: 50, font: '600 14px/1.2 system-ui', color: '#fff', background: 'rgba(0,0,0,.6)', padding: '6px 10px', borderRadius: 8, pointerEvents: 'none' }}>
      {fps} fps{trackingFps ? ` · tracking ${trackingFps}` : ''}
    </div>
  )
}

export const debugRequested = () => typeof location !== 'undefined' && new URLSearchParams(location.search).has('debug')

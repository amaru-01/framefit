import type { Brand } from '../brand/brand'
import type { Frame } from '../catalog/schema'
import { FACE_SHAPES, type FaceShape, type ScanResult } from '../faceShape/types'
import type { Ranked } from '../suggest/rank'
import { FrameIcon } from './FrameIcon'
import { Logo } from './Logo'

type Props = {
  brand: Brand
  scan: ScanResult | null
  shape: FaceShape | null
  overridden: boolean
  items: Ranked[]
  noMatch: boolean
  selectedId: string | null
  scanIsPlaceholder: boolean
  onOverride(s: FaceShape | null): void
  onPick(f: Frame): void
  onTry(): void
  onRescan(): void
}

export function SuggestionsScreen({ brand, scan, shape, overridden, items, noMatch, selectedId, scanIsPlaceholder, onOverride, onPick, onTry, onRescan }: Props) {
  const sorted = scan ? [...FACE_SHAPES].sort((a, b) => scan.scores[b] - scan.scores[a]) : []
  return (
    <section className="screen" aria-label="Suggested frames">
      <div className="sug-panel">
        <Logo brand={brand} />
        <div>
          <h1>{shape ? <>Your face looks <em>{shape}</em></> : 'Pick a frame to try on'}</h1>
          <p className="sub">
            {shape
              ? 'A suggestion, not a verdict. Your best bets are listed first.'
              : 'No face shape yet, so every frame is shown. Staff can choose a shape below.'}
          </p>
        </div>
        {scan && (
          <div className="scores" aria-label="Face shape scores">
            {sorted.map((s) => (
              <div key={s} className={`sc ${s === scan.top ? 'best' : ''}`}>
                <span style={{ textTransform: 'capitalize' }}>{s}</span>
                <div className="t"><span style={{ width: `${Math.round(scan.scores[s] * 100)}%` }} /></div>
                <span>{Math.round(scan.scores[s] * 100)}%</span>
              </div>
            ))}
          </div>
        )}
        <div className="field staff">
          <div className="lab">Staff · override detected shape</div>
          <div className="shapes" role="group" aria-label="Face shape override">
            {FACE_SHAPES.map((s) => (
              <button key={s} className="shape" aria-pressed={overridden && shape === s} onClick={() => onOverride(overridden && shape === s ? null : s)}>{s}</button>
            ))}
          </div>
          {scanIsPlaceholder && scan && <p className="note" style={{ marginTop: 8 }}>The scan result is a placeholder until the face-shape plan (Plan 3) is built.</p>}
        </div>
        <div className="field">
          <div className="lab">{noMatch ? 'All frames' : 'Suggested for you'}</div>
          {noMatch && <p className="note" style={{ marginTop: 6 }}>Nothing in the catalog is tagged for a {shape} face, so every frame is shown.</p>}
          {items.length === 0 ? (
            <p className="empty">No frames available. Check the catalog.</p>
          ) : (
            <div className="cards">
              {items.map(({ frame, fits }) => (
                <button key={frame.id} className="card" aria-pressed={frame.id === selectedId} onClick={() => onPick(frame)}>
                  {fits && <span className="badge">Great fit</span>}
                  {frame.stock === 'on_demand' && <span className="badge od">On demand</span>}
                  <FrameIcon frame={frame} />
                  <span className="n">{frame.name}</span>
                  <span className="m">{frame.shapeTags[0] ?? ''}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="cta">
          <button className="chip primary" onClick={onTry} disabled={items.length === 0}>Try them on ›</button>
          <button className="chip outline small" onClick={onRescan}>Re-scan</button>
        </div>
      </div>
    </section>
  )
}

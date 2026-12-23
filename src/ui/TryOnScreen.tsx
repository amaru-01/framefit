import type { Brand } from '../brand/brand'
import type { Frame } from '../catalog/schema'
import type { FaceShape } from '../faceShape/types'
import type { Ranked } from '../suggest/rank'
import type { MaterialChoice, Snapshot } from '../state/session'
import { FrameIcon } from './FrameIcon'
import { StaffBar } from './StaffBar'
import { SwatchRail } from './SwatchRail'

type Props = {
  brand: Brand
  shape: FaceShape | null
  confidence: number | null
  items: Ranked[]
  frame: Frame | null
  choice: MaterialChoice
  snapshots: Snapshot[]
  faceVisible: boolean
  cameraReady: boolean
  customerView: boolean
  onPickFrame(f: Frame): void
  onMaterial(id: string): void
  onColour(hex: string): void
  onSnapshot(): void
  onOpenCompare(): void
  onChangeShape(): void
  onReserve(): void
  onCustomerView(on: boolean): void
  onNewCustomer(): void
}

export function TryOnScreen(p: Props) {
  const stock = p.items.filter((i) => i.frame.source === 'stock')
  return (
    <section className="screen" aria-label="Try on">
      <StaffBar brand={p.brand} shape={p.shape} confidence={p.confidence} onChangeShape={p.onChangeShape} onReserve={p.onReserve} onCustomerView={() => p.onCustomerView(true)} onNewCustomer={p.onNewCustomer} />
      {p.customerView && <button className="chip icon" style={{ position: 'absolute', top: 16, right: 16, opacity: 0.6, zIndex: 6 }} aria-label="Show staff controls" onClick={() => p.onCustomerView(false)}>⋯</button>}
      {p.cameraReady && !p.faceVisible && <p className="hint-face" role="status">No face detected</p>}
      {p.snapshots.length > 0 && (
        <div className="snaps">
          {p.snapshots.map((s, i) => <button key={i} className="thumb" style={{ backgroundImage: `url(${s.image})` }} aria-label={`Open photo ${i + 1} in compare`} onClick={p.onOpenCompare}>{i + 1}</button>)}
        </div>
      )}
      {p.frame && <SwatchRail key={p.frame.id} frame={p.frame} choice={p.choice} onMaterial={p.onMaterial} onColour={p.onColour} />}
      <div className="dock">
        <div className="tabs staff" role="tablist" aria-label="Frame source">
          <button role="tab" aria-selected="true">Stock</button>
          <button role="tab" aria-selected="false" disabled title="Arrives with the bespoke plan">Bespoke · soon</button>
        </div>
        <div className="panel dockpanel">
          {stock.length === 0 ? (
            <p className="empty">No frames available. Check the catalog.</p>
          ) : (
            <div className="strip">
              {stock.map(({ frame: f, fits }) => (
                <button key={f.id} className="fr" aria-pressed={f.id === p.frame?.id} onClick={() => p.onPickFrame(f)}>
                  {fits && <span className="star" aria-label="Great fit">★</span>}
                  {f.stock === 'on_demand' && <span className="badge od">On demand</span>}
                  <FrameIcon frame={f} />
                  <span className="n">{f.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <button className="shutter" aria-label="Take snapshot" onClick={p.onSnapshot}><i /><small>Snapshot</small></button>
    </section>
  )
}

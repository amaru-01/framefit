import type { Brand } from '../brand/brand'
import type { Frame } from '../catalog/schema'
import type { Snapshot } from '../state/session'
import { colourName, resolvePreset } from './choice'
import { Logo } from './Logo'

type Props = {
  brand: Brand
  frames: Frame[]
  snapshots: Snapshot[]
  onBack(): void
  onReserveFrom(s: Snapshot): void
}

export function CompareScreen({ brand, frames, snapshots, onBack, onReserveFrom }: Props) {
  const [a, b] = snapshots.slice(-2)
  const half = (s: Snapshot | undefined, n: number) => {
    const f = s && frames.find((x) => x.id === s.frameId)
    if (!s || !f) {
      return (
        <div className="half"><div className="empty-half"><p>{n === 2 && a ? 'Take another snapshot with a different frame or colour to compare.' : 'No photo yet.'}</p><button className="chip primary" onClick={onBack}>Back to try-on</button></div></div>
      )
    }
    return (
      <div className="half" style={{ backgroundImage: `url(${s.image})` }} role="img" aria-label={`${f.name}, ${colourName(s.colour)}`}>
        <div className="cap">
          <span className="chip">{f.name} · {colourName(s.colour)} {resolvePreset(s.preset, f).label.toLowerCase()}{f.stock === 'on_demand' && <b className="badge od" style={{ position: 'static' }}>On demand</b>}</span>
          <button className="chip small staff" onClick={() => onReserveFrom(s)}>Reserve this</button>
        </div>
      </div>
    )
  }
  return (
    <section className="screen" aria-label="Compare">
      <div className="cmp">{half(a, 1)}{half(b, 2)}</div>
      <div className="top">
        <div className="l"><div className="chip"><Logo brand={brand} /></div></div>
        <div className="r"><button className="chip small" onClick={onBack}>‹ Back to try-on</button></div>
      </div>
    </section>
  )
}

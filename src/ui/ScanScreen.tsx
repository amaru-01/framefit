import type { Brand } from '../brand/brand'
import { Logo } from './Logo'

type Props = { brand: Brand; progress: number; faceVisible: boolean; cameraReady: boolean; onSkip(): void }

export function ScanScreen({ brand, progress, faceVisible, cameraReady, onSkip }: Props) {
  return (
    <section className="screen scan" aria-label="Face scan">
      <div className="top">
        <div className="l"><div className="chip"><Logo brand={brand} /></div></div>
        <div className="r"><button className="chip small staff" onClick={onSkip}>Skip scan ›</button></div>
      </div>
      <div className="oval"><div className="ring" /></div>
      <div className="msg" role="status">
        <h2>{cameraReady && !faceVisible ? 'Step into view' : 'Hold still for a moment'}</h2>
        <p>Look straight at the tablet · take off your own glasses</p>
        <div className="bar" role="progressbar" aria-label="Scan progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
          <span style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
      </div>
    </section>
  )
}

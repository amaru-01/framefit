import { useState } from 'react'
import type { Frame } from '../catalog/schema'
import type { MaterialChoice } from '../state/session'
import { colourName, resolvePreset } from './choice'
import { FrameIcon } from './FrameIcon'

type Props = { frame: Frame; choice: MaterialChoice; notes: string; summary: string; onNotes(t: string): void; onDone(saved: boolean): void }

/** Side sheet (bottom sheet in portrait): staff note for the chosen pair, kept on this device until "New customer". */
export function ReservePanel({ frame, choice, notes, summary, onNotes, onDone }: Props) {
  const [copied, setCopied] = useState<'ok' | 'fail' | null>(null)
  const copy = async () => {
    try { await navigator.clipboard.writeText(summary); setCopied('ok') } catch { setCopied('fail') }
  }
  return (
    <div className="scrim" style={{ alignItems: 'stretch', justifyContent: 'flex-end' }} onClick={(e) => { if (e.target === e.currentTarget) onDone(false) }}>
      <div className="sheet" role="dialog" aria-labelledby="rs-title">
        <h2 id="rs-title">Reserve this pair</h2>
        <div className="sum">
          <FrameIcon frame={frame} colour={choice.colour} width={9} />
          <div>
            <b>{frame.name}</b>
            <span>{resolvePreset(choice.preset, frame).label} · {colourName(choice.colour)}</span><br />
            <span className={`badge ${frame.stock === 'on_demand' ? 'od' : ''}`} style={{ position: 'static', display: 'inline-block', marginTop: 4 }}>{frame.stock === 'on_demand' ? 'On demand' : 'In stock'}</span>
          </div>
        </div>
        <label className="note" htmlFor="rs-notes">Notes for the shop</label>
        <textarea id="rs-notes" value={notes} onChange={(e) => onNotes(e.target.value)} placeholder="e.g. Prefers lighter weight. Wants to see it in navy too." />
        <div className="row">
          <button className="chip primary" onClick={() => onDone(true)}>Save note</button>
          <button className="chip outline" onClick={copy}>Copy summary</button>
          <button className="chip outline" onClick={() => onDone(false)}>Cancel</button>
        </div>
        {copied === 'ok' && <p className="note" role="status">Summary copied.</p>}
        {copied === 'fail' && <p className="note danger" role="status">Couldn’t copy. Select the text and copy it by hand.</p>}
        <p className="note">Notes stay on this device only and are cleared by “New customer”.</p>
      </div>
    </div>
  )
}

import { useState } from 'react'
import type { Frame } from '../catalog/schema'
import type { MaterialChoice } from '../state/session'
import { availableMaterials, colourName, resolvePreset, textureLabel, texturePresetId } from './choice'

type Props = { frame: Frame; choice: MaterialChoice; onMaterial(id: string): void; onColour(hex: string): void }

const isLight = (hex: string) => ['#c0c0c8', '#c9a227'].includes(hex.toLowerCase())

function Swatch({ hex, selected, onPick }: { hex: string; selected: boolean; onPick(): void }) {
  return <button className={`sw ${isLight(hex) ? 'light' : ''}`} style={{ background: hex }} aria-pressed={selected} aria-label={colourName(hex)} onClick={onPick} />
}

/** Slim swatch rail on the right edge; the dots button opens the full material / colour (/ pattern) panel. */
export function SwatchRail({ frame, choice, onMaterial, onColour }: Props) {
  const [open, setOpen] = useState(false)
  const preset = resolvePreset(choice.preset, frame)
  const materials = availableMaterials(frame)
  const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
  const kind = preset.kind === 'metal' ? 'm-metal' : preset.kind === 'matte' ? 'm-matte' : preset.textureUrl ? 'm-tex' : 'm-acetate'
  return (
    <aside className={`rail panel ${open ? 'open' : ''}`} aria-label="Material and colour">
      <div className="closed-only">
        <button className={`mini ${kind}`} style={{ ['--c' as string]: choice.colour }} aria-label="Open style panel" onClick={() => setOpen(true)} />
        <span className="cname">{colourName(choice.colour)}</span>
        {frame.colours.slice(0, 5).map((c) => <Swatch key={c} hex={c} selected={same(c, choice.colour)} onPick={() => onColour(c)} />)}
        <button className="chip icon small plain" aria-label="More options" onClick={() => setOpen(true)}>⋯</button>
      </div>
      <div className="open-only">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <div><div className="label">{frame.name}</div><b style={{ fontSize: 18 }}>{colourName(choice.colour)} · {preset.label}</b></div>
          <button className="chip icon small outline" aria-label="Close style panel" onClick={() => setOpen(false)}>✕</button>
        </div>
        {materials.length > 0 && (
          <div>
            <div className="label">Material</div>
            <div className="mats">
              {materials.map((m) => (
                <button key={m.id} className="mat" aria-pressed={choice.preset === m.id} onClick={() => onMaterial(m.id)}>
                  <span className={`chipimg ${m.kind === 'metal' ? 'm-metal' : m.kind === 'matte' ? 'm-matte' : 'm-acetate'}`} style={{ ['--c' as string]: choice.colour }} />{m.label}
                </button>
              ))}
            </div>
          </div>
        )}
        {frame.colours.length > 0 && (
          <div>
            <div className="label">Colour</div>
            <div className="swgrid">{frame.colours.map((c) => <Swatch key={c} hex={c} selected={same(c, choice.colour)} onPick={() => onColour(c)} />)}</div>
          </div>
        )}
        {frame.textures.length > 0 && (
          <div>
            <div className="label">Pattern</div>
            <div className="mats">
              {frame.textures.map((t) => (
                <button key={t} className="mat" aria-pressed={choice.preset === texturePresetId(t)} onClick={() => onMaterial(texturePresetId(t))}>
                  <span className="chipimg" style={{ backgroundImage: `url(${t})` }} />{textureLabel(t)}
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="note">Shop lighting changes how colours look on screen. Check the real frame too.</p>
      </div>
    </aside>
  )
}

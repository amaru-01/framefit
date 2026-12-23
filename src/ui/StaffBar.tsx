import { useState } from 'react'
import type { Brand } from '../brand/brand'
import type { FaceShape } from '../faceShape/types'
import { Logo } from './Logo'

type Props = {
  brand: Brand
  shape: FaceShape | null
  confidence: number | null
  onChangeShape(): void
  onReserve(): void
  onCustomerView(): void
  onNewCustomer(): void
}

/** Top bar of the try-on screen: logo, face shape, Reserve, and the Staff menu (customer view, new customer). */
export function StaffBar({ brand, shape, confidence, onChangeShape, onReserve, onCustomerView, onNewCustomer }: Props) {
  const [menu, setMenu] = useState(false)
  const [confirm, setConfirm] = useState(false)
  return (
    <>
      <div className="top">
        <div className="l">
          <div className="chip"><Logo brand={brand} /></div>
          <div className="chip small staff" style={{ gap: 10 }}>
            <span>{shape ? <span style={{ textTransform: 'capitalize' }}>{shape}</span> : 'No face shape'}{confidence !== null && ` · ${Math.round(confidence * 100)}%`}</span>
            <button className="chip small plain" onClick={onChangeShape}>Change</button>
          </div>
        </div>
        <div className="r staff">
          <button className="chip small" onClick={onReserve}>Reserve</button>
          <button className="chip small" aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>Staff ⋯</button>
        </div>
      </div>
      {menu && (
        <div className="panel staffmenu staff" role="menu">
          <button role="menuitem" onClick={() => { setMenu(false); onCustomerView() }}>Hide staff controls<small>Customer view</small></button>
          <hr />
          <button role="menuitem" className="danger" onClick={() => { setMenu(false); setConfirm(true) }}>New customer<small>Clears scan, photos, notes</small></button>
        </div>
      )}
      {confirm && (
        <div className="scrim" role="presentation">
          <div className="dlg" role="alertdialog" aria-labelledby="nc-title" aria-describedby="nc-desc">
            <h2 id="nc-title">Start with a new customer?</h2>
            <p className="note" id="nc-desc">This clears the face scan, snapshots, chosen frame and notes. It can’t be undone.</p>
            <div className="row">
              <button className="chip destructive" onClick={() => { setConfirm(false); onNewCustomer() }}>Clear and restart</button>
              <button className="chip outline" autoFocus onClick={() => setConfirm(false)}>Keep going</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

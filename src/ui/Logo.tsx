import type { Brand } from '../brand/brand'

export function Logo({ brand }: { brand: Brand }) {
  return (
    <div className="logo">
      <span className="mark" aria-hidden="true">{brand.logo ? <img src={brand.logo} alt="" /> : brand.shopName.trim().charAt(0).toUpperCase()}</span>
      <span>{brand.shopName}</span>
    </div>
  )
}

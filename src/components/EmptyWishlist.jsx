// simple cute heart with a smiling face in the brand pinks
export function WishArt() {
  return (
    <svg className="wl-art" viewBox="0 0 160 150" role="img" aria-label="Empty wishlist" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="wl-bag">
        <path className="heart-fill" d="M80 132C34 104 18 80 18 56a30 30 0 0 1 62-8 30 30 0 0 1 62 8c0 24-16 48-62 76Z" />
        <circle className="wl-eye" cx="62" cy="70" r="4" /><circle className="wl-eye" cx="98" cy="70" r="4" />
        <ellipse className="wl-cheek" cx="50" cy="82" rx="7" ry="4.5" /><ellipse className="wl-cheek" cx="110" cy="82" rx="7" ry="4.5" />
        <path className="mouth" d="M73 82q7 6 14 0" />
      </g>
      <path className="wl-spark" d="M138 18v14M131 25h14M24 20v8M20 24h8" />
    </svg>
  )
}

export default function EmptyWishlist() {
  return (
    <div className="wl-empty-art">
      <WishArt />
      <h3>Your wishlist is empty</h3>
    </div>
  )
}

// line-art "sad shopping bag with a heart face" drawn in the brand pinks
export function WishArt() {
  return (
    <svg className="wl-art" viewBox="80 20 160 210" role="img" aria-label="Empty wishlist" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <g className="wl-bag">
        <path className="bag-line" d="M126 100V82a34 34 0 0 1 68 0v18" />
        <path className="bag-line" d="M138 100V84a22 22 0 0 1 44 0v16" />
        <path className="bag-line" d="M112 100h96a6 6 0 0 1 6 5l10 100a8 8 0 0 1-8 9H104a8 8 0 0 1-8-9l10-100a6 6 0 0 1 6-5Z" />
        <path className="bag-line" d="M129 122a4 4 0 0 0 8 0M183 122a4 4 0 0 0 8 0" />
        <path className="heart-line" d="M160 196c-24-14-32-26-32-38a16 16 0 0 1 32-4 16 16 0 0 1 32 4c0 12-8 24-32 38Z" transform="translate(0 -22) scale(1)" />
        <circle className="wl-eye" cx="147" cy="142" r="2.6" /><circle className="wl-eye" cx="173" cy="142" r="2.6" />
        <path className="mouth" d="M152 157q8-5 16 2" />
      </g>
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

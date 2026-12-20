import { Link, useLocation } from 'react-router-dom'
import { BRAND } from '../data/products.js'
import { isXmasSeason } from '../data/season.js'

// little Santa hat that sits on the first letter of the logo (festive season)
function SantaCap() {
  return (
    <svg className="logo-cap" viewBox="0 0 64 56" aria-hidden="true" focusable="false">
      <path d="M8 40C10 18 24 4 44 6c6 .8 10 4 11 10-6-4-12-4-18 0-8 5-8 14-4 24z" fill="#e0243f" />
      <path d="M44 6c6 .8 10 4 11 10-3-2-6-3-9-3-1-4-1-7-2-7z" fill="#b8142f" opacity=".55" />
      <path d="M12 30c8-6 18-8 28-6" stroke="#fff" strokeOpacity=".28" strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="3" y="36" width="44" height="14" rx="7" fill="#fff" />
      <rect x="3" y="44" width="44" height="6" rx="3" fill="#f1e3ea" opacity=".7" />
      <g className="cap-pom">
        <circle cx="54" cy="12" r="7" fill="#fff" />
        <circle cx="52" cy="14" r="3" fill="#f1e3ea" opacity=".7" />
      </g>
    </svg>
  )
}

// tone="pink" for white backgrounds, tone="white" for pink backgrounds
export default function Logo({ size = 'md', tone = 'pink', onClick, cap = false }) {
  const { pathname } = useLocation()
  // always lands on the home page: when already there, close any open menu and glide back to the top
  const click = () => { onClick?.(); if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <Link to="/" onClick={click} className={`logo logo-${size} logo-${tone}`} aria-label={`${BRAND.name} home`}>
      {cap && isXmasSeason() && <SantaCap />}
      <img className="logo-img" src={tone === 'white' ? '/logo-white.png' : '/logo-pink.png'} alt={BRAND.name} draggable="false" />
    </Link>
  )
}

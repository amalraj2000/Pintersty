import { Link, useLocation } from 'react-router-dom'
import { BRAND } from '../data/products.js'
import { logoSeason, newYear } from '../data/season.js'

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

// New Year party hat on the P, twinkling confetti and a little gold year tag
function NewYearBits({ year }) {
  return (
    <>
      <svg className="logo-cap ny-hat" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="nyc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffd34d" /><stop offset=".55" stopColor="#ff7fae" /><stop offset="1" stopColor="#e8267b" /></linearGradient>
        </defs>
        <path d="M32 6 L54 52 H10 Z" fill="url(#nyc)" />
        <path d="M21 31 L43 31 M15 43 L49 43" stroke="#fff" strokeOpacity=".55" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M32 6 L54 52 L42 52 Z" fill="#b8125f" opacity=".18" />
        <rect x="8" y="50" width="48" height="8" rx="4" fill="#fff" />
        <g className="cap-pom">
          <circle cx="32" cy="7" r="6" fill="#ffd34d" />
          <circle cx="30" cy="5.5" r="2" fill="#fff" opacity=".7" />
        </g>
        <path d="M28 24 l1.6 3.6 3.9.4-3 2.6.9 3.8-3.4-2-3.4 2 .9-3.8-3-2.6 3.9-.4z" fill="#fff" opacity=".9" transform="translate(4 0) scale(.8)" />
      </svg>
      <span className="ny-conf" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
      <span className="ny-year" aria-hidden="true">{year}</span>
    </>
  )
}

// tone="pink" for white backgrounds, tone="white" for pink backgrounds
export default function Logo({ size = 'md', tone = 'pink', onClick, cap = false }) {
  const { pathname } = useLocation()
  // always lands on the home page: when already there, close any open menu and glide back to the top
  const click = () => { onClick?.(); if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <Link to="/" onClick={click} className={`logo logo-${size} logo-${tone}`} aria-label={`${BRAND.name} home`}>
      {cap && logoSeason() === 'xmas' && <SantaCap />}
      {cap && logoSeason() === 'newyear' && <NewYearBits year={newYear()} />}
      <img className="logo-img" src={tone === 'white' ? '/logo-white.png' : '/logo-pink.png'} alt={BRAND.name} draggable="false" />
    </Link>
  )
}

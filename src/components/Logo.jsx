import { Link, useLocation } from 'react-router-dom'
import { BRAND, settings } from '../data/products.js'
import { logoSeason, newYear, ramzanPhase } from '../data/season.js'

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


// Festival decorations on the logo (small SVG on the first letter, twinkles and a little tag): Ramzan, Onam, Vishu, Republic Day, Independence Day
const FEST_ART = {
  ramzan: (
    <svg className="logo-cap fest-art fest-ramzan" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="fgold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffe58a" /><stop offset="1" stopColor="#f0a81c" /></linearGradient>
        <mask id="fcres"><rect width="64" height="64" fill="#fff" /><circle cx="41" cy="26" r="19" fill="#000" /></mask>
      </defs>
      <circle cx="30" cy="34" r="25" fill="url(#fgold)" mask="url(#fcres)" />
      <path className="fest-star" d="M50 12l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z" fill="url(#fgold)" />
    </svg>
  ),
  onam: (
    <svg className="logo-cap fest-art fest-onam" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <circle cx="32" cy="32" r="29" fill="#fff6df" stroke="#e7b94a" strokeWidth="2" />
      {Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return <circle key={i} cx={32 + Math.cos(a) * 22} cy={32 + Math.sin(a) * 22} r="5.2" fill={i % 2 ? '#ff7a2f' : '#ffcf1f'} /> })}
      {Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2 + 0.4; return <circle key={i} cx={32 + Math.cos(a) * 14} cy={32 + Math.sin(a) * 14} r="4.6" fill={i % 2 ? '#e8267b' : '#fff'} stroke="#f3c5d8" strokeWidth=".6" /> })}
      <circle cx="32" cy="32" r="7.5" fill="#2e9b4f" />
      <circle cx="32" cy="32" r="3.6" fill="#ffcf1f" />
    </svg>
  ),
  vishu: (
    <svg className="logo-cap fest-art fest-vishu" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <path d="M2 14C18 2 44 4 62 16" stroke="#8a5a2b" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="10" cy="10" rx="5" ry="2.6" fill="#3f9d4b" transform="rotate(-25 10 10)" /><ellipse cx="54" cy="12" rx="5" ry="2.6" fill="#3f9d4b" transform="rotate(25 54 12)" />
      {[[14, 12], [27, 7], [40, 8], [52, 13]].map(([x, y], k) => (
        <g key={k} className="fest-sway" style={{ animationDelay: k * 0.3 + 's' }}>
          {[0, 1, 2, 3].map((j) => <circle key={j} cx={x + (j % 2 ? 1.4 : -1.4)} cy={y + 7 + j * 7.6} r={5.4 - j * 0.5} fill="#ffcf1f" stroke="#f0a81c" strokeWidth=".8" />)}
        </g>
      ))}
    </svg>
  ),
  flag: (
    <svg className="logo-cap fest-art fest-flag" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
      <rect x="9" y="4" width="3.4" height="58" rx="1.7" fill="#b9bcc7" />
      <circle cx="10.7" cy="4" r="3" fill="#f0a81c" />
      <g className="fest-wave">
        <path d="M13 8h42c-4 3-4 7 0 10H13z" fill="#ff9933" />
        <path d="M13 18h42c-4 3-4 7 0 10H13z" fill="#fff" stroke="#e4e4ee" strokeWidth=".6" />
        <path d="M13 28h42c-4 3-4 7 0 10H13z" fill="#138808" />
        <circle cx="33" cy="23" r="3.6" fill="none" stroke="#1a3a9c" strokeWidth="1" />
        <circle cx="33" cy="23" r="1" fill="#1a3a9c" />
      </g>
    </svg>
  ),
}
const FEST_ICON = { ramzan: 'ramzan', onam: 'onam', vishu: 'vishu', republic: 'flag', independence: 'flag' }
const FEST_TAG = { ramzan: 'Ramzan', onam: 'Onam', vishu: 'Vishu', republic: 'Jai Hind', independence: 'Jai Hind' }
function FestBits({ season }) {
  const tag = season === 'ramzan' && ramzanPhase() === 'eid' ? 'Eid Mubarak' : FEST_TAG[season]
  return (
    <>
      {FEST_ART[FEST_ICON[season]]}
      <span className={`ny-conf fest-conf fest-conf-${season}`} aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
      <span className={`ny-year fest-tag fest-tag-${season}`} aria-hidden="true">{tag}</span>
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
      {cap && logoSeason(undefined, settings.seasons, settings.seasonDates) === 'xmas' && <SantaCap />}
      {cap && logoSeason(undefined, settings.seasons, settings.seasonDates) === 'newyear' && <NewYearBits year={newYear()} />}
      {cap && FEST_ICON[logoSeason(undefined, settings.seasons, settings.seasonDates)] && <FestBits season={logoSeason(undefined, settings.seasons, settings.seasonDates)} />}
      <img className="logo-img" src={tone === 'white' ? '/logo-white.png' : '/logo-pink.png'} alt={BRAND.name} draggable="false" />
    </Link>
  )
}

import { Link, useLocation } from 'react-router-dom'
import { BRAND } from '../data/products.js'

// tone="pink" for white backgrounds, tone="white" for pink backgrounds
export default function Logo({ size = 'md', tone = 'pink', onClick }) {
  const { pathname } = useLocation()
  // always lands on the home page: when already there, close any open menu and glide back to the top
  const click = () => { onClick?.(); if (pathname === '/') window.scrollTo({ top: 0, behavior: 'smooth' }) }
  return (
    <Link to="/" onClick={click} className={`logo logo-${size} logo-${tone}`} aria-label={`${BRAND.name} home`}>
      <img className="logo-img" src={tone === 'white' ? '/logo-white.png' : '/logo-pink.png'} alt={BRAND.name} draggable="false" />
    </Link>
  )
}

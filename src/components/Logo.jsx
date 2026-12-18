import { Link } from 'react-router-dom'
import { BRAND } from '../data/products.js'

// tone="pink" for white backgrounds, tone="white" for pink backgrounds
export default function Logo({ size = 'md', tone = 'pink', tag = true }) {
  return (
    <Link to="/" className={`logo logo-${size} logo-${tone}`} aria-label={`${BRAND.name} home`}>
      <span className="logo-word">{BRAND.logoWord}<sup>TM</sup></span>
      {tag && <span className="logo-tag">{BRAND.tagline}</span>}
    </Link>
  )
}

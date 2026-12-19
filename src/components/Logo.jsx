import { Link } from 'react-router-dom'
import { BRAND } from '../data/products.js'

// tone="pink" for white backgrounds, tone="white" for pink backgrounds
export default function Logo({ size = 'md', tone = 'pink' }) {
  return (
    <Link to="/" className={`logo logo-${size} logo-${tone}`} aria-label={`${BRAND.name} home`}>
      <img className="logo-img" src={tone === 'white' ? '/logo-white.png' : '/logo-pink.png'} alt={BRAND.name} draggable="false" />
    </Link>
  )
}

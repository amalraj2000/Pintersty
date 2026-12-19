import { useEffect, useState } from 'react'
import { settings } from '../data/products.js'
import { Icon } from './Icons.jsx'

const THEMES = [
  ['berry', 'Blossom Berry Pink', '#FF1A75'],
  ['orchid', 'Orchid Lilac Purple', '#7C3AED'],
  ['matcha', 'Matcha Forest Green', '#059669'],
  ['butter', 'Butter Honey Yellow', '#D97706'],
  ['ocean', 'Ocean Sky Blue', '#0284C7'],
]

export default function Theme() {
  const [t, setT] = useState(() => localStorage.getItem('pt_theme') || settings.defaultTheme || 'berry')
  const [open, setOpen] = useState(false)
  useEffect(() => { document.documentElement.dataset.theme = t; localStorage.setItem('pt_theme', t) }, [t])
  return (
    <div className="theme">
      {open && <div className="theme-pop">{THEMES.map(([k, n, c]) => <button key={k} className={t === k ? 'on' : ''} onClick={() => { setT(k); setOpen(false) }}><i style={{ background: c }} />{n}</button>)}</div>}
      <button className="theme-fab" onClick={() => setOpen(!open)} aria-label="Change colour theme"><Icon n="palette" size={21} /></button>
    </div>
  )
}

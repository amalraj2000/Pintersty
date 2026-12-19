import { useSearchParams } from 'react-router-dom'
import { Listing } from './Collection.jsx'
import { products, categories } from '../data/products.js'

export default function Search() {
  const [sp] = useSearchParams()
  const q = (sp.get('q') || '').toLowerCase().trim()
  const list = q ? products.filter((p) => (p.name + ' ' + (categories.find((c) => c.slug === p.category)?.name || '')).toLowerCase().includes(q)) : []
  return <Listing key={q} title={q ? `Search: “${sp.get('q')}”` : 'Search'} list={list} desc={q ? `${list.length} results` : 'Type something cute into the search box.'} />
}

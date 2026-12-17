import { useAdmin } from '../adminStore.jsx'
import { Badge, DataTable, IconBtn, PageHead, fdate } from '../ui.jsx'

export default function Reviews() {
  const { reviews, setReviews, products, notify } = useAdmin()
  const pname = (id) => products.find((p) => p.id === id)?.name || `Product #${id}`
  const set = (id, status) => { setReviews(reviews.map((r) => r.id === id ? { ...r, status } : r)); notify(`Review ${status}`) }
  const avg = reviews.length ? (reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1) : '–'
  return (
    <>
      <PageHead title="Reviews" sub={`Approved reviews appear on product pages. Average rating: ★ ${avg}`} />
      <DataTable rows={[...reviews].sort((a, b) => new Date(b.date) - new Date(a.date))} pageSize={8} searchText={(r) => `${r.name} ${r.text} ${pname(r.productId)}`}
        filters={[{ key: 'st', label: 'All statuses', options: ['pending', 'approved', 'rejected'], get: (r) => r.status }, { key: 'rt', label: 'All ratings', options: ['5', '4', '3', '2', '1'], get: (r) => r.rating }]}
        empty="No reviews yet." columns={[
          { key: 'p', label: 'Product', render: (r) => <b>{pname(r.productId)}</b> },
          { key: 'n', label: 'Customer', render: (r) => r.name },
          { key: 'r', label: 'Rating', sortBy: (r) => r.rating, render: (r) => <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span> },
          { key: 't', label: 'Review', cls: 'wrap', render: (r) => r.text },
          { key: 'd', label: 'Date', sortBy: (r) => r.date, render: (r) => fdate(r.date) },
          { key: 's', label: 'Status', render: (r) => <Badge s={r.status} /> },
          { key: 'a', label: 'Actions', render: (r) => <div className="acts">{r.status !== 'approved' && <IconBtn title="Approve" onClick={() => set(r.id, 'approved')}>✅</IconBtn>}{r.status !== 'rejected' && <IconBtn title="Reject" onClick={() => set(r.id, 'rejected')}>🚫</IconBtn>}<IconBtn danger title="Delete" onClick={() => confirm('Delete this review?') && setReviews(reviews.filter((x) => x.id !== r.id))}>🗑️</IconBtn></div> },
        ]} />
    </>
  )
}

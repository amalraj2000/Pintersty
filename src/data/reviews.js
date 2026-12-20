import { api } from '../api.js'

let approved = []
export const setApproved = (list) => { approved = list || [] }
export const allApproved = () => approved
export const approvedFor = (productId) => approved.filter((r) => r.productId === productId)
// the real numbers for one product, from its approved reviews only
export const reviewStats = (productId) => {
  const l = approvedFor(productId)
  const n = l.length
  const avg = n ? l.reduce((t, r) => t + (Number(r.rating) || 5), 0) / n : 0
  return { n, avg: n ? avg.toFixed(1) : '' }
}
export const addReview = (r) => api('/api/reviews', { method: 'POST', body: r }).catch(() => {})

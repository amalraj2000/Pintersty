import { api } from '../api.js'

let approved = []
export const setApproved = (list) => { approved = list || [] }
export const approvedFor = (productId) => approved.filter((r) => r.productId === productId)
export const addReview = (r) => api('/api/reviews', { method: 'POST', body: r }).catch(() => {})

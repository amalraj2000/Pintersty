// The Christmas hat on the logo shows from 1 December to 31 December (the visitor's local date), every year.
export const isXmasSeason = (d = new Date()) => d.getMonth() === 11

// What decorates the header logo: Santa hat 1–25 December (it comes off by itself on 26 December), New Year party hat 1–7 January, nothing otherwise (every year).
// Testing switch: set to 'newyear' or 'xmas' to force a decoration regardless of the date; null = follow the real dates.
export const FORCE_LOGO_SEASON = null
export const logoSeason = (d = new Date()) => FORCE_LOGO_SEASON || (d.getMonth() === 11 && d.getDate() <= 25 ? 'xmas' : d.getMonth() === 0 && d.getDate() <= 7 ? 'newyear' : null)
// the year being welcomed in: next year during December, this year in early January
export const newYear = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)

// The Christmas and New Year slides are normal, editable hero slides (admin → Site settings → Banners) with fixed ids.
//  - "xmas": shown on the storefront only from 1 to 31 December (while active)
//  - "newyear": shown whenever it is switched on (it starts switched OFF; turn it on in admin when you want it)
// Sites whose saved settings predate them get both added at the top of the list.
export const XMAS_ID = 'xmas'
export const NEWYEAR_ID = 'newyear'
export const XMAS_SLIDE = { id: XMAS_ID, badge: 'Merry Christmas', title: 'Cute Christmas Gifts 🎄', subtitle: 'Stocking fillers, blind boxes & cosy gifts, ready to wrap and ready to love.', ctaText: 'Shop Christmas Gifts', ctaLink: '/collections/gift-picks', image: '/xmas-hero.svg', active: true }
export const NEWYEAR_SLIDE = { id: NEWYEAR_ID, badge: 'Happy New Year', title: 'New Year, New Cute Finds ✨', subtitle: 'Fresh stationery, cosy gifts and sweet surprises to start the year with a smile.', ctaText: 'Shop New Arrivals', ctaLink: '/collections/new-arrivals', image: '/newyear-hero.svg', active: false }
export const isSeasonalId = (id) => id === XMAS_ID || id === NEWYEAR_ID
export const withSeasonal = (list) => {
  const l = Array.isArray(list) ? list : []
  const add = [XMAS_SLIDE, NEWYEAR_SLIDE].filter((d) => !l.some((b) => b?.id === d.id)).map((d) => ({ ...d }))
  return add.length ? [...add, ...l] : l
}

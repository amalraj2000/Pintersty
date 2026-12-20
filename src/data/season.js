// The Christmas hat on the logo shows from 1 December to 31 December (the visitor's local date), every year.
export const isXmasSeason = (d = new Date()) => d.getMonth() === 11

// What decorates the header logo: Santa hat 1–31 December, New Year party hat 1–7 January, nothing otherwise (every year).
// Testing switch: set to 'newyear' or 'xmas' to force a decoration regardless of the date; null = follow the real dates.
export const FORCE_LOGO_SEASON = null
export const logoSeason = (d = new Date()) => FORCE_LOGO_SEASON || (d.getMonth() === 11 ? 'xmas' : d.getMonth() === 0 && d.getDate() <= 7 ? 'newyear' : null)
// the year being welcomed in: next year during December, this year in early January
export const newYear = (d = new Date()) => d.getFullYear() + (d.getMonth() === 11 ? 1 : 0)

// The Christmas slide is a normal, editable hero slide (admin → Site settings → Banners) with the fixed id "xmas".
// It is only shown on the storefront from 1 to 31 December. Sites whose saved settings predate it get it added at the top.
export const XMAS_ID = 'xmas'
export const XMAS_SLIDE = { id: XMAS_ID, badge: 'Merry Christmas', title: 'Cute Christmas Gifts 🎄', subtitle: 'Stocking fillers, blind boxes & cosy gifts, ready to wrap and ready to love.', ctaText: 'Shop Christmas Gifts', ctaLink: '/collections/gift-picks', image: '/xmas-hero.svg', active: true }
export const withXmas = (list) => (Array.isArray(list) && list.some((b) => b?.id === XMAS_ID) ? list : [{ ...XMAS_SLIDE }, ...(Array.isArray(list) ? list : [])])

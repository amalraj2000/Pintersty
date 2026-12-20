// The Christmas hat on the logo shows from 1 December to 31 December (the visitor's local date), every year.
export const isXmasSeason = (d = new Date()) => d.getMonth() === 11

// The Christmas slide is a normal, editable hero slide (admin → Site settings → Banners) with the fixed id "xmas".
// It is only shown on the storefront from 1 to 31 December. Sites whose saved settings predate it get it added at the top.
export const XMAS_ID = 'xmas'
export const XMAS_SLIDE = { id: XMAS_ID, badge: 'Merry Christmas', title: 'Cute Christmas Gifts 🎄', subtitle: 'Stocking fillers, blind boxes & cosy gifts, ready to wrap and ready to love.', ctaText: 'Shop Christmas Gifts', ctaLink: '/collections/gift-picks', image: '/xmas-hero.svg', active: true }
export const withXmas = (list) => (Array.isArray(list) && list.some((b) => b?.id === XMAS_ID) ? list : [{ ...XMAS_SLIDE }, ...(Array.isArray(list) ? list : [])])

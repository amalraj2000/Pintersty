// The Christmas hat on the logo shows from 1 December to 31 December (the visitor's local date), every year.
export const isXmasSeason = (d = new Date()) => d.getMonth() === 11

// What decorates the header logo (every year, by the visitor's local date; the first match wins):
//   New Year party hat      1–7 January
//   Republic Day flag       20–26 January
//   Vishu (kani konna)      1–20 April
//   Independence Day flag   10–15 August
//   Onam (pookalam)         16 August – 15 September
//   Santa hat               1–25 December (comes off by itself on 26 December)
//   Ramzan crescent         the whole month of Ramadan and the first 3 days of Eid. Ramzan moves about 11 days earlier every year, so it is
//                           worked out from the Islamic calendar (Umm al-Qura) built into the browser. Moon sighting in India can differ by a day.
// Testing switch: set to a season name ('ramzan', 'onam', 'vishu', 'republic', 'independence', 'xmas', 'newyear') to force a decoration regardless of the date; null = follow the real dates.
export const FORCE_LOGO_SEASON = null
let islamicFmt
const islamicDay = (d) => {
  try {
    islamicFmt ||= new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric' })
    const o = {}
    for (const p of islamicFmt.formatToParts(d)) o[p.type] = Number(p.value)
    return o.month && o.day ? o : null
  } catch { return null } // a browser without this calendar simply shows no Ramzan decoration
}
// 'ramzan' during Ramadan, 'eid' for the first 3 days after it, otherwise null
export const ramzanPhase = (d = new Date()) => { const h = islamicDay(d); return !h ? null : h.month === 9 ? 'ramzan' : h.month === 10 && h.day <= 3 ? 'eid' : null }
// Admin → Seasons: names and default dates (MM-DD). The dates can be edited there (saved as settings.seasonDates = { xmas: { from: '12-01', to: '25-12' } ... }).
// Ramzan has no default dates: it follows the Islamic calendar until dates are typed in.
export const SEASONS = [['newyear', 'New Year'], ['republic', 'Republic Day'], ['vishu', 'Vishu'], ['ramzan', 'Ramzan & Eid'], ['independence', 'Independence Day'], ['onam', 'Onam'], ['xmas', 'Christmas']]
export const DEFAULT_DATES = { newyear: ['01-01', '01-07'], republic: ['01-20', '01-26'], vishu: ['04-01', '04-20'], independence: ['08-10', '08-15'], onam: ['08-16', '09-15'], xmas: ['12-01', '12-25'], ramzan: null }
const okMD = (v) => /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(String(v || ''))
// the dates in force for a season: [from, to] or null (Ramzan automatic)
export const seasonRange = (dates, key) => { const c = dates?.[key]; return c && okMD(c.from) && okMD(c.to) ? [c.from, c.to] : DEFAULT_DATES[key] }
const inRange = (d, [from, to]) => {
  const md = String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
  return from <= to ? md >= from && md <= to : md >= from || md <= to // a range like 20 Dec – 5 Jan wraps over the new year
}
// Each season is 'auto' (shows on its dates), 'on' (manual: shows every day, overriding its dates) or 'off'. Older saves used true/false: false = off, missing/true = auto.
export const seasonMode = (on, key) => { const v = on?.[key]; return v === 'on' || v === 'off' || v === 'auto' ? v : v === false ? 'off' : 'auto' }
export const seasonOn = (on, key) => seasonMode(on, key) !== 'off'
const ORDER = ['newyear', 'republic', 'vishu', 'independence', 'onam', 'xmas', 'ramzan']
export const logoSeason = (d = new Date(), on, dates) => {
  if (FORCE_LOGO_SEASON) return FORCE_LOGO_SEASON
  const manual = ORDER.find((k) => seasonMode(on, k) === 'on') // switched on by hand: wins over every date
  if (manual) return manual
  return ORDER.find((k) => {
    if (seasonMode(on, k) === 'off') return false
    const r = seasonRange(dates, k)
    return r ? inRange(d, r) : k === 'ramzan' && !!ramzanPhase(d)
  }) || null
}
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

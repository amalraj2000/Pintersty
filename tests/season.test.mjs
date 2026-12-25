import test from 'node:test'
import assert from 'node:assert/strict'
import { isXmasSeason, logoSeason, ramzanPhase, FORCE_LOGO_SEASON, newYear } from '../src/data/season.js'

test('Christmas hat shows only from 1 Dec to 31 Dec', () => {
  assert.equal(isXmasSeason(new Date(2026, 10, 30, 23, 59, 59)), false) // 30 Nov
  assert.equal(isXmasSeason(new Date(2026, 11, 1, 0, 0, 0)), true)      // 1 Dec
  assert.equal(isXmasSeason(new Date(2026, 11, 25, 12)), true)
  assert.equal(isXmasSeason(new Date(2026, 11, 31, 23, 59, 59)), true)  // 31 Dec night
  assert.equal(isXmasSeason(new Date(2027, 0, 1, 0, 0, 0)), false)      // 1 Jan
  assert.equal(isXmasSeason(new Date(2027, 5, 15)), false)
  assert.equal(isXmasSeason(new Date(2027, 11, 10)), true)              // next year again
})

test('logo decoration by date (when no test override is set)', { skip: FORCE_LOGO_SEASON ? 'FORCE_LOGO_SEASON is on for testing' : false }, () => {
  assert.equal(logoSeason(new Date(2026, 11, 1)), 'xmas')
  assert.equal(logoSeason(new Date(2026, 11, 20)), 'xmas')
  assert.equal(logoSeason(new Date(2026, 11, 25, 23, 59, 59)), 'xmas') // last night with the hat
  assert.equal(logoSeason(new Date(2026, 11, 26, 0, 0, 0)), null)      // hat is gone on 26 Dec
  assert.equal(logoSeason(new Date(2026, 11, 31, 23, 59)), null)
  assert.equal(logoSeason(new Date(2027, 0, 1, 0, 0)), 'newyear')
  assert.equal(logoSeason(new Date(2027, 0, 7, 23, 59)), 'newyear')
  assert.equal(logoSeason(new Date(2027, 0, 8)), null)
  assert.equal(logoSeason(new Date(2027, 6, 1)), null)
  assert.equal(logoSeason(new Date(2028, 0, 1)), 'newyear')
})

test('the year shown on the New Year tag', () => {
  assert.equal(newYear(new Date(2026, 11, 20)), 2027)
  assert.equal(newYear(new Date(2027, 0, 1)), 2027)
  assert.equal(newYear(new Date(2027, 0, 5)), 2027)
})

const day = (y, m, d) => new Date(y, m - 1, d, 12)
test('Republic Day, Vishu, Independence Day and Onam windows', { skip: FORCE_LOGO_SEASON ? 'forced' : false }, () => {
  assert.equal(logoSeason(day(2027, 1, 19)), null)
  assert.equal(logoSeason(day(2027, 1, 20)), 'republic'); assert.equal(logoSeason(day(2027, 1, 26)), 'republic'); assert.equal(logoSeason(day(2027, 1, 27)), null)
  assert.equal(logoSeason(day(2027, 4, 1)), 'vishu'); assert.equal(logoSeason(day(2027, 4, 20)), 'vishu'); assert.equal(logoSeason(day(2027, 4, 21)), null)
  assert.equal(logoSeason(day(2027, 8, 9)), null)
  assert.equal(logoSeason(day(2027, 8, 10)), 'independence'); assert.equal(logoSeason(day(2027, 8, 15)), 'independence')
  assert.equal(logoSeason(day(2027, 8, 16)), 'onam'); assert.equal(logoSeason(day(2027, 9, 15)), 'onam'); assert.equal(logoSeason(day(2027, 9, 16)), null)
})

test('Ramzan follows the Islamic calendar, so it moves every year', { skip: FORCE_LOGO_SEASON ? 'forced' : false }, () => {
  assert.equal(logoSeason(day(2026, 2, 17)), null)       // day before Ramadan 2026
  assert.equal(logoSeason(day(2026, 2, 18)), 'ramzan')   // Ramadan 2026 starts ~18 Feb
  assert.equal(logoSeason(day(2026, 3, 20)), 'ramzan'); assert.equal(ramzanPhase(day(2026, 3, 20)), 'eid')
  assert.equal(logoSeason(day(2026, 3, 24)), null)
  assert.equal(logoSeason(day(2027, 2, 7)), null)        // ~11 days earlier the next year
  assert.equal(logoSeason(day(2027, 2, 8)), 'ramzan')
  assert.equal(logoSeason(day(2027, 3, 12)), null)
  assert.equal(logoSeason(day(2026, 12, 26)), null)      // Santa hat gone, no other festival
})

test('a season switched off in admin shows no decoration', async () => {
  const { seasonOn } = await import('../src/data/season.js')
  assert.equal(logoSeason(new Date(2026, 11, 10), { xmas: false }), null)
  assert.equal(logoSeason(new Date(2026, 11, 10), { onam: false }), 'xmas')
  assert.equal(logoSeason(new Date(2026, 11, 10), {}), 'xmas')
  assert.equal(seasonOn(undefined, 'vishu'), true)
})

test('a season switched on by hand overrides its dates', () => {
  assert.equal(logoSeason(new Date(2026, 5, 10), { onam: 'on' }), 'onam')
  assert.equal(logoSeason(new Date(2026, 11, 10), { onam: 'on' }), 'onam')
  assert.equal(logoSeason(new Date(2026, 11, 10), { xmas: 'auto' }), 'xmas')
  assert.equal(logoSeason(new Date(2026, 11, 10), { xmas: 'off' }), null)
  assert.equal(logoSeason(new Date(2026, 5, 10), {}), null)
})

test('season dates can be edited, including ranges over the new year', () => {
  assert.equal(logoSeason(new Date(2026, 5, 10), {}, { vishu: { from: '06-01', to: '06-15' } }), 'vishu')
  assert.equal(logoSeason(new Date(2026, 3, 10), {}, { vishu: { from: '06-01', to: '06-15' } }), null)
  assert.equal(logoSeason(new Date(2027, 0, 3), {}, { xmas: { from: '12-20', to: '01-05' }, newyear: { from: '01-06', to: '01-07' } }), 'xmas')
  assert.equal(logoSeason(new Date(2026, 5, 10), {}, { ramzan: { from: '06-05', to: '06-20' } }), 'ramzan')
})

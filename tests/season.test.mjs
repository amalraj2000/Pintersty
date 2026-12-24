import test from 'node:test'
import assert from 'node:assert/strict'
import { isXmasSeason, logoSeason, FORCE_LOGO_SEASON, newYear } from '../src/data/season.js'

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

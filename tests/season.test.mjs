import test from 'node:test'
import assert from 'node:assert/strict'
import { isXmasSeason } from '../src/data/season.js'

test('Christmas hat shows only from 1 Dec to 31 Dec', () => {
  assert.equal(isXmasSeason(new Date(2026, 10, 30, 23, 59, 59)), false) // 30 Nov
  assert.equal(isXmasSeason(new Date(2026, 11, 1, 0, 0, 0)), true)      // 1 Dec
  assert.equal(isXmasSeason(new Date(2026, 11, 25, 12)), true)
  assert.equal(isXmasSeason(new Date(2026, 11, 31, 23, 59, 59)), true)  // 31 Dec night
  assert.equal(isXmasSeason(new Date(2027, 0, 1, 0, 0, 0)), false)      // 1 Jan
  assert.equal(isXmasSeason(new Date(2027, 5, 15)), false)
  assert.equal(isXmasSeason(new Date(2027, 11, 10)), true)              // next year again
})

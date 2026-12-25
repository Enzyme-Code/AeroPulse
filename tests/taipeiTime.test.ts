import test from 'node:test'
import assert from 'node:assert/strict'
import { getTaipeiDateKey, getTaipeiDateParts, getTaipeiHour, isTaipeiDaytime } from '../shared/utils/taipeiTime.ts'

test('Taipei date parts roll over at 16:00 UTC (+08:00 midnight)', () => {
  // 2026-12-25T16:30:00Z is 2026-12-26 00:30:00 Asia/Taipei
  const parts = getTaipeiDateParts('2026-12-25T16:30:00Z')
  assert.deepEqual(parts, {
    year: 2026,
    month: 12,
    day: 26,
    hour: 0,
    minute: 30,
    second: 0
  })
  assert.equal(getTaipeiDateKey('2026-12-25T16:30:00Z'), '2026-12-26')
  assert.equal(getTaipeiHour('2026-12-25T16:30:00Z'), 0)
})

test('isTaipeiDaytime uses 06:00-17:59 Asia/Taipei regardless of host timezone', () => {
  // 05:59+08:00 -> night
  assert.equal(isTaipeiDaytime('2026-12-25T05:59:00+08:00'), false)
  // 06:00+08:00 -> day
  assert.equal(isTaipeiDaytime('2026-12-25T06:00:00+08:00'), true)
  // 17:59+08:00 -> day
  assert.equal(isTaipeiDaytime('2026-12-25T17:59:00+08:00'), true)
  // 18:00+08:00 -> night
  assert.equal(isTaipeiDaytime('2026-12-25T18:00:00+08:00'), false)
})

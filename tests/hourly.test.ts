import test from 'node:test'
import assert from 'node:assert/strict'
import { closestByTime, currentBlock, fillForwardHourly } from '../shared/utils/hourly.ts'

test('fillForwardHourly carries 3-hour values forward and back-fills leading nulls', () => {
  const rows = [
    { data_time: '2026-12-25T02:00:00+08:00', wx_text: null, pop: null, wind_direction: null, wind_speed: null },
    { data_time: '2026-12-25T00:00:00+08:00', wx_text: null, pop: null, wind_direction: null, wind_speed: null },
    { data_time: '2026-12-25T01:00:00+08:00', wx_text: '多雲', pop: '20', wind_direction: '東北風', wind_speed: '3' },
    { data_time: '2026-12-25T04:00:00+08:00', wx_text: '短暫雨', pop: '60', wind_direction: '北風', wind_speed: '4' }
  ]

  const filled = fillForwardHourly(rows)
  assert.equal(filled[0]!.wx_text, '多雲')
  assert.equal(filled[0]!.pop, '20')
  assert.equal(filled[1]!.wx_text, '多雲')
  assert.equal(filled[2]!.wx_text, '多雲')
  assert.equal(filled[3]!.wx_text, '短暫雨')
  assert.equal(filled[3]!.pop, '60')
})

test('closestByTime and currentBlock support both ISO strings and Date objects (pg server rows)', () => {
  const now = new Date('2026-12-25T10:30:00+08:00').getTime()
  const rowsWithDates = [
    { data_time: new Date('2026-12-25T09:00:00+08:00'), label: '09' },
    { data_time: new Date('2026-12-25T11:00:00+08:00'), label: '11' },
    { data_time: new Date('2026-12-25T14:00:00+08:00'), label: '14' }
  ]
  assert.equal(closestByTime(rowsWithDates, 'data_time', now)?.label, '11')

  const blocks = [
    { start_time: '2026-12-25T00:00:00+08:00', end_time: '2026-12-25T06:00:00+08:00', id: 'past' },
    { start_time: '2026-12-25T06:00:00+08:00', end_time: '2026-12-25T18:00:00+08:00', id: 'active' }
  ]
  assert.equal(currentBlock(blocks, now)?.id, 'active')

  // After all blocks end, falls back to closest start_time
  const afterAll = new Date('2026-12-25T20:00:00+08:00').getTime()
  assert.equal(currentBlock(blocks, afterAll)?.id, 'active')
})

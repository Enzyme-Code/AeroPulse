import test from 'node:test'
import assert from 'node:assert/strict'
import type { WeeklyRow } from '../shared/types/weather.ts'
import { weatherIcon } from '../app/composables/useWeatherIcon.ts'
import { dewPointCaption, groupWeeklyByDay, humidityCaption, lifestyleTips, uvLevel } from '../app/composables/useWeatherInsights.ts'

function makeWeekly(overrides: Partial<WeeklyRow>): WeeklyRow {
  return {
    geocode: '63000010',
    start_time: '2026-12-25T06:00:00+08:00',
    end_time: '2026-12-25T18:00:00+08:00',
    wx_text: '晴天',
    pop: '10',
    avg_temp: '22',
    min_temp: '18',
    max_temp: '26',
    avg_dew_point: null,
    avg_humidity: null,
    wind_direction: null,
    wind_speed: null,
    max_apparent_temp: null,
    min_apparent_temp: null,
    max_comfort_index: null,
    min_comfort_index: null,
    uv_index: null,
    weather_description: null,
    ...overrides
  }
}

test('weatherIcon resolves day and night using Asia/Taipei time', () => {
  assert.equal(weatherIcon('晴', '2026-12-25T12:00:00+08:00'), 'sunny')
  assert.equal(weatherIcon('晴', '2026-12-25T22:00:00+08:00'), 'clear_night')
  assert.equal(weatherIcon('午後雷陣雨', '2026-12-25T15:00:00+08:00'), 'thunderstorm')
  assert.equal(weatherIcon('短暫雨', '2026-12-25T15:00:00+08:00'), 'rainy')
})

test('groupWeeklyByDay skips expired blocks and groups by Asia/Taipei calendar day', () => {
  const nowMs = new Date('2026-12-25T10:00:00+08:00').getTime()
  const rows: WeeklyRow[] = [
    // Expired block from yesterday
    makeWeekly({ start_time: '2026-12-24T18:00:00+08:00', end_time: '2026-12-25T06:00:00+08:00', pop: '90', min_temp: '10', max_temp: '15' }),
    // Today daytime
    makeWeekly({ start_time: '2026-12-25T06:00:00+08:00', end_time: '2026-12-25T18:00:00+08:00', wx_text: '晴時多雲', pop: '20', min_temp: '19', max_temp: '25' }),
    // Today night
    makeWeekly({ start_time: '2026-12-25T18:00:00+08:00', end_time: '2026-12-26T06:00:00+08:00', wx_text: '多雲', pop: '40', min_temp: '16', max_temp: '20' }),
    // Tomorrow daytime
    makeWeekly({ start_time: '2026-12-26T06:00:00+08:00', end_time: '2026-12-26T18:00:00+08:00', wx_text: '陣雨', pop: '70', min_temp: '17', max_temp: '22' })
  ]

  const days = groupWeeklyByDay(rows, 7, nowMs)
  assert.equal(days.length, 2)
  assert.equal(days[0]!.label, '今天')
  assert.equal(days[0]!.min, 16)
  assert.equal(days[0]!.max, 25)
  assert.equal(days[0]!.pop, 40)
  assert.equal(days[0]!.icon, 'partly_cloudy_day')
  assert.equal(days[1]!.date, '2026-12-26')
  assert.equal(days[1]!.icon, 'rainy')
})

test('lifestyleTips filters expired weekly blocks before computing 48h car-wash advice', () => {
  const nowMs = new Date('2026-12-25T10:00:00+08:00').getTime()
  const weekly: WeeklyRow[] = [
    // Expired rainy block that should NOT poison future car-wash advice
    makeWeekly({ start_time: '2026-12-24T06:00:00+08:00', end_time: '2026-12-24T18:00:00+08:00', pop: '90' }),
    makeWeekly({ start_time: '2026-12-25T06:00:00+08:00', end_time: '2026-12-25T18:00:00+08:00', pop: '10' }),
    makeWeekly({ start_time: '2026-12-25T18:00:00+08:00', end_time: '2026-12-26T06:00:00+08:00', pop: '20' })
  ]

  const tips = lifestyleTips({
    heroHour: {
      geocode: '63000010',
      data_time: '2026-12-25T10:00:00+08:00',
      wx_text: '晴',
      pop: '10',
      temp: '25',
      dew_point: '17',
      humidity: '55',
      apparent_temp: '26',
      comfort_index: null,
      wind_direction: '北風',
      wind_speed: '2',
      weather_description: null
    },
    heroBlock: null,
    upcomingHours: [],
    weekly,
    uvIndex: 4,
    pollution: null,
    nowMs
  })

  const carWash = tips.find(t => t.title === '洗車指數')
  assert.equal(carWash?.text, '適宜，近兩天少雨')
})

test('caption helpers handle thresholds cleanly', () => {
  assert.equal(uvLevel(1)?.name, '低量級')
  assert.equal(uvLevel(8)?.name, '過量級')
  assert.equal(humidityCaption(55), '舒適範圍 40–70%')
  assert.equal(dewPointCaption(25), '水氣充沛，體感悶熱')
})

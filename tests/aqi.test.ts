import test from 'node:test'
import assert from 'node:assert/strict'
import { AQI_LEVELS, AQI_POLLUTANTS, AQI_UNKNOWN_COLOR, aqiColor, aqiLevel, pollutantGauge, subIndex } from '../shared/utils/aqi.ts'

test('aqiColor covers all 6 EPA levels and unknown values', () => {
  assert.equal(aqiColor(null), AQI_UNKNOWN_COLOR)
  assert.equal(aqiColor(undefined), AQI_UNKNOWN_COLOR)
  assert.equal(aqiColor(Number.NaN), AQI_UNKNOWN_COLOR)
  assert.equal(aqiColor(0), AQI_LEVELS[0]!.color)
  assert.equal(aqiColor(50), AQI_LEVELS[0]!.color)
  assert.equal(aqiColor(51), AQI_LEVELS[1]!.color)
  assert.equal(aqiColor(100), AQI_LEVELS[1]!.color)
  assert.equal(aqiColor(150), AQI_LEVELS[2]!.color)
  assert.equal(aqiColor(200), AQI_LEVELS[3]!.color)
  assert.equal(aqiColor(300), AQI_LEVELS[4]!.color)
  assert.equal(aqiColor(301), AQI_LEVELS[5]!.color)
})

test('subIndex truncates per EPA rules so boundary gap values do not fall back to 0', () => {
  // 12.45 lies in the gap between 12.4 and 12.5; truncated to 1 decimal = 12.4 -> AQI 50
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, 12.45), 50)
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, 12.5), 51)
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, 30.4), 100)
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, 30.49), 100)
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, 600), 500)
  assert.equal(subIndex(AQI_POLLUTANTS.pm25, -1), null)

  // PM10 truncates to integer: 30.8 -> 30 -> AQI 50
  assert.equal(subIndex(AQI_POLLUTANTS.pm10, 30.8), 50)
  assert.equal(subIndex(AQI_POLLUTANTS.pm10, 31), 51)
})

test('pollutantGauge handles null/empty and returns level metadata', () => {
  assert.equal(pollutantGauge('pm25', null), undefined)
  assert.equal(pollutantGauge('pm25', ''), undefined)
  assert.equal(pollutantGauge('pm25', 'abc'), undefined)

  const good = pollutantGauge('pm25', '10.0')
  assert.ok(good)
  assert.equal(good.caption, '良好')
  assert.equal(good.progressClass, aqiLevel(good.index).colorClass)

  const unhealthy = pollutantGauge('pm25', '60.0')
  assert.ok(unhealthy)
  assert.equal(unhealthy.caption, '對所有族群不健康')
})

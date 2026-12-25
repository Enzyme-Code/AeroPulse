export interface AqiBreakpoint {
  cLow: number
  cHigh: number
  iLow: number
  iHigh: number
}

export interface AqiLevelInfo {
  max: number
  name: string
  rangeLabel: string
  color: string
  colorClass: string
}

export const AQI_LEVELS: AqiLevelInfo[] = [
  { max: 50, name: '良好', rangeLabel: '0-50', color: '#10B981', colorClass: 'bg-green-400' },
  { max: 100, name: '普通', rangeLabel: '51-100', color: '#F59E0B', colorClass: 'bg-yellow-400' },
  { max: 150, name: '對敏感族群不健康', rangeLabel: '101-150', color: '#F97316', colorClass: 'bg-orange-400' },
  { max: 200, name: '對所有族群不健康', rangeLabel: '151-200', color: '#EF4444', colorClass: 'bg-red-500' },
  { max: 300, name: '非常不健康', rangeLabel: '201-300', color: '#A855F7', colorClass: 'bg-purple-500' },
  { max: Infinity, name: '危害', rangeLabel: '301+', color: '#881337', colorClass: 'bg-rose-900' }
]

export const AQI_UNKNOWN_COLOR = '#94a3b8'

export function aqiLevel(index: number): AqiLevelInfo {
  return AQI_LEVELS.find(l => index <= l.max) ?? AQI_LEVELS[AQI_LEVELS.length - 1]!
}

export function aqiColor(aqi: number | null | undefined): string {
  if (aqi == null || !Number.isFinite(aqi)) return AQI_UNKNOWN_COLOR
  return aqiLevel(aqi).color
}

// Taiwan EPA (環境部) AQI breakpoint table, 114年版 (effective 2025), one
// linear-interpolation segment per {concentration range -> sub-index range}.
// Source: https://airtw.moenv.gov.tw/cht/Information/Standard/AirQualityIndicatorNew.aspx
export interface PollutantTable {
  decimals: number
  breakpoints: AqiBreakpoint[]
}

export const AQI_POLLUTANTS: Record<'pm25' | 'pm10' | 'o3_8h' | 'co_8h' | 'so2_1h' | 'no2_1h', PollutantTable> = {
  pm25: { // µg/m³, 24hr (truncated to 1 decimal per EPA)
    decimals: 1,
    breakpoints: [
      { cLow: 0, cHigh: 12.4, iLow: 0, iHigh: 50 },
      { cLow: 12.5, cHigh: 30.4, iLow: 51, iHigh: 100 },
      { cLow: 30.5, cHigh: 50.4, iLow: 101, iHigh: 150 },
      { cLow: 50.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
      { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
      { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 400 },
      { cLow: 325.5, cHigh: 500.4, iLow: 401, iHigh: 500 }
    ]
  },
  pm10: { // µg/m³, 24hr (truncated to integer)
    decimals: 0,
    breakpoints: [
      { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
      { cLow: 31, cHigh: 75, iLow: 51, iHigh: 100 },
      { cLow: 76, cHigh: 190, iLow: 101, iHigh: 150 },
      { cLow: 191, cHigh: 354, iLow: 151, iHigh: 200 },
      { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
      { cLow: 425, cHigh: 504, iLow: 301, iHigh: 400 },
      { cLow: 505, cHigh: 604, iLow: 401, iHigh: 500 }
    ]
  },
  o3_8h: { // ppb, 8hr
    decimals: 0,
    breakpoints: [
      { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
      { cLow: 55, cHigh: 70, iLow: 51, iHigh: 100 },
      { cLow: 71, cHigh: 85, iLow: 101, iHigh: 150 },
      { cLow: 86, cHigh: 105, iLow: 151, iHigh: 200 },
      { cLow: 106, cHigh: 200, iLow: 201, iHigh: 300 }
    ]
  },
  co_8h: { // ppm, 8hr
    decimals: 1,
    breakpoints: [
      { cLow: 0, cHigh: 4.4, iLow: 0, iHigh: 50 },
      { cLow: 4.5, cHigh: 9.4, iLow: 51, iHigh: 100 },
      { cLow: 9.5, cHigh: 12.4, iLow: 101, iHigh: 150 },
      { cLow: 12.5, cHigh: 15.4, iLow: 151, iHigh: 200 },
      { cLow: 15.5, cHigh: 30.4, iLow: 201, iHigh: 300 },
      { cLow: 30.5, cHigh: 40.4, iLow: 301, iHigh: 400 },
      { cLow: 40.5, cHigh: 50.4, iLow: 401, iHigh: 500 }
    ]
  },
  so2_1h: { // ppb, 1hr
    decimals: 0,
    breakpoints: [
      { cLow: 0, cHigh: 8, iLow: 0, iHigh: 50 },
      { cLow: 9, cHigh: 65, iLow: 51, iHigh: 100 },
      { cLow: 66, cHigh: 160, iLow: 101, iHigh: 150 },
      { cLow: 161, cHigh: 304, iLow: 151, iHigh: 200 },
      { cLow: 305, cHigh: 604, iLow: 201, iHigh: 300 },
      { cLow: 605, cHigh: 804, iLow: 301, iHigh: 400 },
      { cLow: 805, cHigh: 1004, iLow: 401, iHigh: 500 }
    ]
  },
  no2_1h: { // ppb, 1hr
    decimals: 0,
    breakpoints: [
      { cLow: 0, cHigh: 21, iLow: 0, iHigh: 50 },
      { cLow: 22, cHigh: 100, iLow: 51, iHigh: 100 },
      { cLow: 101, cHigh: 360, iLow: 101, iHigh: 150 },
      { cLow: 361, cHigh: 649, iLow: 151, iHigh: 200 },
      { cLow: 650, cHigh: 1249, iLow: 201, iHigh: 300 },
      { cLow: 1250, cHigh: 1649, iLow: 301, iHigh: 400 },
      { cLow: 1650, cHigh: 2049, iLow: 401, iHigh: 500 }
    ]
  }
}

function truncateConcentration(value: number, decimals: number): number {
  const factor = 10 ** decimals
  // Add small epsilon to prevent floating-point underflow like 12.5 * 10 = 124.99999999999999
  return Math.floor(value * factor + 1e-9) / factor
}

// Standard EPA-style linear interpolation within the matched breakpoint segment.
// Truncates to EPA precision first so values like 12.45 never fall into the gap
// between 12.4 and 12.5 and silently return 0.
export function subIndex(table: PollutantTable, concentration: number): number | null {
  if (!Number.isFinite(concentration) || concentration < 0) return null
  const truncated = truncateConcentration(concentration, table.decimals)
  const { breakpoints } = table

  const bp = breakpoints.find(b => truncated >= b.cLow && truncated <= b.cHigh)
  if (bp) {
    return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (truncated - bp.cLow) + bp.iLow)
  }

  const last = breakpoints[breakpoints.length - 1]!
  if (truncated > last.cHigh) return last.iHigh

  // Fallback for any unexpected gap: use the nearest upper breakpoint's iLow.
  const nextBp = breakpoints.find(b => truncated < b.cLow)
  return nextBp ? nextBp.iLow : 0
}

export function pollutantGauge(pollutant: keyof typeof AQI_POLLUTANTS, raw: string | number | null | undefined) {
  if (raw == null || raw === '') return undefined
  const value = Number(raw)
  if (!Number.isFinite(value)) return undefined
  const index = subIndex(AQI_POLLUTANTS[pollutant], value)
  if (index == null) return undefined
  const level = aqiLevel(index)
  return {
    index,
    progress: Math.min(100, (index / 500) * 100),
    progressClass: level.colorClass,
    caption: level.name
  }
}

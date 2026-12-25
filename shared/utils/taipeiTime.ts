export const TAIPEI_TIMEZONE = 'Asia/Taipei'
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000

export interface TaipeiDateParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
}

function toTimestamp(input: Date | string | number): number {
  if (typeof input === 'number') return input
  if (input instanceof Date) return input.getTime()
  return new Date(input).getTime()
}

// Taiwan (Asia/Taipei) is permanently UTC+8 with no DST, so shifting the epoch by
// +8h and reading UTC getters is deterministic across any browser or UTC SSR host.
export function getTaipeiDateParts(input: Date | string | number): TaipeiDateParts {
  const shifted = new Date(toTimestamp(input) + TAIPEI_OFFSET_MS)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    second: shifted.getUTCSeconds()
  }
}

export function getTaipeiDateKey(input: Date | string | number): string {
  const { year, month, day } = getTaipeiDateParts(input)
  return `${year}-${month}-${day}`
}

export function getTaipeiHour(input: Date | string | number): number {
  return getTaipeiDateParts(input).hour
}

export function isTaipeiDaytime(input: Date | string | number = Date.now()): boolean {
  const hour = getTaipeiHour(input)
  return hour >= 6 && hour < 18
}

export function formatTaipeiWeekday(input: Date | string | number): string {
  return new Intl.DateTimeFormat('zh-TW', {
    weekday: 'short',
    timeZone: TAIPEI_TIMEZONE
  }).format(new Date(toTimestamp(input)))
}

export function formatTaipeiHeroDate(input: Date | string | number): string {
  const d = new Date(toTimestamp(input))
  const datePart = d.toLocaleDateString('zh-TW', {
    month: 'long',
    day: 'numeric',
    weekday: 'long',
    timeZone: TAIPEI_TIMEZONE
  })
  const timePart = d.toLocaleTimeString('zh-TW', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: TAIPEI_TIMEZONE
  })
  return `${datePart} | ${timePart}`
}

export function formatTaipeiFooterTimestamp(input: Date | string | number): string {
  const d = new Date(toTimestamp(input))
  const datePart = d.toLocaleDateString('zh-TW', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: TAIPEI_TIMEZONE
  })
  const timePart = d.toLocaleTimeString('zh-TW', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: TAIPEI_TIMEZONE
  })
  return `${datePart} ${timePart}`
}

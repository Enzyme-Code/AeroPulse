export interface HourlyLike {
  data_time: string | Date
  wx_text: string | null
  pop: string | null
  wind_direction: string | null
  wind_speed: string | null
}

function toMs(value: unknown): number {
  if (value instanceof Date) return value.getTime()
  if (typeof value === 'string' || typeof value === 'number') return new Date(value).getTime()
  return Number.NaN
}

export function closestByTime<T extends object>(rows: T[], key: keyof T, nowMs = Date.now()): T | null {
  if (!rows.length) return null

  return rows.reduce<{ row: T, diff: number } | null>((best, row) => {
    const ts = toMs(row[key])
    if (!Number.isFinite(ts)) return best
    const diff = Math.abs(ts - nowMs)
    return !best || diff < best.diff ? { row, diff } : best
  }, null)?.row ?? null
}

// Picks the block whose start/end actually cover "now"; falls back to the nearest one
// (e.g. right after the last published block ends) so callers always get something.
export function currentBlock<T extends { start_time: string | Date, end_time: string | Date }>(rows: T[], nowMs = Date.now()): T | null {
  if (!rows.length) return null
  const active = rows.find(r => toMs(r.start_time) <= nowMs && nowMs < toMs(r.end_time))
  return active ?? closestByTime(rows, 'start_time', nowMs)
}

// CWA only refreshes wx_text/pop/wind every 3 hours; carry the last known value forward for the hours in between.
export function fillForwardHourly<T extends HourlyLike>(rows: T[]): T[] {
  const sorted = [...rows].sort((a, b) => toMs(a.data_time) - toMs(b.data_time))
  let lastWxText: string | null = null
  let lastPop: string | null = null
  let lastWindDirection: string | null = null
  let lastWindSpeed: string | null = null

  const filled = sorted.map((row) => {
    lastWxText = row.wx_text ?? lastWxText
    lastPop = row.pop ?? lastPop
    lastWindDirection = row.wind_direction ?? lastWindDirection
    lastWindSpeed = row.wind_speed ?? lastWindSpeed
    return { ...row, wx_text: lastWxText, pop: lastPop, wind_direction: lastWindDirection, wind_speed: lastWindSpeed }
  })

  // Rows before CWA's first published reading for this fetch window have nothing to carry
  // forward from, so they'd otherwise stay null — back-fill those leading gaps from the
  // next known value instead.
  let nextWxText: string | null = null
  let nextPop: string | null = null
  let nextWindDirection: string | null = null
  let nextWindSpeed: string | null = null

  for (let i = filled.length - 1; i >= 0; i--) {
    const row = filled[i]!
    nextWxText = row.wx_text ?? nextWxText
    nextPop = row.pop ?? nextPop
    nextWindDirection = row.wind_direction ?? nextWindDirection
    nextWindSpeed = row.wind_speed ?? nextWindSpeed
    row.wx_text ??= nextWxText
    row.pop ??= nextPop
    row.wind_direction ??= nextWindDirection
    row.wind_speed ??= nextWindSpeed
  }

  return filled
}

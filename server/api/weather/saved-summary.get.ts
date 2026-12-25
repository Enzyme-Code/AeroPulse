import type { City, HourlyRow, SavedCitySummary } from '#shared/types/weather'

const MAX_GEOCODES = 30

function parseGeocodes(raw: unknown): string[] {
  const text = normalizeQueryString(raw)
  if (!text) return []
  const unique = Array.from(new Set(
    text.split(',').map(s => s.trim()).filter(Boolean)
  ))
  if (unique.length > MAX_GEOCODES) {
    throw createError({
      statusCode: 400,
      statusMessage: `At most ${MAX_GEOCODES} geocodes are allowed per request`
    })
  }
  return unique
}

// Batch summary endpoint for /saved-cities: replaces 3*N individual requests
// with a single round-trip and only aggregates the elements needed for cards.
export default defineCachedEventHandler(async (event): Promise<SavedCitySummary[]> => {
  const geocodes = parseGeocodes(getQuery(event).geocodes)
  if (geocodes.length === 0) return []

  try {
    const db = useDb()
    const [citiesResult, hourlyResult, stations, pollutionRows] = await Promise.all([
      db.query<City>(
        `SELECT id, geocode, county_name, township_name, longitude, latitude
         FROM info.weather_location_info
         WHERE geocode = ANY($1::text[])`,
        [geocodes]
      ),
      db.query<HourlyRow>(
        `SELECT
           l.geocode,
           f.data_time,
           MAX(f.element_value) FILTER (WHERE f.element_name = '天氣現象') AS wx_text,
           MAX(f.element_value) FILTER (WHERE f.element_name = '3小時降雨機率') AS pop,
           MAX(f.element_value) FILTER (WHERE f.element_name = '溫度') AS temp,
           NULL::text AS dew_point,
           MAX(f.element_value) FILTER (WHERE f.element_name = '相對濕度') AS humidity,
           NULL::text AS apparent_temp,
           NULL::text AS comfort_index,
           MAX(f.element_value) FILTER (WHERE f.element_name = '風向') AS wind_direction,
           MAX(f.element_value) FILTER (WHERE f.element_name = '風速') AS wind_speed,
           NULL::text AS weather_description
         FROM weather.forecast_three_days f
         JOIN info.weather_location_info l ON l.id = f.location_info_id
         WHERE l.geocode = ANY($1::text[])
           AND f.element_name = ANY(ARRAY['天氣現象', '3小時降雨機率', '溫度', '相對濕度', '風向', '風速'])
         GROUP BY l.geocode, f.data_time
         ORDER BY l.geocode, f.data_time`,
        [geocodes]
      ),
      queryAirStations(),
      queryAirPollution()
    ])

    const cityByGeocode = new Map(citiesResult.rows.map(c => [c.geocode, c]))
    const hourlyByGeocode = new Map<string, HourlyRow[]>()
    for (const row of hourlyResult.rows) {
      const list = hourlyByGeocode.get(row.geocode) ?? []
      list.push(row)
      hourlyByGeocode.set(row.geocode, list)
    }

    const stationsByCounty = new Map<string, typeof stations>()
    for (const station of stations) {
      const list = stationsByCounty.get(station.country) ?? []
      list.push(station)
      stationsByCounty.set(station.country, list)
    }
    const pollutionBySite = new Map(pollutionRows.map(p => [p.siteid, p]))

    const nowMs = Date.now()
    const summaries: SavedCitySummary[] = []

    for (const geocode of geocodes) {
      const city = cityByGeocode.get(geocode)
      if (!city) continue

      const rows = hourlyByGeocode.get(geocode) ?? []
      const hour = closestByTime(fillForwardHourly(rows), 'data_time', nowMs)

      const countyStations = stationsByCounty.get(city.county_name) ?? []
      const nearestStation = findNearestCity(
        { lat: city.latitude, lng: city.longitude },
        countyStations
      ) ?? countyStations[0] ?? null

      const pollution = nearestStation ? (pollutionBySite.get(nearestStation.siteid) ?? null) : null

      summaries.push({
        geocode: city.geocode,
        county_name: city.county_name,
        township_name: city.township_name,
        hour,
        pollution
      })
    }

    return summaries
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error

    console.error('[api/weather/saved-summary] Failed to fetch saved city summaries:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch saved city summaries'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: (event) => {
    const raw = normalizeQueryString(getQuery(event).geocodes) ?? ''
    const sorted = Array.from(new Set(raw.split(',').map(s => s.trim()).filter(Boolean))).sort().join(',')
    return `weather-saved-summary:${sorted}`
  }
})

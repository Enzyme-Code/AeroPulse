import type { LocationWeatherBundle } from '#shared/types/weather'

// Single-request bundle for a township's dashboard + detail sections, replacing
// the 5-call, 2-step client waterfall (36h + 3d + 1w + stations -> pollution).
export default defineCachedEventHandler(async (event): Promise<LocationWeatherBundle> => {
  const geocode = normalizeQueryString(getQuery(event).geocode)
  if (!geocode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Query parameter "geocode" is required'
    })
  }

  try {
    const city = await queryCityByGeocode(geocode)
    if (!city) {
      throw createError({
        statusCode: 404,
        statusMessage: 'City not found'
      })
    }

    const [thirtySixHour, hourly, weekly, stations] = await Promise.all([
      query36HourForecast(city.county_name),
      queryThreeDayForecast(city.geocode),
      queryOneWeekForecast(city.geocode),
      queryAirStations(city.county_name)
    ])

    const nearestStation = findNearestCity(
      { lat: city.latitude, lng: city.longitude },
      stations
    ) ?? stations[0] ?? null

    const pollution = nearestStation
      ? (await queryAirPollution(nearestStation.siteid))[0] ?? null
      : null

    return {
      city,
      thirtySixHour,
      hourly,
      weekly,
      pollution
    }
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error

    console.error('[api/weather/location] Failed to fetch location weather bundle:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch location weather data'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: event => `weather-location:${normalizeQueryString(getQuery(event).geocode) ?? ''}`
})

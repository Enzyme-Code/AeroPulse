export default defineCachedEventHandler(async (event) => {
  const geocode = normalizeQueryString(getQuery(event).geocode)
  if (!geocode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Query parameter "geocode" is required'
    })
  }

  try {
    return await queryThreeDayForecast(geocode)
  } catch (error) {
    console.error('[api/weather/forecast-three-days] Failed to fetch three-day forecast:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch three-day forecast'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: event => `weather-3d:${normalizeQueryString(getQuery(event).geocode) ?? ''}`
})

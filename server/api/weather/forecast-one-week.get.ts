export default defineCachedEventHandler(async (event) => {
  const geocode = normalizeQueryString(getQuery(event).geocode)
  if (!geocode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Query parameter "geocode" is required'
    })
  }

  try {
    return await queryOneWeekForecast(geocode)
  } catch (error) {
    console.error('[api/weather/forecast-one-week] Failed to fetch one-week forecast:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch one-week forecast'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: event => `weather-1w:${normalizeQueryString(getQuery(event).geocode) ?? ''}`
})

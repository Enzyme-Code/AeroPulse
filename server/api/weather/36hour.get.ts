export default defineCachedEventHandler(async (event) => {
  const county = normalizeQueryString(getQuery(event).county)

  try {
    return await query36HourForecast(county)
  } catch (error) {
    console.error('[api/weather/36hour] Failed to fetch 36-hour forecast:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch 36-hour forecast'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: (event) => {
    const county = normalizeQueryString(getQuery(event).county) ?? 'all'
    return `weather-36h:${county}`
  }
})

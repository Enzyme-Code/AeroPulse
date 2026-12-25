export default defineCachedEventHandler(async (event) => {
  const country = normalizeQueryString(getQuery(event).country)

  try {
    return await queryAirStations(country)
  } catch (error) {
    console.error('[api/air/stations] Failed to fetch air pollution stations:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch air pollution stations'
    })
  }
}, {
  maxAge: 3600,
  swr: true,
  getKey: (event) => {
    const country = normalizeQueryString(getQuery(event).country) ?? 'all'
    return `air-stations:${country}`
  }
})

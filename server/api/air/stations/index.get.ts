export default defineCachedEventHandler(async (event) => {
  const query = getQuery(event)
  // Support both `county` (new schema naming) and legacy `country` query parameter.
  const county = normalizeQueryString(query.county) ?? normalizeQueryString(query.country)

  try {
    return await queryAirStations(county)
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
    const query = getQuery(event)
    const county = normalizeQueryString(query.county) ?? normalizeQueryString(query.country) ?? 'all'
    return `air-stations:${county}`
  }
})

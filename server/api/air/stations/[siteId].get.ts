export default defineCachedEventHandler(async (event) => {
  const siteId = parsePositiveInt(getRouterParam(event, 'siteId'), 'siteId')

  try {
    const db = useDb()
    const result = await db.query(
      `SELECT site_id AS siteid, county AS country, sitename, longitude, latitude
       FROM air.stations
       WHERE site_id = $1`,
      [siteId]
    )

    if (result.rows.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Station not found'
      })
    }

    return result.rows[0]
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error

    console.error('[api/air/stations/:siteId] Failed to fetch station:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch air pollution station'
    })
  }
}, {
  maxAge: 3600,
  swr: true,
  getKey: event => `air-station:${normalizeQueryString(getRouterParam(event, 'siteId')) ?? ''}`
})

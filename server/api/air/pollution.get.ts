export default defineCachedEventHandler(async (event) => {
  const rawSiteId = getQuery(event).siteId
  const siteId = rawSiteId !== undefined && normalizeQueryString(rawSiteId) !== undefined
    ? parsePositiveInt(rawSiteId, 'siteId')
    : undefined

  try {
    return await queryAirPollution(siteId)
  } catch (error) {
    console.error('[api/air/pollution] Failed to fetch air pollution data:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch air pollution data'
    })
  }
}, {
  maxAge: 300,
  swr: true,
  getKey: (event) => {
    const raw = normalizeQueryString(getQuery(event).siteId) ?? 'all'
    return `air-pollution:${raw}`
  }
})

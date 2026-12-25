export default defineCachedEventHandler(async (event) => {
  const geocode = normalizeQueryString(getRouterParam(event, 'geocode'))
  if (!geocode) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Missing geocode'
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

    return city
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error

    console.error('[api/cities/:geocode] Failed to fetch city:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch city'
    })
  }
}, {
  maxAge: 3600,
  swr: true,
  getKey: event => `city:${normalizeQueryString(getRouterParam(event, 'geocode')) ?? ''}`
})

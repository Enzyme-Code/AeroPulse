export default defineCachedEventHandler(async (event) => {
  const county = normalizeQueryString(getQuery(event).county)

  try {
    return await queryCities(county)
  } catch (error) {
    console.error('[api/cities] Failed to fetch cities:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Failed to fetch cities'
    })
  }
}, {
  maxAge: 3600,
  swr: true,
  getKey: (event) => {
    const county = normalizeQueryString(getQuery(event).county) ?? 'all'
    return `cities:${county}`
  }
})

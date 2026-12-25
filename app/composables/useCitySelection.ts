import type { City, CityRef } from '#shared/types/weather'

const LAST_CITY_STORAGE_KEY = 'aeropulse:last-city'

function readLastCityGeocode(): string | null {
  if (!import.meta.client) return null
  try {
    return localStorage.getItem(LAST_CITY_STORAGE_KEY)
  } catch {
    return null
  }
}

function writeLastCityGeocode(geocode: string) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(LAST_CITY_STORAGE_KEY, geocode)
  } catch {
    // Ignore storage errors (private browsing / quota exceeded).
  }
}

export function useCitySelection() {
  const nuxtApp = useNuxtApp() as ReturnType<typeof useNuxtApp> & { _citiesPromise?: Promise<City[]> }
  const cities = useState<City[]>('cities', () => [])
  // No hardcoded city default: until GPS or a remembered city resolves one, these
  // stay empty and callers show a "pick a location" state instead of a fake default.
  const selectedCounty = useState('selectedCounty', () => '')
  const selectedTownship = useState('selectedTownship', () => '')
  const selectedGeocode = useState('selectedGeocode', () => '')
  const hasTriedGeolocation = useState('hasTriedGeolocation', () => false)
  const locatingByGps = useState('locatingByGps', () => false)

  // The footer's "you are here" indicator: the user's actual GPS position, kept separate
  // from selectedCounty/selectedTownship so browsing elsewhere never changes what the
  // footer reports.
  const myLocation = useState<{ county_name: string, township_name: string } | null>('myLocation', () => null)
  const myLocationLoading = useState('myLocationLoading', () => false)

  function applyLastVisitedCity(): boolean {
    const geocode = readLastCityGeocode()
    const match = geocode ? cities.value.find(c => c.geocode === geocode) : undefined
    if (!match) return false

    selectedCounty.value = match.county_name
    selectedTownship.value = match.township_name
    selectedGeocode.value = match.geocode
    return true
  }

  // Deduplicates concurrent /api/cities calls (layout, picker, overview table, page)
  // while keeping the in-flight promise scoped to the current NuxtApp instance (SSR-safe).
  async function ensureCitiesLoaded(): Promise<City[]> {
    if (cities.value.length > 0) return cities.value
    if (!nuxtApp._citiesPromise) {
      nuxtApp._citiesPromise = $fetch<City[]>('/api/cities')
        .then((rows) => {
          cities.value = rows
          return rows
        })
        .finally(() => {
          nuxtApp._citiesPromise = undefined
        })
    }
    return nuxtApp._citiesPromise
  }

  async function resolveByGps(): Promise<boolean> {
    if (!import.meta.client) return false
    locatingByGps.value = true
    try {
      const coords = await getCurrentCoords()
      const nearest = coords ? findNearestCity(coords, cities.value) : null

      if (nearest) {
        selectedCounty.value = nearest.county_name
        selectedTownship.value = nearest.township_name
        selectedGeocode.value = nearest.geocode
        myLocation.value = { county_name: nearest.county_name, township_name: nearest.township_name }
        writeLastCityGeocode(nearest.geocode)
      }

      return nearest != null
    } finally {
      locatingByGps.value = false
    }
  }

  async function ensureLocationResolved(force = false): Promise<boolean> {
    await ensureCitiesLoaded()

    if (force) {
      hasTriedGeolocation.value = true
      return await resolveByGps()
    }

    if (selectedGeocode.value) return true

    if (!hasTriedGeolocation.value) {
      hasTriedGeolocation.value = true
      if (await resolveByGps()) return true
    }

    return applyLastVisitedCity()
  }

  function clearSelection() {
    selectedCounty.value = ''
    selectedTownship.value = ''
    selectedGeocode.value = ''
  }

  function selectCity(city: CityRef, { persist = true } = {}) {
    selectedCounty.value = city.county_name
    selectedTownship.value = city.township_name
    selectedGeocode.value = city.geocode
    if (persist) writeLastCityGeocode(city.geocode)
  }

  // Silently resolves the footer GPS label ONLY when the visitor has already granted
  // geolocation permission — never triggers an unsolicited browser permission prompt
  // on page load.
  async function resolveMyLocation() {
    if (!import.meta.client || myLocation.value || myLocationLoading.value) return
    if (!navigator.geolocation || !navigator.permissions) return

    try {
      const status = await navigator.permissions.query({ name: 'geolocation' })
      if (status.state !== 'granted') return
    } catch {
      return
    }

    myLocationLoading.value = true
    try {
      await ensureCitiesLoaded()
      const coords = await getCurrentCoords()
      const nearest = coords ? findNearestCity(coords, cities.value) : null
      if (nearest) {
        myLocation.value = { county_name: nearest.county_name, township_name: nearest.township_name }
      }
    } catch {
      // Footer location is best-effort; ignore transient errors.
    } finally {
      myLocationLoading.value = false
    }
  }

  return {
    cities,
    selectedCounty,
    selectedTownship,
    selectedGeocode,
    locatingByGps,
    myLocation,
    myLocationLoading,
    ensureCitiesLoaded,
    ensureLocationResolved,
    restoreLastVisitedCity: applyLastVisitedCity,
    clearSelection,
    resolveMyLocation,
    selectCity
  }
}

import type { HourlyRow, LocationWeatherBundle, Pollution, ThirtySixHourBlock, WeeklyRow } from '#shared/types/weather'

// Re-export shared types for any component importing them from this composable.
export type { ThirtySixHourBlock, HourlyRow, WeeklyRow, Pollution, LocationWeatherBundle }

// UV index is only published for one daytime block per day; nearby blocks can be null, so
// search among blocks that actually have a reading rather than whichever block covers "now".
function currentWeeklyBlock(rows: WeeklyRow[]): WeeklyRow | null {
  const withUv = rows.filter(r => r.uv_index != null)
  return closestByTime(withUv, 'start_time')
}

// Forecast + air quality for whichever city useCitySelection() currently has selected.
// Kept in useState so the page that triggers load() and the dashboard components that
// render it all read the same data without prop-drilling every series.
export function useLocationWeather() {
  const nuxtApp = useNuxtApp() as ReturnType<typeof useNuxtApp> & { _lwRequestId?: number }
  const { selectedGeocode } = useCitySelection()

  const thirtySixHour = useState<ThirtySixHourBlock[]>('lw:36hour', () => [])
  const hourly = useState<HourlyRow[]>('lw:hourly', () => [])
  const weekly = useState<WeeklyRow[]>('lw:weekly', () => [])
  const pollution = useState<Pollution | null>('lw:pollution', () => null)
  const loading = useState('lw:loading', () => true)
  const error = useState<string | null>('lw:error', () => null)
  const loadedGeocode = useState('lw:geocode', () => '')
  // ms timestamp of the last successful load; 0 until the first one finishes.
  const lastUpdated = useState('lw:lastUpdated', () => 0)

  function nextRequestId(): number {
    nuxtApp._lwRequestId = (nuxtApp._lwRequestId ?? 0) + 1
    return nuxtApp._lwRequestId
  }

  function applyBundle(bundle: LocationWeatherBundle) {
    thirtySixHour.value = bundle.thirtySixHour
    hourly.value = bundle.hourly
    weekly.value = bundle.weekly
    pollution.value = bundle.pollution
    loadedGeocode.value = bundle.city.geocode
    lastUpdated.value = Date.now()
    error.value = null
    loading.value = false
  }

  // `silent` is for background refreshes of the same city: the current data stays on
  // screen (no loading state) and a failed refresh keeps it instead of erroring.
  async function load({ silent = false, force = false } = {}) {
    const geocode = selectedGeocode.value
    if (!geocode) return

    if (!force && !silent && loadedGeocode.value === geocode && !loading.value && !error.value) {
      return
    }

    const id = nextRequestId()

    if (!silent) {
      loading.value = true
      error.value = null
    }

    try {
      const bundle = await $fetch<LocationWeatherBundle>('/api/weather/location', {
        query: { geocode }
      })

      // A newer selection started while this one was in flight; drop the stale result.
      if (id !== nuxtApp._lwRequestId) return

      applyBundle(bundle)
    } catch {
      if (id !== nuxtApp._lwRequestId) return
      if (!silent) {
        error.value = '無法載入天氣與空氣品質資料，請稍後再試。'
        loading.value = false
      }
    }
  }

  const filledHourly = computed(() => fillForwardHourly(hourly.value))
  const heroBlock = computed(() => currentBlock(thirtySixHour.value))
  const heroHour = computed(() => closestByTime(filledHourly.value, 'data_time'))
  const heroUv = computed(() => currentWeeklyBlock(weekly.value))
  const heroWeekly = computed(() => closestByTime(weekly.value, 'start_time'))

  const upcomingHours = computed(() => {
    const now = Date.now()
    return filledHourly.value.filter(r => new Date(r.data_time).getTime() >= now - 30 * 60 * 1000).slice(0, 24)
  })

  return {
    thirtySixHour,
    hourly,
    weekly,
    pollution,
    loading,
    error,
    loadedGeocode,
    lastUpdated,
    applyBundle,
    load,
    filledHourly,
    heroBlock,
    heroHour,
    heroUv,
    heroWeekly,
    upcomingHours
  }
}

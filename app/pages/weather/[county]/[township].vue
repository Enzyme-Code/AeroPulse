<script setup lang="ts">
import type { LocationWeatherBundle } from '#shared/types/weather'

const route = useRoute()
const config = useRuntimeConfig()

const { ensureCitiesLoaded, selectCity } = useCitySelection()
const { applyBundle, loading: weatherLoading, error: weatherError } = useLocationWeather()

// Derived straight from the route (available synchronously, even during SSR before
// ensureCitiesLoaded()/selectCity() resolve) so every one of the 368 location pages
// always renders its own unique <title>, description and canonical URL.
const routeCounty = computed(() => String(route.params.county ?? ''))
const routeTownship = computed(() => String(route.params.township ?? ''))

usePageSeo({
  title: () => `${routeCounty.value} ${routeTownship.value} 天氣預報與空氣品質 | AeroPulse`,
  description: () => `查詢${routeCounty.value}${routeTownship.value}即時天氣、36小時預報、一週天氣概況與空氣品質(AQI)資訊。`
})

useHead({
  script: [{
    type: 'application/ld+json',
    innerHTML: () => JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: '首頁', item: config.public.siteUrl },
        { '@type': 'ListItem', position: 2, name: `${routeCounty.value} ${routeTownship.value}`, item: `${config.public.siteUrl}/weather/${encodeURIComponent(routeCounty.value)}/${encodeURIComponent(routeTownship.value)}` }
      ]
    })
  }]
})

const asyncKey = computed(() => `weather-detail:${routeCounty.value}:${routeTownship.value}`)

const { data: bundle, error: fetchError, pending } = await useAsyncData<LocationWeatherBundle | null>(
  asyncKey,
  async () => {
    const allCities = await ensureCitiesLoaded()
    const match = allCities.find(
      c => c.county_name === routeCounty.value && c.township_name === routeTownship.value
    )
    if (!match) return null

    return await $fetch<LocationWeatherBundle>('/api/weather/location', {
      query: { geocode: match.geocode }
    })
  },
  { watch: [routeCounty, routeTownship] }
)

if (!fetchError.value && bundle.value === null) {
  await navigateTo('/', { replace: true })
}

watch([bundle, fetchError, pending], ([nextBundle, nextError, isPending]) => {
  if (isPending) {
    weatherLoading.value = true
    weatherError.value = null
    return
  }

  if (nextError) {
    weatherError.value = '無法載入天氣與空氣品質資料，請稍後再試。'
    weatherLoading.value = false
    return
  }

  if (nextBundle === null) {
    navigateTo('/', { replace: true })
    return
  }

  if (nextBundle) {
    // Only persist to localStorage on client; never touch localStorage during SSR.
    selectCity(nextBundle.city, { persist: import.meta.client })
    applyBundle(nextBundle)
  }
}, { immediate: true })

onMounted(() => {
  if (bundle.value) {
    selectCity(bundle.value.city, { persist: true })
  }
})
</script>

<template>
  <div class="flex flex-col gap-space-lg md:gap-10">
    <LocationDashboard />
    <LocationDetailSections />
  </div>
</template>

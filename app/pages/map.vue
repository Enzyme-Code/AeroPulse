<script setup lang="ts">
import 'leaflet/dist/leaflet.css'
import type { Map as LeafletMap, LayerGroup } from 'leaflet'
import type { City, Station, ThirtySixHourBlock } from '#shared/types/weather'

usePageSeo({
  title: '氣象地圖 | AeroPulse',
  description: '在地圖上瀏覽全台各縣市即時天氣與空氣品質(AQI)分布,快速掌握週邊地區的溫度、天氣狀況與測站空品數據。'
})

const { cities, ensureCitiesLoaded } = useCitySelection()
const { blocks, pollution, ensureLoaded: ensureOverviewLoaded } = useCountyOverview()
const { unit, formatTemp } = useTemperatureUnit()

const loading = ref(true)
const error = ref<string | null>(null)
const showWeather = ref(true)
const showAqi = ref(true)
const stations = ref<Station[]>([])

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&#39;')
}

// The 36-hour forecast is per county, not per township, so approximate each county's
// marker position with the centroid of its townships' coordinates.
const countyCentroids = computed(() => {
  const grouped = new Map<string, City[]>()
  for (const city of cities.value) {
    const list = grouped.get(city.county_name) ?? []
    list.push(city)
    grouped.set(city.county_name, list)
  }

  return Array.from(grouped.entries()).map(([county, list]) => ({
    county,
    latitude: list.reduce((sum, c) => sum + c.latitude, 0) / list.length,
    longitude: list.reduce((sum, c) => sum + c.longitude, 0) / list.length
  }))
})

const currentBlockByCounty = computed(() => {
  const grouped = new Map<string, ThirtySixHourBlock[]>()
  for (const block of blocks.value) {
    const list = grouped.get(block.county_name) ?? []
    list.push(block)
    grouped.set(block.county_name, list)
  }

  const result = new Map<string, ThirtySixHourBlock | null>()
  for (const [county, rows] of grouped) result.set(county, currentBlock(rows))
  return result
})

const pollutionBySite = computed(() => new Map(pollution.value.map(p => [p.siteid, p])))

const mapEl = ref<HTMLElement | null>(null)
let leaflet: (typeof import('leaflet'))['default'] | null = null
let map: LeafletMap | null = null
let weatherLayer: LayerGroup | null = null
let aqiLayer: LayerGroup | null = null

function renderWeatherMarkers() {
  if (!leaflet || !weatherLayer) return
  const L = leaflet
  weatherLayer.clearLayers()

  for (const centroid of countyCentroids.value) {
    const block = currentBlockByCounty.value.get(centroid.county)
    if (!block) continue

    const countyText = escapeHtml(centroid.county)
    const wxText = escapeHtml(block.wx_text ?? '--')
    const iconName = escapeHtml(weatherIcon(block.wx_text))
    const maxTemp = escapeHtml(formatTemp(block.max_temp))
    const minTemp = escapeHtml(formatTemp(block.min_temp))
    const popText = escapeHtml(String(block.pop ?? '--'))

    const icon = L.divIcon({
      className: '',
      html: `<div class="flex items-center gap-1 bg-primary text-on-primary rounded-full pl-1.5 pr-2.5 py-1 shadow-md whitespace-nowrap">
        <span class="material-symbols-outlined text-base">${iconName}</span>
        <span class="text-label-sm">${maxTemp}</span>
      </div>`,
      iconAnchor: [20, 14]
    })

    L.marker([centroid.latitude, centroid.longitude], { icon })
      .bindPopup(`
        <div class="text-body-md">
          <div class="font-bold mb-1">${countyText}</div>
          <div>${wxText}</div>
          <div>${minTemp} - ${maxTemp}</div>
          <div>降雨機率 ${popText}%</div>
        </div>
      `)
      .addTo(weatherLayer)
  }
}

function renderAqiMarkers() {
  if (!leaflet || !aqiLayer) return
  const L = leaflet
  aqiLayer.clearLayers()

  for (const station of stations.value) {
    const reading = pollutionBySite.value.get(station.siteid)
    const aqi = reading?.aqi ?? null
    const color = aqiColor(aqi)
    const siteName = escapeHtml(station.sitename)
    const statusText = escapeHtml(reading?.status ?? '無資料')

    const icon = L.divIcon({
      className: '',
      html: `<div style="background:${color}" class="w-4 h-4 rounded-full border-2 border-white shadow-md"></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8]
    })

    L.marker([station.latitude, station.longitude], { icon })
      .bindPopup(`
        <div class="text-body-md">
          <div class="font-bold mb-1">${siteName}</div>
          <div>AQI: ${aqi ?? '--'}</div>
          <div>${statusText}</div>
        </div>
      `)
      .addTo(aqiLayer)
  }
}

async function initMap() {
  loading.value = true
  error.value = null

  try {
    const [, , stationsRes] = await Promise.all([
      ensureCitiesLoaded(),
      ensureOverviewLoaded(),
      $fetch<Station[]>('/api/air/stations')
    ])

    stations.value = stationsRes

    if (!mapEl.value) return

    if (!leaflet) {
      leaflet = (await import('leaflet')).default
    }

    if (!map) {
      map = leaflet.map(mapEl.value).setView([23.7, 121.0], 8)
      leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        maxZoom: 18
      }).addTo(map)

      weatherLayer = leaflet.layerGroup()
      aqiLayer = leaflet.layerGroup()
    }

    renderWeatherMarkers()
    renderAqiMarkers()

    if (showWeather.value && weatherLayer && !map.hasLayer(weatherLayer)) weatherLayer.addTo(map)
    if (showAqi.value && aqiLayer && !map.hasLayer(aqiLayer)) aqiLayer.addTo(map)
  } catch {
    error.value = '無法載入地圖資料，請稍後再試。'
  } finally {
    loading.value = false
  }
}

onMounted(initMap)

onUnmounted(() => {
  map?.remove()
  map = null
  weatherLayer = null
  aqiLayer = null
})

watch(showWeather, (value) => {
  if (!map || !weatherLayer) return
  if (value) weatherLayer.addTo(map)
  else map.removeLayer(weatherLayer)
})

watch(showAqi, (value) => {
  if (!map || !aqiLayer) return
  if (value) aqiLayer.addTo(map)
  else map.removeLayer(aqiLayer)
})

// Re-render weather badges & popups when the user switches °C / °F in the header.
watch(unit, () => {
  renderWeatherMarkers()
})
</script>

<template>
  <div class="space-y-4">
    <div class="glass-card rounded-xl p-4 flex flex-col md:flex-row md:items-center gap-3">
      <h2 class="text-headline-md text-on-surface md:mr-auto">氣象地圖</h2>
      <div class="flex gap-2">
        <button
          type="button"
          class="flex-1 md:flex-none px-4 py-2 rounded-full text-body-md transition-colors flex items-center justify-center gap-2"
          :class="showWeather ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'"
          :aria-pressed="showWeather"
          @click="showWeather = !showWeather"
        >
          <span class="material-symbols-outlined text-lg">partly_cloudy_day</span>
          天氣
        </button>
        <button
          type="button"
          class="flex-1 md:flex-none px-4 py-2 rounded-full text-body-md transition-colors flex items-center justify-center gap-2"
          :class="showAqi ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'"
          :aria-pressed="showAqi"
          @click="showAqi = !showAqi"
        >
          <span class="material-symbols-outlined text-lg">aq</span>
          空氣品質
        </button>
      </div>
    </div>

    <ErrorState v-if="error" :message="error" @retry="initMap" />

    <div v-show="!error" class="glass-card rounded-xl overflow-hidden relative">
      <div ref="mapEl" class="w-full h-[50vh] md:h-[70vh]" />
      <LoadingState v-if="loading" overlay message="正在載入地圖資料..." />
    </div>

    <div v-if="showAqi && !error" class="glass-card rounded-xl p-4 grid grid-cols-2 md:flex md:flex-wrap gap-x-3 gap-y-2 md:items-center md:gap-4 text-label-sm text-on-surface-variant">
      <span v-for="level in AQI_LEVELS" :key="level.name" class="flex items-center gap-1.5">
        <span class="w-3 h-3 rounded-full shrink-0" :style="{ background: level.color }" />
        {{ level.name }} {{ level.rangeLabel }}
      </span>
    </div>
  </div>
</template>

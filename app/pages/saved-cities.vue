<script setup lang="ts">
import type { City, SavedCitySummary } from '#shared/types/weather'

usePageSeo({
  title: '已儲存城市 | AeroPulse',
  description: '快速比較您已儲存城市的即時天氣與空氣品質狀況。',
  // Content here comes from each visitor's own localStorage, so an anonymous crawl
  // always sees an empty list — indexing it would only surface a blank page.
  noindex: true
})

const { savedCities, load, addCity, removeCity } = useSavedCities()
const { cities, ensureCitiesLoaded } = useCitySelection()
const router = useRouter()
const { formatTemp } = useTemperatureUnit()

const summaryByGeocode = ref<Record<string, SavedCitySummary>>({})
const loading = ref(true)
const error = ref<string | null>(null)

const cardData = computed<SavedCitySummary[]>(() =>
  savedCities.value.map(city => summaryByGeocode.value[city.geocode] ?? {
    geocode: city.geocode,
    county_name: city.county_name,
    township_name: city.township_name,
    hour: null,
    pollution: null
  })
)

async function fetchSummaries(geocodes: string[]) {
  if (!geocodes.length) return
  const rows = await $fetch<SavedCitySummary[]>('/api/weather/saved-summary', {
    query: { geocodes: geocodes.join(',') }
  })
  const next = { ...summaryByGeocode.value }
  for (const row of rows) {
    next[row.geocode] = row
  }
  summaryByGeocode.value = next
}

async function loadAll() {
  loading.value = true
  error.value = null
  try {
    await ensureCitiesLoaded()
    await fetchSummaries(savedCities.value.map(c => c.geocode))
  } catch {
    error.value = '無法載入已儲存城市的天氣資料，請稍後再試。'
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  load()
  await loadAll()
})

function goToCity(city: SavedCitySummary) {
  router.push(`/weather/${encodeURIComponent(city.county_name)}/${encodeURIComponent(city.township_name)}`)
}

const addQuery = ref('')
const addResults = computed(() => {
  const query = addQuery.value.trim()
  if (!query) return []

  return cities.value
    .filter(c => c.county_name.includes(query) || c.township_name.includes(query))
    .slice(0, 8)
})

async function handleAddCity(city: City) {
  const added = addCity({ geocode: city.geocode, county_name: city.county_name, township_name: city.township_name })
  addQuery.value = ''
  if (!added || summaryByGeocode.value[city.geocode]) return

  // Fetch only the newly added city instead of refetching every saved card.
  try {
    await fetchSummaries([city.geocode])
  } catch {
    // Card remains visible with placeholder values; user can retry or click into it.
  }
}

function handleRemoveCity(geocode: string) {
  removeCity(geocode)
  const { [geocode]: _, ...rest } = summaryByGeocode.value
  summaryByGeocode.value = rest
}
</script>

<template>
  <div>
    <div class="mb-8 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
      <div>
        <h2 class="text-headline-lg-mobile md:text-headline-lg text-on-surface mb-2">城市總覽</h2>
        <p class="text-body-md text-on-surface-variant">掌握您關注城市的即時大氣狀況。</p>
      </div>

      <div class="relative w-full md:w-72">
        <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50">add_location_alt</span>
        <input
          v-model="addQuery"
          type="text"
          placeholder="新增城市..."
          aria-label="搜尋並新增城市"
          class="w-full pl-10 pr-4 py-2 rounded-full glass-card border-none focus:ring-2 focus:ring-primary-fixed-dim bg-white/40 text-on-surface text-body-md placeholder-on-surface-variant/50"
        >
        <ul
          v-if="addResults.length"
          class="absolute top-full mt-2 w-full glass-card rounded-lg overflow-hidden z-30 max-h-72 overflow-y-auto"
        >
          <li
            v-for="city in addResults"
            :key="city.geocode"
            class="px-4 py-2 hover:bg-primary/10 cursor-pointer text-body-md text-on-surface"
            @click="handleAddCity(city)"
          >
            {{ city.county_name }} {{ city.township_name }}
          </li>
        </ul>
      </div>
    </div>

    <LoadingState v-if="loading" message="正在載入已儲存城市..." />
    <ErrorState v-else-if="error" :message="error" @retry="loadAll" />

    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
      <div
        v-for="card in cardData"
        :key="card.geocode"
        class="glass-card rounded-xl p-6 flex flex-col cursor-pointer group relative"
        @click="goToCity(card)"
      >
        <button
          type="button"
          :aria-label="`移除 ${card.county_name} ${card.township_name}`"
          class="absolute top-3 right-3 text-on-surface-variant/60 hover:text-error transition-opacity opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
          @click.stop="handleRemoveCity(card.geocode)"
        >
          <span class="material-symbols-outlined text-lg">close</span>
        </button>

        <div class="flex justify-between items-start mb-4 pr-6">
          <div>
            <h3 class="text-headline-md text-on-surface group-hover:text-primary transition-colors">
              {{ card.county_name }} {{ card.township_name }}
            </h3>
            <p class="text-body-md text-on-surface-variant">台灣</p>
          </div>
          <span class="bg-surface-container text-on-surface-variant text-label-sm px-2 py-1 rounded-full flex items-center gap-1 shrink-0">
            <span class="w-2 h-2 rounded-full" :style="{ backgroundColor: aqiColor(card.pollution?.aqi) }" />
            AQI: {{ card.pollution?.aqi ?? '--' }}
          </span>
        </div>

        <div class="flex items-center justify-between mt-auto">
          <div class="flex items-center gap-4">
            <span class="material-symbols-outlined text-5xl text-primary" style="font-variation-settings: 'wght' 200">
              {{ weatherIcon(card.hour?.wx_text ?? null, card.hour ? card.hour.data_time : Date.now()) }}
            </span>
            <div>
              <div class="text-4xl font-bold tracking-tight text-on-surface leading-none">{{ formatTemp(card.hour?.temp) }}</div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-label-sm text-on-surface-variant bg-surface-container px-3 py-1 rounded-full inline-block mb-1">
              濕度: {{ card.hour?.humidity ?? '--' }}%
            </div>
            <div class="text-label-sm text-on-surface-variant bg-surface-container px-3 py-1 rounded-full inline-block">
              風速: {{ card.hour?.wind_speed ?? '--' }} 級
            </div>
          </div>
        </div>
      </div>

      <div v-if="cardData.length === 0" class="col-span-full text-center text-on-surface-variant py-12">
        還沒有已儲存的城市，用上方欄位新增一個吧。
      </div>
    </div>
  </div>
</template>

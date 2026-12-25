import type { Pollution, ThirtySixHourBlock } from '#shared/types/weather'

export type Region = '北部' | '中部' | '南部' | '東部' | '離島'

export const REGIONS: Region[] = ['北部', '中部', '南部', '東部', '離島']

// 國發會 region grouping; 宜蘭 counts as 北部 there, and the three offshore counties get
// their own bucket since they'd otherwise dominate neither north nor south meaningfully.
const COUNTY_REGION: Record<string, Region> = {
  臺北市: '北部', 新北市: '北部', 基隆市: '北部', 桃園市: '北部', 新竹市: '北部', 新竹縣: '北部', 宜蘭縣: '北部',
  苗栗縣: '中部', 臺中市: '中部', 彰化縣: '中部', 南投縣: '中部', 雲林縣: '中部',
  嘉義市: '南部', 嘉義縣: '南部', 臺南市: '南部', 高雄市: '南部', 屏東縣: '南部',
  花蓮縣: '東部', 臺東縣: '東部',
  澎湖縣: '離島', 金門縣: '離島', 連江縣: '離島'
}

// Deterministic representative township (county seat / core district) used when clicking
// a county in the overview table, instead of jumping to a random township every time.
export const COUNTY_DEFAULT_TOWNSHIP: Record<string, string> = {
  臺北市: '信義區',
  新北市: '板橋區',
  基隆市: '仁愛區',
  桃園市: '桃園區',
  新竹市: '東區',
  新竹縣: '竹北市',
  宜蘭縣: '宜蘭市',
  苗栗縣: '苗栗市',
  臺中市: '西屯區',
  彰化縣: '彰化市',
  南投縣: '南投市',
  雲林縣: '斗六市',
  嘉義市: '東區',
  嘉義縣: '太保市',
  臺南市: '安平區',
  高雄市: '苓雅區',
  屏東縣: '屏東市',
  花蓮縣: '花蓮市',
  臺東縣: '臺東市',
  澎湖縣: '馬公市',
  金門縣: '金城鎮',
  連江縣: '南竿鄉'
}

export function countyRegion(county: string): Region | null {
  return COUNTY_REGION[county] ?? null
}

// Every county's current 36-hour block plus its averaged station AQI. Loaded once and
// cached in useState, since the home dashboard, /overview, and /map all share it.
export function useCountyOverview() {
  const nuxtApp = useNuxtApp() as ReturnType<typeof useNuxtApp> & {
    _overviewPromise?: Promise<void>
    _overviewRefreshing?: boolean
  }

  const blocks = useState<ThirtySixHourBlock[]>('overview:blocks', () => [])
  const pollution = useState<Pollution[]>('overview:pollution', () => [])
  const loading = useState('overview:loading', () => true)
  const error = useState<string | null>('overview:error', () => null)
  const loaded = useState('overview:loaded', () => false)
  const lastUpdated = useState('overview:lastUpdated', () => 0)

  function applyOverview(blockRows: ThirtySixHourBlock[], pollutionRows: Pollution[]) {
    blocks.value = blockRows
    pollution.value = pollutionRows
    loaded.value = true
    loading.value = false
    error.value = null
    lastUpdated.value = Date.now()
  }

  async function fetchAndApply() {
    const [blockRows, pollutionRows] = await Promise.all([
      $fetch<ThirtySixHourBlock[]>('/api/weather/36hour'),
      $fetch<Pollution[]>('/api/air/pollution')
    ])

    applyOverview(blockRows, pollutionRows)
  }

  async function ensureLoaded() {
    if (loaded.value) return
    if (nuxtApp._overviewPromise) return nuxtApp._overviewPromise

    loading.value = true
    error.value = null
    nuxtApp._overviewPromise = fetchAndApply()
      .catch(() => {
        loaded.value = false
        error.value = '無法載入全台天氣與空氣品質資料，請稍後再試。'
      })
      .finally(() => {
        loading.value = false
        nuxtApp._overviewPromise = undefined
      })

    return nuxtApp._overviewPromise
  }

  // Background refresh: keeps current rows on screen; when called as manual retry from
  // an error state, also clears the error and updates loading cleanly.
  async function refresh({ interactive = false } = {}) {
    if (nuxtApp._overviewRefreshing) return
    nuxtApp._overviewRefreshing = true
    if (interactive) {
      loading.value = true
      error.value = null
    }
    try {
      await fetchAndApply()
    } catch {
      if (interactive) {
        error.value = '無法載入全台天氣與空氣品質資料，請稍後再試。'
      }
    } finally {
      if (interactive) loading.value = false
      nuxtApp._overviewRefreshing = false
    }
  }

  const aqiByCounty = computed(() => {
    const grouped = new Map<string, number[]>()
    for (const row of pollution.value) {
      if (row.aqi == null) continue
      const list = grouped.get(row.country) ?? []
      list.push(row.aqi)
      grouped.set(row.country, list)
    }

    const averages = new Map<string, number>()
    for (const [county, values] of grouped) {
      averages.set(county, Math.round(values.reduce((sum, v) => sum + v, 0) / values.length))
    }
    return averages
  })

  const rows = computed(() => {
    const grouped = new Map<string, ThirtySixHourBlock[]>()
    for (const row of blocks.value) {
      const list = grouped.get(row.county_name) ?? []
      list.push(row)
      grouped.set(row.county_name, list)
    }
    return Array.from(grouped.entries()).map(([county, countyRows]) => ({
      county,
      region: countyRegion(county),
      block: currentBlock(countyRows),
      aqi: aqiByCounty.value.get(county) ?? null
    }))
  })

  return { blocks, pollution, rows, loading, error, lastUpdated, applyOverview, ensureLoaded, refresh }
}

<script setup lang="ts">
import type { Pollution, ThirtySixHourBlock } from '#shared/types/weather'

usePageSeo({
  title: '全台即時概況 | AeroPulse',
  description: '一次比較全台 22 個縣市的即時天氣、今日氣溫、降雨機率與空氣品質(AQI),可依北部、中部、南部、東部與離島篩選。'
})

const { applyOverview, loading, error } = useCountyOverview()

const { data, error: fetchError } = await useAsyncData('county-overview', async () => {
  const [blocks, pollution] = await Promise.all([
    $fetch<ThirtySixHourBlock[]>('/api/weather/36hour'),
    $fetch<Pollution[]>('/api/air/pollution')
  ])
  return { blocks, pollution }
})

if (data.value) {
  applyOverview(data.value.blocks, data.value.pollution)
} else if (fetchError.value) {
  error.value = '無法載入全台天氣與空氣品質資料，請稍後再試。'
  loading.value = false
}
</script>

<template>
  <div class="flex flex-col gap-space-lg md:gap-10">
    <div>
      <h2 class="text-headline-lg-mobile md:text-headline-lg text-on-surface">全台即時概況</h2>
      <p class="text-body-md text-on-surface-variant mt-1">點選縣市即可查看鄉鎮的詳細預報與空氣品質。</p>
    </div>
    <CountyOverviewTable />
  </div>
</template>

<script setup lang="ts">
// Weekly detail + air-quality detail for the location useLocationWeather() last loaded.
// Rendered under the dashboard on both the home page and /weather/[county]/[township],
// so the full breakdown is a scroll away instead of a separate page.
const { weekly, pollution, loading, error, heroWeekly } = useLocationWeather()
const { toDisplay, unitLabel } = useTemperatureUnit()

// The chart plots raw numbers, so hand it temperatures already in the selected unit.
const weeklyChartRows = computed(() => weekly.value.map(r => ({
  start_time: r.start_time,
  max_temp: r.max_temp == null ? null : toDisplay(r.max_temp),
  avg_temp: r.avg_temp == null ? null : toDisplay(r.avg_temp),
  min_temp: r.min_temp == null ? null : toDisplay(r.min_temp)
})))

const pm10Gauge = computed(() => pollutantGauge('pm10', pollution.value?.pm10))
const pm25Gauge = computed(() => pollutantGauge('pm25', pollution.value?.pm2_5))
const o3Gauge = computed(() => pollutantGauge('o3_8h', pollution.value?.o3_8hr))
const coGauge = computed(() => pollutantGauge('co_8h', pollution.value?.co_8hr))
const so2Gauge = computed(() => pollutantGauge('so2_1h', pollution.value?.so2))
const no2Gauge = computed(() => pollutantGauge('no2_1h', pollution.value?.no2))

const weeklyDescOpen = ref(false)
const pollutantDescOpen = ref(false)

function formatMetric(value: number | string | null | undefined): string {
  return value != null && value !== '' ? String(value) : '--'
}
</script>

<template>
  <div v-if="!loading && !error" class="flex flex-col gap-space-lg md:gap-10">
    <section class="flex flex-col gap-space-md">
      <div class="flex items-center gap-space-xs">
        <h3 class="text-headline-sm text-on-surface font-bold">一週詳細預報</h3>
        <span v-if="heroWeekly?.weather_description" class="relative group inline-flex">
          <button
            type="button"
            class="inline-flex items-center justify-center text-outline hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
            aria-label="一週天氣預報綜合描述"
            :aria-expanded="weeklyDescOpen"
            @click="weeklyDescOpen = !weeklyDescOpen"
            @blur="weeklyDescOpen = false"
          >
            <span class="material-symbols-outlined text-[18px]">info</span>
          </button>
          <span
            role="tooltip"
            class="absolute left-0 bottom-full mb-2 w-64 max-w-[calc(100vw-2rem)] p-3 rounded-lg bg-inverse-surface text-inverse-on-surface text-body-sm shadow-lg z-10"
            :class="weeklyDescOpen ? 'block' : 'hidden group-hover:block group-focus-within:block'"
          >
            {{ heroWeekly.weather_description }}
          </span>
        </span>
      </div>
      <ClientOnly>
        <div v-if="weekly.length" class="bg-surface-container-lowest rounded-2xl p-space-lg md:p-space-xl shadow-sm">
          <LazyWeeklyForecastChart :rows="weeklyChartRows" :unit="unitLabel" />
        </div>
        <template #fallback>
          <div class="w-full h-96 animate-pulse bg-surface-container-lowest/60 rounded-2xl" />
        </template>
      </ClientOnly>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-space-sm sm:gap-space-md md:gap-space-lg">
        <MetricCard
          icon="thermostat"
          label="平均溫度"
          :value="toDisplay(heroWeekly?.avg_temp)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="arrow_upward"
          label="最高溫度"
          :value="toDisplay(heroWeekly?.max_temp)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="arrow_downward"
          label="最低溫度"
          :value="toDisplay(heroWeekly?.min_temp)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="water_drop"
          label="平均相對濕度"
          :value="heroWeekly?.avg_humidity ?? '--'"
          unit="%"
        />
        <MetricCard
          icon="grain"
          label="平均露點溫度"
          :value="toDisplay(heroWeekly?.avg_dew_point)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="rainy"
          label="12小時降雨機率"
          :value="heroWeekly?.pop ?? '--'"
          unit="%"
        />
        <MetricCard
          icon="thermostat"
          label="最高體感溫度"
          :value="toDisplay(heroWeekly?.max_apparent_temp)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="thermostat"
          label="最低體感溫度"
          :value="toDisplay(heroWeekly?.min_apparent_temp)"
          :unit="unitLabel"
        />
        <MetricCard
          icon="mood"
          label="最大舒適度指數"
          :value="heroWeekly?.max_comfort_index ?? '--'"
        />
        <MetricCard
          icon="mood"
          label="最小舒適度指數"
          :value="heroWeekly?.min_comfort_index ?? '--'"
        />
        <MetricCard
          icon="air"
          label="風速"
          :value="heroWeekly?.wind_speed ?? '--'"
          unit=" 級"
          :caption="heroWeekly?.wind_direction ?? undefined"
        />
      </div>
    </section>

    <section class="flex flex-col gap-space-md">
      <div class="flex items-center gap-space-xs">
        <h3 class="text-headline-sm text-on-surface font-bold">空氣品質詳情</h3>
        <span v-if="pollution?.pollutant" class="relative group inline-flex">
          <button
            type="button"
            class="inline-flex items-center justify-center text-outline hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
            aria-label="主要污染物說明"
            :aria-expanded="pollutantDescOpen"
            @click="pollutantDescOpen = !pollutantDescOpen"
            @blur="pollutantDescOpen = false"
          >
            <span class="material-symbols-outlined text-[18px]">info</span>
          </button>
          <span
            role="tooltip"
            class="absolute left-0 bottom-full mb-2 w-64 max-w-[calc(100vw-2rem)] p-3 rounded-lg bg-inverse-surface text-inverse-on-surface text-body-sm shadow-lg z-10"
            :class="pollutantDescOpen ? 'block' : 'hidden group-hover:block group-focus-within:block'"
          >
            主要污染物：{{ pollution.pollutant }}
          </span>
        </span>
      </div>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-space-sm sm:gap-space-md md:gap-space-lg">
        <MetricCard
          icon="blur_on"
          label="PM10"
          :value="formatMetric(pollution?.pm10)"
          unit="μg/m³"
          :caption="pm10Gauge?.caption"
          :progress="pm10Gauge?.progress"
          :progress-class="pm10Gauge?.progressClass"
          hide-progress-on-mobile
          info="懸浮微粒。24小時平均濃度,數值依環境部AQI分級換算,顏色越偏紅紫代表濃度越高、對呼吸道影響越大。"
        />
        <MetricCard
          icon="grain"
          label="PM2.5"
          :value="formatMetric(pollution?.pm2_5)"
          unit="μg/m³"
          :caption="pm25Gauge?.caption"
          :progress="pm25Gauge?.progress"
          :progress-class="pm25Gauge?.progressClass"
          hide-progress-on-mobile
          info="細懸浮微粒,粒徑更小可深入肺部與血管。24小時平均濃度,數值依環境部AQI分級換算。"
        />
        <MetricCard
          icon="blur_on"
          label="PM10 平均"
          :value="formatMetric(pollution?.pm10_avg)"
          unit="μg/m³"
          info="測站另一組移動平均濃度,用於比對趨勢,非AQI計算採用的24小時值。"
        />
        <MetricCard
          icon="grain"
          label="PM2.5 平均"
          :value="formatMetric(pollution?.pm2_5_avg)"
          unit="μg/m³"
          info="測站另一組移動平均濃度,用於比對趨勢,非AQI計算採用的24小時值。"
        />
        <MetricCard
          icon="wb_sunny"
          label="臭氧 O3"
          mobile-label="臭氧"
          :value="formatMetric(pollution?.o3)"
          unit="ppb"
          info="臭氧當前濃度(非用於AQI計算的8小時平均值)。高濃度易在夏季晴朗午後出現,刺激眼睛與呼吸道。"
        />
        <MetricCard
          icon="wb_sunny"
          label="臭氧 8小時平均"
          mobile-label="臭氧平均"
          :value="formatMetric(pollution?.o3_8hr)"
          unit="ppb"
          :caption="o3Gauge?.caption"
          :progress="o3Gauge?.progress"
          :progress-class="o3Gauge?.progressClass"
          hide-progress-on-mobile
          info="AQI計算採用的8小時平均濃度,數值依環境部AQI分級換算。"
        />
        <MetricCard
          icon="local_fire_department"
          label="一氧化碳 CO"
          mobile-label="一氧化碳"
          :value="formatMetric(pollution?.co)"
          unit="ppm"
          info="一氧化碳當前濃度(非用於AQI計算的8小時平均值),主要來自燃燒與交通排放。"
        />
        <MetricCard
          icon="local_fire_department"
          label="一氧化碳 8小時平均"
          mobile-label="一氧化碳平均"
          :value="formatMetric(pollution?.co_8hr)"
          unit="ppm"
          :caption="coGauge?.caption"
          :progress="coGauge?.progress"
          :progress-class="coGauge?.progressClass"
          hide-progress-on-mobile
          info="AQI計算採用的8小時平均濃度,數值依環境部AQI分級換算。"
        />
        <MetricCard
          icon="science"
          label="二氧化硫 SO2"
          mobile-label="二氧化硫"
          :value="formatMetric(pollution?.so2)"
          unit="ppb"
          :caption="so2Gauge?.caption"
          :progress="so2Gauge?.progress"
          :progress-class="so2Gauge?.progressClass"
          hide-progress-on-mobile
          info="AQI計算採用的1小時濃度,數值依環境部AQI分級換算。主要來自工業與燃煤排放。"
        />
        <MetricCard
          icon="science"
          label="SO2 平均"
          mobile-label="二氧化硫平均"
          :value="formatMetric(pollution?.so2_avg)"
          unit="ppb"
          info="測站另一組移動平均濃度,用於比對趨勢,非AQI計算採用的1小時值。"
        />
        <MetricCard
          icon="science"
          label="二氧化氮 NO2"
          mobile-label="二氧化氮"
          :value="formatMetric(pollution?.no2)"
          unit="ppb"
          :caption="no2Gauge?.caption"
          :progress="no2Gauge?.progress"
          :progress-class="no2Gauge?.progressClass"
          hide-progress-on-mobile
          info="AQI計算採用的1小時濃度,數值依環境部AQI分級換算。主要來自機動車輛排放。"
        />
        <MetricCard
          icon="science"
          label="一氧化氮 NO"
          mobile-label="一氧化氮"
          :value="formatMetric(pollution?.no)"
          unit="ppb"
          info="氮氧化物的一種,非AQI計算項目,常作為交通污染來源的參考指標。"
        />
        <MetricCard
          icon="science"
          label="氮氧化物 NOx"
          mobile-label="氮氧化物"
          :value="formatMetric(pollution?.nox)"
          unit="ppb"
          info="NO 與 NO2 的總和,非AQI計算項目,常作為交通污染來源的參考指標。"
        />
        <MetricCard
          icon="air"
          label="測站風速"
          :value="formatMetric(pollution?.wind_speed)"
          unit="m/s"
          info="測站當地風速,風速越大越有助於污染物擴散、降低濃度。"
        />
        <MetricCard
          icon="explore"
          label="測站風向"
          :value="formatMetric(pollution?.wind_direc)"
          unit="°"
          info="測站當地風向(氣象角度,0°/360°為北風、90°為東風)。"
        />
      </div>
    </section>
  </div>
</template>

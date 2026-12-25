// https://nuxt.com/docs/api/configuration/nuxt-config
const MATERIAL_SYMBOLS_ICONS = [
  'add_location_alt',
  'air',
  'aq',
  'arrow_downward',
  'arrow_forward',
  'arrow_upward',
  'blur_on',
  'bookmarks',
  'calendar_month',
  'campaign',
  'checkroom',
  'chevron_left',
  'chevron_right',
  'clear_night',
  'close',
  'cloud',
  'cloud_done',
  'dashboard',
  'dew_point',
  'directions_run',
  'eco',
  'error',
  'expand_more',
  'explore',
  'favorite',
  'foggy',
  'grain',
  'humidity_percentage',
  'info',
  'local_car_wash',
  'local_fire_department',
  'location_city',
  'location_on',
  'map',
  'mood',
  'my_location',
  'partly_cloudy_day',
  'partly_cloudy_night',
  'pin_drop',
  'progress_activity',
  'public',
  'rainy',
  'recommend',
  'refresh',
  'schedule',
  'science',
  'sentiment_satisfied',
  'settings',
  'sunny',
  'thermostat',
  'thunderstorm',
  'travel_explore',
  'umbrella',
  'water_drop',
  'wb_sunny'
].join(',')

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  postcss: {
    plugins: {
      tailwindcss: {},
      autoprefixer: {}
    }
  },
  app: {
    head: {
      title: 'AeroPulse | 首頁',
      htmlAttrs: {
        lang: 'zh-Hant-TW'
      },
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        {
          rel: 'stylesheet',
          href: `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&icon_names=${MATERIAL_SYMBOLS_ICONS}&display=swap`
        },
        {
          rel: 'stylesheet',
          href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Noto+Sans+TC:wght@400;500;600;700&display=swap'
        }
      ],
      meta: [
        { name: 'google-site-verification', content: '-cLQlfbXB0QOYZ_QkkF1vuaxPirKIE7qfyBbUhaBVcg' }
      ]
    }
  },
  runtimeConfig: {
    postgres: {
      url: '',
      ssl: 'false',
      poolMax: '10'
    },
    public: {
      siteUrl: 'https://aeropulse.enzycode.com'
    }
  }
})

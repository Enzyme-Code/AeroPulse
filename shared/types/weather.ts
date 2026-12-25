export interface City {
  id: number
  geocode: string
  county_name: string
  township_name: string
  longitude: number
  latitude: number
}

export type CityRef = Pick<City, 'geocode' | 'county_name' | 'township_name'>

export interface ThirtySixHourBlock {
  county_name: string
  start_time: string
  end_time: string
  wx_text: string | null
  pop: number | null
  min_temp: number | null
  max_temp: number | null
  ci_text: string | null
  weather_description: string | null
  ticker_code?: string | null
  source_zh_name?: string | null
  source_en_name?: string | null
}

export interface HourlyRow {
  geocode: string
  county_name?: string
  township_name?: string
  data_time: string
  wx_text: string | null
  pop: string | null
  temp: string | null
  dew_point: string | null
  humidity: string | null
  apparent_temp: string | null
  comfort_index: string | null
  wind_direction: string | null
  wind_speed: string | null
  weather_description: string | null
}

export interface WeeklyRow {
  geocode: string
  county_name?: string
  township_name?: string
  start_time: string
  end_time: string
  wx_text: string | null
  pop: string | null
  avg_temp: string | null
  min_temp: string | null
  max_temp: string | null
  avg_dew_point: string | null
  avg_humidity: string | null
  wind_direction: string | null
  wind_speed: string | null
  max_apparent_temp: string | null
  min_apparent_temp: string | null
  max_comfort_index: string | null
  min_comfort_index: string | null
  uv_index: string | null
  weather_description: string | null
}

export interface Station {
  siteid: number
  sitename: string
  country: string
  longitude: number
  latitude: number
}

export interface Pollution {
  siteid: number
  sitename: string
  country: string
  publishtime?: string | null
  aqi: number | null
  status: string | null
  pollutant: string | null
  so2: number | string | null
  co: number | string | null
  o3: number | string | null
  o3_8hr: number | string | null
  pm10: number | null
  pm2_5: number | string | null
  no2: number | string | null
  nox: number | string | null
  no: number | string | null
  co_8hr: number | string | null
  wind_speed: number | string | null
  wind_direc: number | string | null
  pm2_5_avg: number | string | null
  pm10_avg: number | string | null
  so2_avg: number | string | null
}

export interface LocationWeatherBundle {
  city: City
  thirtySixHour: ThirtySixHourBlock[]
  hourly: HourlyRow[]
  weekly: WeeklyRow[]
  pollution: Pollution | null
}

export interface SavedCitySummary {
  geocode: string
  county_name: string
  township_name: string
  hour: HourlyRow | null
  pollution: Pollution | null
}

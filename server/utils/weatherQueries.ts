import type { City, HourlyRow, Pollution, Station, ThirtySixHourBlock, WeeklyRow } from '#shared/types/weather'

export async function queryCities(county?: string): Promise<City[]> {
  const db = useDb()
  const result = county
    ? await db.query<City>(
        `SELECT id, geocode, county_name, township_name, longitude, latitude
         FROM info.weather_location_info
         WHERE county_name = $1
         ORDER BY township_name`,
        [county]
      )
    : await db.query<City>(
        `SELECT id, geocode, county_name, township_name, longitude, latitude
         FROM info.weather_location_info
         ORDER BY county_name, township_name`
      )
  return result.rows
}

export async function queryCityByGeocode(geocode: string): Promise<City | null> {
  const db = useDb()
  const result = await db.query<City>(
    `SELECT id, geocode, county_name, township_name, longitude, latitude
     FROM info.weather_location_info
     WHERE geocode = $1`,
    [geocode]
  )
  return result.rows[0] ?? null
}

export async function query36HourForecast(county?: string): Promise<ThirtySixHourBlock[]> {
  const db = useDb()
  const result = county
    ? await db.query<ThirtySixHourBlock>(
        `SELECT
           f.county_name,
           f.start_time,
           f.end_time,
           f.wx_text,
           f.pop,
           f.min_temp,
           f.max_temp,
           f.ci_text,
           f.weather_description,
           t.ticker_code,
           t.zh_name AS source_zh_name,
           t.en_name AS source_en_name
         FROM weather.forecast_36hour f
         JOIN ticker.ticker_info t ON t.id = f.ticker_id
         WHERE f.county_name = $1
         ORDER BY f.start_time`,
        [county]
      )
    : await db.query<ThirtySixHourBlock>(
        `SELECT
           f.county_name,
           f.start_time,
           f.end_time,
           f.wx_text,
           f.pop,
           f.min_temp,
           f.max_temp,
           f.ci_text,
           f.weather_description,
           t.ticker_code,
           t.zh_name AS source_zh_name,
           t.en_name AS source_en_name
         FROM weather.forecast_36hour f
         JOIN ticker.ticker_info t ON t.id = f.ticker_id
         ORDER BY f.county_name, f.start_time`
      )
  return result.rows
}

export async function queryThreeDayForecast(geocode: string): Promise<HourlyRow[]> {
  const db = useDb()
  const result = await db.query<HourlyRow>(
    `SELECT
       l.geocode,
       l.county_name,
       l.township_name,
       f.data_time,
       MAX(f.element_value) FILTER (WHERE f.element_name = '天氣現象') AS wx_text,
       MAX(f.element_value) FILTER (WHERE f.element_name = '3小時降雨機率') AS pop,
       MAX(f.element_value) FILTER (WHERE f.element_name = '溫度') AS temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '露點溫度') AS dew_point,
       MAX(f.element_value) FILTER (WHERE f.element_name = '相對濕度') AS humidity,
       MAX(f.element_value) FILTER (WHERE f.element_name = '體感溫度') AS apparent_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '舒適度指數') AS comfort_index,
       MAX(f.element_value) FILTER (WHERE f.element_name = '風向') AS wind_direction,
       MAX(f.element_value) FILTER (WHERE f.element_name = '風速') AS wind_speed,
       MAX(f.element_value) FILTER (WHERE f.element_name = '天氣預報綜合描述') AS weather_description
     FROM weather.forecast_three_days f
     JOIN info.weather_location_info l ON l.id = f.location_info_id
     WHERE l.geocode = $1
     GROUP BY l.geocode, l.county_name, l.township_name, f.data_time
     ORDER BY f.data_time`,
    [geocode]
  )
  return result.rows
}

export async function queryOneWeekForecast(geocode: string): Promise<WeeklyRow[]> {
  const db = useDb()
  const result = await db.query<WeeklyRow>(
    `SELECT
       l.geocode,
       l.county_name,
       l.township_name,
       f.start_time,
       f.end_time,
       MAX(f.element_value) FILTER (WHERE f.element_name = '天氣現象') AS wx_text,
       MAX(f.element_value) FILTER (WHERE f.element_name = '12小時降雨機率') AS pop,
       MAX(f.element_value) FILTER (WHERE f.element_name = '平均溫度') AS avg_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最低溫度') AS min_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最高溫度') AS max_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '平均露點溫度') AS avg_dew_point,
       MAX(f.element_value) FILTER (WHERE f.element_name = '平均相對濕度') AS avg_humidity,
       MAX(f.element_value) FILTER (WHERE f.element_name = '風向') AS wind_direction,
       MAX(f.element_value) FILTER (WHERE f.element_name = '風速') AS wind_speed,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最高體感溫度') AS max_apparent_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最低體感溫度') AS min_apparent_temp,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最大舒適度指數') AS max_comfort_index,
       MAX(f.element_value) FILTER (WHERE f.element_name = '最小舒適度指數') AS min_comfort_index,
       MAX(f.element_value) FILTER (WHERE f.element_name = '紫外線指數') AS uv_index,
       MAX(f.element_value) FILTER (WHERE f.element_name = '天氣預報綜合描述') AS weather_description
     FROM weather.forecast_one_week f
     JOIN info.weather_location_info l ON l.id = f.location_info_id
     WHERE l.geocode = $1
     GROUP BY l.geocode, l.county_name, l.township_name, f.start_time, f.end_time
     ORDER BY f.start_time`,
    [geocode]
  )
  return result.rows
}

export async function queryAirStations(country?: string): Promise<Station[]> {
  const db = useDb()
  const result = country
    ? await db.query<Station>(
        `SELECT siteid, country, sitename, longitude, latitude
         FROM info.air_pollution_location
         WHERE country = $1
         ORDER BY sitename`,
        [country]
      )
    : await db.query<Station>(
        `SELECT siteid, country, sitename, longitude, latitude
         FROM info.air_pollution_location
         ORDER BY country, sitename`
      )
  return result.rows
}

export async function queryAirPollution(siteId?: number): Promise<Pollution[]> {
  const db = useDb()
  const baseSelect = `SELECT DISTINCT ON (loc.siteid)
         loc.siteid,
         loc.sitename,
         loc.country,
         a.publishtime,
         a.aqi,
         a.status,
         a.pollutant,
         a.pm2_5,
         a.pm10,
         a.o3,
         a.o3_8hr,
         a.co,
         a.co_8hr,
         a.so2,
         a.no2,
         a.nox,
         a.no,
         a.wind_speed,
         a.wind_direc,
         a.pm2_5_avg,
         a.pm10_avg,
         a.so2_avg,
         t.ticker_code,
         t.zh_name AS source_zh_name,
         t.en_name AS source_en_name
       FROM air.general_air_pollution a
       JOIN ticker.ticker_info t ON t.id = a.ticker_id
       JOIN info.air_pollution_location loc ON loc.siteid = a.site_id`

  const result = siteId !== undefined
    ? await db.query<Pollution>(
        `${baseSelect}
         WHERE a.site_id = $1
         ORDER BY loc.siteid, a.publishtime DESC`,
        [siteId]
      )
    : await db.query<Pollution>(
        `${baseSelect}
         ORDER BY loc.siteid, a.publishtime DESC`
      )
  return result.rows
}

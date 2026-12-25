import { Pool, types } from 'pg'
import type { PoolConfig } from 'pg'

let pool: Pool | undefined

// Postgres OID 1114 = "timestamp without time zone". All of our data (CWA/EPA
// open data) stores these as Asia/Taipei wall-clock time with no offset, but
// node-postgres's default parser uses the Node process's own local timezone
// to interpret them — on any host not already running in Asia/Taipei (e.g.
// UTC, the default on most servers), that silently shifts every timestamp by
// 8 hours. Parse the raw string ourselves, anchored explicitly to +08:00.
types.setTypeParser(1114, (value: string) => new Date(`${value.replace(' ', 'T')}+08:00`))

export function buildPoolConfig(rawUrl: string, sslFlag: string, poolMax: string): PoolConfig {
  let connectionString = rawUrl.trim()
  const forceInsecureSsl = sslFlag.trim().toLowerCase() === 'true'
  let hasSslModeParam = false

  if (connectionString) {
    try {
      const parsed = new URL(connectionString)
      hasSslModeParam = parsed.searchParams.has('sslmode')
      // In pg@8.20+, sslmode=require in connectionString overrides Pool's ssl option
      // and forces verify-full (rejectUnauthorized: true). When NUXT_POSTGRES_SSL=true,
      // strip sslmode from the URL so { rejectUnauthorized: false } actually takes effect.
      if (forceInsecureSsl && hasSslModeParam) {
        parsed.searchParams.delete('sslmode')
        parsed.searchParams.delete('uselibpqcompat')
        connectionString = parsed.toString()
      }
    } catch {
      hasSslModeParam = /[?&]sslmode=/i.test(connectionString)
    }
  }

  const config: PoolConfig = {
    connectionString,
    max: Number(poolMax) || 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    // Client-side query timeout instead of startup `statement_timeout`, which is
    // rejected by PgBouncer / Neon pooled / Supabase Transaction Pooler (Supavisor).
    query_timeout: 15_000
  }

  if (forceInsecureSsl) {
    config.ssl = { rejectUnauthorized: false }
  } else if (!hasSslModeParam) {
    config.ssl = false
  }

  return config
}

export function useDb() {
  if (!pool) {
    const config = useRuntimeConfig()
    pool = new Pool(
      buildPoolConfig(
        String(config.postgres.url ?? ''),
        String(config.postgres.ssl ?? 'false'),
        String(config.postgres.poolMax ?? '10')
      )
    )

    // Prevent idle PostgreSQL client errors from crashing the Node process.
    pool.on('error', (error) => {
      console.error('[db] Unexpected idle client error:', error)
    })
  }

  return pool
}

export function normalizeQueryString(value: unknown): string | undefined {
  if (Array.isArray(value)) value = value[0]
  if (typeof value !== 'string') return undefined
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : undefined
}

export function parsePositiveInt(value: unknown, fieldName: string): number {
  const raw = normalizeQueryString(value)
  if (!raw || !/^\d+$/.test(raw)) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid ${fieldName}`
    })
  }
  const num = Number.parseInt(raw, 10)
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: `Invalid ${fieldName}`
    })
  }
  return num
}

export function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&apos;')
}

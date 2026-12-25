import test from 'node:test'
import assert from 'node:assert/strict'
import { Client } from 'pg'
import { buildPoolConfig } from '../server/utils/db.ts'

test('buildPoolConfig uses query_timeout and omits PgBouncer-incompatible statement_timeout', () => {
  const cfg = buildPoolConfig('postgres://user:pass@ep-cool-pooler.aws.neon.tech/neondb?sslmode=require', 'false', '10')
  assert.equal(cfg.query_timeout, 15_000)
  assert.equal('statement_timeout' in cfg, false)
})

test('buildPoolConfig preserves rejectUnauthorized:false when NUXT_POSTGRES_SSL=true even with sslmode=require in URL', () => {
  const cfg = buildPoolConfig('postgres://user:pass@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres?sslmode=require&pgbouncer=true', 'true', '5')
  assert.deepEqual(cfg.ssl, { rejectUnauthorized: false })
  assert.ok(!cfg.connectionString?.includes('sslmode='))
  assert.ok(cfg.connectionString?.includes('pgbouncer=true'))

  const client = new Client(cfg)
  assert.deepEqual(client.ssl, { rejectUnauthorized: false })
})

test('buildPoolConfig honors URL sslmode when NUXT_POSTGRES_SSL=false and disables SSL for plain local URLs', () => {
  const neonCfg = buildPoolConfig('postgres://user:pass@ep-cool-pooler.aws.neon.tech/neondb?sslmode=require', 'false', '10')
  assert.equal(neonCfg.ssl, undefined)
  const neonClient = new Client(neonCfg)
  assert.ok(neonClient.ssl && typeof neonClient.ssl === 'object')

  const localCfg = buildPoolConfig('postgres://user:pass@localhost:5432/dbname', 'false', '10')
  assert.equal(localCfg.ssl, false)
  const localClient = new Client(localCfg)
  assert.equal(localClient.ssl, false)
})

test('buildPoolConfig strips accidental quotes around Vercel env vars', () => {
  const cfg = buildPoolConfig('"postgres://user:pass@db.example.com:5432/aeropulse"', '"true"', '"8"')
  assert.equal(cfg.connectionString, 'postgres://user:pass@db.example.com:5432/aeropulse')
  assert.deepEqual(cfg.ssl, { rejectUnauthorized: false })
  assert.equal(cfg.max, 8)
})

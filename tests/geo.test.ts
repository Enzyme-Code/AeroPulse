import test from 'node:test'
import assert from 'node:assert/strict'
import { findNearestCity, haversineKm } from '../shared/utils/geo.ts'

test('haversineKm computes expected distances', () => {
  assert.equal(haversineKm({ lat: 25.033, lng: 121.565 }, { lat: 25.033, lng: 121.565 }), 0)

  // Taipei 101 to Kaohsiung ~295-305 km
  const km = haversineKm({ lat: 25.033, lng: 121.565 }, { lat: 22.627, lng: 120.301 })
  assert.ok(km > 290 && km < 310, `expected ~300km, got ${km}`)
})

test('findNearestCity picks closest entry and respects maxDistanceKm', () => {
  const cities = [
    { name: 'Taipei', latitude: 25.033, longitude: 121.565 },
    { name: 'Taichung', latitude: 24.147, longitude: 120.673 },
    { name: 'Kaohsiung', latitude: 22.627, longitude: 120.301 }
  ]

  const nearest = findNearestCity({ lat: 24.16, lng: 120.68 }, cities)
  assert.equal(nearest?.name, 'Taichung')

  // Far away (Tokyo) exceeds default 300km cutoff
  assert.equal(findNearestCity({ lat: 35.676, lng: 139.65 }, cities), null)
  assert.equal(findNearestCity({ lat: 25.0, lng: 121.5 }, []), null)
})

import type { Coords } from '#shared/utils/geo'

export function getCurrentCoords(timeoutMs = 6000): Promise<Coords | null> {
  return new Promise((resolve) => {
    if (!import.meta.client || !navigator.geolocation) {
      resolve(null)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ lat: position.coords.latitude, lng: position.coords.longitude }),
      () => resolve(null),
      { timeout: timeoutMs, maximumAge: 5 * 60 * 1000 }
    )
  })
}

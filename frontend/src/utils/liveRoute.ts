import type { LatLng } from '../types/map'

export type SavedActivity = {
  prompt?: string
  plannedStrokes?: LatLng[][]
  recordedPath?: LatLng[]
  distanceKm?: number
  elapsedMs?: number
  distance?: string
  duration?: string
}

export function activityPath(gameId: string) {
  return gameId ? `/challenges/${gameId}/activity` : '/challenges'
}

export function formatElapsed(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function formatKm(kilometers: number) {
  return kilometers.toFixed(1)
}

export function formatDrawTitle(prompt: string) {
  const word = prompt.trim().toLowerCase()
  if (!word) return 'Draw a route'
  const article = /^[aeiou]/.test(word) ? 'an' : 'a'
  return `Draw ${article} ${word}`
}

export function recordedPolyline(points: unknown): LatLng[] {
  if (!Array.isArray(points)) return []

  const fromPairs = points.filter(isLatLng).map((point): LatLng => [point[0], point[1]])
  if (fromPairs.length >= 2) return fromPairs

  const fromObjects = points.flatMap((point) => {
    if (!point || typeof point !== 'object') return []
    const record = point as { lat?: unknown; lng?: unknown; latitude?: unknown; longitude?: unknown }
    const lat = record.lat ?? record.latitude
    const lng = record.lng ?? record.longitude
    return typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
      ? [[lat, lng] as LatLng]
      : []
  })
  if (fromObjects.length >= 2) return fromObjects

  return plannedPolylines(points).flat()
}

function isLatLng(value: unknown): value is LatLng {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === 'number' &&
    typeof value[1] === 'number' &&
    Number.isFinite(value[0]) &&
    Number.isFinite(value[1])
  )
}

export function plannedPolylines(strokes: unknown): LatLng[][] {
  if (!Array.isArray(strokes)) return []

  return strokes.flatMap((stroke) => {
    if (!Array.isArray(stroke)) return []
    const line = stroke.filter(isLatLng).map((point): LatLng => [point[0], point[1]])
    return line.length >= 2 ? [line] : []
  })
}

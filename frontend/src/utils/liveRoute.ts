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

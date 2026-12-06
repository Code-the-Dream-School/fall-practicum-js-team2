import type { LatLng } from '../types/map'
import { plannedPolylines } from './liveRoute'

const KEY_PREFIX = 'vango-live-session:'

export type LiveSession = {
  recordedPath: LatLng[]
  elapsedMs: number
  paused: boolean
  plannedStrokes: LatLng[][]
  prompt: string
}

export function liveSessionKey(gameId: string) {
  return `${KEY_PREFIX}${gameId || 'anon'}`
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

export function loadLiveSession(gameId: string): LiveSession | null {
  try {
    const raw = sessionStorage.getItem(liveSessionKey(gameId))
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<LiveSession>
    const recordedPath = Array.isArray(parsed.recordedPath)
      ? parsed.recordedPath.filter(isLatLng).map((point): LatLng => [point[0], point[1]])
      : []

    return {
      recordedPath,
      elapsedMs: typeof parsed.elapsedMs === 'number' && Number.isFinite(parsed.elapsedMs) ? parsed.elapsedMs : 0,
      paused: Boolean(parsed.paused),
      plannedStrokes: plannedPolylines(parsed.plannedStrokes),
      prompt: typeof parsed.prompt === 'string' ? parsed.prompt : '',
    }
  } catch {
    return null
  }
}

export function saveLiveSession(gameId: string, session: LiveSession) {
  sessionStorage.setItem(liveSessionKey(gameId), JSON.stringify(session))
}

export function clearLiveSession(gameId: string) {
  sessionStorage.removeItem(liveSessionKey(gameId))
}

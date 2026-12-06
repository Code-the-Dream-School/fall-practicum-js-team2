import { afterEach, describe, expect, it } from 'vitest'
import { clearLiveSession, liveSessionKey, loadLiveSession, saveLiveSession } from './liveSession'

afterEach(() => {
  sessionStorage.clear()
})

describe('liveSession', () => {
  it('saves and loads an in-progress walk', () => {
    saveLiveSession('42', {
      recordedPath: [
        [47.6, -122.33],
        [47.61, -122.33],
      ],
      elapsedMs: 5000,
      paused: true,
      plannedStrokes: [
        [
          [47.6, -122.33],
          [47.62, -122.33],
        ],
      ],
      prompt: 'HEART',
    })

    expect(loadLiveSession('42')).toEqual({
      recordedPath: [
        [47.6, -122.33],
        [47.61, -122.33],
      ],
      elapsedMs: 5000,
      paused: true,
      plannedStrokes: [
        [
          [47.6, -122.33],
          [47.62, -122.33],
        ],
      ],
      prompt: 'HEART',
    })
  })

  it('clears the session for the challenge', () => {
    saveLiveSession('42', {
      recordedPath: [],
      elapsedMs: 1,
      paused: false,
      plannedStrokes: [],
      prompt: '',
    })
    clearLiveSession('42')
    expect(loadLiveSession('42')).toBeNull()
    expect(sessionStorage.getItem(liveSessionKey('42'))).toBeNull()
  })
})

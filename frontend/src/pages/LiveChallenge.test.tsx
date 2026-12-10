import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LatLng } from '../types/map'
import { routeDrawnPercent, routeLengthKm } from '../utils/geoUtils'
import { loadLiveSession, saveLiveSession } from '../utils/liveSession'
import { formatKm } from '../utils/liveRoute'
import { LiveChallenge } from './LiveChallenge'

const fetchLobby = vi.hoisted(() => vi.fn())
const nextWalk = vi.hoisted(() => {
  const first: LatLng[] = [
    [47.6, -122.33],
    [47.61, -122.33],
  ]
  const second: LatLng[] = [...first, [47.62, -122.33]]
  let step = 0
  return {
    reset() {
      step = 0
    },
    emit() {
      step += 1
      return step === 1 ? first : second
    },
    first,
    second,
  }
})

vi.mock('../api/games/lobby', () => ({
  fetchLobby,
}))

vi.mock('../components/common/BackLink', async () => {
  const { Link } = await import('react-router-dom')
  return {
    BackLink: ({
      pathDestination,
      pathName,
    }: {
      pathDestination: string
      pathName: string
    }) => <Link to={pathDestination}>{pathName}</Link>,
  }
})

vi.mock('../components/Map/LiveWalkMap', () => ({
  LiveWalkMap: ({
    plannedRoute = [],
    onPathChange,
  }: {
    plannedRoute?: LatLng[][]
    onPathChange?: (path: LatLng[]) => void
  }) => (
    <>
      <p>planned lines {plannedRoute.length}</p>
      <button
        type="button"
        onClick={() => onPathChange?.(nextWalk.emit())}
      >
        emit path
      </button>
    </>
  ),
}))

const strokes: LatLng[][] = [
  [
    [47.6062, -122.3321],
    [47.6072, -122.3321],
  ],
  [
    [47.608, -122.331],
    [47.609, -122.331],
  ],
]

function ActivityScreen() {
  const saved = useLocation().state as {
    distance?: string
    duration?: string
    recordedPath?: LatLng[]
    plannedStrokes?: LatLng[][]
  } | null

  return (
    <>
      <h1>Activity 42</h1>
      <p>saved distance {saved?.distance ?? 'none'}</p>
      <p>saved duration {saved?.duration ?? 'none'}</p>
      <p>saved points {saved?.recordedPath?.length ?? 0}</p>
      <p>saved planned {saved?.plannedStrokes?.length ?? 0}</p>
    </>
  )
}

function renderLive(entry: { pathname: string; state?: { prompt?: string; strokes?: LatLng[][] } }) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/challenges/:id/in-game" element={<LiveChallenge />} />
        <Route path="/challenge-map" element={<LiveChallenge />} />
        <Route path="/challenges/:id/activity" element={<ActivityScreen />} />
        <Route path="/challenges" element={<h1>Challenges</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  fetchLobby.mockReset()
  nextWalk.reset()
  sessionStorage.clear()
  vi.useRealTimers()
})

describe('LiveChallenge', () => {
  it('titles the screen from the planned prompt and draws each stroke', () => {
    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART', strokes },
    })

    expect(screen.getByRole('heading', { name: 'Draw a heart' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Activity' }).getAttribute('href')).toBe(
      '/challenges/42/activity',
    )
    expect(screen.getByText('planned lines 2')).toBeTruthy()
    expect(screen.getByText('0%')).toBeTruthy()
    expect(screen.getByText('heart drawn')).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'heart drawn' }).getAttribute('aria-valuenow')).toBe('0')
    expect(fetchLobby).not.toHaveBeenCalled()
  })

  it('restores an in-progress session and keeps Activity as the back destination', () => {
    saveLiveSession('42', {
      recordedPath: nextWalk.first,
      elapsedMs: 5000,
      paused: true,
      plannedStrokes: strokes,
      prompt: 'HEART',
    })

    renderLive({ pathname: '/challenges/42/in-game' })

    expect(screen.getByRole('heading', { name: 'Draw a heart' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Activity' }).getAttribute('href')).toBe(
      '/challenges/42/activity',
    )
    expect(screen.getByText('PAUSE')).toBeTruthy()
    expect(screen.getByText('00:05')).toBeTruthy()
    expect(screen.getByText('planned lines 2')).toBeTruthy()
    expect(
      screen.getByText(
        (_, node) =>
          node?.tagName === 'STRONG' &&
          node.textContent === `${formatKm(routeLengthKm([nextWalk.first]))} / ${formatKm(routeLengthKm(strokes))} km`,
      ),
    ).toBeTruthy()
  })

  it('loads the prompt from the challenge when navigation state is missing', async () => {
    fetchLobby.mockResolvedValue({ pictionaryWord: 'STAR' })

    renderLive({ pathname: '/challenges/42/in-game' })

    expect(await screen.findByRole('heading', { name: 'Draw a star' })).toBeTruthy()
    expect(fetchLobby).toHaveBeenCalledWith('42')
  })

  it('pauses on Finish, saves the recorded walk, and resumes without leaving', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))

    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART', strokes },
    })

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    fireEvent.click(screen.getByRole('button', { name: 'emit path' }))
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))

    expect(screen.getByRole('heading', { name: 'Finish activity?' })).toBeTruthy()
    expect(screen.getByText('PAUSE')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Resume' })[0]).toHaveProperty('disabled', true)
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(screen.getByText('00:02')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'emit path' }))
    expect(
      screen.getByText(
        (_, node) =>
          node?.tagName === 'STRONG' &&
          node.textContent === `${formatKm(routeLengthKm([nextWalk.first]))} / ${formatKm(routeLengthKm(strokes))} km`,
      ),
    ).toBeTruthy()

    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Resume' }))
    expect(screen.queryByRole('heading', { name: 'Finish activity?' })).toBeNull()
    expect(screen.getByText('REC')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Pause' })).toHaveProperty('disabled', false)

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save activity' }))

    expect(screen.getByRole('heading', { name: 'Activity 42' })).toBeTruthy()
    expect(screen.getByText(`saved distance ${formatKm(routeLengthKm([nextWalk.first]))} km`)).toBeTruthy()
    expect(screen.getByText('saved duration 00:02')).toBeTruthy()
    expect(screen.getByText('saved points 2')).toBeTruthy()
    expect(screen.getByText('saved planned 2')).toBeTruthy()
    expect(loadLiveSession('42')).toBeNull()
  })

  it('ticks elapsed time until pause and shows live km against the planned route', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))

    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART', strokes },
    })

    const plannedLabel = formatKm(routeLengthKm(strokes))
    expect(screen.getByText('00:00')).toBeTruthy()
    expect(
      screen.getByText((_, node) => node?.tagName === 'STRONG' && node.textContent === `0.0 / ${plannedLabel} km`),
    ).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('00:02')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'emit path' }))
    const firstWalk = formatKm(routeLengthKm([nextWalk.first]))
    expect(
      screen.getByText(
        (_, node) => node?.tagName === 'STRONG' && node.textContent === `${firstWalk} / ${plannedLabel} km`,
      ),
    ).toBeTruthy()
    expect(screen.getByText(`${routeDrawnPercent(nextWalk.first, strokes)}%`)).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(screen.getByRole('button', { name: 'Resume' })).toBeTruthy()
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(screen.getByText('00:02')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'emit path' }))
    expect(
      screen.getByText(
        (_, node) => node?.tagName === 'STRONG' && node.textContent === `${firstWalk} / ${plannedLabel} km`,
      ),
    ).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText('00:03')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'emit path' }))
    const secondWalk = formatKm(routeLengthKm([nextWalk.second]))
    expect(
      screen.getByText(
        (_, node) => node?.tagName === 'STRONG' && node.textContent === `${secondWalk} / ${plannedLabel} km`,
      ),
    ).toBeTruthy()

  })

  it('asks to confirm discard, then clears the session', async () => {
    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByRole('heading', { name: 'Discard this activity?' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.getByRole('heading', { name: 'Finish activity?' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Activity 42' })).toBeTruthy()
    })
    expect(screen.getByText('saved distance none')).toBeTruthy()
    expect(screen.getByText('saved points 0')).toBeTruthy()
    expect(loadLiveSession('42')).toBeNull()
  })

  it('fills the drawn percent as the recorded walk covers the planned route', () => {
    const covered = routeDrawnPercent(strokes[0], [strokes[0]])
    saveLiveSession('42', {
      recordedPath: strokes[0],
      elapsedMs: 0,
      paused: false,
      plannedStrokes: [strokes[0]],
      prompt: 'HEART',
    })

    renderLive({ pathname: '/challenges/42/in-game' })

    expect(screen.getByText(`${covered}%`)).toBeTruthy()
    expect(screen.getByRole('progressbar', { name: 'heart drawn' }).getAttribute('aria-valuenow')).toBe(
      String(covered),
    )
  })
})

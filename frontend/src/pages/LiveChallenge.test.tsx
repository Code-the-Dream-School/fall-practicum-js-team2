import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LatLng } from '../types/map'
import { routeLengthKm } from '../utils/geoUtils'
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

function renderLive(entry: { pathname: string; state?: { prompt?: string; strokes?: LatLng[][] } }) {
  return render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route path="/challenges/:id/in-game" element={<LiveChallenge />} />
        <Route path="/challenge-map" element={<LiveChallenge />} />
        <Route path="/challenges/:id/activity" element={<h1>Activity 42</h1>} />
        <Route path="/challenges" element={<h1>Challenges</h1>} />
      </Routes>
    </MemoryRouter>,
  )
}

afterEach(() => {
  cleanup()
  fetchLobby.mockReset()
  nextWalk.reset()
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
    expect(fetchLobby).not.toHaveBeenCalled()
  })

  it('loads the prompt from the challenge when navigation state is missing', async () => {
    fetchLobby.mockResolvedValue({ pictionaryWord: 'STAR' })

    renderLive({ pathname: '/challenges/42/in-game' })

    expect(await screen.findByRole('heading', { name: 'Draw a star' })).toBeTruthy()
    expect(fetchLobby).toHaveBeenCalledWith('42')
  })

  it('saves and discards back to the activity screen for this challenge', async () => {
    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART', strokes },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect(screen.getAllByRole('button', { name: 'Resume' })).toHaveLength(2)
    fireEvent.click(screen.getByRole('button', { name: 'Save activity' }))

    expect(await screen.findByRole('heading', { name: 'Activity 42' })).toBeTruthy()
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

  it('discards the recording and returns to activity', async () => {
    renderLive({
      pathname: '/challenges/42/in-game',
      state: { prompt: 'HEART' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Activity 42' })).toBeTruthy()
    })
  })
})

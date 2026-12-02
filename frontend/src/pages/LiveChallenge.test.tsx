import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LatLng } from '../types/map'
import { LiveChallenge } from './LiveChallenge'

const fetchLobby = vi.hoisted(() => vi.fn())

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
  LiveWalkMap: ({ plannedRoute = [] }: { plannedRoute?: LatLng[][] }) => (
    <p>planned lines {plannedRoute.length}</p>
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
    fireEvent.click(screen.getByRole('button', { name: 'Save activity' }))

    expect(await screen.findByRole('heading', { name: 'Activity 42' })).toBeTruthy()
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

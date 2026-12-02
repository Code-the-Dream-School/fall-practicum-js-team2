import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useElapsedTimer } from './useElapsedTimer'

function Probe({ running }: { running: boolean }) {
  const elapsedMs = useElapsedTimer(running)
  return <p>{elapsedMs}</p>
}

describe('useElapsedTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
  })

  afterEach(() => {
    cleanup()
    vi.useRealTimers()
  })

  it('ticks while running, freezes when paused, and resumes the same elapsed time', () => {
    const view = render(<Probe running />)
    expect(screen.getByText('0')).toBeTruthy()

    act(() => {
      vi.advanceTimersByTime(2000)
    })
    expect(screen.getByText('2000')).toBeTruthy()

    view.rerender(<Probe running={false} />)
    act(() => {
      vi.advanceTimersByTime(5000)
    })
    expect(screen.getByText('2000')).toBeTruthy()

    view.rerender(<Probe running />)
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(screen.getByText('3000')).toBeTruthy()
  })
})

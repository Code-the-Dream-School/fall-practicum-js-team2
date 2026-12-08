import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LatLng } from '../../types/map'
import { LiveWalkMap } from './LiveWalkMap'

const { geolocation, map } = vi.hoisted(() => {
  const geolocation = {
    watchPosition: vi.fn<Geolocation['watchPosition']>(() => 7),
    clearWatch: vi.fn(),
  }
  const map = {
    attributionControl: { setPrefix() {} },
    invalidateSize: vi.fn(),
    fitBounds: vi.fn(),
    setView: vi.fn(),
    zoomIn() {},
    zoomOut() {},
  }

  return { geolocation, map }
})

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Polyline: ({
    positions,
    pathOptions,
  }: {
    positions: LatLng[]
    pathOptions?: { color?: string; dashArray?: string }
  }) => (
    <div
      data-polyline
      data-color={pathOptions?.color}
      data-dash={pathOptions?.dashArray ?? ''}
      data-count={String(positions.length)}
    />
  ),
  CircleMarker: ({
    center,
    pathOptions,
  }: {
    center: LatLng
    pathOptions?: { fillColor?: string }
  }) => <div data-marker data-fill={pathOptions?.fillColor} data-lat={String(center[0])} />,
  useMap: () => map,
}))

function coords(lat: number, lng: number): GeolocationPosition {
  return {
    coords: {
      latitude: lat,
      longitude: lng,
      accuracy: 5,
      altitude: null,
      altitudeAccuracy: null,
      heading: null,
      speed: null,
      toJSON() {
        return this
      },
    },
    timestamp: 0,
    toJSON() {
      return this
    },
  }
}

const planned: LatLng[][] = [
  [
    [47.6062, -122.3321],
    [47.6072, -122.3321],
  ],
]

function geoError(code: number): GeolocationPositionError {
  return {
    code,
    message: 'failed',
    PERMISSION_DENIED: 1,
    POSITION_UNAVAILABLE: 2,
    TIMEOUT: 3,
  }
}

describe('LiveWalkMap', () => {
  beforeEach(() => {
    geolocation.watchPosition.mockClear()
    geolocation.clearWatch.mockClear()
    map.fitBounds.mockClear()
    map.setView.mockClear()
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: geolocation,
    })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      callback(0)
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('records a gold route from watchPosition and fits planned plus recorded points', () => {
    const view = render(<LiveWalkMap plannedRoute={planned} />)

    expect(geolocation.watchPosition).toHaveBeenCalledTimes(1)
    expect(view.queryByText('1 of 5 submitted')).toBeNull()

    const onPosition = geolocation.watchPosition.mock.calls[0]?.[0]
    if (!onPosition) throw new Error('expected watchPosition success callback')
    act(() => {
      onPosition(coords(47.6062, -122.3321))
      onPosition(coords(47.6082, -122.3301))
    })

    const recorded = view.container.querySelector('[data-polyline][data-color="#ffc000"]')
    expect(recorded?.getAttribute('data-dash')).toBe('')
    expect(recorded?.getAttribute('data-count')).toBe('2')
    expect(view.container.querySelector('[data-marker]')?.getAttribute('data-fill')).toBe('#ffc000')

    expect(map.fitBounds).toHaveBeenCalled()
    const fitted = map.fitBounds.mock.calls.at(-1)?.[0] as LatLng[]
    expect(fitted).toEqual([
      [47.6062, -122.3321],
      [47.6072, -122.3321],
      [47.6062, -122.3321],
      [47.6082, -122.3301],
    ])

    fireEvent.click(screen.getByRole('button', { name: 'Center on the route' }))
    expect(map.fitBounds.mock.calls.at(-1)?.[0]).toEqual(fitted)
  })

  it('stops watching while paused and ignores late GPS points', () => {
    const view = render(<LiveWalkMap paused={false} />)
    expect(geolocation.watchPosition).toHaveBeenCalledTimes(1)
    const onPosition = geolocation.watchPosition.mock.calls[0]?.[0]
    if (!onPosition) throw new Error('expected watchPosition success callback')
    act(() => {
      onPosition(coords(47.6062, -122.3321))
    })

    view.rerender(<LiveWalkMap paused />)
    expect(geolocation.clearWatch).toHaveBeenCalledWith(7)

    act(() => {
      onPosition(coords(47.6082, -122.3301))
    })
    expect(view.container.querySelector('[data-polyline][data-color="#ffc000"]')).toBeNull()
  })

  it('explains when location is unsupported', () => {
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: undefined,
    })

    render(<LiveWalkMap />)

    expect(screen.getByRole('status').textContent).toContain("Location isn't supported in this browser.")
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('shows a denied message and retries watchPosition', () => {
    render(<LiveWalkMap />)

    const onError = geolocation.watchPosition.mock.calls[0]?.[1]
    if (!onError) throw new Error('expected watchPosition error callback')
    act(() => {
      onError(geoError(1))
    })

    expect(screen.getByRole('status').textContent).toContain('Allow location access to record your walk.')

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(geolocation.watchPosition).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole('status')).toBeNull()
  })
})

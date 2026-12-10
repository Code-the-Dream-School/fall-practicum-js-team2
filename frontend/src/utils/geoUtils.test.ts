import { describe, expect, it } from 'vitest'
import type { LatLng, Street } from '../types/map'
import { distanceMeters, routeDrawnPercent, routeLengthKm, segmentStaysOnStreets } from './geoUtils'

function street(line: LatLng[]): Street {
  const latitudes = line.map((point) => point[0])
  const longitudes = line.map((point) => point[1])

  return {
    id: 'main',
    line,
    minLat: Math.min(...latitudes),
    maxLat: Math.max(...latitudes),
    minLng: Math.min(...longitudes),
    maxLng: Math.max(...longitudes),
  }
}

const road = street([
  [47.6, -122.33],
  [47.6, -122.329],
])

describe('distanceMeters', () => {
  it('is zero for the same point', () => {
    expect(distanceMeters([47.6, -122.33], [47.6, -122.33])).toBe(0)
  })

  it('measures about 111 meters for 0.001 degrees of latitude', () => {
    expect(distanceMeters([47.6, -122.33], [47.601, -122.33])).toBeCloseTo(111.32, 0)
  })
})

describe('routeLengthKm', () => {
  it('adds the length of every stroke', () => {
    const first: LatLng[] = [
      [47.6, -122.33],
      [47.601, -122.33],
    ]
    const second: LatLng[] = [
      [47.601, -122.33],
      [47.601, -122.329],
    ]

    const total = routeLengthKm([first, second])

    expect(total).toBeGreaterThan(routeLengthKm([first]))
    expect(total).toBeCloseTo(routeLengthKm([first]) + routeLengthKm([second]), 5)
  })

  it('ignores a stroke that is only a point', () => {
    expect(routeLengthKm([[[47.6, -122.33]]])).toBe(0)
  })
})

describe('routeDrawnPercent', () => {
  const planned: LatLng[][] = [
    [
      [47.6, -122.33],
      [47.609, -122.33],
    ],
  ]

  it('is zero with no recorded walk or no planned route', () => {
    expect(routeDrawnPercent([], planned)).toBe(0)
    expect(routeDrawnPercent(planned[0], [])).toBe(0)
  })

  it('is 100 when the walk follows the planned line', () => {
    expect(routeDrawnPercent(planned[0], planned)).toBe(100)
  })

  it('stays near zero when the walk is far from the planned line', () => {
    const away: LatLng[] = [
      [47.6, -122.34],
      [47.609, -122.34],
    ]
    expect(routeDrawnPercent(away, planned)).toBe(0)
  })

  it('increases as more of the planned line is covered', () => {
    const start: LatLng[] = [
      [47.6, -122.33],
      [47.601, -122.33],
    ]
    const farther: LatLng[] = [
      [47.6, -122.33],
      [47.605, -122.33],
    ]

    const early = routeDrawnPercent(start, planned)
    const later = routeDrawnPercent(farther, planned)

    expect(early).toBeGreaterThan(0)
    expect(early).toBeLessThan(later)
    expect(later).toBeLessThan(100)
  })
})

describe('segmentStaysOnStreets', () => {
  it('accepts a segment that follows the street', () => {
    expect(segmentStaysOnStreets([47.6, -122.33], [47.6, -122.3295], [road])).toBe(true)
  })

  it('rejects a segment that leaves the street', () => {
    expect(segmentStaysOnStreets([47.6002, -122.33], [47.6002, -122.3295], [road])).toBe(false)
  })
})

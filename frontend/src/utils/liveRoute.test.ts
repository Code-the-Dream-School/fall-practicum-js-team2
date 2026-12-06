import { describe, expect, it } from 'vitest'
import { activityPath, formatDrawTitle, formatElapsed, formatKm, plannedPolylines, recordedPolyline } from './liveRoute'

describe('formatDrawTitle', () => {
  it('turns a prompt word into a draw title', () => {
    expect(formatDrawTitle('HEART')).toBe('Draw a heart')
    expect(formatDrawTitle(' octopus ')).toBe('Draw an octopus')
  })

  it('uses a generic title when the prompt is missing', () => {
    expect(formatDrawTitle('  ')).toBe('Draw a route')
  })
})

describe('formatElapsed', () => {
  it('formats elapsed milliseconds as mm:ss', () => {
    expect(formatElapsed(0)).toBe('00:00')
    expect(formatElapsed(182_000)).toBe('03:02')
  })
})

describe('formatKm', () => {
  it('keeps one decimal place', () => {
    expect(formatKm(1.34)).toBe('1.3')
  })
})

describe('activityPath', () => {
  it('returns the activity screen for the challenge', () => {
    expect(activityPath('42')).toBe('/challenges/42/activity')
    expect(activityPath('')).toBe('/challenges')
  })
})

describe('recordedPolyline', () => {
  it('reads lat/lng pairs and objects', () => {
    expect(
      recordedPolyline([
        [47.6, -122.33],
        [47.61, -122.33],
      ]),
    ).toEqual([
      [47.6, -122.33],
      [47.61, -122.33],
    ])
    expect(
      recordedPolyline([
        { lat: 47.6, lng: -122.33 },
        { latitude: 47.61, longitude: -122.33 },
      ]),
    ).toEqual([
      [47.6, -122.33],
      [47.61, -122.33],
    ])
  })
})

describe('plannedPolylines', () => {
  it('keeps each stroke as its own line', () => {
    const lines = plannedPolylines([
      [
        [47.6, -122.33],
        [47.61, -122.33],
      ],
      [[47.62, -122.34]],
      [
        [47.63, -122.35],
        [47.64, -122.36],
        [47.65, -122.37],
      ],
    ])

    expect(lines).toEqual([
      [
        [47.6, -122.33],
        [47.61, -122.33],
      ],
      [
        [47.63, -122.35],
        [47.64, -122.36],
        [47.65, -122.37],
      ],
    ])
  })
})

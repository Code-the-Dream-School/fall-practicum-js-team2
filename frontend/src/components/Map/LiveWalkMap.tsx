import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useMemo, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet'
import type { LatLng } from '../../types/map'

const fallbackShape: LatLng[] = [
  [47.6062, -122.3321],
  [47.6072, -122.3321],
  [47.6072, -122.3306],
  [47.6062, -122.3306],
  [47.6062, -122.3321],
]

const fakeWalk: LatLng[] = [
  [47.6062, -122.3321],
  [47.6065, -122.3321],
  [47.6068, -122.3321],
  [47.6068, -122.3316],
  [47.6068, -122.3311],
]

const PLAYERS = [
  { id: 't1', letter: 'T', highlighted: true },
  { id: 't2', letter: 'T', highlighted: false },
  { id: 'a1', letter: 'A', highlighted: false },
  { id: 'a2', letter: 'A', highlighted: false },
]

function colorForSegment(a: LatLng, b: LatLng) {
  const up = b[0] - a[0]
  const right = b[1] - a[1]
  if (Math.abs(up) > Math.abs(right)) return up > 0 ? '#2a9d8f' : '#e76f51'
  return right > 0 ? '#e9c46a' : '#264653'
}

function fitRoute(map: LeafletMap, points: LatLng[]) {
  if (points.length >= 2) map.fitBounds(points, { padding: [36, 36] })
  else if (points.length === 1) map.setView(points[0], 16)
}

function FitShape({ points }: { points: LatLng[] }) {
  const map = useMap()

  useEffect(() => {
    map.attributionControl.setPrefix('')
    const frame = requestAnimationFrame(() => {
      map.invalidateSize()
      fitRoute(map, points)
    })
    return () => cancelAnimationFrame(frame)
  }, [map, points])

  return null
}

function MapControls({ points }: { points: LatLng[] }) {
  const map = useMap()

  return (
    <>
      <div className="map-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => map.zoomIn()}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => map.zoomOut()}>
          −
        </button>
      </div>
      <button
        type="button"
        className="map-locate"
        aria-label="Center on the shape"
        onClick={() => fitRoute(map, points)}
      >
        <span className="map-locate-icon" aria-hidden="true" />
      </button>
    </>
  )
}

type LiveWalkMapProps = {
  paused?: boolean
  plannedRoute?: LatLng[][]
}

export function LiveWalkMap({ paused = false, plannedRoute = [] }: LiveWalkMapProps) {
  const dashedRoute = useMemo(() => {
    const lines = plannedRoute.filter((stroke) => stroke.length >= 2)
    return lines.length > 0 ? lines : [fallbackShape]
  }, [plannedRoute])
  const routePoints = useMemo(() => dashedRoute.flat(), [dashedRoute])
  const [path, setPath] = useState<LatLng[]>([])

  useEffect(() => {
    if (paused) return

    let index = path.length
    const timer = setInterval(() => {
      if (index >= fakeWalk.length) {
        clearInterval(timer)
        return
      }
      const point = fakeWalk[index]
      setPath((current) => [...current, point])
      index += 1
    }, 1000)

    return () => clearInterval(timer)
  }, [paused, path.length])

  return (
    <div className="live-map">
      <MapContainer
        center={routePoints[0]}
        zoom={16}
        zoomControl={false}
        attributionControl
        style={{ height: 320, width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {dashedRoute.map((line, index) => (
          <Polyline
            key={index}
            positions={line}
            pathOptions={{ color: '#e7eef5', weight: 4, dashArray: '6 8' }}
          />
        ))}
        {path.slice(1).map((point, index) => (
          <Polyline
            key={index}
            positions={[path[index], point]}
            pathOptions={{ color: colorForSegment(path[index], point), weight: 5 }}
          />
        ))}
        {path.length > 0 && <CircleMarker center={path[path.length - 1]} radius={8} />}
        <FitShape points={routePoints} />
        <MapControls points={routePoints} />
      </MapContainer>
      <div className="map-players">
        <div className="map-avatars" aria-hidden="true">
          {PLAYERS.map((player) => (
            <span
              key={player.id}
              className={player.highlighted ? 'map-avatar is-active' : 'map-avatar'}
            >
              {player.letter}
            </span>
          ))}
        </div>
        <p>1 of 5 submitted</p>
      </div>
    </div>
  )
}

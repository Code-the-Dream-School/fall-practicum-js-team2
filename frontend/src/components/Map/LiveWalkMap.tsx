import type { Map as LeafletMap } from 'leaflet'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleMarker, MapContainer, Polyline, TileLayer, useMap } from 'react-leaflet'
import type { LatLng } from '../../types/map'
import { distanceMeters } from '../../utils/geoUtils'

const SEATTLE: LatLng = [47.6062, -122.3321]
const ROUTE_COLOR = '#ffc000'
const MIN_STEP_METERS = 2

type LocationIssue = 'unsupported' | 'denied' | 'unavailable'

function locationMessage(issue: LocationIssue) {
  if (issue === 'unsupported') return "Location isn't supported in this browser."
  if (issue === 'denied') return 'Allow location access to record your walk.'
  return "Couldn't find your location. Try again."
}

function issueFromError(error: GeolocationPositionError): LocationIssue {
  return error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'
}

function fitRoute(map: LeafletMap, points: LatLng[]) {
  if (points.length >= 2) map.fitBounds(points, { padding: [36, 36] })
  else if (points.length === 1) map.setView(points[0], 16)
}

function FitRoute({ points }: { points: LatLng[] }) {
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
        aria-label="Center on the route"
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
  initialPath?: LatLng[]
  onPathChange?: (path: LatLng[]) => void
}

export function LiveWalkMap({
  paused = false,
  plannedRoute = [],
  initialPath = [],
  onPathChange,
}: LiveWalkMapProps) {
  const dashedRoute = useMemo(
    () => plannedRoute.filter((stroke) => stroke.length >= 2),
    [plannedRoute],
  )
  const [path, setPath] = useState<LatLng[]>(initialPath)
  const [issue, setIssue] = useState<LocationIssue | null>(null)
  const [retry, setRetry] = useState(0)
  const pausedRef = useRef(paused)
  const fitPoints = useMemo(() => [...dashedRoute.flat(), ...path], [dashedRoute, path])

  useEffect(() => {
    pausedRef.current = paused
  }, [paused])

  useEffect(() => {
    onPathChange?.(path)
  }, [onPathChange, path])
  const center = fitPoints[0] ?? SEATTLE
  const here = path[path.length - 1]

  const geoSupported = typeof navigator !== 'undefined' && Boolean(navigator.geolocation)
  const shownIssue: LocationIssue | null = !geoSupported && !paused ? 'unsupported' : issue

  useEffect(() => {
    if (paused || !navigator.geolocation) return

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        if (pausedRef.current) return
        setIssue(null)
        const point: LatLng = [position.coords.latitude, position.coords.longitude]
        setPath((current) => {
          const previous = current[current.length - 1]
          if (previous && distanceMeters(previous, point) < MIN_STEP_METERS) return current
          return [...current, point]
        })
      },
      (error) => {
        if (pausedRef.current) return
        setIssue(issueFromError(error))
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [paused, retry])

  return (
    <div className="live-map">
      <MapContainer
        center={center}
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
        {path.length >= 2 ? (
          <Polyline
            positions={path}
            pathOptions={{ color: ROUTE_COLOR, weight: 5, lineCap: 'round', lineJoin: 'round' }}
          />
        ) : null}
        {here ? (
          <CircleMarker
            center={here}
            radius={5}
            pathOptions={{ color: ROUTE_COLOR, fillColor: ROUTE_COLOR, fillOpacity: 1, weight: 0 }}
          />
        ) : null}
        <FitRoute points={fitPoints} />
        <MapControls points={fitPoints} />
      </MapContainer>
      {shownIssue ? (
        <div className="live-location-alert" role="status">
          <p>{locationMessage(shownIssue)}</p>
          {shownIssue !== 'unsupported' ? (
            <button
              type="button"
              onClick={() => {
                setIssue(null)
                setRetry((count) => count + 1)
              }}
            >
              Try again
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

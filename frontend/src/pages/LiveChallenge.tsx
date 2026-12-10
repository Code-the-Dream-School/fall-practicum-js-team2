import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { ClockIcon, FlagIcon, PauseIcon, PlayIcon } from '@phosphor-icons/react'
import { fetchLobby } from '../api/games/lobby'
import { BackLink } from '../components/common/BackLink'
import { LiveWalkMap } from '../components/Map/LiveWalkMap'
import { useElapsedTimer } from '../hooks/useElapsedTimer'
import type { LatLng } from '../types/map'
import { routeDrawnPercent, routeLengthKm } from '../utils/geoUtils'
import { clearLiveSession, loadLiveSession, saveLiveSession } from '../utils/liveSession'
import {
  activityPath,
  formatDrawTitle,
  formatElapsed,
  formatKm,
  plannedPolylines,
  type SavedActivity,
} from '../utils/liveRoute'
import './LiveChallenge.css'

type LiveLocationState = {
  strokes?: unknown
  prompt?: string
}

export function LiveChallenge() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state as LiveLocationState | null) ?? {}
  const gameId = id ?? searchParams.get('gameId') ?? ''
  const stored = useMemo(() => loadLiveSession(gameId), [gameId])
  const statePrompt = typeof state.prompt === 'string' ? state.prompt : ''
  const [fetchedPrompt, setFetchedPrompt] = useState(stored?.prompt ?? '')
  const [paused, setPaused] = useState(stored?.paused ?? false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [confirmDiscard, setConfirmDiscard] = useState(false)
  const [recordedPath, setRecordedPath] = useState<LatLng[]>(stored?.recordedPath ?? [])
  const prompt = statePrompt || fetchedPrompt
  const [plannedRoute] = useState(() => {
    const incoming = plannedPolylines(state.strokes)
    return incoming.length > 0 ? incoming : stored?.plannedStrokes ?? []
  })
  const elapsedMs = useElapsedTimer(!paused, stored?.elapsedMs ?? 0)
  const recordedKm = routeLengthKm(recordedPath.length >= 2 ? [recordedPath] : [])
  const plannedKm = routeLengthKm(plannedRoute)
  const drawnPercent = routeDrawnPercent(recordedPath, plannedRoute)
  const drawnWord = prompt.trim().toLowerCase() || 'route'
  const destination = activityPath(gameId)

  useEffect(() => {
    if (!gameId || prompt) return

    let active = true
    fetchLobby(gameId)
      .then((game) => {
        if (active) setFetchedPrompt(game.pictionaryWord ?? '')
      })
      .catch(() => undefined)

    return () => {
      active = false
    }
  }, [gameId, prompt])

  useEffect(() => {
    saveLiveSession(gameId, {
      recordedPath,
      elapsedMs,
      paused,
      plannedStrokes: plannedRoute,
      prompt,
    })
  }, [elapsedMs, gameId, paused, plannedRoute, prompt, recordedPath])

  const saveActivity = () => {
    const saved: SavedActivity = {
      prompt,
      plannedStrokes: plannedRoute,
      recordedPath,
      distanceKm: recordedKm,
      elapsedMs,
      distance: `${formatKm(recordedKm)} km`,
      duration: formatElapsed(elapsedMs),
    }
    clearLiveSession(gameId)
    navigate(destination, { replace: true, state: saved })
  }

  const discardActivity = () => {
    clearLiveSession(gameId)
    navigate(destination, { replace: true })
  }

  const openFinish = () => {
    setPaused(true)
    setFinishOpen(true)
  }

  const resumeRecording = () => {
    setConfirmDiscard(false)
    setFinishOpen(false)
    setPaused(false)
  }

  return (
    <div className="live-stage">
      <section className="live-phone" aria-label="Live challenge">
        <header className="live-header">
          <BackLink pathDestination={destination} pathName={gameId ? 'Activity' : 'Challenges'} />
          <div className="live-title-row">
            <h1>{formatDrawTitle(prompt)}</h1>
            <span className={paused ? 'live-rec is-paused' : 'live-rec'}>
              <span className="live-rec-dot" aria-hidden="true" />
              {paused ? 'PAUSE' : 'REC'}
            </span>
          </div>
          <div className="live-meta">
            <p>{paused ? 'Walk paused' : 'Recording your walk'}</p>
            <p>
              <ClockIcon size={16} weight="regular" aria-hidden="true" />
              Ends in 41h 18m
            </p>
          </div>
        </header>

        <LiveWalkMap
          paused={paused}
          plannedRoute={plannedRoute}
          initialPath={recordedPath}
          onPathChange={(path) => {
            if (!paused) setRecordedPath(path)
          }}
        />

        <p className="live-legend">
          <span>Gold:</span> recorded route · Dashed: planned route
        </p>

        <div className="live-stats">
          <article className="live-stat">
            <strong>{formatElapsed(elapsedMs)}</strong>
            <span>elapsed</span>
          </article>
          <article className="live-stat">
            <strong>
              {formatKm(recordedKm)}
              {plannedKm > 0 ? (
                <span className="live-stat-rest"> / {formatKm(plannedKm)} km</span>
              ) : (
                <span className="live-stat-rest"> km</span>
              )}
            </strong>
            <span>distance</span>
          </article>
          <article className="live-stat">
            <strong className="is-gold">{drawnPercent}%</strong>
            <span>{drawnWord} drawn</span>
          </article>
        </div>

        <div
          className="live-progress"
          role="progressbar"
          aria-valuenow={drawnPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${drawnWord} drawn`}
        >
          <div style={{ width: `${drawnPercent}%` }} />
        </div>

        <div className="live-actions">
          <button
            type="button"
            className="live-pause"
            disabled={finishOpen}
            onClick={() => setPaused((value) => !value)}
          >
            {paused ? <PlayIcon size={18} weight="fill" aria-hidden="true" /> : <PauseIcon size={18} weight="fill" aria-hidden="true" />}
            {paused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" className="live-finish" onClick={openFinish}>
            <FlagIcon size={18} weight="fill" aria-hidden="true" />
            Finish
          </button>
        </div>
      </section>

      {finishOpen ? (
        <div className="live-dialog-backdrop">
          <div
            className="live-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={confirmDiscard ? 'discard-activity-title' : 'finish-activity-title'}
          >
            {confirmDiscard ? (
              <>
                <h2 id="discard-activity-title">Discard this activity?</h2>
                <p>The recording in progress will be deleted.</p>
                <button type="button" className="live-pause" onClick={discardActivity}>
                  Discard
                </button>
                <button type="button" className="live-finish" onClick={() => setConfirmDiscard(false)}>
                  Cancel
                </button>
              </>
            ) : (
              <>
                <h2 id="finish-activity-title">Finish activity?</h2>
                <p>Save the route you recorded, or keep walking.</p>
                <button type="button" className="live-pause" onClick={saveActivity}>
                  Save activity
                </button>
                <button type="button" className="live-finish" onClick={resumeRecording}>
                  Resume
                </button>
                <button type="button" className="live-discard" onClick={() => setConfirmDiscard(true)}>
                  Discard
                </button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}

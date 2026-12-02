import { useEffect, useRef, useState } from 'react'

export function useElapsedTimer(running: boolean, initialMs = 0) {
  const [elapsedMs, setElapsedMs] = useState(initialMs)
  const frozenMs = useRef(initialMs)
  const startedAt = useRef<number | null>(null)

  useEffect(() => {
    if (!running) {
      if (startedAt.current != null) {
        frozenMs.current += Date.now() - startedAt.current
        startedAt.current = null
        setElapsedMs(frozenMs.current)
      }
      return
    }

    startedAt.current = Date.now()
    const tick = () => {
      const origin = startedAt.current
      if (origin == null) return
      setElapsedMs(frozenMs.current + Date.now() - origin)
    }
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [running])

  return elapsedMs
}

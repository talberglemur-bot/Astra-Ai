'use client'

import { useEffect, useState } from 'react'

const MESSAGES = ['Analyserer svarene dine…', 'Finner riktig læreplan…', 'Lager studieplanen din…', 'Nesten klar…']
const DURATION = 4200

export function PlanLoading({ onDone }: { onDone: () => void }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    const start = performance.now()
    let frame = 0
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / DURATION)
      setProgress(next)
      if (next < 1) frame = requestAnimationFrame(tick)
      else onDone()
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [onDone])

  const message = MESSAGES[Math.min(MESSAGES.length - 1, Math.floor(progress * MESSAGES.length))]

  return (
    <div className="ob-step ob-loading">
      <span className="ob-flag" aria-hidden="true" />
      <span className="ob-pill">Planen din</span>
      <h1 className="ob-title">Studieplan</h1>
      <div
        className="ob-loading-bar"
        role="progressbar"
        aria-label="Lager studieplan"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
      >
        <span style={{ width: `${progress * 100}%` }} />
      </div>
      <p className="ob-loading-text" aria-live="polite">
        {message}
      </p>
    </div>
  )
}

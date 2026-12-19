'use client'

import { useEffect, useState } from 'react'

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds))
  const mins = Math.floor(safe / 60)
  const secs = safe % 60
  if (mins === 0) return `${secs}s`
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function formatWeatherTimestamp(iso?: string | null): string | null {
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/**
 * Purely client-side countdown timer driven by backend cooldown metadata.
 * Never triggers background network requests while counting down.
 */
export function useCooldownCountdown(
  cooldownActive?: boolean,
  cooldownUntil?: string | null,
  retryAfterSeconds?: number | null,
) {
  const [targetMs, setTargetMs] = useState<number | null>(null)
  const [remainingSeconds, setRemainingSeconds] = useState(0)

  useEffect(() => {
    if (!cooldownActive) {
      setTargetMs(null)
      setRemainingSeconds(0)
      return
    }

    let computedTarget: number | null = null
    if (cooldownUntil) {
      const parsed = Date.parse(cooldownUntil)
      if (!Number.isNaN(parsed)) {
        computedTarget = parsed
      }
    }
    if (computedTarget === null && typeof retryAfterSeconds === 'number' && retryAfterSeconds > 0) {
      computedTarget = Date.now() + retryAfterSeconds * 1000
    }

    if (computedTarget === null) {
      setTargetMs(null)
      setRemainingSeconds(0)
      return
    }

    setTargetMs(computedTarget)
    setRemainingSeconds(Math.max(0, Math.ceil((computedTarget - Date.now()) / 1000)))
  }, [cooldownActive, cooldownUntil, retryAfterSeconds])

  useEffect(() => {
    if (targetMs === null) return

    const tick = () => {
      const next = Math.max(0, Math.ceil((targetMs - Date.now()) / 1000))
      setRemainingSeconds(next)
      return next
    }

    if (tick() <= 0) return

    const timer = window.setInterval(() => {
      if (tick() <= 0) {
        window.clearInterval(timer)
      }
    }, 1000)

    return () => window.clearInterval(timer)
  }, [targetMs])

  const isCoolingDown = Boolean(cooldownActive && remainingSeconds > 0)
  const cooldownExpired = Boolean(cooldownActive && targetMs !== null && remainingSeconds === 0)

  return {
    remainingSeconds,
    isCoolingDown,
    cooldownExpired,
    formattedCountdown: formatCountdown(remainingSeconds),
  }
}

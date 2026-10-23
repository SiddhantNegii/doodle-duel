'use client'

import { useEffect, useRef, useState } from 'react'
import Bomb from '@/components/bomb'

export const DIFFICULTY = {
  easy: { label: 'Easy', bonus: 'x1', color: 'bg-lime' },
  medium: { label: 'Medium', bonus: 'x1.25', color: 'bg-gold' },
  hard: { label: 'Hard', bonus: 'x1.5', color: 'bg-magenta' }
}

export function DifficultyChip({ level, className = '' }) {
  const meta = DIFFICULTY[level]
  if (!meta) return null
  return <span className={`chip ${meta.color} ${className}`}>{meta.label} {meta.bonus}</span>
}

const AVATAR_COLORS = ['bg-magenta', 'bg-teal', 'bg-gold', 'bg-lime', 'bg-[#A78BFA]', 'bg-[#FF8A3D]', 'bg-[#5EB1FF]', 'bg-paper']

export function Logo({ size = 'text-6xl md:text-8xl' }) {
  return (
    <h1 className={`flex items-center justify-center font-display uppercase leading-none tracking-wide ${size}`}>
      <span className="text-magenta drop-shadow-[4px_4px_0_#0B0614]">Doodle</span>
      <Bomb className="mx-1 h-[1.1em] w-[1.1em] drop-shadow-[4px_4px_0_#0B0614] md:mx-2" label="" />
      <span className="text-teal drop-shadow-[4px_4px_0_#0B0614]">Bomb</span>
    </h1>
  )
}

export function Avatar({ player, index = 0, className = 'h-11 w-11 text-2xl' }) {
  return (
    <div className={`grid shrink-0 place-items-center border-[3px] border-ink font-display uppercase text-ink shadow-hard-sm ${AVATAR_COLORS[index % AVATAR_COLORS.length]} ${className}`}>
      {player.name[0]}
    </div>
  )
}

export function useCountUp(value, duration = 600) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)

  useEffect(() => {
    const start = performance.now()
    const initial = from.current
    let frame
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const next = Math.round(initial + (value - initial) * (1 - (1 - t) ** 3))
      from.current = next
      setShown(next)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return shown
}

export function Loading({ label = 'Loading' }) {
  return (
    <div className="grid min-h-screen place-items-center">
      <p className="animate-blink font-display text-3xl uppercase tracking-widest text-haze/70">{label}…</p>
    </div>
  )
}

export function ErrorBanner({ children }) {
  if (!children) return null
  return (
    <div role="alert" className="animate-shake border-[3px] border-ink bg-blood px-4 py-3 font-bold text-white shadow-hard [animation-iteration-count:2]">
      ⚠ {children}
    </div>
  )
}

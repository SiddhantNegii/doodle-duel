'use client'

import { usePathname } from 'next/navigation'
import { useMuted } from '@/lib/sound'

export default function SoundToggle({ floating = false }) {
  const [muted, toggle] = useMuted()
  const pathname = usePathname()
  if (floating && pathname === '/game') return null

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={!muted}
      aria-label={muted ? 'Turn sound on' : 'Turn sound off'}
      title={muted ? 'Sound off' : 'Sound on'}
      className={`grid h-11 w-11 place-items-center border-[3px] border-ink text-xl shadow-hard-sm transition-[transform,background-color] duration-150 hover:-translate-y-0.5 ${
        muted ? 'bg-panel-hi text-haze/60' : 'bg-gold text-ink'
      } ${floating ? 'fixed right-4 top-4 z-50' : ''}`}
    >
      {muted ? '🔇' : '🔊'}
    </button>
  )
}

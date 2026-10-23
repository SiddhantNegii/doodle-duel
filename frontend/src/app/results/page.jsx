'use client'

import { useRouter } from 'next/navigation'
import { idOf, useGame, useRouteGuard } from '@/contexts/gamecontext'
import { Avatar, Loading, useCountUp } from '@/components/ui'

const PODIUM = [
  { place: 2, height: 'h-40', color: 'bg-teal', delay: 0.35 },
  { place: 1, height: 'h-56', color: 'bg-gold', delay: 0.15 },
  { place: 3, height: 'h-28', color: 'bg-magenta', delay: 0.5 }
]

function Score({ value }) {
  return <>{useCountUp(value, 1200)}</>
}

export default function Results() {
  const { game, me, leaveGame } = useGame()
  const router = useRouter()
  const ready = useRouteGuard('/results')
  if (!ready) return <Loading />

  const players = game.players
  const playAgain = () => {
    leaveGame()
    router.push('/')
  }
  const ranked = [...players].sort((a, b) => b.score - a.score)
  const indexOf = (p) => players.findIndex(x => idOf(x) === idOf(p))
  const isMe = (p) => me && idOf(p) === idOf(me)

  return (
    <main className="mx-auto max-w-4xl px-5 py-10">
      <header className="mb-10 text-center">
        <span className="chip mb-4 animate-rise bg-gold">Match concluded</span>
        <h1 className="animate-slam font-display text-6xl uppercase tracking-wide text-paper drop-shadow-[5px_5px_0_#FF2E88] md:text-8xl">Final scores</h1>
      </header>

      <section className="mb-12 flex items-end justify-center gap-3 md:gap-6">
        {PODIUM.filter(({ place }) => ranked[place - 1]).map(({ place, height, color, delay }) => {
          const player = ranked[place - 1]
          return (
            <div key={place} className="flex w-28 flex-col items-center md:w-44">
              <div className="relative mb-3 flex animate-pop flex-col items-center" style={{ animationDelay: `${delay + 0.4}s` }}>
                {place === 1 && (
                  <span aria-hidden className="absolute -top-8 h-36 w-36 animate-[spin_12s_linear_infinite] rounded-full bg-[repeating-conic-gradient(rgba(255,197,49,.35)_0_10deg,transparent_10deg_20deg)] will-change-transform" />
                )}
                {place === 1 && <span className="relative mb-1 text-3xl">👑</span>}
                <Avatar player={player} index={indexOf(player)} className="relative h-14 w-14 text-3xl md:h-16 md:w-16" />
                <p className="relative mt-2 max-w-full truncate font-display text-xl uppercase tracking-wide">{player.name}</p>
                {isMe(player) && <span className="chip relative bg-magenta">You</span>}
              </div>
              <div
                className={`${height} ${color} flex w-full origin-bottom animate-grow flex-col items-center justify-start border-[3px] border-ink pt-4 text-ink shadow-hard-lg`}
                style={{ animationDelay: `${delay}s` }}
              >
                <span className="font-display text-5xl">#{place}</span>
                <span className="font-display text-2xl tabular-nums"><Score value={player.score} /></span>
                <span className="label">points</span>
              </div>
            </div>
          )
        })}
      </section>

      <ol className="mb-10 space-y-3">
        {ranked.map((player, i) => (
          <li
            key={idOf(player)}
            className={`flex animate-rise items-center gap-4 border-[3px] border-ink p-3 pr-5 shadow-hard ${i === 0 ? 'bg-gold text-ink' : 'bg-panel'}`}
            style={{ animationDelay: `${0.9 + i * 0.07}s` }}
          >
            <span className="w-10 font-display text-3xl">{String(i + 1).padStart(2, '0')}</span>
            <Avatar player={player} index={indexOf(player)} />
            <span className="flex-1 truncate text-lg font-extrabold">
              {player.name} {isMe(player) && <span className="chip ml-2 bg-magenta">You</span>}
            </span>
            <span className="font-display text-3xl tabular-nums">{player.score} <span className="text-base">pts</span></span>
          </li>
        ))}
      </ol>

      <div className="flex animate-rise justify-center [animation-delay:1.2s]">
        <button onClick={playAgain} className="btn bg-magenta px-10 py-4 text-2xl">↻ Play again</button>
      </div>
    </main>
  )
}

'use client'

import { idOf, useGame } from '@/contexts/gamecontext'
import { Avatar, useCountUp } from '@/components/ui'

const ROW = 72

function Row({ player, index, rank, status, you, flash, online }) {
  const score = useCountUp(player.score)
  return (
    <li
      className="absolute inset-x-0 transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
      style={{ transform: `translateY(${rank * ROW}px)` }}
    >
      <div className={`relative flex h-[62px] items-center gap-3 overflow-hidden border-[3px] border-ink px-3 transition-opacity duration-300 ${you ? 'bg-violet' : 'bg-panel-hi'} ${online ? '' : 'opacity-50'}`}>
        {flash && <span key={flash.at} className="absolute inset-0 animate-flash bg-lime" />}
        <span className="w-5 font-display text-lg text-haze/50">{rank + 1}</span>
        <Avatar player={player} index={index} className="h-9 w-9 text-xl" />
        <div className="relative min-w-0 flex-1">
          <p className="truncate font-extrabold leading-tight">
            {player.name} {you && <span className="text-xs text-magenta">(you)</span>}
          </p>
          <p className={`text-xs font-bold ${status.color}`}>{status.text}</p>
        </div>
        <span className="relative font-display text-2xl tabular-nums text-gold">{score}</span>
      </div>
    </li>
  )
}

export default function Scoreboard() {
  const { game, me, flash, isOnline } = useGame()
  const ranked = [...game.players].sort((a, b) => b.score - a.score).map(idOf)
  const drawing = game.phase === 'drawing'

  const statusOf = (player) => {
    const id = idOf(player)
    if (!isOnline(player)) return { text: 'Offline', color: 'text-haze/50' }
    if (id === idOf(game.currentDrawer)) return { text: '✎ Drawing', color: 'text-gold' }
    const guess = game.guessedPlayers.find(e => e.playerId === id)
    if (guess) return { text: `✓ Solved +${guess.points}`, color: 'text-lime' }
    return { text: drawing ? 'Guessing…' : 'Waiting', color: 'text-haze/50' }
  }

  return (
    <section className="panel p-3">
      <h2 className="mb-3 flex items-center justify-between font-display text-2xl uppercase tracking-wide">
        Scoreboard <span className="label text-teal">{game.players.length} players</span>
      </h2>
      <ul className="relative" style={{ height: game.players.length * ROW - 10 }}>
        {game.players.map((player, i) => (
          <Row
            key={idOf(player)}
            player={player}
            index={i}
            rank={ranked.indexOf(idOf(player))}
            status={statusOf(player)}
            you={idOf(player) === idOf(me)}
            flash={flash?.playerId === idOf(player) ? flash : null}
            online={isOnline(player)}
          />
        ))}
      </ul>
    </section>
  )
}

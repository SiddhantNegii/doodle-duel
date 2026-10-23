'use client'

import { useGame, useRouteGuard } from '@/contexts/gamecontext'
import Board from '@/components/game/board'
import Chat from '@/components/game/chat'
import Scoreboard from '@/components/game/scoreboard'
import { DifficultyChip, Loading } from '@/components/ui'
import Bomb from '@/components/bomb'
import SoundToggle from '@/components/soundtoggle'

function Timebomb({ timer, urgent }) {
  const fuse = timer.total ? timer.left / timer.total : 0
  return (
    <div className={`flex items-center gap-1 ${urgent ? 'animate-shake' : ''}`} role="timer" aria-label={`${timer.left} seconds left`}>
      <Bomb
        key={timer.id}
        fuse={fuse}
        lit={timer.left > 0}
        urgent={urgent}
        label={String(timer.left)}
        className="h-14 w-14 drop-shadow-[3px_3px_0_#0B0614] md:h-16 md:w-16"
      />
    </div>
  )
}

function WordStatus({ game, isDrawer }) {
  if (game.phase !== 'drawing') {
    return <p className="font-display text-xl uppercase tracking-wide text-haze/70">{isDrawer ? 'Your turn — pick a word' : `${game.currentDrawer?.name} is up`}</p>
  }
  if (game.currentWord) {
    return (
      <p className="font-display text-2xl uppercase tracking-wide md:text-3xl">
        <span className="text-haze/60">{isDrawer ? 'Draw: ' : 'Solved: '}</span>
        <span className="text-gold">{game.currentWord}</span>
      </p>
    )
  }
  return (
    <div className="flex flex-wrap items-end justify-center gap-1.5">
      {[...(game.hint || '')].map((ch, i) => {
        if (ch === ' ') return <span key={i} className="w-3" />
        if (ch !== '_' && !/[\p{L}\p{N}]/u.test(ch)) return <span key={i} className="font-display text-2xl md:text-3xl">{ch}</span>
        return (
          <span key={i} className={`w-6 border-b-4 text-center font-display text-2xl uppercase leading-none md:w-7 md:text-3xl ${ch === '_' ? 'border-haze/60 text-transparent' : 'animate-pop border-gold text-gold'}`}>
            {ch === '_' ? '·' : ch}
          </span>
        )
      })}
      <span className="label ml-2 text-haze/50">{game.hint?.replace(/[^\p{L}\p{N}_]/gu, '').length} letters</span>
    </div>
  )
}

export default function Game() {
  const { game, timer, isDrawer } = useGame()
  const ready = useRouteGuard('/game')
  if (!ready) return <Loading />

  const urgent = game.phase === 'drawing' && timer.left > 0 && timer.left <= 10

  return (
    <main className="mx-auto grid max-w-[1600px] gap-4 p-3 md:p-5 lg:h-screen lg:grid-cols-[minmax(0,1fr)_300px] lg:grid-rows-[auto_auto_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_320px] xl:grid-rows-[auto_minmax(0,1fr)]">
      <header className="panel flex animate-rise flex-wrap items-center justify-between gap-3 p-3 lg:col-span-full">
        <div className="flex items-center gap-2">
          <span className="chip bg-gold font-display text-base">Round {game.currentRound} / {game.settings.rounds}</span>
          {game.phase === 'drawing' && <DifficultyChip level={game.currentDifficulty} className="animate-pop" />}
        </div>
        <div className="order-last flex w-full justify-center md:order-none md:w-auto md:flex-1">
          <WordStatus game={game} isDrawer={isDrawer} />
        </div>
        <div className="flex items-center gap-3">
          <Timebomb timer={timer} urgent={urgent} />
          <SoundToggle />
        </div>
      </header>
      <div className="order-3 animate-rise [animation-delay:.1s] lg:order-none lg:col-start-2 lg:row-start-2 xl:col-start-1 xl:overflow-y-auto">
        <Scoreboard />
      </div>
      <div className="animate-rise [animation-delay:.05s] lg:col-start-1 lg:row-span-2 lg:row-start-2 xl:col-start-2 xl:row-span-1">
        <Board />
      </div>
      <div className="animate-rise [animation-delay:.15s] lg:col-start-2 lg:row-start-3 lg:min-h-0 xl:col-start-3 xl:row-start-2">
        <Chat />
      </div>
    </main>
  )
}

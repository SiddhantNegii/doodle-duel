'use client'

import { useState } from 'react'
import { idOf, useGame, useRouteGuard } from '@/contexts/gamecontext'
import { Avatar, ErrorBanner, Loading } from '@/components/ui'
import WordPacks from '@/components/lobby/wordpacks'

const MAX_PLAYERS = 8
const SETTINGS = [
  { key: 'rounds', label: 'Rounds', options: [1, 2, 3, 4, 5, 10], format: n => n, active: 'bg-magenta' },
  { key: 'drawingTime', label: 'Drawing time', options: [30, 45, 60, 90, 120], format: n => `${n}s`, active: 'bg-teal' }
]

export default function Lobby() {
  const { game, me, isHost, isOnline, startGame, updateSettings, togglePack, setAllPacks, setCustomWords } = useGame()
  const ready = useRouteGuard('/lobby')
  const [copied, setCopied] = useState(false)
  const [triedStart, setTriedStart] = useState(false)

  if (!ready) return <Loading />

  const canStart = game.players.filter(isOnline).length >= 2
  const noPacks = !game.settings.packs?.length
  const start = () => {
    setTriedStart(true)
    if (!noPacks) startGame()
  }
  const copyCode = async () => {
    await navigator.clipboard?.writeText(game.partyCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <main className="mx-auto max-w-6xl px-5 pb-8 pt-20 md:pb-12">
      <section className="panel mb-8 flex animate-rise flex-col items-start gap-6 p-6 md:flex-row md:items-center md:justify-between">
        <div>
          <span className="chip mb-3 bg-gold">Party lobby</span>
          <div className="flex flex-wrap items-center gap-4">
            <h1 className="font-display text-4xl uppercase tracking-wide md:text-5xl">Room code</h1>
            <div className="flex gap-2">
              {[...game.partyCode].map((ch, i) => (
                <span
                  key={i}
                  className="grid h-14 w-12 animate-pop place-items-center border-[3px] border-ink bg-ink font-display text-4xl text-gold shadow-hard md:h-16 md:w-14 md:text-5xl"
                  style={{ animationDelay: `${0.1 + i * 0.07}s` }}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>
        </div>
        <button onClick={copyCode} className="btn bg-gold text-lg">
          {copied ? 'Copied! ✓' : 'Copy code ⧉'}
        </button>
      </section>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section className="animate-rise [animation-delay:.1s]">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-3xl uppercase tracking-wide">Players</h2>
            <span className="label text-teal">{game.players.length} / {MAX_PLAYERS}</span>
          </div>
          <ul className="space-y-3">
            {game.players.map((p, i) => {
              const you = idOf(p) === idOf(me)
              return (
                <li key={idOf(p)} className={`panel flex animate-slide-in items-center gap-4 p-3 pr-5 transition-opacity duration-300 ${isOnline(p) ? '' : 'opacity-50'}`}>
                  <Avatar player={p} index={i} />
                  <span className="flex-1 truncate text-lg font-extrabold">{p.name}</span>
                  {!isOnline(p) && <span className="label text-haze/60">Offline</span>}
                  {you && <span className="chip bg-magenta">You</span>}
                  {p.isHost && <span className="chip bg-gold">♛ Host</span>}
                </li>
              )
            })}
            {game.players.length < MAX_PLAYERS && (
              <li className="flex items-center gap-3 border-[3px] border-dashed border-haze/20 p-4 text-haze/50">
                <span className="animate-blink">●</span> Waiting for players — share the code
              </li>
            )}
          </ul>
        </section>

        <aside className="flex animate-rise flex-col gap-6 [animation-delay:.18s]">
          <section className="panel p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="font-display text-2xl uppercase tracking-wide">Match settings</h2>
              {!isHost && <span className="label text-haze/50">Host only</span>}
            </div>
            {SETTINGS.map(({ key, label, options, format, active }) => (
              <div key={key} className="mb-5 last:mb-0">
                <p className="label mb-2 text-haze/70">{label}</p>
                <div className="grid auto-cols-fr grid-flow-col gap-2">
                  {options.map(n => {
                    const selected = game.settings[key] === n
                    return (
                      <button
                        key={n}
                        disabled={!isHost}
                        onClick={() => updateSettings({ [key]: n })}
                        className={`border-[3px] border-ink px-1 py-2 font-display text-xl transition-[transform,background-color,box-shadow] duration-150 ${
                          selected ? `${active} -translate-y-0.5 text-ink shadow-hard` : 'bg-panel-hi text-haze enabled:hover:-translate-y-0.5 enabled:hover:bg-violet'
                        } disabled:cursor-default`}
                      >
                        {format(n)}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </section>

          {isHost ? (
            <button onClick={start} disabled={!canStart} className="btn bg-gold py-5 text-3xl shadow-hard-lg">
              ⚡ Start game
            </button>
          ) : (
            <div className="panel flex items-center justify-center gap-3 p-5 font-display text-xl uppercase tracking-wide text-teal">
              <span className="animate-blink">●</span> Waiting for host to start
            </div>
          )}
          {!canStart && <p className="text-center text-sm text-haze/60">At least 2 online players are needed to start.</p>}
          {isHost && triedStart && noPacks && <ErrorBanner>Pick at least one word pack to start.</ErrorBanner>}
        </aside>
      </div>

      <WordPacks game={game} isHost={isHost} togglePack={togglePack} setAllPacks={setAllPacks} setCustomWords={setCustomWords} />
    </main>
  )
}

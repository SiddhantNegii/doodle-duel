'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { pathFor, useGame } from '@/contexts/gamecontext'
import { ErrorBanner, Logo } from '@/components/ui'

const STEPS = [
  { title: 'Pick a word', text: 'The drawer chooses one of three secret words.', color: 'bg-magenta' },
  { title: 'Sketch fast', text: 'Everyone else watches the ink land live and races to guess.', color: 'bg-teal' },
  { title: 'Score big', text: 'Faster guesses earn more. The drawer scores for every solver.', color: 'bg-gold' }
]

export default function Home() {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [formError, setFormError] = useState('')
  const router = useRouter()
  const { game, me, createParty, joinParty, leaveGame, isLoading, error } = useGame()
  const activePath = pathFor(game, me)
  const creating = !code

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return setFormError('Enter a name to play.')
    if (!creating && code.length !== 4) return setFormError('Party codes are 4 characters.')
    setFormError('')
    try {
      await (creating ? createParty(name.trim()) : joinParty(name.trim(), code))
      router.push(activePath === '/' ? '/lobby' : activePath)
    } catch {}
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center gap-12 px-5 py-12">
      <header className="animate-rise text-center">
        <span className="chip mb-5 bg-teal">Real-time drawing showdown</span>
        <Logo />
        <p className="mt-5 inline-block -rotate-2 border-[3px] border-ink bg-gold px-5 py-2 font-display text-2xl uppercase tracking-wider text-ink shadow-hard">
          Draw. Guess. Win.
        </p>
      </header>

      {activePath !== '/' && (
        <div className="panel flex w-full max-w-md animate-rise flex-wrap items-center gap-3 border-teal p-4">
          <p className="flex-1 font-bold">
            You&apos;re in party <span className="font-display text-xl tracking-widest text-gold">{game.partyCode}</span> as {me.name}
          </p>
          <button type="button" onClick={() => router.push(activePath)} className="btn bg-teal px-4 py-2 text-base">Back to game</button>
          <button type="button" onClick={leaveGame} className="label text-haze/60 underline underline-offset-4">Leave</button>
        </div>
      )}

      <form onSubmit={submit} className="paper relative w-full max-w-md -rotate-1 animate-rise p-7 shadow-hard-lg [animation-delay:.1s]">
        <span aria-hidden className="absolute -top-3 left-8 h-6 w-24 rotate-[-4deg] bg-gold/80" />
        <h2 className="font-display text-3xl uppercase tracking-wide">Enter the arena</h2>
        <p className="mb-6 text-sm font-semibold text-ink/60">Leave the code blank to start a new party.</p>

        <label className="label mb-2 block" htmlFor="name">Your name</label>
        <input id="name" className="input mb-5" value={name} maxLength={16} placeholder="e.g. InkSlinger" onChange={e => setName(e.target.value)} />

        <label className="label mb-2 block" htmlFor="code">Party code</label>
        <input
          id="code"
          className="input mb-6 text-center font-display text-3xl tracking-[0.5em]"
          value={code}
          maxLength={4}
          placeholder="ABCD"
          autoComplete="off"
          onChange={e => setCode(e.target.value.replace(/[^a-z0-9]/gi, '').toUpperCase())}
        />

        <button type="submit" disabled={isLoading} className={`btn w-full py-4 text-2xl ${creating ? 'bg-magenta hover:bg-teal' : 'bg-teal hover:bg-magenta'}`}>
          {isLoading ? 'Connecting…' : creating ? 'Create new game 💣' : 'Join game ⚡'}
        </button>

        <div className="mt-5 empty:hidden">
          <ErrorBanner>{formError || error}</ErrorBanner>
        </div>
      </form>

      <ol className="grid w-full gap-5 md:grid-cols-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="panel animate-rise p-5" style={{ animationDelay: `${0.2 + i * 0.08}s` }}>
            <div className="mb-3 flex items-center gap-3">
              <span className={`grid h-10 w-10 place-items-center border-[3px] border-ink font-display text-xl text-ink ${step.color}`}>{i + 1}</span>
              <h3 className="font-display text-2xl uppercase tracking-wide">{step.title}</h3>
            </div>
            <p className="text-sm text-haze/70">{step.text}</p>
          </li>
        ))}
      </ol>
    </main>
  )
}

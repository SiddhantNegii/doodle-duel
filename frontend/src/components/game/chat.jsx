'use client'

import { useEffect, useRef, useState } from 'react'
import { idOf, useGame } from '@/contexts/gamecontext'

const NOTICE_STYLES = {
  correct: 'bg-lime',
  close: 'bg-gold',
  turn: 'bg-teal'
}

function Message({ message, players, meId }) {
  if (NOTICE_STYLES[message.kind]) {
    return (
      <li className={`animate-pop border-2 border-ink px-3 py-1.5 text-center font-display uppercase tracking-wide text-ink ${NOTICE_STYLES[message.kind]}`}>
        {message.text}
      </li>
    )
  }
  const mine = message.senderId === meId
  const name = mine ? 'You' : players.find(p => idOf(p) === message.senderId)?.name || 'Player'
  return (
    <li className={`flex animate-slide-in flex-col ${mine ? 'items-end' : 'items-start'}`}>
      <span className="label mb-0.5 text-[10px] text-haze/50">
        {name}{message.kind === 'solver' && <span className="text-lime"> · solvers only</span>}
      </span>
      <span className={`max-w-[90%] break-words border-2 border-ink px-3 py-1.5 font-semibold text-ink shadow-hard-sm ${
        message.kind === 'solver' ? 'bg-lime' : mine ? 'bg-magenta' : 'bg-paper'
      }`}>
        {message.text}
      </span>
    </li>
  )
}

export default function Chat() {
  const { game, me, messages, isDrawer, hasGuessed, sendMessage } = useGame()
  const [text, setText] = useState('')
  const listRef = useRef(null)
  const drawing = game.status === 'playing' && game.phase === 'drawing'
  const locked = isDrawer && drawing

  useEffect(() => {
    if (locked) setText('')
  }, [locked])

  useEffect(() => {
    const list = listRef.current
    list.scrollTo({ top: list.scrollHeight, behavior: 'smooth' })
  }, [messages.length])

  const submit = (e) => {
    e.preventDefault()
    if (!text.trim() || locked) return
    sendMessage(text)
    setText('')
  }

  const placeholder = locked ? "You're drawing — no hints!" : hasGuessed ? 'Chat with other solvers…' : drawing ? 'Type your guess…' : 'Say something…'

  return (
    <section className="panel flex min-h-[320px] flex-col lg:h-full lg:min-h-0">
      <h2 className="flex items-center justify-between border-b-[3px] border-ink px-4 py-3 font-display text-2xl uppercase tracking-wide">
        Battle chat <span className="label flex items-center gap-1.5 text-teal"><span className="h-2 w-2 animate-blink rounded-full bg-teal" /> Live</span>
      </h2>
      <ul ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain p-4">
        {messages.length === 0 && <li className="text-center text-sm text-haze/40">Guesses and chat show up here.</li>}
        {messages.map(m => <Message key={m.id} message={m} players={game.players} meId={idOf(me)} />)}
      </ul>
      <form onSubmit={submit} className="flex gap-2 border-t-[3px] border-ink p-3">
        <input
          className={`input min-w-0 py-2 text-base ${hasGuessed ? 'border-lime' : ''}`}
          value={text}
          maxLength={120}
          disabled={locked}
          placeholder={placeholder}
          onChange={e => setText(e.target.value)}
        />
        <button type="submit" disabled={locked || !text.trim()} className="btn bg-teal px-4 py-2 text-lg">Send</button>
      </form>
    </section>
  )
}

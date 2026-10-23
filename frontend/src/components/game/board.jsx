'use client'

import { useEffect } from 'react'
import { useGame } from '@/contexts/gamecontext'
import useCanvas, { COLORS, SIZES } from '@/hooks/usecanvas'
import { DifficultyChip } from '@/components/ui'
import Explosion from '@/components/game/explosion'

function ToolButton({ active, onClick, label, children }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      onClick={onClick}
      className={`grid h-10 min-w-10 place-items-center border-[3px] border-ink px-2 font-bold text-ink transition-transform duration-150 hover:-translate-y-0.5 ${
        active ? 'bg-teal shadow-hard-sm' : 'bg-paper'
      }`}
    >
      {children}
    </button>
  )
}

function Toolbar({ tool, setTool, undo, clear }) {
  return (
    <div className="panel flex animate-rise flex-wrap items-center gap-3 p-3">
      <div className="flex flex-wrap gap-1.5">
        {COLORS.map(color => {
          const active = !tool.erase && tool.color === color
          return (
            <button
              key={color}
              type="button"
              aria-label={`Color ${color}`}
              onClick={() => setTool({ ...tool, color, erase: false })}
              className={`h-8 w-8 border-[3px] border-ink transition-transform duration-150 ${active ? '-translate-y-1 scale-110 ring-2 ring-paper ring-offset-2 ring-offset-panel' : 'hover:-translate-y-0.5'}`}
              style={{ backgroundColor: color }}
            />
          )
        })}
      </div>
      <div className="flex gap-1.5">
        {SIZES.map(size => (
          <ToolButton key={size} label={`Brush ${size}`} active={tool.size === size} onClick={() => setTool({ ...tool, size })}>
            <span className="rounded-full bg-ink" style={{ width: size * 0.9 + 3, height: size * 0.9 + 3 }} />
          </ToolButton>
        ))}
      </div>
      <div className="ml-auto flex gap-1.5">
        <ToolButton label="Eraser" active={tool.erase} onClick={() => setTool({ ...tool, erase: !tool.erase })}>⌫</ToolButton>
        <ToolButton label="Undo (Ctrl+Z)" onClick={undo}>↶</ToolButton>
        <button type="button" onClick={clear} className="btn bg-blood px-3 py-1.5 text-base text-white">Clear</button>
      </div>
    </div>
  )
}

function Overlay({ children, tone = 'bg-violet/90', delay = 0 }) {
  return (
    <div className={`absolute inset-0 grid animate-[rise_.3s_ease-out_both] place-items-center p-6 text-center ${tone}`} style={{ animationDelay: `${delay}s` }}>
      <div>{children}</div>
    </div>
  )
}

export default function Board() {
  const { game, socket, isDrawer, reveal, timer, chooseWord } = useGame()
  const drawing = game.phase === 'drawing'
  const canDraw = isDrawer && drawing && !reveal
  const exploded = reveal?.reason === 'timeout'
  const { canvasRef, tool, setTool, undo, clear } = useCanvas(socket, canDraw)

  useEffect(() => {
    if (!canDraw) return
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        undo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  let overlay = null
  if (reveal) {
    overlay = (
      <Overlay delay={exploded ? 0.75 : 0} tone="bg-ink/85 bg-[repeating-conic-gradient(from_0deg,rgba(255,197,49,.08)_0_8deg,transparent_8deg_16deg)]">
        {exploded && <p className="mb-2 font-display text-3xl uppercase tracking-wide text-blood drop-shadow-[3px_3px_0_#0B0614]">Time&apos;s up!</p>}
        <p className="label mb-3 flex items-center justify-center gap-3 text-teal">The word was <DifficultyChip level={reveal.difficulty} /></p>
        <p style={{ animationDelay: `${exploded ? 0.8 : 0}s` }} className="animate-slam font-display text-6xl uppercase tracking-wide text-gold drop-shadow-[5px_5px_0_#0B0614] md:text-8xl">{reveal.word}</p>
        <p className="mt-5 animate-rise font-bold text-haze/80 [animation-delay:.4s]">
          {reveal.guessed ? `${reveal.guessed} player${reveal.guessed > 1 ? 's' : ''} cracked it` : 'Nobody got it!'}
        </p>
      </Overlay>
    )
  } else if (!drawing && isDrawer) {
    overlay = (
      <Overlay>
        <p className="font-display text-3xl uppercase tracking-wide text-haze md:text-5xl">Pick your word</p>
        <p className="mb-6 mt-1 text-sm text-haze/60">Harder words score more for everyone · auto-picks in {timer.left}s</p>
        <div className="flex flex-wrap justify-center gap-4">
          {game.wordChoices.map(({ word, difficulty }, i) => (
            <button
              key={word}
              onClick={() => chooseWord(word)}
              className="btn animate-pop flex-col gap-2 bg-paper px-5 py-3 hover:bg-gold"
              style={{ animationDelay: `${0.1 + i * 0.08}s` }}
            >
              <DifficultyChip level={difficulty} />
              <span className="text-xl md:text-2xl">{word}</span>
            </button>
          ))}
        </div>
      </Overlay>
    )
  } else if (!drawing) {
    overlay = (
      <Overlay>
        <p className="font-display text-4xl uppercase tracking-wide text-haze md:text-5xl">
          {game.currentDrawer?.name} is choosing<span className="animate-blink">…</span>
        </p>
        <p className="mt-2 text-sm text-haze/60">Get ready to guess</p>
      </Overlay>
    )
  }

  return (
    <section className="flex flex-col gap-3">
      <div
        className={`relative mx-auto aspect-[4/3] w-full max-w-[calc((100vh-13rem)*4/3)] overflow-hidden border-4 border-ink bg-paper shadow-hard-lg ${exploded ? 'animate-quake' : ''}`}
      >
        <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full touch-none ${canDraw ? 'cursor-crosshair' : ''}`} />
        {overlay}
        {exploded && <Explosion />}
      </div>
      {canDraw ? (
        <Toolbar tool={tool} setTool={setTool} undo={undo} clear={clear} />
      ) : (
        <p className="py-2 text-center text-sm font-semibold text-haze/50">
          {isDrawer ? 'Your turn is up next.' : 'Type your guesses in the chat — faster answers score more.'}
        </p>
      )}
    </section>
  )
}

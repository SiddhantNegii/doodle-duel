'use client'

import { useEffect, useRef, useState } from 'react'

const LEVELS = ['easy', 'medium', 'hard']
const TEMPLATE = 'data:text/csv;charset=utf-8,' + encodeURIComponent('word,difficulty\nour dog,easy\ninside joke,medium\nroad trip 2019,hard\n')

export function parseWords(text) {
  const rows = text
    .split(/\r?\n/)
    .map(row => row.split(/[,;\t]/).map(cell => cell.trim().replace(/^"|"$/g, '')).filter(Boolean))
    .filter(row => row.length)

  return rows.flatMap((cells, i) => {
    if (i === 0 && /^words?$/i.test(cells[0])) return []
    if (cells.length === 2 && LEVELS.includes(cells[1].toLowerCase())) {
      return [{ word: cells[0], difficulty: cells[1].toLowerCase() }]
    }
    return cells.map(word => ({ word }))
  })
}

function PackTile({ selected, disabled, onClick, emoji, name, detail, delay }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${name}, ${detail}`}
      style={{ animationDelay: `${delay}s` }}
      className={`relative flex animate-pop flex-col items-start border-[3px] border-ink p-3 text-left transition-[transform,background-color,box-shadow] duration-150 disabled:cursor-default ${
        selected ? '-translate-y-0.5 bg-teal text-ink shadow-hard' : 'bg-panel-hi text-haze enabled:hover:-translate-y-0.5 enabled:hover:bg-violet'
      }`}
    >
      {selected && <span className="absolute right-2 top-1.5 font-display text-lg">✓</span>}
      <span className="text-2xl">{emoji}</span>
      <span className="mt-1 font-display text-lg uppercase leading-tight tracking-wide">{name}</span>
      <span className={`text-xs font-bold ${selected ? 'text-ink/70' : 'text-haze/50'}`}>{detail}</span>
    </button>
  )
}

function CustomEditor({ onSave, onClose, count }) {
  const [text, setText] = useState('')
  const fileRef = useRef(null)
  const parsed = parseWords(text)

  const loadFile = async (e) => {
    const file = e.target.files?.[0]
    if (file) setText(await file.text())
    e.target.value = ''
  }

  return (
    <div className="paper mt-4 animate-rise p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display text-2xl uppercase tracking-wide">Custom words</h3>
        <a href={TEMPLATE} download="doodlebomb-words.csv" className="label text-magenta underline underline-offset-4">Download template</a>
      </div>
      <p className="mb-3 text-sm font-semibold text-ink/60">
        Paste words separated by commas or new lines, or upload a CSV. Add an optional second column with
        <b> easy</b>, <b>medium</b> or <b>hard</b>. Up to 500 words.
      </p>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        rows={5}
        placeholder={'our dog, office printer, grandma\'s soup\nmovie night,hard'}
        className="input resize-y font-semibold"
      />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input ref={fileRef} type="file" accept=".csv,.txt,text/csv,text/plain" onChange={loadFile} className="hidden" />
        <button type="button" onClick={() => fileRef.current.click()} className="btn bg-paper px-4 py-2 text-base">Upload CSV</button>
        <span className="flex-1 text-sm font-bold text-ink/60">{parsed.length ? `${parsed.length} words detected` : count ? `${count} words saved` : ''}</span>
        {count > 0 && <button type="button" onClick={() => onSave([])} className="btn bg-blood px-4 py-2 text-base text-white">Remove all</button>}
        <button type="button" onClick={onClose} className="btn bg-paper px-4 py-2 text-base">Close</button>
        <button
          type="button"
          disabled={!parsed.length}
          onClick={() => { onSave(parsed); setText('') }}
          className="btn bg-magenta px-4 py-2 text-base"
        >
          Save words
        </button>
      </div>
    </div>
  )
}

export default function WordPacks({ game, isHost, togglePack, setAllPacks, setCustomWords }) {
  const [catalog, setCatalog] = useState([])
  const [loadError, setLoadError] = useState(false)
  const [editing, setEditing] = useState(false)
  const selected = game.settings.packs || []
  const customCount = game.customWordCount || 0

  useEffect(() => {
    fetch('/api/packs')
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(setCatalog)
      .catch(() => setLoadError(true))
  }, [])

  const allSelected = catalog.length > 0 && catalog.every(p => selected.includes(p.id))
  const total = catalog.filter(p => selected.includes(p.id)).reduce((sum, p) => sum + p.count, 0) + (selected.includes('custom') ? customCount : 0)

  return (
    <section className="panel mt-8 animate-rise p-6 [animation-delay:.25s]">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-3xl uppercase tracking-wide">Word packs</h2>
          <p className="text-sm text-haze/60">{isHost ? 'Mix any themes. Each turn offers one easy, one medium and one hard word.' : 'The host picks the themes for this match.'}</p>
        </div>
        <div className="flex items-center gap-4">
          {isHost && catalog.length > 0 && (
            <>
              <button type="button" onClick={() => setAllPacks(true)} disabled={allSelected} className="label text-teal underline underline-offset-4 disabled:no-underline disabled:opacity-40">Select all</button>
              <button type="button" onClick={() => setAllPacks(false)} disabled={!selected.length} className="label text-magenta underline underline-offset-4 disabled:no-underline disabled:opacity-40">Deselect all</button>
            </>
          )}
          <span className={`label ${total ? 'text-gold' : 'text-blood'}`}>{total.toLocaleString()} words in play</span>
        </div>
      </div>
      {loadError && (
        <p className="mb-4 border-[3px] border-ink bg-blood px-4 py-3 font-bold text-white">
          Couldn&apos;t load the word packs. Restart the server and refresh this page.
        </p>
      )}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <PackTile
          emoji="📝"
          name="Custom"
          detail={customCount ? `${customCount} words` : isHost ? 'Add your own' : 'None added'}
          selected={selected.includes('custom')}
          disabled={!isHost}
          delay={0.3}
          onClick={() => (customCount && !editing ? togglePack('custom') : setEditing(true))}
        />
        {catalog.map((pack, i) => (
          <PackTile
            key={pack.id}
            {...pack}
            detail={`${pack.count} words`}
            selected={selected.includes(pack.id)}
            disabled={!isHost}
            delay={0.33 + i * 0.03}
            onClick={() => togglePack(pack.id)}
          />
        ))}

      </div>
      {isHost && (
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={() => setEditing(!editing)} className="label text-magenta underline underline-offset-4">
            {editing ? 'Hide custom words' : customCount ? 'Edit custom words' : 'Add custom words'}
          </button>
        </div>
      )}
      {isHost && editing && (
        <CustomEditor
          count={customCount}
          onClose={() => setEditing(false)}
          onSave={(words) => { setCustomWords(words); if (!words.length) setEditing(false) }}
        />
      )}
    </section>
  )
}

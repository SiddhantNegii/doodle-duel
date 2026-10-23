const SPIKES = 18

const star = (outer, inner) =>
  Array.from({ length: SPIKES * 2 }, (_, i) => {
    const radius = i % 2 ? inner : outer
    const angle = (Math.PI * i) / SPIKES - Math.PI / 2
    return `${100 + radius * Math.cos(angle)},${100 + radius * Math.sin(angle)}`
  }).join(' ')

const DEBRIS = [
  { dx: '-46vmin', dy: '-30vmin', spin: '-260deg', color: 'bg-magenta', size: 'h-5 w-5' },
  { dx: '40vmin', dy: '-34vmin', spin: '300deg', color: 'bg-gold', size: 'h-6 w-3' },
  { dx: '-38vmin', dy: '28vmin', spin: '200deg', color: 'bg-teal', size: 'h-4 w-6' },
  { dx: '44vmin', dy: '26vmin', spin: '-220deg', color: 'bg-lime', size: 'h-5 w-5' },
  { dx: '6vmin', dy: '-44vmin', spin: '180deg', color: 'bg-paper', size: 'h-3 w-6' },
  { dx: '-8vmin', dy: '42vmin', spin: '-160deg', color: 'bg-magenta', size: 'h-6 w-4' },
  { dx: '-52vmin', dy: '-4vmin', spin: '120deg', color: 'bg-gold', size: 'h-4 w-4' },
  { dx: '50vmin', dy: '2vmin', spin: '-140deg', color: 'bg-teal', size: 'h-5 w-3' }
]

export default function Explosion() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 grid place-items-center overflow-hidden">
      <span className="absolute font-black text-[clamp(4rem,16vmin,9rem)] leading-none text-magenta opacity-0 [animation:slam_.6s_cubic-bezier(.2,.8,.2,1)_.05s_both,whiteout_.5s_ease-in_.9s_both] [-webkit-text-stroke:3px_#0B0614]">
        ドカーン
      </span>
      <span className="absolute h-[40vmin] w-[40vmin] animate-shockwave rounded-full border-[10px] border-gold" />
      <span className="absolute h-[40vmin] w-[40vmin] animate-shockwave rounded-full border-[6px] border-paper [animation-delay:.12s]" />
      <svg viewBox="0 0 200 200" className="absolute h-[70vmin] w-[70vmin] animate-burst">
        <polygon points={star(98, 62)} fill="#FFC531" stroke="#0B0614" strokeWidth="4" strokeLinejoin="round" />
        <polygon points={star(70, 44)} fill="#FF2E88" stroke="#0B0614" strokeWidth="3" strokeLinejoin="round" />
        <text x="100" y="114" textAnchor="middle" className="font-display" fontSize="44" fill="#FFF6E5" stroke="#0B0614" strokeWidth="2" paintOrder="stroke">
          BOOM!
        </text>
      </svg>
      {DEBRIS.map((piece, i) => (
        <span
          key={i}
          className={`absolute animate-debris border-2 border-ink ${piece.color} ${piece.size}`}
          style={{ '--dx': piece.dx, '--dy': piece.dy, '--spin': piece.spin, animationDelay: `${0.05 + (i % 3) * 0.04}s` }}
        />
      ))}
      <span className="absolute inset-0 animate-whiteout bg-paper" />
    </div>
  )
}

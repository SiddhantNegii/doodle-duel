const GLYPHS = [
  { text: 'ドドド', className: 'left-[4%] top-[12%] text-magenta rotate-[-12deg]' },
  { text: 'ゴゴゴ', className: 'right-[3%] top-[38%] text-teal rotate-[8deg] [animation-delay:-6s]' },
  { text: 'バーン', className: 'left-[18%] bottom-[6%] text-gold rotate-[-4deg] [animation-delay:-11s]' }
]

export default function Backdrop() {
  return (
    <div aria-hidden className="halftone pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -left-1/4 top-0 h-full w-[150%] bg-[repeating-linear-gradient(115deg,transparent_0_90px,rgba(255,46,136,0.035)_90px_92px)]" />
      {GLYPHS.map(({ text, className }) => (
        <span
          key={text}
          className={`absolute select-none whitespace-nowrap text-[clamp(5rem,14vw,13rem)] font-black leading-none opacity-[0.06] will-change-transform animate-drift ${className}`}
        >
          {text}
        </span>
      ))}
    </div>
  )
}

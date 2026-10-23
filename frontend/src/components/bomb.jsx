const FUSE = { start: [68, 26], control: [82, 2], end: [97, 14] }

const pointOnFuse = (t) => {
  const { start, control, end } = FUSE
  const at = (i) => (1 - t) ** 2 * start[i] + 2 * (1 - t) * t * control[i] + t ** 2 * end[i]
  return [at(0), at(1)]
}

export default function Bomb({ fuse = 1, lit = true, urgent = false, label, className = '' }) {
  const [sx, sy] = pointOnFuse(Math.max(0, Math.min(1, fuse)))
  const { start, control, end } = FUSE

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden={!label} role={label ? 'img' : undefined} aria-label={label}>
      <path
        d={`M${start} Q${control} ${end}`}
        pathLength="100"
        style={{ strokeDasharray: `${fuse * 100} 100` }}
        fill="none"
        stroke="#D9B98A"
        strokeWidth="5"
        strokeLinecap="round"
        className="transition-[stroke-dasharray] duration-1000 ease-linear"
      />
      <rect x="56" y="20" width="18" height="13" rx="2" transform="rotate(38 65 26)" fill="#2E2737" stroke="#0B0614" strokeWidth="3" />
      <circle cx="44" cy="60" r="33" fill={urgent ? '#E5243B' : '#0B0614'} stroke="#0B0614" strokeWidth="3" className="transition-[fill] duration-300" />
      <ellipse cx="31" cy="46" rx="9" ry="5" transform="rotate(-35 31 46)" fill="#FFF6E5" opacity="0.35" />
      {label && (
        <text x="44" y="71" textAnchor="middle" className="font-display" fontSize="30" fill="#FFF6E5">{label}</text>
      )}
      {lit && fuse > 0 && (
        <g style={{ transform: `translate(${sx}px, ${sy}px)` }} className="transition-transform duration-1000 ease-linear">
          <g className="animate-spark [transform-box:fill-box] [transform-origin:center]">
            <polygon points="0,-10 3,-3 10,0 3,3 0,10 -3,3 -10,0 -3,-3" fill="#FFC531" stroke="#0B0614" strokeWidth="1.5" />
            <circle r="3" fill="#FF2E88" />
          </g>
        </g>
      )}
    </svg>
  )
}

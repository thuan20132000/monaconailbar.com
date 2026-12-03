import type { SeasonTheme } from '@/lib/theme'

const FLAKES = [
  { left: '3%', delay: '0s', duration: '16s', size: 3, drift: '18px', opacity: 0.85 },
  { left: '8%', delay: '4s', duration: '20s', size: 5, drift: '-22px', opacity: 0.55 },
  { left: '14%', delay: '1.5s', duration: '18s', size: 2, drift: '12px', opacity: 0.7 },
  { left: '19%', delay: '8s', duration: '22s', size: 4, drift: '-16px', opacity: 0.4 },
  { left: '25%', delay: '2s', duration: '15s', size: 3, drift: '24px', opacity: 0.75 },
  { left: '31%', delay: '6s', duration: '19s', size: 6, drift: '-10px', opacity: 0.35 },
  { left: '37%', delay: '0.8s', duration: '21s', size: 2, drift: '14px', opacity: 0.6 },
  { left: '43%', delay: '5s', duration: '17s', size: 4, drift: '-20px', opacity: 0.5 },
  { left: '49%', delay: '9s', duration: '23s', size: 3, drift: '16px', opacity: 0.65 },
  { left: '55%', delay: '3s', duration: '16s', size: 5, drift: '-14px', opacity: 0.4 },
  { left: '61%', delay: '7s', duration: '20s', size: 2, drift: '20px', opacity: 0.8 },
  { left: '67%', delay: '1s', duration: '18s', size: 4, drift: '-18px', opacity: 0.45 },
  { left: '73%', delay: '10s', duration: '22s', size: 3, drift: '12px', opacity: 0.6 },
  { left: '79%', delay: '2.5s', duration: '15s', size: 6, drift: '-24px', opacity: 0.3 },
  { left: '85%', delay: '6.5s', duration: '19s', size: 2, drift: '10px', opacity: 0.75 },
  { left: '91%', delay: '4.5s', duration: '21s', size: 4, drift: '-12px', opacity: 0.5 },
  { left: '96%', delay: '8.5s', duration: '17s', size: 3, drift: '16px', opacity: 0.55 },
  { left: '47%', delay: '12s', duration: '24s', size: 2, drift: '-8px', opacity: 0.7 },
] as const

const DECOR = [
  { left: '4%', delay: '0s', duration: '16s', size: 52, drift: '48px', spin: '280deg', sway: '3.4s', kind: 'tree' },
  { left: '15%', delay: '2.2s', duration: '18s', size: 40, drift: '-36px', spin: '-240deg', sway: '3.6s', kind: 'cane' },
  { left: '27%', delay: '4.4s', duration: '17s', size: 34, drift: '28px', spin: '200deg', sway: '4s', kind: 'ornament' },
  { left: '38%', delay: '1s', duration: '19s', size: 46, drift: '-52px', spin: '-300deg', sway: '3.2s', kind: 'tree' },
  { left: '50%', delay: '3.4s', duration: '15s', size: 32, drift: '32px', spin: '160deg', sway: '3.5s', kind: 'star' },
  { left: '61%', delay: '5.6s', duration: '18s', size: 42, drift: '-30px', spin: '-180deg', sway: '4.2s', kind: 'cane' },
  { left: '72%', delay: '0.6s', duration: '17s', size: 48, drift: '40px', spin: '320deg', sway: '3.3s', kind: 'tree' },
  { left: '83%', delay: '3s', duration: '16s', size: 32, drift: '-24px', spin: '-220deg', sway: '3.8s', kind: 'ornament' },
  { left: '93%', delay: '6.2s', duration: '20s', size: 28, drift: '20px', spin: '140deg', sway: '4s', kind: 'star' },
  { left: '22%', delay: '7.4s', duration: '19s', size: 36, drift: '-40px', spin: '-260deg', sway: '3.7s', kind: 'cane' },
] as const

function Tree() {
  return (
    <svg viewBox="0 0 32 40" className="h-full w-full" fill="none">
      <path d="M16 1 L26 16 H21 L28 28 H4 L11 16 H6 Z" fill="#1B5E45" />
      <rect x="13" y="28" width="6" height="8" rx="1" fill="#6B3E26" />
      <path d="M16 0 L14.2 3.4 H17.8 Z" fill="#D4AF5A" />
      <circle cx="12" cy="18" r="1.6" fill="#9E3B45" />
      <circle cx="20" cy="23" r="1.6" fill="#D4AF5A" />
      <circle cx="15" cy="25" r="1.3" fill="#C5D8E4" />
    </svg>
  )
}

function CandyCane() {
  const d = 'M25 18a9 9 0 0 0-18 0v28'
  return (
    <svg viewBox="0 0 36 56" className="h-full w-full">
      <path d={d} stroke="#7A1020" strokeWidth="15" strokeLinecap="round" fill="none" />
      <path d={d} stroke="#E10600" strokeWidth="12" strokeLinecap="round" fill="none" />
      <path
        d={d}
        stroke="#fff"
        strokeWidth="12"
        strokeLinecap="butt"
        strokeDasharray="7 7"
        strokeDashoffset="3"
        fill="none"
      />
    </svg>
  )
}

function Ornament() {
  return (
    <svg viewBox="0 0 24 32" className="h-full w-full">
      <rect x="10" y="1" width="4" height="4" rx="1" fill="#D4AF5A" />
      <circle cx="12" cy="18" r="9" fill="#9E3B45" />
      <path d="M7 15a6 6 0 0 1 8-4" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.2" fill="none" />
    </svg>
  )
}

function Star() {
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full">
      <path d="M12 1.5 14.8 8.6 22.4 9.2 16.7 14.1 18.5 21.5 12 17.6 5.5 21.5 7.3 14.1 1.6 9.2 9.2 8.6 Z" fill="#D4AF5A" />
    </svg>
  )
}

function Decor({ kind }: { kind: (typeof DECOR)[number]['kind'] }) {
  if (kind === 'tree') return <Tree />
  if (kind === 'cane') return <CandyCane />
  if (kind === 'ornament') return <Ornament />
  return <Star />
}

export default function Snowfall({ theme }: { theme: SeasonTheme }) {
  if (theme !== 'winter') return null

  return (
    <div aria-hidden className="snowfall pointer-events-none fixed inset-0 z-40 overflow-hidden">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          className="snowflake absolute"
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            ['--snow-drift' as string]: flake.drift,
          }}
        />
      ))}
      {DECOR.map((piece, i) => (
        <span
          key={piece.kind + i}
          className="falling-leaf absolute"
          style={{
            left: piece.left,
            width: piece.size,
            height: piece.size * (piece.kind === 'cane' ? 1.5 : 1.15),
            filter: 'drop-shadow(0 2px 2px rgb(12 36 28 / 0.35))',
            animationDuration: piece.duration,
            animationDelay: piece.delay,
            ['--leaf-drift' as string]: piece.drift,
            ['--leaf-spin' as string]: piece.spin,
          }}
        >
          <span className="leaf-sway block h-full w-full" style={{ animationDuration: piece.sway }}>
            <Decor kind={piece.kind} />
          </span>
        </span>
      ))}
    </div>
  )
}

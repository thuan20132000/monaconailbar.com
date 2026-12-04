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
  { left: '6%', delay: '0s', duration: '16s', size: 28, drift: '40px', spin: '200deg', sway: '3.6s', kind: 'star' },
  { left: '18%', delay: '2.4s', duration: '18s', size: 34, drift: '-32px', spin: '-180deg', sway: '4s', kind: 'ball', color: '#E10600' },
  { left: '31%', delay: '4.8s', duration: '17s', size: 26, drift: '28px', spin: '160deg', sway: '3.4s', kind: 'star' },
  { left: '44%', delay: '1.2s', duration: '19s', size: 32, drift: '-44px', spin: '-220deg', sway: '3.8s', kind: 'ball', color: '#D4AF5A' },
  { left: '57%', delay: '3.6s', duration: '15s', size: 24, drift: '24px', spin: '140deg', sway: '3.5s', kind: 'star' },
  { left: '70%', delay: '6s', duration: '18s', size: 36, drift: '-28px', spin: '-160deg', sway: '4.2s', kind: 'ball', color: '#1B5E45' },
  { left: '82%', delay: '2s', duration: '16s', size: 22, drift: '20px', spin: '180deg', sway: '3.3s', kind: 'star' },
  { left: '93%', delay: '5.2s', duration: '20s', size: 30, drift: '-18px', spin: '-200deg', sway: '3.9s', kind: 'ball', color: '#C5D8E4' },
] as const

function Ornament({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 24 32" className="h-full w-full">
      <rect x="10" y="1" width="4" height="4" rx="1" fill="#D4AF5A" />
      <circle cx="12" cy="18" r="9" fill={color} />
      <path d="M7 15a6 6 0 0 1 8-4" stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" fill="none" />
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

function Decor({ piece }: { piece: (typeof DECOR)[number] }) {
  if (piece.kind === 'ball') return <Ornament color={piece.color} />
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
            height: piece.size * (piece.kind === 'ball' ? 1.3 : 1),
            filter: 'drop-shadow(0 2px 2px rgb(12 36 28 / 0.35))',
            animationDuration: piece.duration,
            animationDelay: piece.delay,
            ['--leaf-drift' as string]: piece.drift,
            ['--leaf-spin' as string]: piece.spin,
          }}
        >
          <span className="leaf-sway block h-full w-full" style={{ animationDuration: piece.sway }}>
            <Decor piece={piece} />
          </span>
        </span>
      ))}
    </div>
  )
}

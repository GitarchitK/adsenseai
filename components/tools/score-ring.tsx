import { scoreBand } from '@/lib/seo/scoring'
import { BAND } from './status'

/** Circular 0–100 score with its band label underneath. */
export function ScoreRing({ score, size = 112, label = 'Score' }: { score: number; size?: number; label?: string }) {
  const band = BAND[scoreBand(score)]
  const stroke = 8
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - Math.max(0, Math.min(100, score)) / 100)

  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-muted" />
          <circle
            cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
            strokeDasharray={circ} strokeDashoffset={offset}
            className={`${band.stroke} transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-semibold tabular-nums text-foreground">{score}</span>
          <span className="text-xs text-muted-foreground">of 100</span>
        </div>
      </div>
      <p className={`text-sm font-medium ${band.text}`}>
        <span className="sr-only">{label}: {score} out of 100, </span>
        {band.label}
      </p>
    </div>
  )
}

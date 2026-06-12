import type { PlayerStats } from '@/types/car';
import { X } from 'lucide-react';

/* One readout in the cluster: glowing amber numeral on a dark inset face */
function Gauge({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-background/70 px-1 py-3">
      <span className="odo-roll font-mono-dash text-2xl font-bold text-primary halate">{value}</span>
      <span className="text-[9px] uppercase tracking-[0.18em] text-muted-foreground text-center leading-tight">
        {label}
      </span>
    </div>
  );
}

const SEGMENTS = 14;

/* Segmented LED bar, lit left-to-right like a boost gauge */
function LedBar({ guess, count, max }: { guess: number; count: number; max: number }) {
  const lit = count > 0 ? Math.max(1, Math.round((count / max) * SEGMENTS)) : 0;
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono-dash text-xs text-muted-foreground w-3">{guess}</span>
      <div className="flex-1 flex gap-[3px]">
        {Array.from({ length: SEGMENTS }, (_, s) => (
          <div
            key={s}
            className="h-4 flex-1 rounded-[2px]"
            style={
              s < lit
                ? {
                    background: 'hsl(var(--primary))',
                    boxShadow: '0 0 6px hsl(var(--primary) / 0.35)',
                  }
                : { background: 'hsl(var(--secondary))' }
            }
          />
        ))}
      </div>
      <span
        className={`font-mono-dash text-xs w-6 text-right ${
          count > 0 ? 'text-foreground' : 'text-muted-foreground'
        }`}
      >
        {count}
      </span>
    </div>
  );
}

export default function StatsModal({
  open,
  stats,
  onClose,
}: {
  open: boolean;
  stats: PlayerStats;
  onClose: () => void;
}) {
  if (!open) return null;
  const winPct = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
  const maxDist = Math.max(1, ...stats.guessDistribution);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-sm bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="flex items-center gap-2.5 font-display text-sm uppercase tracking-[0.22em] text-foreground">
            <span className="w-1.5 h-3.5 rounded-[2px] bg-primary halate" aria-hidden="true" />
            Stats
          </h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-6">
          <Gauge label="Played" value={stats.played} />
          <Gauge label="Win %" value={winPct} />
          <Gauge label="Streak" value={stats.currentStreak} />
          <Gauge label="Best" value={stats.maxStreak} />
        </div>

        <h3 className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2.5">
          Guesses to solve
        </h3>
        <div className="space-y-2">
          {stats.guessDistribution.map((n, i) => (
            <LedBar key={i} guess={i + 1} count={n} max={maxDist} />
          ))}
        </div>
      </div>
    </div>
  );
}

import type { PlayerStats } from '@/types/car';
import { X } from 'lucide-react';
import { BADGES, loadBadges } from '@/services/achievements';
import { liveStreak } from '@/services/stats';
import { todayKey } from '@/services/game';
import BadgeIcon from './BadgeIcon';

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className="odo-roll font-mono-dash text-2xl font-bold text-foreground">{value}</span>
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground text-center">{label}</span>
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
  const owned = loadBadges(stats);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="modal-rise w-full sm:max-w-sm bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom max-h-[92dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display text-lg">Your stats</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-6">
          <Stat label="Played" value={stats.played} />
          <Stat label="Win %" value={winPct} />
          <Stat label="Streak" value={liveStreak(stats, todayKey())} />
          <Stat label="Best streak" value={stats.maxStreak} />
        </div>

        <h3 className="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">Guess distribution</h3>
        <div className="space-y-1.5">
          {stats.guessDistribution.map((n, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="font-mono-dash text-xs text-muted-foreground w-3">{i + 1}</span>
              <div className="flex-1 h-5 rounded-sm bg-secondary overflow-hidden">
                <div
                  className="h-full rounded-sm flex items-center justify-end px-1.5 transition-all"
                  style={{
                    width: `${Math.max(8, (n / maxDist) * 100)}%`,
                    background: n > 0 ? 'hsl(var(--primary))' : 'transparent',
                  }}
                >
                  {n > 0 && <span className="font-mono-dash text-[10px] font-bold text-primary-foreground">{n}</span>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-baseline justify-between mt-6 mb-2">
          <h3 className="text-[10px] uppercase tracking-widest text-muted-foreground">Badges</h3>
          <span className="font-mono-dash text-[10px] text-muted-foreground">
            {BADGES.filter((b) => owned.has(b.id)).length}/{BADGES.length}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {BADGES.map((b) => {
            const has = owned.has(b.id);
            return (
              <div
                key={b.id}
                title={b.hint}
                className={`flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-center ${
                  has ? 'border-primary/40 bg-primary/5' : 'border-border/60 opacity-45'
                }`}
              >
                <BadgeIcon icon={b.icon} className={`w-4 h-4 ${has ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className={`font-display text-[10px] leading-tight ${has ? 'text-foreground' : 'text-muted-foreground'}`}>
                  {b.name}
                </span>
                <span className="text-[9px] leading-tight text-muted-foreground">{b.hint}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

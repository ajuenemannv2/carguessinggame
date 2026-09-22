import type { Clue } from '@/services/clues';
import { useCountUp } from '@/hooks/use-count-up';

const tone: Record<Clue['status'], string> = {
  known: 'border-[hsl(var(--tile-correct)/0.5)] text-[hsl(var(--tile-correct))] bg-[hsl(var(--tile-correct)/0.08)]',
  narrowed: 'border-primary/40 text-primary bg-primary/5',
  unknown: 'border-border/60 text-muted-foreground/60 bg-card/30',
};

interface Props {
  clues: Clue[];
  remaining: number;
  previous: number;
  total: number;
  /** Changes on every guess so the delta chip re-animates */
  pulseKey: number;
}

/**
 * Running summary of everything the player has learned, plus how many cars
 * are still possible. Watching that number collapse is the core reward.
 */
export default function ClueBoard({ clues, remaining, previous, total, pulseKey }: Props) {
  const shown = useCountUp(remaining, previous, 900, 700);
  const cut = previous - remaining;
  const pct = total ? Math.max(2, (remaining / total) * 100) : 100;

  return (
    <div className="rise-in rounded-lg border border-border/70 bg-card/50 p-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">What you know</span>
        <span className="flex items-center gap-1.5 font-mono-dash text-[11px]">
          {cut > 0 && (
            <span key={pulseKey} className="delta-pop text-[hsl(var(--tile-correct))]">
              −{cut}
            </span>
          )}
          <span className="text-foreground font-semibold">{shown}</span>
          <span className="text-muted-foreground">{remaining === 1 ? 'car fits' : 'cars fit'}</span>
        </span>
      </div>

      {/* Funnel bar: shrinks toward the answer */}
      <div className="h-1 rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-1000 ease-out"
          style={{
            width: `${pct}%`,
            transitionDelay: '600ms',
            background:
              remaining <= 3
                ? 'hsl(var(--tile-correct))'
                : 'linear-gradient(90deg, hsl(var(--primary)), hsl(330 80% 60%))',
          }}
        />
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
        {clues.map((c) => (
          <div
            key={c.label}
            className={`rounded-md border px-1.5 py-1 min-w-0 transition-colors duration-500 ${tone[c.status]}`}
            title={`${c.label}: ${c.value}`}
          >
            <div className="text-[8px] uppercase tracking-widest opacity-70 leading-none mb-0.5">{c.label}</div>
            <div className="font-mono-dash text-[10px] font-semibold truncate leading-tight">{c.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

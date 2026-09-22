import { useId } from 'react';
import type { CarRow } from '@/types/car';
import type { Clue } from '@/services/clues';
import { MAX_GUESSES, puzzleNumber } from '@/services/game';
import { useCountUp } from '@/hooks/use-count-up';

const slotTone: Record<Clue['status'], string> = {
  known: 'bg-[hsl(var(--tile-correct)/0.14)] border-[hsl(var(--tile-correct)/0.55)] text-[hsl(var(--tile-correct))]',
  narrowed: 'bg-[hsl(var(--tile-close)/0.10)] border-[hsl(var(--tile-close)/0.45)] text-[hsl(var(--tile-close))]',
  unknown: 'bg-secondary/40 border-dashed border-border text-muted-foreground',
};

/** Generic sports-car profile, drawn so it reads at any size. */
function Silhouette({ progress, solved }: { progress: number; solved: boolean }) {
  const id = useId().replace(/:/g, '');
  const body =
    'M8 63c0-7 5-11 14-13l44-7c15-12 33-20 58-21 22-1 38 5 55 17l36 6c12 2 18 8 18 16v6c0 2-2 4-4 4h-21a20 20 0 0 0-40 0H79a20 20 0 0 0-40 0H12c-3 0-4-2-4-4z';
  return (
    <svg viewBox="0 0 240 92" className="w-full h-full" aria-hidden="true">
      <defs>
        <linearGradient id={`fill-${id}`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0%" stopColor={solved ? 'hsl(var(--tile-correct))' : 'hsl(var(--primary))'} />
          <stop offset="100%" stopColor={solved ? 'hsl(142 71% 60%)' : 'hsl(36 100% 60%)'} />
        </linearGradient>
        <clipPath id={`clip-${id}`}>
          <rect
            x="0"
            y="0"
            height="92"
            width={240 * progress}
            style={{ transition: 'width 900ms cubic-bezier(0.22,0.9,0.3,1) 500ms' }}
          />
        </clipPath>
      </defs>
      {/* base: unlit outline */}
      <path d={body} fill="hsl(var(--secondary))" stroke="hsl(var(--border))" strokeWidth="1.5" />
      {/* lit portion grows with every clue learned */}
      <path d={body} fill={`url(#fill-${id})`} clipPath={`url(#clip-${id})`} opacity="0.9" />
      <path d="M82 43c11-10 25-15 42-15 16 0 28 4 40 13z" fill="hsl(var(--background) / 0.55)" />
      <circle cx="59" cy="73" r="15" fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="3" />
      <circle cx="191" cy="73" r="15" fill="hsl(var(--background))" stroke="hsl(var(--border))" strokeWidth="3" />
      <circle cx="59" cy="73" r="5" fill="hsl(var(--muted-foreground) / 0.5)" />
      <circle cx="191" cy="73" r="5" fill="hsl(var(--muted-foreground) / 0.5)" />
    </svg>
  );
}

interface Props {
  clues: Clue[];
  remaining: number;
  previous: number;
  total: number;
  /** One entry per guess made: did that guess win */
  results: boolean[];
  finished: boolean;
  won: boolean;
  target: CarRow;
}

export default function MysteryCard({ clues, remaining, previous, total, results, finished, won, target }: Props) {
  const shown = useCountUp(remaining, previous, 900, 600);
  const cut = previous - remaining;
  const learned = clues.reduce((n, c) => n + (c.status === 'known' ? 1 : c.status === 'narrowed' ? 0.4 : 0), 0);
  const progress = finished ? 1 : Math.min(0.97, learned / clues.length);
  const reveal = finished && target.image_url;

  return (
    <section className="rise-in rounded-2xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-3.5">
        <span className="text-xs font-semibold text-muted-foreground">No. {puzzleNumber()}</span>
        <div className="flex items-center gap-1" aria-label={`${results.length} of ${MAX_GUESSES} guesses used`}>
          {Array.from({ length: MAX_GUESSES }).map((_, i) => (
            <span
              key={i}
              className="h-1.5 w-5 rounded-full transition-colors duration-500"
              style={{
                background:
                  i >= results.length
                    ? 'hsl(var(--secondary))'
                    : results[i]
                      ? 'hsl(var(--tile-correct))'
                      : 'hsl(var(--muted-foreground))',
              }}
            />
          ))}
        </div>
      </div>

      <div className="relative mx-auto h-28 sm:h-32 px-6 mt-1 flex items-center justify-center">
        {reveal ? (
          <img
            src={target.image_url!}
            alt={`${target.brand} ${target.model}`}
            className="reveal-in h-full w-full object-cover rounded-xl"
          />
        ) : (
          <>
            <Silhouette progress={progress} solved={finished && won} />
            {!finished && (
              <span className="absolute inset-0 flex items-center justify-center font-display font-black text-5xl text-foreground/90 pb-3 drop-shadow">
                ?
              </span>
            )}
          </>
        )}
      </div>

      <div className="px-4 pb-4">
        <div className="text-center mb-3">
          <h2 className="font-display font-extrabold text-xl leading-tight">
            {finished ? `${target.brand} ${target.model}` : 'Mystery car'}
          </h2>
          <p className="text-sm text-muted-foreground mt-0.5 h-5">
            {finished ? (
              `${target.country} · ${target.from_year ?? ''} · ${target.drivetrain ?? ''}`
            ) : (
              <>
                <span className="font-mono-dash font-bold text-foreground">{shown}</span> of {total} cars possible
                {cut > 0 && (
                  <span key={results.length} className="delta-pop ml-1.5 font-mono-dash font-bold text-[hsl(var(--tile-correct))]">
                    −{cut}
                  </span>
                )}
              </>
            )}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          {clues.map((c) => (
            <div
              key={c.label}
              className={`rounded-lg border px-2 py-1.5 min-w-0 transition-colors duration-500 ${slotTone[c.status]}`}
              title={`${c.label}: ${c.value}`}
            >
              <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground leading-none mb-1">
                {c.label}
              </div>
              <div className="text-sm font-bold truncate leading-tight">{c.value}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

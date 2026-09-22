import type { CarGuess, IndicatorFeedback } from '@/types/car';
import { ArrowUp, ArrowDown } from 'lucide-react';

const tileStyle = (s: IndicatorFeedback['state']) =>
  s === 'correct'
    ? { background: 'hsl(var(--tile-correct))', color: 'hsl(150 60% 7%)' }
    : s === 'close'
      ? { background: 'hsl(var(--tile-close))', color: 'hsl(40 60% 8%)' }
      : { background: 'hsl(var(--tile-wrong))', color: 'hsl(var(--foreground) / 0.75)' };

function Tile({
  label,
  value,
  fb,
  delay,
}: {
  label: string;
  value: string;
  fb: IndicatorFeedback;
  delay: number;
}) {
  const anim =
    fb.state === 'correct' ? 'tile-hit' : fb.state === 'close' ? 'tile-warm' : 'tile-reveal';
  const hint = fb.direction === 'up' ? ', answer is higher' : fb.direction === 'down' ? ', answer is lower' : '';
  return (
    <div
      className={`${anim} flex flex-col justify-center rounded-lg px-2 py-1.5 min-h-[3.25rem] min-w-0`}
      style={{ ...tileStyle(fb.state), animationDelay: `${delay}ms` }}
      aria-label={`${label}: ${value}, ${fb.state}${hint}`}
    >
      <span className="text-[10px] font-semibold uppercase tracking-wide opacity-70 leading-none mb-1">{label}</span>
      <span className="text-sm font-bold leading-tight flex items-center gap-0.5 min-w-0">
        <span className="truncate">{value}</span>
        {fb.direction === 'up' && <ArrowUp className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />}
        {fb.direction === 'down' && <ArrowDown className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />}
      </span>
    </div>
  );
}

export default function GuessRow({ guess, index, animate }: { guess: CarGuess; index: number; animate: boolean }) {
  const { car, feedback } = guess;
  const d = (i: number) => (animate ? i * 120 : 0);
  const matched = [feedback.brand, feedback.country, feedback.year, feedback.drivetrain, feedback.cylinders, feedback.carClass]
    .filter((f) => f.state === 'correct').length;
  return (
    <div
      className={`rounded-xl border border-border bg-card/70 p-2 ${feedback.isWin ? 'win-row' : animate ? 'row-in' : ''}`}
      style={feedback.isWin && animate ? { animationDelay: `${d(6)}ms` } : undefined}
    >
      <div className="flex items-baseline justify-between gap-2 px-1 mb-1.5">
        <span className="font-display font-bold text-[15px] truncate">
          {car.brand} {car.model}
          {car.generation && !car.model.toLowerCase().includes(car.generation.toLowerCase()) && (
            <span className="text-muted-foreground font-semibold ml-1.5 text-xs">{car.generation}</span>
          )}
        </span>
        <span className="shrink-0 font-mono-dash text-[11px] text-muted-foreground">
          #{index + 1} · {matched}/6
        </span>
      </div>
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
        <Tile label="Brand" value={car.brand} fb={feedback.brand} delay={d(0)} />
        <Tile label="Country" value={car.country} fb={feedback.country} delay={d(1)} />
        <Tile label="Year" value={car.from_year ? String(car.from_year) : '—'} fb={feedback.year} delay={d(2)} />
        <Tile label="Layout" value={car.drivetrain ?? '—'} fb={feedback.drivetrain} delay={d(3)} />
        <Tile label="Cylinders" value={car.cylinders ?? '—'} fb={feedback.cylinders} delay={d(4)} />
        <Tile label="Class" value={car.car_class ?? '—'} fb={feedback.carClass} delay={d(5)} />
      </div>
    </div>
  );
}

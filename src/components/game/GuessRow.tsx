import type { CarGuess, IndicatorFeedback } from '@/types/car';
import { ArrowUp, ArrowDown } from 'lucide-react';

const tileBg = (s: IndicatorFeedback['state']) =>
  s === 'correct'
    ? 'hsl(var(--tile-correct))'
    : s === 'close'
      ? 'hsl(var(--tile-close))'
      : 'hsl(var(--tile-wrong))';

const tileFg = (s: IndicatorFeedback['state']) =>
  s === 'wrong' ? 'hsl(220 5% 55%)' : 'hsl(240 6% 6%)';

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
  return (
    <div
      className={`${anim} live flex flex-col items-center justify-center rounded-md px-1 py-2 min-h-[3.4rem] text-center`}
      style={{ background: tileBg(fb.state), color: tileFg(fb.state), animationDelay: `${delay}ms` }}
    >
      <span className="text-[9px] uppercase tracking-widest opacity-70 leading-none mb-1">{label}</span>
      <span className="font-mono-dash text-[11px] sm:text-xs font-semibold leading-tight break-words flex items-center gap-0.5">
        {value}
        {fb.direction === 'up' && <ArrowUp className="w-3 h-3 shrink-0" />}
        {fb.direction === 'down' && <ArrowDown className="w-3 h-3 shrink-0" />}
      </span>
    </div>
  );
}

export default function GuessRow({ guess, animate }: { guess: CarGuess; animate: boolean }) {
  const { car, feedback } = guess;
  const d = (i: number) => (animate ? i * 120 : 0);
  return (
    <div className={`space-y-1 ${feedback.isWin ? 'win-row' : ''}`} style={feedback.isWin && animate ? { animationDelay: `${d(6)}ms` } : undefined}>
      <div className="font-display text-sm text-foreground/90 px-0.5 truncate">
        {car.brand} {car.model}
        {car.generation && !car.model.toLowerCase().includes(car.generation.toLowerCase()) && (
          <span className="text-muted-foreground ml-1.5 text-xs">{car.generation}</span>
        )}
      </div>
      <div className="grid grid-cols-6 gap-1">
        <Tile label="Brand" value={car.brand} fb={feedback.brand} delay={d(0)} />
        <Tile label="Country" value={car.country} fb={feedback.country} delay={d(1)} />
        <Tile label="Year" value={car.from_year ? String(car.from_year) : '—'} fb={feedback.year} delay={d(2)} />
        <Tile label="Layout" value={car.drivetrain ?? '—'} fb={feedback.drivetrain} delay={d(3)} />
        <Tile label="Cyl" value={car.cylinders ?? '—'} fb={feedback.cylinders} delay={d(4)} />
        <Tile label="Class" value={car.car_class ?? '—'} fb={feedback.carClass} delay={d(5)} />
      </div>
    </div>
  );
}

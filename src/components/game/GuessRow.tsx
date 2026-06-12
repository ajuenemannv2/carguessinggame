import type { CarGuess, IndicatorFeedback } from '@/types/car';
import { ArrowUp, ArrowDown } from 'lucide-react';

const tileBg = (s: IndicatorFeedback['state']) =>
  s === 'correct'
    ? 'hsl(var(--tile-correct))'
    : s === 'close'
      ? 'hsl(var(--tile-close))'
      : 'hsl(var(--tile-wrong))';

const tileFg = (s: IndicatorFeedback['state']) =>
  s === 'wrong' ? 'hsl(var(--tile-wrong-fg))' : 'hsl(var(--tile-fg))';

function Tile({
  label,
  value,
  fb,
  delay,
  animate,
}: {
  label: string;
  value: string;
  fb: IndicatorFeedback;
  delay: number;
  animate: boolean;
}) {
  // Press choreography only for the freshly-submitted row; restored rows
  // render settled. The glow animations sit second in the shorthand, so the
  // inline delay list needs a second value matching their baked-in offsets.
  const anim = animate
    ? fb.state === 'correct'
      ? 'tile-hit'
      : fb.state === 'close'
        ? 'tile-warm'
        : 'tile-reveal'
    : '';
  const delays =
    fb.state === 'correct'
      ? `${delay}ms, ${delay + 450}ms`
      : fb.state === 'close'
        ? `${delay}ms, ${delay + 500}ms`
        : `${delay}ms`;
  return (
    <div
      className={`${anim} chunk relative flex flex-col items-center justify-center rounded-md px-1 py-2 min-h-[3.4rem] text-center`}
      style={{
        background: tileBg(fb.state),
        color: tileFg(fb.state),
        ...(animate ? { animationDelay: delays } : {}),
      }}
    >
      <span className="text-[9px] uppercase tracking-widest opacity-70 leading-none mb-1">{label}</span>
      <span className="font-mono-dash text-[11px] sm:text-xs font-semibold leading-tight break-words flex items-center gap-0.5">
        {value}
        {fb.direction === 'up' && <ArrowUp className="w-3 h-3 shrink-0" />}
        {fb.direction === 'down' && <ArrowDown className="w-3 h-3 shrink-0" />}
      </span>
      {/* unlit face — hides the colour until the press bottoms out */}
      {animate && <span className="tile-cap" style={{ animationDelay: `${delay}ms` }} aria-hidden="true" />}
    </div>
  );
}

export default function GuessRow({ guess, animate }: { guess: CarGuess; animate: boolean }) {
  const { car, feedback } = guess;
  const d = (i: number) => (animate ? i * 120 : 0);
  return (
    <div className="space-y-1">
      <div className="font-display text-sm text-foreground/90 px-0.5 truncate">
        {car.brand} {car.model}
        {car.generation && !car.model.toLowerCase().includes(car.generation.toLowerCase()) && (
          <span className="text-muted-foreground ml-1.5 text-xs">{car.generation}</span>
        )}
      </div>
      <div className="grid grid-cols-6 gap-1">
        <Tile label="Brand" value={car.brand} fb={feedback.brand} delay={d(0)} animate={animate} />
        <Tile label="Country" value={car.country} fb={feedback.country} delay={d(1)} animate={animate} />
        <Tile label="Year" value={car.from_year ? String(car.from_year) : '—'} fb={feedback.year} delay={d(2)} animate={animate} />
        <Tile label="Layout" value={car.drivetrain ?? '—'} fb={feedback.drivetrain} delay={d(3)} animate={animate} />
        <Tile label="Cyl" value={car.cylinders ?? '—'} fb={feedback.cylinders} delay={d(4)} animate={animate} />
        <Tile label="Class" value={car.car_class ?? '—'} fb={feedback.carClass} delay={d(5)} animate={animate} />
      </div>
    </div>
  );
}

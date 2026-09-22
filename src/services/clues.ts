import type { CarGuess, CarRow, IndicatorFeedback } from '@/types/car';
import { compareGuess } from './game';

const same = (a: IndicatorFeedback, b: IndicatorFeedback) =>
  a.state === b.state && a.direction === b.direction;

/**
 * A car "fits" if it would have produced exactly the feedback the player saw
 * for every guess so far — i.e. it could still be the answer.
 */
export function fitsClues(candidate: CarRow, guesses: CarGuess[]): boolean {
  return guesses.every(({ car, feedback }) => {
    if (car.id === candidate.id) return feedback.isWin;
    const f = compareGuess(car, candidate);
    return (
      same(f.brand, feedback.brand) &&
      same(f.country, feedback.country) &&
      same(f.year, feedback.year) &&
      same(f.drivetrain, feedback.drivetrain) &&
      same(f.cylinders, feedback.cylinders) &&
      same(f.carClass, feedback.carClass)
    );
  });
}

export function countFits(cars: CarRow[], guesses: CarGuess[]): number {
  let n = 0;
  for (const c of cars) if (fitsClues(c, guesses)) n++;
  return n;
}

export type ClueStatus = 'known' | 'narrowed' | 'unknown';

export interface Clue {
  label: string;
  value: string;
  status: ClueStatus;
}

/** "Not Ford" for one, "3 ruled out" for more, so it fits a small slot. */
const notList = (items: string[]) => (items.length === 1 ? `Not ${items[0]}` : `${items.length} ruled out`);

/** Summarises what the player has learned so far into one readable line per attribute. */
export function deriveClues(guesses: CarGuess[]): Clue[] {
  const textClue = (
    label: string,
    pick: (c: CarRow) => string | null,
    fb: (g: CarGuess) => IndicatorFeedback
  ): Clue => {
    const hit = guesses.find((g) => fb(g).state === 'correct');
    if (hit) return { label, value: pick(hit.car) ?? '—', status: 'known' };
    const ruledOut = [...new Set(guesses.map((g) => pick(g.car)).filter(Boolean))];
    return ruledOut.length
      ? { label, value: notList(ruledOut as string[]), status: 'narrowed' }
      : { label, value: '?', status: 'unknown' };
  };

  const rangeClue = (
    label: string,
    num: (c: CarRow) => number | null,
    fb: (g: CarGuess) => IndicatorFeedback,
    closeWithin: number,
    raw: (c: CarRow) => string | null
  ): Clue => {
    let lo = -Infinity;
    let hi = Infinity;
    for (const g of guesses) {
      const v = num(g.car);
      const f = fb(g);
      if (f.state === 'correct') return { label, value: raw(g.car) ?? '—', status: 'known' };
      if (v == null || Number.isNaN(v)) continue;
      if (f.direction === 'up') {
        lo = Math.max(lo, f.state === 'close' ? v + 1 : v + closeWithin + 1);
        if (f.state === 'close') hi = Math.min(hi, v + closeWithin);
      } else if (f.direction === 'down') {
        hi = Math.min(hi, f.state === 'close' ? v - 1 : v - closeWithin - 1);
        if (f.state === 'close') lo = Math.max(lo, v - closeWithin);
      }
    }
    if (lo === -Infinity && hi === Infinity) return { label, value: '?', status: 'unknown' };
    if (lo === hi) return { label, value: String(lo), status: 'known' };
    const value =
      lo === -Infinity ? `≤ ${hi}` : hi === Infinity ? `≥ ${lo}` : `${lo}–${hi}`;
    return { label, value, status: 'narrowed' };
  };

  const layoutClue = (): Clue => {
    const hit = guesses.find((g) => g.feedback.drivetrain.state === 'correct');
    if (hit) return { label: 'Layout', value: hit.car.drivetrain ?? '—', status: 'known' };
    const close = guesses.find((g) => g.feedback.drivetrain.state === 'close');
    if (close) return { label: 'Layout', value: `${close.car.drivetrain_simple}`, status: 'narrowed' };
    const ruledOut = [...new Set(guesses.map((g) => g.car.drivetrain_simple).filter(Boolean))];
    return ruledOut.length
      ? { label: 'Layout', value: notList(ruledOut as string[]), status: 'narrowed' }
      : { label: 'Layout', value: '?', status: 'unknown' };
  };

  const cyl = (c: CarRow) => (c.cylinders ? parseInt(c.cylinders, 10) : null);

  return [
    textClue('Brand', (c) => c.brand, (g) => g.feedback.brand),
    textClue('Country', (c) => c.country, (g) => g.feedback.country),
    rangeClue('Year', (c) => c.from_year, (g) => g.feedback.year, 5, (c) => (c.from_year ? String(c.from_year) : null)),
    layoutClue(),
    rangeClue('Cylinders', cyl, (g) => g.feedback.cylinders, 2, (c) => c.cylinders),
    textClue('Class', (c) => c.car_class, (g) => g.feedback.carClass),
  ];
}

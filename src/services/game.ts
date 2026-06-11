import { supabase } from './supabase/client';
import type { CarRow, GuessFeedback, IndicatorFeedback, DailyGameState } from '@/types/car';

export const MAX_GUESSES = 6;

export function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function fetchDailyCar(): Promise<CarRow> {
  const { data, error } = await supabase.rpc('get_daily_car', { d: todayKey() });
  if (error) throw error;
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) throw new Error('No daily car found');
  return row as CarRow;
}

let carListCache: CarRow[] | null = null;

/** All cars, for the guess combobox. Cached for the session. */
export async function fetchAllCars(): Promise<CarRow[]> {
  if (carListCache) return carListCache;
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .order('brand')
    .order('model');
  if (error) throw error;
  carListCache = data as CarRow[];
  return carListCache;
}

export function carLabel(c: CarRow): string {
  const hasGenInModel =
    c.generation && c.model.toLowerCase().includes(c.generation.toLowerCase());
  const gen = c.generation && !hasGenInModel ? ` (${c.generation})` : '';
  return `${c.brand} ${c.model}${gen}`;
}

function cmpNumeric(guess: number | null, target: number | null, closeWithin: number): IndicatorFeedback {
  if (guess == null || target == null) {
    return { state: guess === target ? 'correct' : 'wrong' };
  }
  if (guess === target) return { state: 'correct' };
  const diff = Math.abs(guess - target);
  return {
    state: diff <= closeWithin ? 'close' : 'wrong',
    direction: guess < target ? 'up' : 'down',
  };
}

function cmpText(guess: string | null, target: string | null): IndicatorFeedback {
  if (!guess || !target) return { state: 'wrong' };
  return { state: guess.toLowerCase() === target.toLowerCase() ? 'correct' : 'wrong' };
}

function cmpDrivetrain(guess: CarRow, target: CarRow): IndicatorFeedback {
  if (guess.drivetrain && target.drivetrain && guess.drivetrain === target.drivetrain) {
    return { state: 'correct' };
  }
  // Same simplified drivetrain (e.g. FR vs MR are both RWD) counts as close
  if (
    guess.drivetrain_simple &&
    target.drivetrain_simple &&
    guess.drivetrain_simple === target.drivetrain_simple
  ) {
    return { state: 'close' };
  }
  return { state: 'wrong' };
}

export function compareGuess(guess: CarRow, target: CarRow): GuessFeedback {
  const isWin = guess.id === target.id;
  return {
    brand: cmpText(guess.brand, target.brand),
    country: cmpText(guess.country, target.country),
    year: cmpNumeric(guess.from_year, target.from_year, 5),
    drivetrain: cmpDrivetrain(guess, target),
    cylinders: cmpNumeric(
      guess.cylinders ? parseInt(guess.cylinders, 10) : null,
      target.cylinders ? parseInt(target.cylinders, 10) : null,
      2
    ),
    carClass: cmpText(guess.car_class, target.car_class),
    isWin,
  };
}

// ---------------------------------------------------------------------------
// Local persistence of today's game
// ---------------------------------------------------------------------------
const GAME_KEY = 'wof_game_state';

export function loadGameState(): DailyGameState | null {
  try {
    const raw = localStorage.getItem(GAME_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as DailyGameState;
    return state.date === todayKey() ? state : null;
  } catch {
    return null;
  }
}

export function saveGameState(state: DailyGameState): void {
  localStorage.setItem(GAME_KEY, JSON.stringify(state));
}

/** Bragging line per winning guess count — the share text should make people ask "in TWO?" */
const WIN_FLAVOR = [
  'First guess. Absurd. 🎯',
  'Got it in two. Showing off.',
  'Three guesses. Knows their cars.',
  'Four. Respectable wrenching.',
  'Five — cut it close.',
  'Saved it on the last guess. 😮‍💨',
];
const LOSS_FLAVOR = 'It got me. New car at midnight. 🔧';

/** Builds the shareable emoji grid (like Wordle share) with streak + flavor lines */
export function buildShareText(guesses: GuessFeedback[], won: boolean, streak = 0): string {
  const n = won ? String(guesses.length) : 'X';
  const rows = guesses
    .map((f) =>
      [f.brand, f.country, f.year, f.drivetrain, f.cylinders, f.carClass]
        .map((i) => (i.state === 'correct' ? '🟩' : i.state === 'close' ? '🟧' : '⬛'))
        .join('')
    )
    .join('\n');
  const flavor = won ? WIN_FLAVOR[guesses.length - 1] ?? '' : LOSS_FLAVOR;
  const streakLine = won && streak >= 2 ? `\n🔥 ${streak}-day streak` : '';
  const site = typeof window !== 'undefined' ? `\n🏁 ${window.location.origin}` : '';
  return `Wheels of Fortune ${todayKey()} ${n}/${MAX_GUESSES}\n\n${rows}\n\n${flavor}${streakLine}${site}`;
}

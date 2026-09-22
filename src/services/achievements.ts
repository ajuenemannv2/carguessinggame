import type { PlayerStats } from '@/types/car';

const BADGES_KEY = 'wof_badges';

export interface Badge {
  id: string;
  name: string;
  hint: string;
  icon: 'target' | 'zap' | 'flame' | 'crown' | 'gauge' | 'timer' | 'rotate' | 'trophy' | 'star';
}

export const BADGES: Badge[] = [
  { id: 'first_win', name: 'First Win', hint: 'Win your first game', icon: 'star' },
  { id: 'hole_in_one', name: 'Hole in One', hint: 'Win on your first guess', icon: 'target' },
  { id: 'quick', name: 'Quick Shift', hint: 'Win in 2 guesses', icon: 'zap' },
  { id: 'clutch', name: 'Clutch', hint: 'Win on your last guess', icon: 'timer' },
  { id: 'comeback', name: 'Comeback', hint: 'Win your next game after a loss', icon: 'rotate' },
  { id: 'streak_3', name: 'Warmed Up', hint: '3-day win streak', icon: 'flame' },
  { id: 'streak_7', name: 'Full Week', hint: '7-day win streak', icon: 'flame' },
  { id: 'streak_30', name: 'Daily Driver', hint: '30-day win streak', icon: 'crown' },
  { id: 'played_10', name: 'Regular', hint: 'Play 10 games', icon: 'gauge' },
  { id: 'played_50', name: 'High Mileage', hint: 'Play 50 games', icon: 'gauge' },
  { id: 'wins_25', name: 'Collector', hint: 'Win 25 games', icon: 'trophy' },
];

/** Badges provable from stats alone — lets existing players keep credit for past games. */
function historyBadges(s: PlayerStats): string[] {
  const ids: string[] = [];
  if (s.wins > 0) ids.push('first_win');
  if (s.guessDistribution[0] > 0) ids.push('hole_in_one');
  if (s.guessDistribution[1] > 0) ids.push('quick');
  if (s.guessDistribution[s.guessDistribution.length - 1] > 0) ids.push('clutch');
  if (s.maxStreak >= 3) ids.push('streak_3');
  if (s.maxStreak >= 7) ids.push('streak_7');
  if (s.maxStreak >= 30) ids.push('streak_30');
  if (s.played >= 10) ids.push('played_10');
  if (s.played >= 50) ids.push('played_50');
  if (s.wins >= 25) ids.push('wins_25');
  return ids;
}

function saveBadges(owned: Set<string>) {
  try {
    localStorage.setItem(BADGES_KEY, JSON.stringify([...owned]));
  } catch {
    /* ignore */
  }
}

/** Owned badges, silently including anything the given stats already prove. */
export function loadBadges(stats?: PlayerStats): Set<string> {
  let owned: Set<string>;
  try {
    owned = new Set(JSON.parse(localStorage.getItem(BADGES_KEY) ?? '[]'));
  } catch {
    owned = new Set();
  }
  if (stats) {
    const size = owned.size;
    historyBadges(stats).forEach((id) => owned.add(id));
    if (owned.size !== size) saveBadges(owned);
  }
  return owned;
}

/**
 * Checks a just-finished game against every badge and stores new unlocks.
 * Returns only the badges unlocked by this game.
 */
export function awardBadges(
  before: PlayerStats,
  after: PlayerStats,
  won: boolean,
  guesses: number,
  maxGuesses: number
): Badge[] {
  const owned = loadBadges(before);
  const earned = new Set<string>();
  if (won) {
    earned.add('first_win');
    if (guesses === 1) earned.add('hole_in_one');
    if (guesses === 2) earned.add('quick');
    if (guesses === maxGuesses) earned.add('clutch');
    if (before.played > 0 && before.currentStreak === 0 && after.currentStreak === 1) earned.add('comeback');
  }
  if (after.currentStreak >= 3) earned.add('streak_3');
  if (after.currentStreak >= 7) earned.add('streak_7');
  if (after.currentStreak >= 30) earned.add('streak_30');
  if (after.played >= 10) earned.add('played_10');
  if (after.played >= 50) earned.add('played_50');
  if (after.wins >= 25) earned.add('wins_25');

  const fresh = BADGES.filter((b) => earned.has(b.id) && !owned.has(b.id));
  if (fresh.length) {
    fresh.forEach((b) => owned.add(b.id));
    saveBadges(owned);
  }
  return fresh;
}

export const STREAK_MILESTONES = [3, 7, 14, 30, 50, 100, 365];

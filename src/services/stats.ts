import { supabase } from './supabase/client';
import type { PlayerStats } from '@/types/car';

const STATS_KEY = 'wof_stats';

const EMPTY: PlayerStats = {
  played: 0,
  wins: 0,
  currentStreak: 0,
  maxStreak: 0,
  lastPlayed: null,
  guessDistribution: [0, 0, 0, 0, 0, 0],
};

export function loadStats(): PlayerStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    return raw ? { ...EMPTY, ...JSON.parse(raw) } : { ...EMPTY };
  } catch {
    return { ...EMPTY };
  }
}

function yesterdayOf(date: string): string {
  const d = new Date(date + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * The streak as it stands right now: a streak only survives if the last
 * finished game was today or yesterday.
 */
export function liveStreak(s: PlayerStats, today: string): number {
  if (!s.lastPlayed) return 0;
  return s.lastPlayed === today || s.lastPlayed === yesterdayOf(today) ? s.currentStreak : 0;
}

/** Record a finished game locally. Returns updated stats. */
export function recordResult(date: string, won: boolean, guesses: number): PlayerStats {
  const s = loadStats();
  if (s.lastPlayed === date) return s; // already recorded
  s.played += 1;
  if (won) {
    s.wins += 1;
    s.guessDistribution[guesses - 1] += 1;
    s.currentStreak = s.lastPlayed === yesterdayOf(date) ? s.currentStreak + 1 : 1;
    s.maxStreak = Math.max(s.maxStreak, s.currentStreak);
  } else {
    s.currentStreak = 0;
  }
  s.lastPlayed = date;
  localStorage.setItem(STATS_KEY, JSON.stringify(s));
  return s;
}

/** Push a finished game to Supabase when signed in. */
export async function syncResult(date: string, won: boolean, guesses: number): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase.from('game_results').insert({
    user_id: user.id,
    date,
    guesses,
    won,
  });
}

export interface LeaderboardRow {
  user_id: string;
  username: string;
  display_name: string;
  wins: number;
  played: number;
  avg_guesses: number | null;
  current_streak: number;
}

export async function fetchLeaderboard(friendsOnly: boolean): Promise<LeaderboardRow[]> {
  if (friendsOnly) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const { data: friends } = await supabase.from('friends').select('friend_id');
    const ids = [user.id, ...(friends ?? []).map((f) => f.friend_id)];
    const { data, error } = await supabase
      .from('leaderboard')
      .select('*')
      .in('user_id', ids)
      .order('wins', { ascending: false });
    if (error) throw error;
    return data as LeaderboardRow[];
  }
  const { data, error } = await supabase
    .from('leaderboard')
    .select('*')
    .gt('played', 0)
    .order('wins', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data as LeaderboardRow[];
}

export async function addFriendByUsername(username: string): Promise<string | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return 'Sign in first';
  const { data: target } = await supabase
    .from('profiles')
    .select('id')
    .eq('username', username.trim())
    .maybeSingle();
  if (!target) return 'No user with that username';
  if (target.id === user.id) return "That's you";
  const { error } = await supabase.from('friends').insert({ user_id: user.id, friend_id: target.id });
  if (error && !error.message.includes('duplicate')) return error.message;
  return null;
}

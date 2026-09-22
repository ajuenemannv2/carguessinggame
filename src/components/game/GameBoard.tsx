import { useEffect, useMemo, useState } from 'react';
import type { CarRow, CarGuess, DailyGameState, PlayerStats } from '@/types/car';
import {
  MAX_GUESSES,
  compareGuess,
  fetchAllCars,
  fetchDailyCar,
  loadGameState,
  saveGameState,
  todayKey,
} from '@/services/game';
import { liveStreak, loadStats, recordResult, syncResult } from '@/services/stats';
import { awardBadges, STREAK_MILESTONES, type Badge } from '@/services/achievements';
import { countFits, deriveClues } from '@/services/clues';
import { celebrate, haptic, playLoss, playReveal, playWin } from '@/services/feel';
import { useCountdown } from '@/hooks/use-countdown';
import { Flame } from 'lucide-react';
import GuessRow from './GuessRow';
import GuessInput from './GuessInput';
import TachCounter from './TachCounter';
import ClueBoard from './ClueBoard';
import ResultModal from './ResultModal';

/** Time for the six tiles to finish flipping before we react to the result */
const REVEAL_MS = 6 * 120 + 450;

export interface RoundSummary {
  before: PlayerStats;
  after: PlayerStats;
  badges: Badge[];
  milestone: number | null;
}

interface Props {
  onStatsChanged: () => void;
  onShowStats: () => void;
}

export default function GameBoard({ onStatsChanged, onShowStats }: Props) {
  const [target, setTarget] = useState<CarRow | null>(null);
  const [cars, setCars] = useState<CarRow[]>([]);
  const [guesses, setGuesses] = useState<CarGuess[]>([]);
  const [finished, setFinished] = useState(false);
  const [won, setWon] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastAnimated, setLastAnimated] = useState<string | null>(null);
  const [summary, setSummary] = useState<RoundSummary | null>(null);
  const [streak, setStreak] = useState(() => liveStreak(loadStats(), todayKey()));
  const countdown = useCountdown();

  // Load daily car + car list, restore saved progress
  useEffect(() => {
    Promise.all([fetchDailyCar(), fetchAllCars()])
      .then(([daily, all]) => {
        setTarget(daily);
        setCars(all);
        const saved = loadGameState();
        if (saved) {
          const restored = saved.guessIds
            .map((id) => all.find((c) => c.id === id))
            .filter((c): c is CarRow => !!c)
            .map((c) => ({ car: c, feedback: compareGuess(c, daily) }));
          setGuesses(restored);
          setFinished(saved.finished);
          setWon(saved.won);
          if (saved.finished) {
            const st = loadStats();
            setSummary({ before: st, after: st, badges: [], milestone: null });
            setShowResult(true);
          }
        }
      })
      .catch((e) => setError(e.message ?? 'Failed to load the daily car'));
  }, []);

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.car.id)), [guesses]);
  const clues = useMemo(() => deriveClues(guesses), [guesses]);
  const remaining = useMemo(() => countFits(cars, guesses), [cars, guesses]);
  const previousRemaining = useMemo(
    () => countFits(cars, guesses.slice(0, -1)),
    [cars, guesses]
  );

  const handleGuess = (car: CarRow) => {
    if (!target || finished || guessedIds.has(car.id)) return;
    const feedback = compareGuess(car, target);
    const next = [...guesses, { car, feedback }];
    const isWin = feedback.isWin;
    const isDone = isWin || next.length >= MAX_GUESSES;

    setGuesses(next);
    setLastAnimated(car.id);
    playReveal([
      feedback.brand.state,
      feedback.country.state,
      feedback.year.state,
      feedback.drivetrain.state,
      feedback.cylinders.state,
      feedback.carClass.state,
    ]);
    haptic(10);
    setWon(isWin);
    setFinished(isDone);

    const state: DailyGameState = {
      date: todayKey(),
      guessIds: next.map((g) => g.car.id),
      won: isWin,
      finished: isDone,
    };
    saveGameState(state);

    if (isDone) {
      const before = loadStats();
      const after = recordResult(todayKey(), isWin, next.length);
      const badges = awardBadges(before, after, isWin, next.length, MAX_GUESSES);
      const milestone =
        isWin && STREAK_MILESTONES.includes(after.currentStreak) ? after.currentStreak : null;
      setSummary({ before, after, badges, milestone });
      setStreak(liveStreak(after, todayKey()));
      onStatsChanged();
      syncResult(todayKey(), isWin, next.length).catch(() => {});

      // Let the tiles flip, then celebrate, then the verdict
      setTimeout(() => {
        if (isWin) {
          celebrate(next.length, milestone != null);
          playWin();
          haptic([30, 40, 30, 40, 80]);
        } else {
          playLoss();
          haptic(200);
        }
      }, REVEAL_MS);
      setTimeout(() => setShowResult(true), REVEAL_MS + (isWin ? 900 : 500));
    }
  };

  if (error) {
    return (
      <div className="text-center py-16 px-6">
        <p className="font-display text-destructive mb-2">Couldn't load today's puzzle</p>
        <p className="text-sm text-muted-foreground">{error}</p>
      </div>
    );
  }

  if (!target) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3" aria-busy="true">
        <div className="w-8 h-8 rounded-full border-2 border-border border-t-primary animate-spin" />
        <p className="text-xs uppercase tracking-widest text-muted-foreground">Loading</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Status bar: date + streak + tach */}
      <div className="rise-in flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono-dash text-[11px] text-muted-foreground uppercase tracking-wider">
            Daily · {todayKey()}
          </span>
          {streak > 0 && (
            <span
              className={`flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-mono-dash text-[10px] font-bold ${
                finished
                  ? 'border-primary/40 text-primary'
                  : 'border-primary/60 text-primary streak-ember'
              }`}
              title={finished ? `${streak}-day streak` : `Win today to keep your ${streak}-day streak`}
            >
              <Flame className="w-3 h-3" />
              {streak}
            </span>
          )}
        </div>
        <TachCounter used={guesses.length} />
      </div>

      {!finished && guesses.length === 0 && streak > 0 && (
        <p className="rise-in -mt-2 px-0.5 text-[11px] text-primary/80">
          Your {streak}-day streak is on the line. Win today to keep it.
        </p>
      )}

      {/* Guess rows */}
      <div className="space-y-3">
        {guesses.map((g) => (
          <GuessRow key={g.car.id} guess={g} animate={g.car.id === lastAnimated} />
        ))}

        {/* Empty slots */}
        {!finished &&
          Array.from({ length: MAX_GUESSES - guesses.length }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className={`grid grid-cols-6 gap-1 ${
                i === 0 && guesses.length === MAX_GUESSES - 1 ? 'redline-pulse rounded-md' : ''
              }`}
            >
              {Array.from({ length: 6 }).map((_, j) => (
                <div
                  key={j}
                  className="slot-breathe rounded-md min-h-[3.4rem] border border-border/50 bg-card/40"
                  style={{ animationDelay: `${(i * 6 + j) * 40}ms, ${(i * 5 + j) * 300}ms` }}
                />
              ))}
            </div>
          ))}
      </div>

      {!finished && guesses.length > 0 && (
        <ClueBoard
          clues={clues}
          remaining={remaining}
          previous={previousRemaining}
          total={cars.length}
          pulseKey={guesses.length}
        />
      )}

      {/* Input pinned under the board */}
      {!finished && (
        <GuessInput cars={cars} disabledIds={guessedIds} disabled={finished} onGuess={handleGuess} />
      )}

      {finished && !showResult && (
        <div className="rise-in rounded-lg border border-border/70 bg-card/50 p-4 flex flex-col items-center gap-3">
          {countdown.done ? (
            <button
              onClick={() => window.location.reload()}
              className="live w-full rounded-lg bg-primary text-primary-foreground font-display py-3 text-sm"
            >
              A new car is ready — play now
            </button>
          ) : (
            <>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">Next car in</span>
              <span className="font-mono-dash text-3xl font-bold text-foreground halate-white">{countdown.label}</span>
              <button
                onClick={() => setShowResult(true)}
                className="live w-full rounded-lg bg-secondary text-foreground font-display py-3 text-sm"
              >
                Show result
              </button>
            </>
          )}
        </div>
      )}

      <ResultModal
        open={showResult}
        won={won}
        car={target}
        feedbacks={guesses.map((g) => g.feedback)}
        summary={summary}
        onClose={() => setShowResult(false)}
        onShowStats={() => {
          setShowResult(false);
          onShowStats();
        }}
      />
    </div>
  );
}

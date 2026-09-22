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
import MysteryCard from './MysteryCard';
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
        <p className="font-display font-bold text-destructive mb-2">Couldn't load today's puzzle</p>
        <p className="text-sm text-muted-foreground mb-4">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="rounded-xl bg-secondary px-5 py-2.5 text-sm font-semibold"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!target) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        <div className="h-[19rem] rounded-2xl border border-border bg-card animate-pulse" />
        <div className="h-[3.75rem] rounded-xl border-2 border-border bg-card animate-pulse" />
      </div>
    );
  }

  const newestFirst = guesses.map((g, i) => ({ g, i })).reverse();

  return (
    <div className="flex flex-col gap-3">
      <MysteryCard
        clues={clues}
        remaining={finished ? 1 : remaining}
        previous={finished ? 1 : previousRemaining}
        total={cars.length}
        results={guesses.map((g) => g.feedback.isWin)}
        finished={finished}
        won={won}
        target={target}
      />

      {!finished && (
        <GuessInput
          cars={cars}
          disabledIds={guessedIds}
          disabled={finished}
          attention={guesses.length === 0}
          guessNumber={guesses.length + 1}
          onGuess={handleGuess}
        />
      )}

      {!finished && guesses.length === 0 && (
        <div className="rise-in rounded-xl border border-border bg-card/50 p-4 space-y-3" style={{ animationDelay: '120ms' }}>
          {streak > 0 && (
            <p className="flex items-center gap-2 text-sm font-semibold text-primary">
              <Flame className="w-4 h-4" /> Win today to keep your {streak}-day streak
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            You have 6 guesses. Each one is compared with the mystery car on six specs:
          </p>
          <div className="grid grid-cols-3 gap-1.5 text-xs font-semibold">
            <span className="rounded-lg px-2 py-2 text-center" style={{ background: 'hsl(var(--tile-correct))', color: 'hsl(150 60% 7%)' }}>
              Match
            </span>
            <span className="rounded-lg px-2 py-2 text-center" style={{ background: 'hsl(var(--tile-close))', color: 'hsl(40 60% 8%)' }}>
              Close
            </span>
            <span className="rounded-lg px-2 py-2 text-center" style={{ background: 'hsl(var(--tile-wrong))' }}>
              No match
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Close means within 5 years, within 2 cylinders, or the same driven wheels. Arrows point toward the answer.
          </p>
        </div>
      )}

      {finished && !showResult && (
        <div className="rise-in rounded-xl border border-border bg-card p-4 flex items-center justify-between gap-3">
          {countdown.done ? (
            <button
              onClick={() => window.location.reload()}
              className="w-full rounded-xl bg-primary text-primary-foreground font-display font-bold py-3.5"
            >
              Play today's car
            </button>
          ) : (
            <>
              <div>
                <div className="text-xs font-semibold text-muted-foreground">Next car in</div>
                <div className="font-mono-dash text-2xl font-bold">{countdown.label}</div>
              </div>
              <button
                onClick={() => setShowResult(true)}
                className="rounded-xl bg-primary text-primary-foreground font-display font-bold px-5 py-3 text-sm"
              >
                Results
              </button>
            </>
          )}
        </div>
      )}

      <div className="flex flex-col gap-2">
        {newestFirst.map(({ g, i }) => (
          <GuessRow key={g.car.id} guess={g} index={i} animate={g.car.id === lastAnimated} />
        ))}
      </div>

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

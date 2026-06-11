import { useEffect, useMemo, useState } from 'react';
import type { CarRow, CarGuess, DailyGameState } from '@/types/car';
import {
  MAX_GUESSES,
  compareGuess,
  fetchAllCars,
  fetchDailyCar,
  loadGameState,
  saveGameState,
  todayKey,
} from '@/services/game';
import { recordResult, syncResult } from '@/services/stats';
import GuessRow from './GuessRow';
import GuessInput from './GuessInput';
import TachCounter from './TachCounter';
import ResultModal from './ResultModal';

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
          if (saved.finished) setShowResult(true);
        }
      })
      .catch((e) => setError(e.message ?? 'Failed to load the daily car'));
  }, []);

  const guessedIds = useMemo(() => new Set(guesses.map((g) => g.car.id)), [guesses]);

  const handleGuess = (car: CarRow) => {
    if (!target || finished || guessedIds.has(car.id)) return;
    const feedback = compareGuess(car, target);
    const next = [...guesses, { car, feedback }];
    const isWin = feedback.isWin;
    const isDone = isWin || next.length >= MAX_GUESSES;

    setGuesses(next);
    setLastAnimated(car.id);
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
      recordResult(todayKey(), isWin, next.length);
      onStatsChanged();
      syncResult(todayKey(), isWin, next.length).catch(() => {});
      // Let the tiles flip before the verdict
      setTimeout(() => setShowResult(true), 950);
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
      {/* Status bar: date + tach */}
      <div className="rise-in flex items-center justify-between px-0.5">
        <span className="font-mono-dash text-[11px] text-muted-foreground uppercase tracking-wider">
          Daily · {todayKey()}
        </span>
        <TachCounter used={guesses.length} />
      </div>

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

      {/* Input pinned under the board */}
      {!finished && (
        <GuessInput cars={cars} disabledIds={guessedIds} disabled={finished} onGuess={handleGuess} />
      )}

      {finished && !showResult && (
        <button
          onClick={() => setShowResult(true)}
          className="live rounded-lg bg-secondary text-foreground font-display py-3 text-sm"
        >
          Show result
        </button>
      )}

      <ResultModal
        open={showResult}
        won={won}
        car={target}
        feedbacks={guesses.map((g) => g.feedback)}
        onClose={() => setShowResult(false)}
        onShowStats={() => {
          setShowResult(false);
          onShowStats();
        }}
      />
    </div>
  );
}

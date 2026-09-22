import { useMemo, useRef, useState } from 'react';
import type { CarRow } from '@/types/car';
import { carLabel } from '@/services/game';
import { Search } from 'lucide-react';

interface Props {
  cars: CarRow[];
  disabledIds: Set<string>;
  disabled: boolean;
  /** Draw the eye to the input before the first guess */
  attention?: boolean;
  guessNumber: number;
  onGuess: (car: CarRow) => void;
}

export default function GuessInput({ cars, disabledIds, disabled, attention, guessNumber, onGuess }: Props) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return [];
    return cars
      .filter((c) => !disabledIds.has(c.id) && carLabel(c).toLowerCase().includes(q))
      .slice(0, 8);
  }, [query, cars, disabledIds]);

  const pick = (car: CarRow) => {
    onGuess(car);
    setQuery('');
    setOpen(false);
    setHighlight(0);
    inputRef.current?.focus();
  };

  return (
    <div className="relative z-30">
      <div
        className={`flex items-center gap-3 rounded-xl border-2 bg-card px-4 transition-colors ${
          disabled ? 'opacity-50 border-border' : 'border-border focus-within:border-primary'
        } ${attention ? 'input-attention' : ''}`}
      >
        <Search className="w-5 h-5 text-muted-foreground shrink-0" />
        <input
          ref={inputRef}
          data-testid="guess-input"
          type="text"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          value={query}
          aria-label={`Guess ${guessNumber}: type a car name`}
          placeholder={guessNumber === 1 ? 'Type any car to start' : `Guess ${guessNumber} of 6`}
          className="w-full bg-transparent py-4 text-base font-semibold outline-none placeholder:text-muted-foreground placeholder:font-medium"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setHighlight(0);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHighlight((h) => Math.min(h + 1, matches.length - 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHighlight((h) => Math.max(h - 1, 0));
            } else if (e.key === 'Enter' && matches[highlight]) {
              e.preventDefault();
              pick(matches[highlight]);
            } else if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
        />
      </div>

      {open && query.trim().length > 0 && (
        <ul
          className="absolute top-full mt-2 left-0 right-0 rounded-xl border border-border bg-popover shadow-2xl shadow-black/60 overflow-hidden"
          role="listbox"
        >
          {matches.length === 0 && (
            <li className="px-4 py-3.5 text-sm text-muted-foreground">No cars match “{query.trim()}”</li>
          )}
          {matches.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={i === highlight}
                className={`w-full text-left px-4 py-3 flex items-center justify-between gap-3 transition-colors ${
                  i === highlight ? 'bg-secondary' : ''
                }`}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(c);
                }}
              >
                <span className="font-semibold truncate">{carLabel(c)}</span>
                <span className="text-xs text-muted-foreground shrink-0 font-mono-dash">
                  {c.from_year ?? ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

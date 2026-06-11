import { useMemo, useRef, useState } from 'react';
import type { CarRow } from '@/types/car';
import { carLabel } from '@/services/game';
import { Search } from 'lucide-react';

interface Props {
  cars: CarRow[];
  disabledIds: Set<string>;
  disabled: boolean;
  onGuess: (car: CarRow) => void;
}

export default function GuessInput({ cars, disabledIds, disabled, onGuess }: Props) {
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
    <div className="relative">
      {/* Suggestion list opens UPWARD so the keyboard doesn't hide it on mobile */}
      {open && matches.length > 0 && (
        <ul
          className="absolute bottom-full mb-2 left-0 right-0 z-30 rounded-lg border border-border bg-popover shadow-2xl overflow-hidden"
          role="listbox"
        >
          {matches.map((c, i) => (
            <li key={c.id}>
              <button
                type="button"
                role="option"
                aria-selected={i === highlight}
                className={`w-full text-left px-4 py-3 text-sm flex items-baseline justify-between gap-2 transition-colors ${
                  i === highlight ? 'bg-secondary text-foreground' : 'text-foreground/80'
                }`}
                onMouseEnter={() => setHighlight(i)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  pick(c);
                }}
              >
                <span className="font-display truncate">{carLabel(c)}</span>
                <span className="text-[10px] text-muted-foreground shrink-0 font-mono-dash">
                  {c.from_year ?? ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div
        className={`flex items-center gap-2 rounded-lg border bg-card px-3 transition-colors ${
          disabled ? 'opacity-50' : 'border-border focus-within:border-primary/70'
        }`}
      >
        <Search className="w-4 h-4 text-muted-foreground shrink-0" />
        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={disabled}
          value={query}
          placeholder="Name that car…"
          className="w-full bg-transparent py-3.5 text-base outline-none placeholder:text-muted-foreground font-display"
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
    </div>
  );
}

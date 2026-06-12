import { MAX_GUESSES } from '@/services/game';

/**
 * Tachometer-style guess counter: six tick segments that fill as you guess.
 * The last segment is the redline.
 */
export default function TachCounter({ used }: { used: number }) {
  return (
    <div className="flex items-end gap-1.5" aria-label={`${used} of ${MAX_GUESSES} guesses used`}>
      {Array.from({ length: MAX_GUESSES }).map((_, i) => {
        const lit = i < used;
        const isRedline = i >= MAX_GUESSES - 2;
        return (
          <div
            key={i}
            className="w-2 rounded-sm transition-all duration-300"
            style={{
              height: `${10 + i * 3}px`,
              background: lit
                ? isRedline
                  ? 'hsl(0 72% 55%)'
                  : 'hsl(var(--primary))'
                : 'hsl(var(--tile-wrong))',
              boxShadow: lit ? `0 0 6px ${isRedline ? 'hsl(0 72% 55% / 0.5)' : 'hsl(var(--primary) / 0.4)'}` : 'none',
            }}
          />
        );
      })}
    </div>
  );
}

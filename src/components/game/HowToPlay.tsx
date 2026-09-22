import { X } from 'lucide-react';

const Swatch = ({ tone, children }: { tone: 'correct' | 'close' | 'wrong'; children: React.ReactNode }) => (
  <span
    className="inline-flex items-center justify-center rounded-md px-2 py-0.5 text-xs font-bold"
    style={{
      background: `hsl(var(--tile-${tone}))`,
      color: tone === 'wrong' ? 'hsl(var(--foreground) / 0.8)' : 'hsl(150 40% 7%)',
    }}
  >
    {children}
  </span>
);

export default function HowToPlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="modal-rise w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom max-h-[88dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-extrabold text-xl">How to play</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-foreground/85 leading-relaxed">
          <p>
            Name the mystery car in <strong className="text-foreground">6 guesses</strong>. A new car is picked every
            day at midnight.
          </p>
          <p>Every guess is compared with the answer on six specs:</p>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5">
            <Swatch tone="correct">Match</Swatch>
            <Swatch tone="close">Close</Swatch>
            <Swatch tone="wrong">No match</Swatch>
          </div>

          <ul className="space-y-2.5">
            <li>
              <strong className="text-foreground">Brand, Country, Class</strong>: match or no match.
            </li>
            <li>
              <strong className="text-foreground">Year</strong>: <Swatch tone="close">1994 ↑</Swatch> means within 5
              years. The arrow points toward the answer.
            </li>
            <li>
              <strong className="text-foreground">Cylinders</strong>: <Swatch tone="close">6 ↑</Swatch> means within
              2.
            </li>
            <li>
              <strong className="text-foreground">Layout</strong>: FF, FR, MR, RR or AWD.{' '}
              <Swatch tone="close">FR</Swatch> means the same driven wheels, like FR and MR (both rear-wheel drive).
            </li>
          </ul>

          <p>
            The mystery card keeps track of what you've learned and how many cars could still be the answer.
          </p>

          <p className="text-muted-foreground">
            Win on consecutive days to build a streak and unlock badges. Sign in to keep your streak across devices
            and compare with friends.
          </p>
        </div>
      </div>
    </div>
  );
}

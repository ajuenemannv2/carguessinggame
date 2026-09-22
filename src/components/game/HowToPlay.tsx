import { X } from 'lucide-react';

const Tile = ({ color, children }: { color: string; children: React.ReactNode }) => (
  <span
    className="inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-mono-dash font-bold"
    style={{ background: color, color: 'hsl(240 6% 6%)' }}
  >
    {children}
  </span>
);

export default function HowToPlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-md bg-card border border-border rounded-t-2xl sm:rounded-2xl p-5 safe-bottom max-h-[88dvh] overflow-y-auto scrollbar-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg">How to play</h2>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4 text-sm text-foreground/80 leading-relaxed">
          <p>
            One mystery car a day. You get <span className="font-display text-foreground">6 guesses</span> to name it.
          </p>
          <p>Each guess fills in six tiles comparing your car with the mystery car:</p>

          <ul className="space-y-2 text-xs">
            <li><span className="font-display text-foreground">Brand · Country · Class</span> — exact match or not.</li>
            <li>
              <span className="font-display text-foreground">Year</span> — <Tile color="hsl(var(--tile-close))">1994 ↑</Tile>{' '}
              means within 5 years; the arrow points toward the answer.
            </li>
            <li>
              <span className="font-display text-foreground">Layout</span> — engine/drive layout (FF, FR, MR, RR, AWD).{' '}
              <Tile color="hsl(var(--tile-close))">FR</Tile> means the driven wheels match (e.g. FR vs MR are both RWD).
            </li>
            <li>
              <span className="font-display text-foreground">Cylinders</span> —{' '}
              <Tile color="hsl(var(--tile-close))">6 ↑</Tile> means within 2; arrow points toward the answer.
            </li>
          </ul>

          <div className="flex items-center gap-3 pt-1">
            <Tile color="hsl(var(--tile-correct))">Green</Tile>
            <span className="text-xs text-muted-foreground">exact</span>
            <Tile color="hsl(var(--tile-close))">Amber</Tile>
            <span className="text-xs text-muted-foreground">close</span>
            <span
              className="inline-flex items-center justify-center rounded px-1.5 py-0.5 text-[10px] font-mono-dash font-bold bg-secondary text-muted-foreground"
            >
              Grey
            </span>
            <span className="text-xs text-muted-foreground">miss</span>
          </div>

          <p className="text-xs">
            After each guess, <span className="font-display text-foreground">What you know</span> sums up your clues
            and counts how many cars could still be the answer.
          </p>

          <p className="text-xs text-muted-foreground pt-1">
            Win on consecutive days to build a streak and unlock badges. Sign in to keep your streak across devices and compare with friends on the leaderboard.
          </p>
        </div>
      </div>
    </div>
  );
}
